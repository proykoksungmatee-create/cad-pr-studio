export type Rect = { x: number; y: number; w: number; h: number };

/** จัดกริดรูป 1–6 รูป ภายในพื้นที่ W×H (พิกเซลบนผืน 1080 px) */
export function photoRects(n: number, W: number, H: number, gap = 12): Rect[] {
  const count = Math.max(1, Math.min(6, n));
  const cols = (k: number) => (W - gap * (k - 1)) / k;
  const rows = (hh: number, k: number) => (hh - gap * (k - 1)) / k;

  switch (count) {
    case 1:
      return [{ x: 0, y: 0, w: W, h: H }];
    case 2: {
      const w = cols(2);
      return [
        { x: 0, y: 0, w, h: H },
        { x: w + gap, y: 0, w, h: H },
      ];
    }
    case 3: {
      const big = Math.round((W - gap) * 0.62);
      const small = W - gap - big;
      const h = rows(H, 2);
      return [
        { x: 0, y: 0, w: big, h: H },
        { x: big + gap, y: 0, w: small, h },
        { x: big + gap, y: h + gap, w: small, h },
      ];
    }
    case 4: {
      const w = cols(2);
      const h = rows(H, 2);
      return [
        { x: 0, y: 0, w, h },
        { x: w + gap, y: 0, w, h },
        { x: 0, y: h + gap, w, h },
        { x: w + gap, y: h + gap, w, h },
      ];
    }
    case 5: {
      const topH = Math.round((H - gap) * 0.56);
      const botH = H - gap - topH;
      const w2 = cols(2);
      const w3 = cols(3);
      return [
        { x: 0, y: 0, w: w2, h: topH },
        { x: w2 + gap, y: 0, w: w2, h: topH },
        { x: 0, y: topH + gap, w: w3, h: botH },
        { x: w3 + gap, y: topH + gap, w: w3, h: botH },
        { x: (w3 + gap) * 2, y: topH + gap, w: w3, h: botH },
      ];
    }
    default: {
      const w = cols(3);
      const h = rows(H, 2);
      const out: Rect[] = [];
      for (let r = 0; r < 2; r++)
        for (let c = 0; c < 3; c++) out.push({ x: (w + gap) * c, y: (h + gap) * r, w, h });
      return out;
    }
  }
}
