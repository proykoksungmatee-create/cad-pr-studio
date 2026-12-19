export type FitOptions = {
  width: number;
  maxHeight: number;
  maxSize: number;
  minSize: number;
  lineHeight: number;
  fontFamily: string;
  fontWeight: number | string;
  maxLines?: number;
  step?: number;
};

export type FitResult = { size: number; fits: boolean };

/** วัดข้อความจริงในเบราว์เซอร์ แล้วลดขนาดฟอนต์ทีละขั้นจนพอดีกรอบ (ใช้ได้เฉพาะฝั่ง client) */
export function fitText(text: string, o: FitOptions): FitResult {
  const el = document.createElement("div");
  el.lang = "th";
  Object.assign(el.style, {
    position: "absolute",
    visibility: "hidden",
    left: "-99999px",
    top: "0",
    width: `${o.width}px`,
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
    fontFamily: o.fontFamily,
    fontWeight: String(o.fontWeight),
    lineHeight: String(o.lineHeight),
  } as Partial<CSSStyleDeclaration>);
  el.textContent = text;
  document.body.appendChild(el);

  const step = o.step ?? 1;
  let size = o.maxSize;
  let fits = false;
  try {
    for (; size >= o.minSize; size -= step) {
      el.style.fontSize = `${size}px`;
      const h = el.scrollHeight;
      const lines = Math.round(h / (size * o.lineHeight));
      if (h <= o.maxHeight && (!o.maxLines || lines <= o.maxLines)) {
        fits = true;
        break;
      }
    }
  } finally {
    el.remove();
  }
  return fits ? { size, fits } : { size: o.minSize, fits: false };
}
