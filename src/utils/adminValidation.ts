import { MAX_ADMIN_IMAGE_BYTES } from '../config/adminConfig';
import { getActiveAdminLabels } from '../config/adminLabels';
import type { L } from '../types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRequiredEnglish(
  value: L | undefined | null,
  fieldName?: string
): string | null {
  const v = getActiveAdminLabels().validation;
  if (!value || typeof value.en !== 'string' || value.en.trim().length === 0) {
    return fieldName ? `${fieldName}: ${v.requiredEnglish}` : v.requiredEnglish;
  }
  return null;
}

export function validateMaxLength(
  value: string | undefined | null,
  max: number,
  fieldName?: string
): string | null {
  if (!value) return null;
  if (value.trim().length > max) {
    const msg = getActiveAdminLabels().validation.maxLengthExceeded.replace(
      '{max}',
      String(max)
    );
    return fieldName ? `${fieldName}: ${msg}` : msg;
  }
  return null;
}

export function validateEmail(email: string): string | null {
  if (!EMAIL_REGEX.test(email.trim())) {
    return getActiveAdminLabels().validation.invalidEmail;
  }
  return null;
}

export function validateNumberRange(
  rawValue: number | string,
  min: number,
  max: number,
  fieldName?: string
): string | null {
  const num = typeof rawValue === 'number' ? rawValue : Number(rawValue);
  if (!Number.isFinite(num) || num < min || num > max) {
    const msg = getActiveAdminLabels().validation.numberOutOfRange
      .replace('{min}', String(min))
      .replace('{max}', String(max));
    return fieldName ? `${fieldName}: ${msg}` : msg;
  }
  return null;
}

export function validateImageFile(file: File): string | null {
  const v = getActiveAdminLabels().validation;
  const mime = (file.type || '').toLowerCase();
  const hasImageExtension = /\.(png|jpe?g|webp|gif|avif|bmp|heic|heif)$/i.test(
    file.name || ''
  );

  if (!mime.startsWith('image/') && !hasImageExtension) {
    return v.imageTypeOnly;
  }

  if (file.size > MAX_ADMIN_IMAGE_BYTES) {
    return v.imageTooLarge;
  }

  return null;
}

export function validateOptionalUrl(
  rawUrl: string | undefined | null,
  fieldName?: string
): string | null {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return null;
  const invalidUrl = getActiveAdminLabels().validation.invalidUrl;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return fieldName ? `${fieldName}: ${invalidUrl}` : invalidUrl;
    }
    return null;
  } catch {
    return fieldName ? `${fieldName}: ${invalidUrl}` : invalidUrl;
  }
}

