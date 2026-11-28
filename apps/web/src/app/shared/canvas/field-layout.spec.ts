import { layoutField } from './dot-layout';

// REQ-HOME-103: the invariant field is laid out by a pure function on a fine grid of 29 x 41 cells per glyph.
describe('layoutField', () => {
  const W = 900;
  const H = 320;

  it('REQ-HOME-103 draws "Σ=0" as dots, all distinct and inside the canvas', () => {
    const dots = layoutField('Σ=0', W, H);

    expect(dots.length).toBeGreaterThan(1000);
    expect(new Set(dots.map((d) => `${d.x},${d.y}`)).size).toBe(dots.length);
    for (const d of dots) {
      expect(d.x).toBeGreaterThanOrEqual(0);
      expect(d.x).toBeLessThanOrEqual(W);
      expect(d.y).toBeGreaterThanOrEqual(0);
      expect(d.y).toBeLessThanOrEqual(H);
    }
  });

  it('REQ-HOME-103 is deterministic: the same input gives the same dots in the same order', () => {
    expect(layoutField('Σ=0', W, H)).toEqual(layoutField('Σ=0', W, H));
  });

  it('REQ-HOME-103 the dot count is even and does not depend on the canvas size', () => {
    const small = layoutField('Σ=0', 320, 200);
    const large = layoutField('Σ=0', 1440, 600);

    expect(small.length % 2).toBe(0);
    expect(small.length).toBe(large.length);
  });

  it('REQ-HOME-103 each glyph adds its own dots: count("Σ=0") = count("Σ") + count("=") + count("0")', () => {
    const parts = ['Σ', '=', '0'].map((c) => layoutField(c, W, H).length);

    expect(layoutField('Σ=0', W, H).length).toBe(parts.reduce((a, b) => a + b, 0));
  });

  it('REQ-HOME-103 reads left to right and is centred horizontally', () => {
    const dots = layoutField('Σ=0', W, H);
    const xs = dots.map((d) => d.x);

    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(W / 2, -1);
  });

  it('REQ-HOME-103 a transaction is two vertical neighbours: dots come in pairs in one column', () => {
    const dots = layoutField('Σ=0', W, H);

    for (let i = 0; i < dots.length; i += 2) {
      expect(dots[i + 1].x).toBe(dots[i].x);
      expect(dots[i + 1].y).toBeGreaterThan(dots[i].y);
    }
  });

  it('REQ-HOME-103 gives no dots for unknown glyphs, empty text or a canvas with no size', () => {
    expect(layoutField('', W, H)).toEqual([]);
    expect(layoutField('abc', W, H)).toEqual([]);
    expect(layoutField('Σ=0', 0, H)).toEqual([]);
    expect(layoutField('Σ=0', W, 0)).toEqual([]);
  });
});
