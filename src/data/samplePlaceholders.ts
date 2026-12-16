/**
 * Generates self-contained SVG data-URI placeholder graphics for local sample
 * fallback data so Part 0 has zero external image dependencies and zero broken
 * image frames even offline.
 */
export function createSampleSvgDataUri(
  title: string,
  subtitle: string,
  bgStart: string,
  bgEnd: string,
  accent: string
): string {
  const safeTitle = escapeXml(title.slice(0, 32));
  const safeSubtitle = escapeXml(subtitle.slice(0, 42));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgStart}"/>
      <stop offset="100%" stop-color="${bgEnd}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#g)"/>
  <circle cx="400" cy="255" r="118" fill="none" stroke="${accent}" stroke-width="3" opacity="0.55"/>
  <circle cx="400" cy="255" r="88" fill="${accent}" opacity="0.16"/>
  <path d="M360 255 h80 M400 215 v80" stroke="${accent}" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
  <text x="400" y="432" text-anchor="middle" font-family="Georgia, serif" font-size="30" fill="#F5F2EC">${safeTitle}</text>
  <text x="400" y="470" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#D6CFC4">${safeSubtitle}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
