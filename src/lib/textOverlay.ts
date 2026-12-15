/**
 * Builds the Cloudinary text-layer transformation for the overlay.
 *
 * Why a hand-built string instead of only the url-gen `text()` source?
 *  - url-gen escapes only `,` and `/` in layer text. Characters such as `#`, `?`
 *    and `%` reach the URL un-escaped: `#` truncates the URL into a fragment and
 *    Cloudinary answers HTTP 400, and a literal `%2F` typed by a user is decoded
 *    to `/`.
 *  - url-gen's `TextStyle.stroke(solid(w, c))` emits `stroke_bo_<w>px_solid_<c>`
 *    inside the font style, which Cloudinary ignores. The documented syntax is a
 *    bare `stroke` style keyword plus a separate `bo_<w>px_solid_<color>`
 *    qualifier on the layer.
 *
 * The string returned here is passed to `CloudinaryImage.addTransformation()`,
 * which runs `encodeURI` over it. Because the text is already
 * `encodeURIComponent`-encoded, every special character ends up double-encoded
 * (`#` -> `%23` -> `%2523`), which is exactly what Cloudinary text layers expect.
 */

export const FONT_FAMILIES = [
  'Arial',
  'Verdana',
  'Georgia',
  'Times New Roman',
  'Courier New',
  'Roboto',
  'Open Sans',
  'Montserrat',
  'Bebas Neue',
  'Lobster',
] as const;
export type FontFamily = (typeof FONT_FAMILIES)[number];

export const TEXT_ALIGNMENTS = ['left', 'center', 'right'] as const;
export type TextAlignment = (typeof TEXT_ALIGNMENTS)[number];

export const MAX_TEXT_LENGTH = 300;
export const MAX_LINES = 8;

export interface OverlaySettings {
  text: string;
  fontFamily: string;
  fontSize: number;
  bold: boolean;
  color: string;
  alignment: TextAlignment;
  /** Extra space between lines in px (may be negative). */
  lineSpacing: number;
  /** Wrap long lines at this width in px. 0 disables wrapping. */
  wrapWidth: number;
  x: number;
  y: number;
  stroke: { enabled: boolean; width: number; color: string };
  shadow: { enabled: boolean; strength: number; x: number; y: number; color: string };
}

export const DEFAULT_SETTINGS: OverlaySettings = {
  text: 'Cloudinary',
  fontFamily: 'Arial',
  fontSize: 120,
  bold: true,
  color: '#ffffff',
  alignment: 'left',
  lineSpacing: 0,
  wrapWidth: 0,
  x: 40,
  y: 40,
  stroke: { enabled: false, width: 4, color: '#000000' },
  shadow: { enabled: false, strength: 50, x: 8, y: 8, color: '#000000' },
};

// Control characters except \n and \t, plus zero-width and bidi-override characters
// that can make the rendered text differ from what the user sees in the input.
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;
// A lone surrogate makes encodeURIComponent throw a URIError.
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/**
 * Normalizes free-form user input into text that is safe to place in a
 * Cloudinary text layer: unicode NFC, `\n` line endings, no control/bidi
 * characters, tabs as spaces, at most MAX_LINES lines and MAX_TEXT_LENGTH
 * code points.
 */
export function sanitizeOverlayText(input: string): string {
  const cleaned = input
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(LONE_SURROGATE, '')
    .replace(UNSAFE_CHARS, '')
    .replace(/\t/g, '    ');

  const lines = cleaned.split('\n').slice(0, MAX_LINES).join('\n');
  // Slice by code point so an emoji is never cut in half.
  return Array.from(lines).slice(0, MAX_TEXT_LENGTH).join('').trimEnd();
}

/** Percent-encodes sanitized text for the `l_text:<style>:<text>` slot. */
export function encodeLayerText(text: string): string {
  // encodeURIComponent leaves !'()* alone; encode them too so nothing in the
  // text can be read as URL syntax by any intermediary.
  return encodeURIComponent(text).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

const HEX_COLOR = /^#?([0-9a-f]{6})$/i;

/** Converts `#RRGGBB` to Cloudinary's `rgb:RRGGBB`, falling back on bad input. */
export function toCloudinaryColor(color: string, fallback = '000000'): string {
  const match = HEX_COLOR.exec(color.trim());
  return `rgb:${(match ? match[1] : fallback).toLowerCase()}`;
}

/** Coerces a possibly-NaN number into an integer within [min, max]. */
export function clampInt(value: number, min: number, max: number, fallback = min): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function safeFontFamily(font: string): string {
  return (FONT_FAMILIES as readonly string[]).includes(font) ? font : 'Arial';
}

/**
 * Returns the text-layer transformation, e.g.
 *
 *   co_rgb:ffffff,l_text:Arial_120_bold_stroke:Hello%0AWorld,bo_4px_solid_rgb:000000,c_fit,w_600
 *   /co_rgb:000000,e_shadow:50,x_8,y_8
 *   /fl_layer_apply,fl_no_overflow,g_north_west,x_40,y_40
 *
 * or `null` when there is no text to draw.
 */
export function buildTextLayer(settings: OverlaySettings): string | null {
  const text = sanitizeOverlayText(settings.text);
  if (!text.trim()) return null;

  const fontSize = clampInt(settings.fontSize, 8, 1000, DEFAULT_SETTINGS.fontSize);
  const lineSpacing = clampInt(settings.lineSpacing, -200, 500, 0);
  const wrapWidth = clampInt(settings.wrapWidth, 0, 10000, 0);
  const x = clampInt(settings.x, -10000, 10000, 0);
  const y = clampInt(settings.y, -10000, 10000, 0);
  const alignment = (TEXT_ALIGNMENTS as readonly string[]).includes(settings.alignment)
    ? settings.alignment
    : 'left';

  // Font style: <family>_<size>[_bold][_<alignment>][_stroke][_line_spacing_<n>]
  // Spaces in the family are left for url-gen's encodeURI (single-encoded, as Cloudinary expects).
  const style = [
    safeFontFamily(settings.fontFamily),
    fontSize,
    settings.bold && 'bold',
    alignment !== 'left' && alignment,
    settings.stroke.enabled && 'stroke',
    lineSpacing !== 0 && `line_spacing_${lineSpacing}`,
  ]
    .filter(Boolean)
    .join('_');

  const open = [
    `co_${toCloudinaryColor(settings.color, 'ffffff')}`,
    `l_text:${style}:${encodeLayerText(text)}`,
    settings.stroke.enabled &&
      `bo_${clampInt(settings.stroke.width, 1, 50, 4)}px_solid_${toCloudinaryColor(settings.stroke.color)}`,
    wrapWidth > 0 && `c_fit,w_${wrapWidth}`,
  ]
    .filter(Boolean)
    .join(',');

  const components = [open];

  if (settings.shadow.enabled) {
    components.push(
      [
        `co_${toCloudinaryColor(settings.shadow.color)}`,
        `e_shadow:${clampInt(settings.shadow.strength, 0, 100, 50)}`,
        `x_${clampInt(settings.shadow.x, -200, 200, 0)}`,
        `y_${clampInt(settings.shadow.y, -200, 200, 0)}`,
      ].join(','),
    );
  }

  components.push(`fl_layer_apply,fl_no_overflow,g_north_west,x_${x},y_${y}`);
  return components.join('/');
}
