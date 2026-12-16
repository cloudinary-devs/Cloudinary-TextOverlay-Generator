import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  MAX_LINES,
  MAX_TEXT_LENGTH,
  buildTextLayer,
  clampInt,
  encodeLayerText,
  sanitizeOverlayText,
  toCloudinaryColor,
  type OverlaySettings,
} from './textOverlay';

const settings = (overrides: Partial<OverlaySettings> = {}): OverlaySettings => ({
  ...DEFAULT_SETTINGS,
  bold: false,
  ...overrides,
});

describe('sanitizeOverlayText', () => {
  it('normalizes line endings and strips control and bidi characters', () => {
    expect(sanitizeOverlayText('a\r\nb\rc')).toBe('a\nb\nc');
    expect(sanitizeOverlayText('x\u0000y\u202Ez\u200B!')).toBe('xyz!');
    expect(sanitizeOverlayText('tab\there')).toBe('tab    here');
  });

  it('normalizes to NFC', () => {
    expect(sanitizeOverlayText('cafe\u0301')).toBe('café');
  });

  it('drops lone surrogates so encoding cannot throw', () => {
    const out = sanitizeOverlayText('ok\uD800ok');
    expect(out).toBe('okok');
    expect(() => encodeLayerText(out)).not.toThrow();
  });

  it('caps lines and length without splitting emoji', () => {
    expect(sanitizeOverlayText('l\n'.repeat(20)).split('\n')).toHaveLength(MAX_LINES);
    const emoji = '\uD83D\uDE00'.repeat(MAX_TEXT_LENGTH + 10);
    const out = sanitizeOverlayText(emoji);
    expect(Array.from(out)).toHaveLength(MAX_TEXT_LENGTH);
    expect(out).not.toMatch(/[\uD800-\uDBFF]$/);
  });
});

describe('encodeLayerText', () => {
  it('percent-encodes every URL-significant character', () => {
    expect(encodeLayerText("50% off #1? a&b=c, x/y (it's)*!")).toBe(
      '50%25%20off%20%231%3F%20a%26b%3Dc%2C%20x%2Fy%20%28it%27s%29%2A%21',
    );
    expect(encodeLayerText('line1\nline2')).toBe('line1%0Aline2');
  });
});

describe('helpers', () => {
  it('toCloudinaryColor validates hex colors', () => {
    expect(toCloudinaryColor('#FFD700')).toBe('rgb:ffd700');
    expect(toCloudinaryColor('red/../x', 'ffffff')).toBe('rgb:ffffff');
  });

  it('clampInt handles NaN from empty number inputs', () => {
    expect(clampInt(Number.NaN, 0, 10, 5)).toBe(5);
    expect(clampInt(99.6, 0, 10)).toBe(10);
  });
});

describe('buildTextLayer', () => {
  it('returns null for empty or whitespace-only text', () => {
    expect(buildTextLayer(settings({ text: '  \n ' }))).toBeNull();
  });

  it('builds a basic positioned layer', () => {
    expect(buildTextLayer(settings({ text: 'Hi', fontSize: 40, x: 10, y: 20 }))).toBe(
      'co_rgb:ffffff,l_text:Arial_40:Hi/fl_layer_apply,fl_no_overflow,g_north_west,x_10,y_20',
    );
  });

  it('uses the documented stroke syntax: style keyword + bo_ qualifier', () => {
    const layer = buildTextLayer(
      settings({ text: 'S', stroke: { enabled: true, width: 6, color: '#000000' } }),
    );
    expect(layer).toContain('l_text:Arial_120_stroke:S,bo_6px_solid_rgb:000000');
  });

  it('adds a drop shadow as its own component inside the layer', () => {
    const layer = buildTextLayer(
      settings({ text: 'S', shadow: { enabled: true, strength: 60, x: 5, y: -5, color: '#112233' } }),
    );
    expect(layer).toMatch(/\/co_rgb:112233,e_shadow:60,x_5,y_-5\/fl_layer_apply,/);
  });

  it('supports multi-line text with alignment, line spacing and wrapping', () => {
    const layer = buildTextLayer(
      settings({
        text: 'One\nTwo',
        bold: true,
        alignment: 'center',
        lineSpacing: -10,
        wrapWidth: 500,
        fontFamily: 'Times New Roman',
      }),
    );
    expect(layer).toBe(
      'co_rgb:ffffff,l_text:Times New Roman_120_bold_center_line_spacing_-10:One%0ATwo,c_fit,w_500/fl_layer_apply,fl_no_overflow,g_north_west,x_40,y_40',
    );
  });

  it('rejects fonts outside the allow-list and clamps bad numbers', () => {
    const layer = buildTextLayer(
      settings({ text: 'x', fontFamily: 'Arial_1:evil/e_blur', fontSize: Number.NaN, x: Number.NaN }),
    );
    expect(layer).toBe('co_rgb:ffffff,l_text:Arial_120:x/fl_layer_apply,fl_no_overflow,g_north_west,x_0,y_40');
  });

  it('never lets user text introduce a new URL component or qualifier', () => {
    const layer = buildTextLayer(settings({ text: 'a/e_blur:2000,x_1#frag?q=1' }))!;
    expect(layer).toBe(
      'co_rgb:ffffff,l_text:Arial_120:a%2Fe_blur%3A2000%2Cx_1%23frag%3Fq%3D1/fl_layer_apply,fl_no_overflow,g_north_west,x_40,y_40',
    );
  });
});
