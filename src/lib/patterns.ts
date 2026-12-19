export type PatternId =
  | "none"
  | "thai"
  | "wave"
  | "geometric"
  | "tech-grid"
  | "bokeh"
  | "eco-leaf"
  | "diagonal-ribbon";

export type PatternOpacity = "soft" | "medium" | "strong";

export type PatternDef = {
  id: PatternId;
  name: string;
  icon: string;
  desc: string;
};

export const PATTERNS_LIST: PatternDef[] = [
  { id: "none", name: "ไม่มีลาย", icon: "⬜", desc: "พื้นเรียบสะอาดตา" },
  { id: "thai", name: "ลายไทย", icon: "🪷", desc: "ลายประจำยาม-กนกร่วมสมัย" },
  { id: "wave", name: "คลื่นทะเล", icon: "🌊", desc: "เส้นคลื่นโค้งพริ้วไหว" },
  { id: "geometric", name: "เรขาคณิต", icon: "🔷", desc: "หกเหลี่ยม-เส้นโมเดิร์น" },
  { id: "tech-grid", name: "กริดเทค", icon: "⚡", desc: "ตารางจุด-วงจรช่าง/ไอที" },
  { id: "bokeh", name: "วงกลมละมุน", icon: "🫧", desc: "ฟองแสงนุ่มนวล/บริการ" },
  { id: "eco-leaf", name: "ใบไม้ธรรมชาติ", icon: "🌿", desc: "กิ่งใบไม้/ชุมชน/เกษตร" },
  { id: "diagonal-ribbon", name: "เส้นทแยงทางการ", icon: "🎗️", desc: "แถบเฉียงเรียบหรู" },
];

export function isLightHex(hex: string): boolean {
  if (!hex || !hex.startsWith("#")) return true;
  const c = hex.replace("#", "");
  if (c.length !== 6 && c.length !== 3) return true;
  const full = c.length === 3 ? c.split("").map((x) => x + x).join("") : c;
  const r = parseInt(full.substring(0, 2), 16) || 0;
  const g = parseInt(full.substring(2, 4), 16) || 0;
  const b = parseInt(full.substring(4, 6), 16) || 0;
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 145;
}

export function hexToRgb(hex: string): [number, number, number] {
  const c = (hex || "#12306b").replace("#", "");
  const full = c.length === 3 ? c.split("").map((x) => x + x).join("") : c.padEnd(6, "0");
  return [
    parseInt(full.substring(0, 2), 16) || 0,
    parseInt(full.substring(2, 4), 16) || 0,
    parseInt(full.substring(4, 6), 16) || 0,
  ];
}

/** ปรับความสว่างของสี hex (amount เป็นลบ = เข้มขึ้น, เป็นบวก = สว่างขึ้น) */
export function shadeHex(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clamp(r + amount);
  const ng = clamp(g + amount);
  const nb = clamp(b + amount);
  return `#${nr.toString(16).padStart(2, "0")}${ng.toString(16).padStart(2, "0")}${nb
    .toString(16)
    .padStart(2, "0")}`;
}

/** สร้าง CSS พื้นหลังตรงกลาง (เรียบ vs ไล่เฉดนุ่มนวล) */
export function buildMiddleBgCss(color: string, mode: "solid" | "gradient"): string {
  if (mode === "solid") return color;
  const light = isLightHex(color);
  const topColor = light ? shadeHex(color, 10) : shadeHex(color, 18);
  const midColor = color;
  const botColor = light ? shadeHex(color, -18) : shadeHex(color, -26);
  return `linear-gradient(165deg, ${topColor} 0%, ${midColor} 52%, ${botColor} 100%)`;
}

/** สร้าง SVG ลวดลาย Overlay สำหรับซ้อนบนพื้นหลังตรงกลาง (1080 × 1087 โดยประมาณ) */
export function renderPatternSvg(
  patternId: PatternId,
  middleBgColor: string,
  accentColor: string,
  opacityLevel: PatternOpacity = "soft"
): string | null {
  if (patternId === "none") return null;

  const isLight = isLightHex(middleBgColor);
  // สีเส้นลายให้กลมกลืนแต่พอมองเห็นบนทั้งพื้นสว่างและพื้นเข้ม
  const strokeMain = isLight ? "#0f172a" : "#ffffff";
  const strokeAccent = accentColor || "#eab308";

  const opMap: Record<PatternOpacity, { main: number; accent: number }> = {
    soft: { main: isLight ? 0.08 : 0.1, accent: isLight ? 0.14 : 0.16 },
    medium: { main: isLight ? 0.15 : 0.18, accent: isLight ? 0.24 : 0.28 },
    strong: { main: isLight ? 0.24 : 0.28, accent: isLight ? 0.36 : 0.42 },
  };
  const op = opMap[opacityLevel];

  const W = 1080;
  const H = 1100;

  switch (patternId) {
    case "thai": {
      // ลายประจำยาม-ดอกพุดตานร่วมสมัย (Tile แบบ SVG <pattern> คมชัด)
      return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="thaiTile" width="120" height="120" patternUnits="userSpaceOnUse">
            <!-- กรอบข้าวหลามตัดหลัก -->
            <path d="M60 6 L114 60 L60 114 L6 60 Z" fill="none" stroke="${strokeMain}" stroke-width="1.6" opacity="${op.main}"/>
            <path d="M60 18 L102 60 L60 102 L18 60 Z" fill="none" stroke="${strokeAccent}" stroke-width="1.2" opacity="${op.accent}"/>
            <!-- กลีบดอกประจำยาม 4 ทิศ -->
            <path d="M60 28 C66 40 72 48 60 56 C48 48 54 40 60 28 Z" fill="none" stroke="${strokeMain}" stroke-width="1.5" opacity="${op.main}"/>
            <path d="M60 92 C66 80 72 72 60 64 C48 72 54 80 60 92 Z" fill="none" stroke="${strokeMain}" stroke-width="1.5" opacity="${op.main}"/>
            <path d="M28 60 C40 54 48 48 56 60 C48 72 40 66 28 60 Z" fill="none" stroke="${strokeMain}" stroke-width="1.5" opacity="${op.main}"/>
            <path d="M92 60 C80 54 72 48 64 60 C72 72 80 66 92 60 Z" fill="none" stroke="${strokeMain}" stroke-width="1.5" opacity="${op.main}"/>
            <!-- เกสรกลาง + กนกมุม -->
            <circle cx="60" cy="60" r="5" fill="${strokeAccent}" opacity="${op.accent}"/>
            <circle cx="60" cy="60" r="10" fill="none" stroke="${strokeAccent}" stroke-width="1" opacity="${op.accent}"/>
            <path d="M0 0 Q16 4 20 20 Q4 16 0 0 Z" fill="${strokeAccent}" opacity="${op.main * 0.7}"/>
            <path d="M120 0 Q104 4 100 20 Q116 16 120 0 Z" fill="${strokeAccent}" opacity="${op.main * 0.7}"/>
            <path d="M0 120 Q16 116 20 100 Q4 104 0 120 Z" fill="${strokeAccent}" opacity="${op.main * 0.7}"/>
            <path d="M120 120 Q104 116 100 100 Q116 104 120 120 Z" fill="${strokeAccent}" opacity="${op.main * 0.7}"/>
          </pattern>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#thaiTile)"/>
        <!-- เส้นกนกมุมบนขวา-ล่างซ้ายเสริมมิติ -->
        <circle cx="1020" cy="80" r="220" fill="none" stroke="${strokeAccent}" stroke-width="2" stroke-dasharray="10,8" opacity="${op.accent * 0.7}"/>
        <circle cx="60" cy="${H - 80}" r="240" fill="none" stroke="${strokeAccent}" stroke-width="2" stroke-dasharray="10,8" opacity="${op.accent * 0.7}"/>
      </svg>`;
    }

    case "wave": {
      // ลายคลื่นทะเลพริ้วไหวหลายชั้น
      const waveLines = Array.from({ length: 14 }, (_, i) => {
        const y = 50 + i * 82;
        const amp = 28 + (i % 3) * 10;
        const stroke = i % 3 === 0 ? strokeAccent : strokeMain;
        const opacity = i % 3 === 0 ? op.accent : op.main;
        const sw = i % 3 === 0 ? 3 : 2;
        return `<path d="M-40,${y} Q140,${y - amp} 320,${y} T680,${y} T1120,${y}" fill="none" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`;
      }).join("");
      return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <path d="M0,780 Q270,700 540,780 T${W},750 L${W},${H} L0,${H} Z" fill="${strokeMain}" opacity="${op.main * 0.45}"/>
        <path d="M0,880 Q320,960 640,860 T${W},900 L${W},${H} L0,${H} Z" fill="${strokeAccent}" opacity="${op.accent * 0.45}"/>
        <path d="M0,970 Q360,900 720,980 T${W},940 L${W},${H} L0,${H} Z" fill="${strokeMain}" opacity="${op.main * 0.5}"/>
        ${waveLines}
      </svg>`;
    }

    case "geometric": {
      // ลายหกเหลี่ยม & เส้นเรขาคณิตโมเดิร์น
      return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="hexTile" width="104" height="90" patternUnits="userSpaceOnUse">
            <polygon points="52,4 98,28 98,74 52,98 6,74 6,28" fill="none" stroke="${strokeMain}" stroke-width="1.5" opacity="${op.main}"/>
            <polygon points="52,18 84,35 84,67 52,84 20,67 20,35" fill="none" stroke="${strokeAccent}" stroke-width="1" opacity="${op.accent * 0.7}"/>
            <circle cx="52" cy="4" r="2.5" fill="${strokeAccent}" opacity="${op.accent}"/>
          </pattern>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#hexTile)"/>
        <polygon points="0,0 380,0 180,220 0,140" fill="${strokeAccent}" opacity="${op.accent * 0.35}"/>
        <polygon points="${W},${H} ${W - 420},${H} ${W - 180},${H - 240} ${W},${H - 160}" fill="${strokeAccent}" opacity="${op.accent * 0.4}"/>
      </svg>`;
    }

    case "tech-grid": {
      // ลายตารางจุด + เส้นวงจรเทคโนโลยี
      return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="gridTile" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="${strokeMain}" stroke-width="1" opacity="${op.main * 0.85}"/>
            <circle cx="0" cy="0" r="2.2" fill="${strokeAccent}" opacity="${op.accent}"/>
          </pattern>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#gridTile)"/>
        <!-- เส้นวงจรด้านมุม -->
        <g fill="none" stroke="${strokeAccent}" stroke-width="2.5" opacity="${op.accent}">
          <path d="M 40,120 L 180,120 L 230,170 L 340,170"/>
          <circle cx="348" cy="170" r="6" fill="${strokeAccent}"/>
          <path d="M ${W - 40},260 L ${W - 180},260 L ${W - 240},200 L ${W - 320},200"/>
          <circle cx="${W - 328}" cy="200" r="6" fill="${strokeAccent}"/>
          <path d="M 60,${H - 180} L 220,${H - 180} L 280,${H - 120} L 420,${H - 120}"/>
          <circle cx="428" cy="${H - 120}" r="6" fill="${strokeAccent}"/>
          <path d="M ${W - 60},${H - 220} L ${W - 210},${H - 220} L ${W - 260},${H - 160} L ${W - 380},${H - 160}"/>
          <circle cx="${W - 388}" cy="${H - 160}" r="6" fill="${strokeAccent}"/>
        </g>
      </svg>`;
    }

    case "bokeh": {
      // ลายวงกลมละมุน-ฟองแสง
      return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="120" cy="140" r="160" fill="${strokeAccent}" opacity="${op.accent * 0.45}"/>
        <circle cx="960" cy="220" r="210" fill="${strokeMain}" opacity="${op.main * 0.55}"/>
        <circle cx="880" cy="160" r="95" fill="none" stroke="${strokeAccent}" stroke-width="3" opacity="${op.accent}"/>
        <circle cx="200" cy="540" r="110" fill="${strokeMain}" opacity="${op.main * 0.4}"/>
        <circle cx="980" cy="640" r="145" fill="${strokeAccent}" opacity="${op.accent * 0.4}"/>
        <circle cx="140" cy="940" r="220" fill="${strokeMain}" opacity="${op.main * 0.5}"/>
        <circle cx="240" cy="860" r="75" fill="none" stroke="${strokeAccent}" stroke-width="2.5" opacity="${op.accent}"/>
        <circle cx="920" cy="980" r="170" fill="${strokeAccent}" opacity="${op.accent * 0.5}"/>
        <circle cx="760" cy="910" r="55" fill="${strokeMain}" opacity="${op.main * 0.65}"/>
        <circle cx="520" cy="360" r="85" fill="${strokeMain}" opacity="${op.main * 0.3}"/>
        <circle cx="460" cy="760" r="65" fill="${strokeAccent}" opacity="${op.accent * 0.35}"/>
      </svg>`;
    }

    case "eco-leaf": {
      // ลายใบไม้ธรรมชาติ & กิ่งก้านอ่อนๆ
      return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="leafTile" width="160" height="160" patternUnits="userSpaceOnUse">
            <path d="M25,135 Q45,55 125,35 Q105,115 25,135 Z" fill="none" stroke="${strokeMain}" stroke-width="1.6" opacity="${op.main}"/>
            <path d="M25,135 Q75,85 125,35" fill="none" stroke="${strokeAccent}" stroke-width="1.2" opacity="${op.accent}"/>
            <path d="M55,105 L65,80 M75,85 L95,75 M68,92 L50,82" stroke="${strokeMain}" stroke-width="1" opacity="${op.main * 0.8}"/>
            <circle cx="135" cy="130" r="3" fill="${strokeAccent}" opacity="${op.accent}"/>
          </pattern>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#leafTile)"/>
        <!-- ใบไม้ใหญ่ประดับมุม -->
        <path d="M-20,1060 Q140,860 360,960 Q220,1100 -20,1060 Z" fill="${strokeAccent}" opacity="${op.accent * 0.45}"/>
        <path d="M${W + 20},140 Q${W - 160},40 ${W - 320},200 Q${W - 140},280 ${W + 20},140 Z" fill="${strokeAccent}" opacity="${op.accent * 0.4}"/>
      </svg>`;
    }

    case "diagonal-ribbon": {
      // ลายเส้นทแยงทางการ เรียบหรู
      return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="diagTile" width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <line x1="0" y1="0" x2="0" y2="56" stroke="${strokeMain}" stroke-width="2" opacity="${op.main}"/>
            <line x1="28" y1="0" x2="28" y2="56" stroke="${strokeAccent}" stroke-width="1" opacity="${op.accent * 0.65}"/>
          </pattern>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#diagTile)"/>
        <polygon points="0,0 440,0 0,340" fill="${strokeAccent}" opacity="${op.accent * 0.35}"/>
        <polygon points="${W},${H} ${W - 440},${H} ${W},${H - 340}" fill="${strokeAccent}" opacity="${op.accent * 0.35}"/>
      </svg>`;
    }

    default:
      return null;
  }
}

export type HarmoniousScheme = {
  name: string;
  headerFooterColor: string;
  accentColor: string;
  footerStyle: "match" | "accent";
  middleBgColor: string;
  middleBgMode: "solid" | "gradient";
  cardBgColor: string;
  headlineColor: string;
  bodyTextColor: string;
};

/**
 * ชุดสีเข้ากัน 18 ชุด (การันตี Contrast ชัดเจนทุกองค์ประกอบ: หัว-ท้าย, พื้นกลาง, กรอบข้อความ, ตัวอักษร)
 */
export const HARMONIOUS_SCHEMES: HarmoniousScheme[] = [
  {
    name: "ม่วง & ทองอำพัน (Signature)",
    headerFooterColor: "#3b0764",
    accentColor: "#eab308",
    footerStyle: "match",
    middleBgColor: "#4c1d95",
    middleBgMode: "gradient",
    cardBgColor: "#ffffff",
    headlineColor: "#1e1b4b",
    bodyTextColor: "#1e293b",
  },
  {
    name: "ม่วงราชการ & พื้นครีมลาเวนเดอร์ (อ่านสบายตา)",
    headerFooterColor: "#4c1d95",
    accentColor: "#f59e0b",
    footerStyle: "match",
    middleBgColor: "#f5f3ff",
    middleBgMode: "solid",
    cardBgColor: "#ffffff",
    headlineColor: "#3b0764",
    bodyTextColor: "#1e293b",
  },
  {
    name: "กรมท่าบริหาร & ทองคำแท้ (Navy Executive)",
    headerFooterColor: "#0f2557",
    accentColor: "#d4a437",
    footerStyle: "match",
    middleBgColor: "#1e3a8a",
    middleBgMode: "gradient",
    cardBgColor: "#ffffff",
    headlineColor: "#0f172a",
    bodyTextColor: "#1e293b",
  },
  {
    name: "กรมท่าคลีน & พื้นฟ้าอ่อน (Modern Official)",
    headerFooterColor: "#12306b",
    accentColor: "#eab308",
    footerStyle: "match",
    middleBgColor: "#f0f5ff",
    middleBgMode: "solid",
    cardBgColor: "#ffffff",
    headlineColor: "#0f2557",
    bodyTextColor: "#1e293b",
  },
  {
    name: "เขียวมรกต & ทองคำ (Emerald Prestige)",
    headerFooterColor: "#064e3b",
    accentColor: "#fbbf24",
    footerStyle: "match",
    middleBgColor: "#065f46",
    middleBgMode: "gradient",
    cardBgColor: "#ffffff",
    headlineColor: "#064e3b",
    bodyTextColor: "#0f172a",
  },
  {
    name: "เขียวธรรมชาติ & พื้นมินต์อ่อน (Eco Fresh)",
    headerFooterColor: "#14532d",
    accentColor: "#facc15",
    footerStyle: "match",
    middleBgColor: "#ecfdf5",
    middleBgMode: "solid",
    cardBgColor: "#ffffff",
    headlineColor: "#064e3b",
    bodyTextColor: "#1e293b",
  },
  {
    name: "แดงทับทิม & ทองราชวงศ์ (Ruby & Gold)",
    headerFooterColor: "#7f1d1d",
    accentColor: "#facc15",
    footerStyle: "match",
    middleBgColor: "#991b1b",
    middleBgMode: "gradient",
    cardBgColor: "#ffffff",
    headlineColor: "#7f1d1d",
    bodyTextColor: "#1e293b",
  },
  {
    name: "แดงไวน์หรู & พื้นครีมอุ่น (Warm Crimson)",
    headerFooterColor: "#881337",
    accentColor: "#fbbf24",
    footerStyle: "match",
    middleBgColor: "#fff1f2",
    middleBgMode: "solid",
    cardBgColor: "#ffffff",
    headlineColor: "#881337",
    bodyTextColor: "#1e293b",
  },
  {
    name: "ฟ้ามหาสมุทร & เหลืองอำพัน (Ocean Sky)",
    headerFooterColor: "#075985",
    accentColor: "#fbbf24",
    footerStyle: "match",
    middleBgColor: "#0284c7",
    middleBgMode: "gradient",
    cardBgColor: "#ffffff",
    headlineColor: "#0c4a6e",
    bodyTextColor: "#0f172a",
  },
  {
    name: "ฟ้าน้ำทะเล & พื้นฟ้าใส (Clean Aqua)",
    headerFooterColor: "#0c4a6e",
    accentColor: "#38bdf8",
    footerStyle: "match",
    middleBgColor: "#f0f9ff",
    middleBgMode: "solid",
    cardBgColor: "#ffffff",
    headlineColor: "#0c4a6e",
    bodyTextColor: "#0f172a",
  },
  {
    name: "เทาไซเบอร์ & ฟ้าสกายบลู (Dark Tech EV)",
    headerFooterColor: "#0f172a",
    accentColor: "#38bdf8",
    footerStyle: "match",
    middleBgColor: "#1e293b",
    middleBgMode: "gradient",
    cardBgColor: "#0f172a",
    headlineColor: "#38bdf8",
    bodyTextColor: "#f8fafc",
  },
  {
    name: "ดำชาร์โคล & เขียวนีออน (Cyber Neon)",
    headerFooterColor: "#111827",
    accentColor: "#10b981",
    footerStyle: "match",
    middleBgColor: "#1f2937",
    middleBgMode: "gradient",
    cardBgColor: "#0f172a",
    headlineColor: "#34d399",
    bodyTextColor: "#f1f5f9",
  },
  {
    name: "ชมพูราสเบอร์รี่ & ครีมกุหลาบ (Beauty & Spa)",
    headerFooterColor: "#831843",
    accentColor: "#f9a8d4",
    footerStyle: "match",
    middleBgColor: "#fdf2f8",
    middleBgMode: "solid",
    cardBgColor: "#ffffff",
    headlineColor: "#831843",
    bodyTextColor: "#1f2937",
  },
  {
    name: "ส้มอิฐ & ครีมวานิลลา (Warm Craft)",
    headerFooterColor: "#9a3412",
    accentColor: "#fbbf24",
    footerStyle: "match",
    middleBgColor: "#fff7ed",
    middleBgMode: "solid",
    cardBgColor: "#ffffff",
    headlineColor: "#9a3412",
    bodyTextColor: "#1c1917",
  },
  {
    name: "น้ำตาลกาแฟ & ทองครีม (Coffee Luxury)",
    headerFooterColor: "#451a03",
    accentColor: "#f59e0b",
    footerStyle: "match",
    middleBgColor: "#fefce8",
    middleBgMode: "solid",
    cardBgColor: "#ffffff",
    headlineColor: "#451a03",
    bodyTextColor: "#1c1917",
  },
  {
    name: "เขียวเป็ดน้ำ & ทองอ่อน (Teal Modern)",
    headerFooterColor: "#134e4a",
    accentColor: "#2dd4bf",
    footerStyle: "match",
    middleBgColor: "#0f766e",
    middleBgMode: "gradient",
    cardBgColor: "#ffffff",
    headlineColor: "#134e4a",
    bodyTextColor: "#0f172a",
  },
  {
    name: "น้ำเงินอินดิโก้ & ส้มสดใส (Energy Training)",
    headerFooterColor: "#312e81",
    accentColor: "#f97316",
    footerStyle: "match",
    middleBgColor: "#eef2ff",
    middleBgMode: "solid",
    cardBgColor: "#ffffff",
    headlineColor: "#312e81",
    bodyTextColor: "#1e293b",
  },
  {
    name: "ขาวมินิมอล & กรมท่าเรียบหรู (Editorial Clean)",
    headerFooterColor: "#1e293b",
    accentColor: "#2563eb",
    footerStyle: "match",
    middleBgColor: "#f8fafc",
    middleBgMode: "solid",
    cardBgColor: "#ffffff",
    headlineColor: "#0f172a",
    bodyTextColor: "#334155",
  },
];
