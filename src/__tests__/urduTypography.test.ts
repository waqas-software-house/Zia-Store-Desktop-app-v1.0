import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import postcss from 'postcss';

const cssPath = resolve(process.cwd(), 'src/index.css');
const css = readFileSync(cssPath, 'utf8');
const root = postcss.parse(css);
const declarations = (property: string) => {
  const result: Array<{ selector: string; value: string; important: boolean }> = [];
  root.walkRules(rule => rule.walkDecls(property, decl => {
    result.push({
      selector: rule.selector,
      value: decl.value,
      important: decl.important,
    });
  }));
  return result;
};

describe('Urdu typography isolation', () => {
  it('keeps browser root rem sizing instead of shrinking every Tailwind component', () => {
    expect(declarations('font-size').filter(d => d.selector === 'html')).toEqual([]);
  });

  it('never applies the Urdu face to all RTL descendants, English, values or icons', () => {
    const urduFaceRules = declarations('font-family').filter(d => d.value.includes('Jameel Noori Nastaleeq'));
    expect(urduFaceRules.length).toBeGreaterThan(0);
    for (const rule of urduFaceRules) {
      expect(rule.selector).not.toMatch(/\[dir=["']?rtl|:lang\(ur\)|(^|,)\s*html\b|(^|,)\s*body\b/);
      expect(rule.important).toBe(true);
    }
  });

  it('does not globally enlarge every translated descendant or override component line heights', () => {
    for (const property of ['font-size', 'line-height', 'padding-top', 'padding-bottom']) {
      const broad = declarations(property).filter(d => /:lang\(ur\)|\[dir=["']?rtl/.test(d.selector));
      expect(broad).toEqual([]);
    }
  });

  it('references the actually bundled local Nastaleeq font', () => {
    const face = css.match(/@font-face\s*\{[^}]*font-family:\s*"Jameel Noori Nastaleeq";[^}]*url\(['"]?([^'"\)]+)['"]?\)/s);
    expect(face).not.toBeNull();
    expect(existsSync(resolve(dirname(cssPath), face![1]))).toBe(true);
  });
  it('limits the Nastaleeq face to Urdu glyphs, not Latin branding or ASCII digits in mixed labels', () => {
    const face = root.nodes.find(node => node.type === 'atrule' && node.name === 'font-face');
    expect(face?.type).toBe('atrule');
    const range = face?.type === 'atrule' ? face.nodes?.find(node => node.type === 'decl' && node.prop === 'unicode-range') : undefined;
    expect(range?.type).toBe('decl');
    if (range?.type !== 'decl') return;
    const includes = (point: number) => range.value.split(',').some(part => {
      const match = part.trim().match(/^U\+([0-9A-F]+)(?:-([0-9A-F]+))?$/i);
      return match && point >= parseInt(match[1], 16) && point <= parseInt(match[2] || match[1], 16);
    });
    expect(includes(0x0627)).toBe(true); // alef
    expect(includes(0x06CC)).toBe(true); // Urdu yeh
    expect(includes(0x06D4)).toBe(true); // Urdu full stop
    expect(includes(0x0041)).toBe(false); // A
    expect(includes(0x0031)).toBe(false); // 1
    expect(includes(0x06F1)).toBe(false); // eastern Arabic digit 1
  });
});
