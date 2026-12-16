/**
 * Administrative configuration constants.
 * Centralizes bootstrap availability and session timeout policy.
 */

/** Automatic sign-out window after periods of inactivity (30 minutes). */
export const ADMIN_INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

/**
 * Controls whether the one-time First-Admin setup screen is permitted.
 * Disabled permanently after initial administrator setup.
 */
export const FIRST_ADMIN_BOOTSTRAP_ENABLED = false;

/** Maximum allowed raw image file size before client-side WebP compression. */
export const MAX_ADMIN_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/** Activity log retention window (entries older than 90 days are hidden). */
export const ACTIVITY_LOG_RETENTION_DAYS = 90;
export const ACTIVITY_LOG_RETENTION_MS =
  ACTIVITY_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000;

