import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import {
  Camera,
  Crop,
  Image as ImageIcon,
  Loader2,
  Replace,
  Trash2,
  Upload,
} from 'lucide-react';
import { assertAdminOnline } from '../../services/activityLogger';
import { uploadImage } from '../../services/storageService';
import { validateImageFile } from '../../utils/adminValidation';
import { ResolvedImage } from '../ResolvedImage';
import { useAdminToast } from './AdminFeedback';

type AspectPreset = 'original' | '16:9' | '4:3' | '1:1';

const ASPECT_RATIO_VALUES: Record<AspectPreset, number | null> = {
  original: null,
  '16:9': 16 / 9,
  '4:3': 4 / 3,
  '1:1': 1,
};

export interface ImageFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  uploadPathPrefix: string;
  altName?: string;
  aspectRatioHint?: AspectPreset;
  helperText?: string;
  disabled?: boolean;
}

interface PendingCropState {
  file: File;
  objectUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}

function renderCroppedCanvas(params: {
  image: HTMLImageElement;
  aspect: AspectPreset;
  zoom: number;
  panX: number; // -1..1
  panY: number; // -1..1
  maxDimension?: number;
}): HTMLCanvasElement {
  const { image, aspect, zoom, panX, panY, maxDimension = 1200 } = params;
  const imgW = image.naturalWidth || 1;
  const imgH = image.naturalHeight || 1;
  const targetRatio = ASPECT_RATIO_VALUES[aspect] ?? imgW / imgH;

  // Largest box of targetRatio that fits inside original image at zoom=1
  let baseCropW = imgW;
  let baseCropH = baseCropW / targetRatio;
  if (baseCropH > imgH) {
    baseCropH = imgH;
    baseCropW = baseCropH * targetRatio;
  }

  const cropW = baseCropW / Math.max(1, zoom);
  const cropH = baseCropH / Math.max(1, zoom);

  const maxOffsetX = Math.max(0, (imgW - cropW) / 2);
  const maxOffsetY = Math.max(0, (imgH - cropH) / 2);

  const sx = (imgW - cropW) / 2 + panX * maxOffsetX;
  const sy = (imgH - cropH) / 2 + panY * maxOffsetY;

  const scale = Math.min(1, maxDimension / Math.max(cropW, cropH, 1));
  const outW = Math.max(1, Math.round(cropW * scale));
  const outH = Math.max(1, Math.round(cropH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(image, sx, sy, cropW, cropH, 0, 0, outW, outH);
  }
  return canvas;
}

export function ImageField({
  label,
  value,
  onChange,
  uploadPathPrefix,
  altName,
  aspectRatioHint = 'original',
  helperText,
  disabled = false,
}: ImageFieldProps) {
  const inputId = useId();
  const cameraInputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);

  const { showToast } = useAdminToast();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const [pendingCrop, setPendingCrop] = useState<PendingCropState | null>(null);
  const [aspect, setAspect] = useState<AspectPreset>(aspectRatioHint);
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);

  const resolvedAlt = (altName && altName.trim()) || label;

  const closeCropModal = useCallback(() => {
    setPendingCrop((prev) => {
      if (prev?.objectUrl) {
        URL.revokeObjectURL(prev.objectUrl);
      }
      return null;
    });
    loadedImgRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (pendingCrop?.objectUrl) {
        URL.revokeObjectURL(pendingCrop.objectUrl);
      }
    };
  }, [pendingCrop?.objectUrl]);

  useEffect(() => {
    if (!pendingCrop) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !uploading) {
        closeCropModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingCrop, uploading, closeCropModal]);

  // Redraw interactive crop preview whenever parameters change
  useEffect(() => {
    if (!pendingCrop || !loadedImgRef.current || !previewCanvasRef.current) {
      return;
    }
    const cropped = renderCroppedCanvas({
      image: loadedImgRef.current,
      aspect,
      zoom,
      panX,
      panY,
      maxDimension: 640,
    });
    const dest = previewCanvasRef.current;
    dest.width = cropped.width;
    dest.height = cropped.height;
    const ctx = dest.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, dest.width, dest.height);
      ctx.drawImage(cropped, 0, 0);
    }
  }, [pendingCrop, aspect, zoom, panX, panY]);

  const beginFileSelection = (file: File | undefined | null) => {
    if (!file || disabled || uploading) return;
    setFieldError(null);

    const validationErr = validateImageFile(file);
    if (validationErr) {
      setFieldError(validationErr);
      showToast(validationErr, 'error');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      loadedImgRef.current = img;
      setAspect(aspectRatioHint);
      setZoom(1);
      setPanX(0);
      setPanY(0);
      setPendingCrop({
        file,
        objectUrl,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const errMsg = 'Could not read image file.';
      setFieldError(errMsg);
      showToast(errMsg, 'error');
    };
    img.src = objectUrl;
  };

  const handleConfirmUpload = async () => {
    if (!pendingCrop || !loadedImgRef.current) return;

    try {
      assertAdminOnline();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Offline';
      setFieldError(msg);
      showToast(msg, 'error');
      return;
    }

    setUploading(true);
    setProgressPct(20);
    setFieldError(null);

    try {
      const canvas = renderCroppedCanvas({
        image: loadedImgRef.current,
        aspect,
        zoom,
        panX,
        panY,
        maxDimension: 1200,
      });

      setProgressPct(45);
      const blob: Blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error('Failed to encode cropped image.'));
          },
          'image/webp',
          0.86
        );
      });

      const baseName = pendingCrop.file.name.replace(/\.[^.]+$/, '') || 'image';
      const preparedFile = new File([blob], `${baseName}.webp`, {
        type: blob.type || 'image/webp',
      });

      setProgressPct(70);
      const safePrefix = uploadPathPrefix.replace(/^\/+|\/+$/g, '');
      const storagePath = `${safePrefix}/${Date.now()}-${baseName
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')}.webp`;

      const uploadedUrl = await uploadImage(preparedFile, storagePath);
      setProgressPct(100);
      onChange(uploadedUrl);
      closeCropModal();
      showToast('Image compressed to WebP and uploaded.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image upload failed.';
      setFieldError(msg);
      showToast(msg, 'error');
    } finally {
      setUploading(false);
      setProgressPct(0);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled || uploading) return;
    const file = event.dataTransfer.files?.[0];
    beginFileSelection(file);
  };

  return (
    <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[var(--text-primary)]">
          {label}
        </span>
        <span className="text-[11px] text-[var(--text-muted)]">
          Images only • Max 5 MB • Auto-WebP
        </span>
      </div>

      {/* Hidden inputs for file browse & mobile camera */}
      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={disabled || uploading}
        onChange={(e) => {
          beginFileSelection(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        id={cameraInputId}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        disabled={disabled || uploading}
        onChange={(e) => {
          beginFileSelection(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {value ? (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
            <ResolvedImage
              src={value}
              alt={resolvedAlt}
              className="max-h-56 w-full object-cover"
              fallback={
                <div className="flex h-40 items-center justify-center text-xs text-[var(--text-muted)]">
                  Preview unavailable
                </div>
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-[var(--text-muted)]">
              Alt text: <span className="text-[var(--text-secondary)]">{resolvedAlt}</span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50"
              >
                <Replace className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50 sm:hidden"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Camera</span>
              </button>
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => onChange('')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--status-danger)] transition-colors hover:border-[var(--status-danger)]/50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled && !uploading) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors ${
            dragging
              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70'
          }`}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-surface-elevated)] text-[var(--accent-primary)] shadow-sm">
            <ImageIcon className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-sm font-medium text-[var(--text-primary)]">
            Drag and drop an image here
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Automatically cropped, resized, and compressed to WebP
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Choose Image</span>
            </button>
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Take Photo</span>
            </button>
          </div>
        </div>
      )}

      {fieldError && (
        <p role="alert" className="text-xs text-[var(--status-danger)]">
          {fieldError}
        </p>
      )}
      {helperText && !fieldError && (
        <p className="text-xs text-[var(--text-muted)]">{helperText}</p>
      )}

      {/* Client-side Crop & WebP Upload Modal */}
      {pendingCrop && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${inputId}-crop-title`}
          onClick={() => {
            if (!uploading) closeCropModal();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Crop className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <h3
                  id={`${inputId}-crop-title`}
                  className="font-display text-base font-semibold"
                >
                  Crop & Optimize Image
                </h3>
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                {pendingCrop.naturalWidth}×{pendingCrop.naturalHeight}px
              </span>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="flex items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black/20 p-2">
                <canvas
                  ref={previewCanvasRef}
                  className="max-h-60 max-w-full rounded-lg object-contain"
                />
              </div>

              {/* Aspect Presets */}
              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  Frame Aspect
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['original', '16:9', '4:3', '1:1'] as AspectPreset[]).map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={uploading}
                        onClick={() => setAspect(preset)}
                        className={`min-h-[40px] rounded-xl border px-2 text-xs font-medium transition-colors ${
                          aspect === preset
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {preset === 'original' ? 'Original' : preset}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Zoom & Position Sliders */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="text-xs text-[var(--text-secondary)]">
                  <span className="mb-1 block font-medium">
                    Zoom ({zoom.toFixed(1)}×)
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={2.5}
                    step={0.1}
                    value={zoom}
                    disabled={uploading}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-[var(--accent-primary)]"
                  />
                </label>
                <label className="text-xs text-[var(--text-secondary)]">
                  <span className="mb-1 block font-medium">Horizontal</span>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={panX}
                    disabled={uploading}
                    onChange={(e) => setPanX(Number(e.target.value))}
                    className="w-full accent-[var(--accent-primary)]"
                  />
                </label>
                <label className="text-xs text-[var(--text-secondary)]">
                  <span className="mb-1 block font-medium">Vertical</span>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={panY}
                    disabled={uploading}
                    onChange={(e) => setPanY(Number(e.target.value))}
                    className="w-full accent-[var(--accent-primary)]"
                  />
                </label>
              </div>

              {uploading && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>Compressing & uploading WebP...</span>
                    <span>{progressPct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                    <div
                      className="h-full bg-[var(--accent-primary)] transition-all duration-200"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] px-5 py-3.5">
              <button
                type="button"
                disabled={uploading}
                onClick={closeCropModal}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] disabled:opacity-50 sm:text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={() => void handleConfirmUpload()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 sm:text-sm"
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{uploading ? 'Uploading...' : 'Compress & Upload'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
