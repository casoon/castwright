import { describe, expect, it } from 'vitest';
import { jsonForScript, mergeStyle, reservedHeightPx } from '../inline-json.js';

describe('jsonForScript', () => {
  it('cannot be ended early by </script> or <!--', () => {
    const cast = { output: ['$ cat index.html', '</script><img src=x onerror=alert(1)>', '<!--'] };
    const json = jsonForScript(cast);
    expect(json).not.toContain('<');
    expect(json.toLowerCase()).not.toContain('</script');
    expect(JSON.parse(json)).toEqual(cast);
  });

  it('escapes U+2028 and U+2029 and round-trips them', () => {
    const cast = { text: 'a\u2028b\u2029c' };
    const json = jsonForScript(cast);
    expect(json).not.toMatch(/[\u2028\u2029]/);
    expect(JSON.parse(json)).toEqual(cast);
  });

  it('serialises undefined as null instead of throwing', () => {
    expect(jsonForScript(undefined)).toBe('null');
  });
});

describe('mergeStyle', () => {
  it('keeps the component style and puts the prop after it, so the prop wins', () => {
    expect(mergeStyle('--a: 1px', 'margin: auto')).toBe('--a: 1px; margin: auto');
  });

  it('accepts a style object', () => {
    expect(
      mergeStyle('--a: 1px', { marginInline: 'auto', '--Own': 2, color: undefined, width: '' }),
    ).toBe('--a: 1px; margin-inline: auto; --Own: 2');
  });

  it('is either one alone, or undefined for neither', () => {
    expect(mergeStyle('--a: 1px', undefined)).toBe('--a: 1px');
    expect(mergeStyle('', 'margin: auto')).toBe('margin: auto');
    expect(mergeStyle('', undefined)).toBeUndefined();
  });
});

describe('reservedHeightPx', () => {
  const base = { castRows: 10, rows: undefined, chrome: undefined, controls: undefined } as const;

  it('adds rows, screen padding, title bar and transport', () => {
    expect(reservedHeightPx(base)).toBe(10 * 18 + 24 + 30 + 44);
  });

  it('drops the title bar for chrome="none"', () => {
    expect(reservedHeightPx({ ...base, chrome: 'none' })).toBe(10 * 18 + 24 + 44);
  });

  it('reserves no transport row for hover or none controls', () => {
    expect(reservedHeightPx({ ...base, controls: 'hover' })).toBe(10 * 18 + 24 + 30);
    expect(reservedHeightPx({ ...base, controls: 'none' })).toBe(10 * 18 + 24 + 30);
  });

  it('lets the rows prop win over the cast', () => {
    expect(reservedHeightPx({ ...base, rows: 4 })).toBe(4 * 18 + 24 + 30 + 44);
  });

  it('is undefined when the row count is unknown or non-positive', () => {
    expect(reservedHeightPx({ ...base, castRows: undefined })).toBeUndefined();
    expect(reservedHeightPx({ ...base, rows: -5 })).toBeUndefined();
    expect(reservedHeightPx({ ...base, rows: Number.NaN })).toBeUndefined();
  });
});
