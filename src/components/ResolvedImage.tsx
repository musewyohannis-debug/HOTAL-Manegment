import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  getCachedResolvedImageUrl,
  isFirestoreImageRef,
  resolveImageUrl,
} from '../services/storageService';

export interface ResolvedImageProps {
  src: string | undefined | null;
  alt: string;
  className?: string;
  fallback?: ReactNode;
  lazy?: boolean;
  blurUp?: boolean;
}

export function ResolvedImage({
  src,
  alt,
  className = '',
  fallback = null,
  lazy = false,
  blurUp = false,
}: ResolvedImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [resolvedSrc, setResolvedSrc] = useState<string>(() =>
    getCachedResolvedImageUrl(src)
  );
  const prevResolvedSrcRef = useRef<string>(resolvedSrc);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setFailed(false);

    if (!src) {
      setResolvedSrc('');
      setLoaded(false);
      return () => {
        active = false;
      };
    }

    if (!isFirestoreImageRef(src)) {
      setResolvedSrc(src);
      return () => {
        active = false;
      };
    }

    const memCached = getCachedResolvedImageUrl(src);
    if (memCached) {
      setResolvedSrc(memCached);
      return () => {
        active = false;
      };
    }

    setLoaded(false);
    resolveImageUrl(src)
      .then((url) => {
        if (active) {
          setResolvedSrc(url);
          if (!url) setFailed(true);
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    const changed = prevResolvedSrcRef.current !== resolvedSrc;
    prevResolvedSrcRef.current = resolvedSrc;

    if (!resolvedSrc) {
      setLoaded(false);
      return;
    }

    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else if (changed) {
      setLoaded(false);
    }
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return <>{fallback}</>;
  }

  return (
    <>
      {blurUp && !loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-[var(--bg-surface)] via-[var(--accent-soft)] to-[var(--bg-surface)]"
        />
      )}
      <img
        ref={imgRef}
        src={resolvedSrc}
        alt={alt}
        loading={lazy ? 'lazy' : undefined}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`${className} ${
          blurUp
            ? `transition-[opacity,filter,transform] duration-500 ease-out ${
                loaded ? 'scale-100 opacity-100 blur-0' : 'scale-105 opacity-0 blur-md'
              }`
            : ''
        }`}
      />
    </>
  );
}
