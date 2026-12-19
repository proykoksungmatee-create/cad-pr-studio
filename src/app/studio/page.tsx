"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toBlob } from "html-to-image";
import NewsCanvas, {
  CANVAS_H,
  CANVAS_W,
  type BodyAlign,
  type FitStatus,
  type FooterStyle,
  type LayoutBlockId,
  type NewsData,
  type StyleId,
} from "@/components/studio/NewsCanvas";
import {
  HARMONIOUS_SCHEMES,
  PATTERNS_LIST,
  type PatternId,
  type PatternOpacity,
} from "@/lib/patterns";
import { extractChips, extractDate, extractHeadline } from "@/lib/extract";
import { AGENCIES } from "@/data/agencies";
import { logEvent } from "@/lib/stats";

const SAMPLE =
  "สำนักงานตรวจบัญชีสหกรณ์บุรีรัมย์ เข้าร่วมโครงการพัฒนาศักยภาพบุคลากรและนวัตกรรม AI เพื่อสนับสนุนงานสอบบัญชี CAD IT & AI Connect (ครั้งที่ 1) ณ โรงแรมสยามแกรนด์ อำเภอเมือง จังหวัดอุดรธานี ซึ่งจัดขึ้นสำหรับบุคลากรในพื้นที่สำนักงานตรวจบัญชีสหกรณ์ที่ 3, 4 และ 5 โดยมี นายวุฒิพงศ์ เนียมหอม อธิบดีกรมตรวจบัญชีสหกรณ์ เป็นประธานในพิธีเปิดโครงการ พร้อมมุ่งเน้นการพัฒนาศักยภาพบุคลากรด้านเทคโนโลยีสารสนเทศและนวัตกรรมปัญญาประดิษฐ์ (Artificial Intelligence : AI) เพื่อประยุกต์ใช้ในการสนับสนุนกระบวนการสอบบัญชีสหกรณ์ให้มีประสิทธิภาพมากยิ่งขึ้น";

const DEFAULT_AGENCY = "สำนักงานตรวจบัญชีสหกรณ์บุรีรัมย์";
const DEFAULT_HEADLINE =
  "สำนักงานตรวจบัญชีสหกรณ์บุรีรัมย์ เข้าร่วมโครงการพัฒนาศักยภาพบุคลากรและนวัตกรรม A";
const DEFAULT_DATE = "17 ธันวาคม 2569";
const DEFAULT_CONTACT =
  "www.buriram.cad.go.th โทรศัพท์ 044-617091 E-mail : cadbr@cad.go.th";

const SAMPLE_PHOTOS = [
  "/samples/demo1.jpg",
  "/samples/demo2.jpg",
  "/samples/demo3.jpg",
  "/samples/demo4.jpg",
  "/samples/demo5.jpg",
];

const MAX_PHOTOS = 6;

const STYLES_LIST: { id: StyleId; name: string; icon: string; desc: string }[] = [
  { id: "gov-luxe", name: "Gov Luxe", icon: "🏛️", desc: "หรูหรา ทางการ แถบสีทอง" },
  { id: "clean-editorial", name: "Editorial", icon: "📰", desc: "ขาวคลีน อ่านง่ายสุดบนมือถือ" },
  { id: "vibrant-soft", name: "Vibrant Soft", icon: "🌸", desc: "ละมุน โค้งมน บริการ/ความงาม" },
  { id: "warm-polaroid", name: "Polaroid", icon: "📷", desc: "กรอบรูปโพลารอยด์ ชุมชน" },
  { id: "bold-dark-tech", name: "Dark Tech", icon: "⚡", desc: "เข้ม ไซเบอร์ ช่าง/EV/ไอที" },
];

/** แปลงไฟล์เป็น Base64 Data URL โดยคงความละเอียดต้นฉบับเต็ม 100% ไม่ย่อขนาด */
function processImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      resolve(e.target?.result as string);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function StudioPage() {
  const [agency, setAgency] = useState(DEFAULT_AGENCY);
  const [customLogo, setCustomLogo] = useState<string | undefined>(undefined);
  const [styleId, setStyleId] = useState<StyleId>("gov-luxe");
  const [contact, setContact] = useState(DEFAULT_CONTACT);
  const [body, setBody] = useState(SAMPLE);
  const [dateText, setDateText] = useState(DEFAULT_DATE);
  const [headline, setHeadline] = useState(DEFAULT_HEADLINE);
  const [chipsText, setChipsText] = useState(extractChips(SAMPLE).join(", "));
  const [photos, setPhotos] = useState<string[]>(SAMPLE_PHOTOS);

  // โซน 1: ชุดสีหัว-ท้าย (รูปที่ 1 & 2)
  const [headerFooterColor, setHeaderFooterColor] = useState<string>("#3b0764");
  const [accentColor, setAccentColor] = useState<string>("#eab308");
  const [footerStyle, setFooterStyle] = useState<FooterStyle>("match");

  // โซน 2: พื้นหลังตรงกลาง (รูปที่ 3 — ค่าเริ่มต้นเป็นพื้นเรียบไม่มีลาย)
  const [middleBgColor, setMiddleBgColor] = useState<string>("#4c1d95");
  const [middleBgMode, setMiddleBgMode] = useState<"solid" | "gradient">("solid");

  // โซน 3: ลวดลายพื้นหลังตรงกลาง (Pattern Overlay)
  const [patternId, setPatternId] = useState<PatternId>("none");
  const [patternOpacity, setPatternOpacity] = useState<PatternOpacity>("soft");

  // โซน 4: กรอบข้อความ & สีตัวอักษร
  const [cardTheme, setCardTheme] = useState<"auto" | "white" | "glass" | "dark" | "custom">("auto");
  const [cardBgColor, setCardBgColor] = useState<string>("#ffffff");
  const [customHeadlineColor, setCustomHeadlineColor] = useState<string>("");
  const [customBodyTextColor, setCustomBodyTextColor] = useState<string>("");
  const [currentPaletteName, setCurrentPaletteName] = useState<string>(
    "ม่วง & ทองอำพัน (Signature)"
  );

  const [photoPositions, setPhotoPositions] = useState<("top" | "center" | "bottom")[]>([]);
  const [layoutOrder, setLayoutOrder] = useState<LayoutBlockId[]>([
    "photos",
    "headline",
    "chips",
    "body",
  ]);
  const [showWatermark, setShowWatermark] = useState<boolean>(false);
  const [badgeText, setBadgeText] = useState<string>("");
  const [photoFrame, setPhotoFrame] = useState<"default" | "gold" | "rounded" | "shadow3d">("default");
  const [customHeadlineSize, setCustomHeadlineSize] = useState<number>(0);
  const [bodyAlign, setBodyAlign] = useState<BodyAlign>("left");

  const [fitStatus, setFitStatus] = useState<FitStatus>("ok");
  const [busy, setBusy] = useState(false);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [feedbackComment, setFeedbackComment] = useState<string>("");
  const [feedbackSent, setFeedbackSent] = useState<boolean>(false);
  const [feedbackSending, setFeedbackSending] = useState<boolean>(false);

  const handleSendFeedback = () => {
    if (feedbackSent) return;
    setFeedbackSending(true);
    logEvent({
      event: "feedback",
      agency_name: agency,
      rating,
      comment: feedbackComment.trim(),
    });
    setTimeout(() => {
      setFeedbackSending(false);
      setFeedbackSent(true);
    }, 400);
  };

  const moveLayoutBlock = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= layoutOrder.length) return;
    const newOrder = [...layoutOrder];
    const temp = newOrder[index];
    newOrder[index] = newOrder[targetIndex];
    newOrder[targetIndex] = temp;
    setLayoutOrder(newOrder);
  };

  /** สุ่มชุดสีเข้ากัน 4 โซน: หัว-ท้าย, พื้นกลาง, กรอบข้อความ, สีตัวอักษร (คอนทราสต์เด่นชัด 100%) */
  const shuffleHarmoniousPalette = () => {
    const pool = HARMONIOUS_SCHEMES.filter((p) => p.name !== currentPaletteName);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || HARMONIOUS_SCHEMES[0];

    setCurrentPaletteName(chosen.name);
    setHeaderFooterColor(chosen.headerFooterColor);
    setAccentColor(chosen.accentColor);
    setFooterStyle(chosen.footerStyle);
    setMiddleBgColor(chosen.middleBgColor);
    setMiddleBgMode(chosen.middleBgMode);
    setCardTheme("custom");
    setCardBgColor(chosen.cardBgColor);
    setCustomHeadlineColor(chosen.headlineColor);
    setCustomBodyTextColor(chosen.bodyTextColor);
  };

  /** สลับสีชุดหัว-ท้าย กับ พื้นหลังตรงกลาง (Swap) */
  const swapHeaderMiddleColors = () => {
    const prevHf = headerFooterColor;
    setHeaderFooterColor(middleBgColor);
    setMiddleBgColor(prevHf);
    setCurrentPaletteName("");
  };

  /** รีเซ็ตกลับค่าเริ่มต้นมาตรฐาน */
  const resetToDsdDefault = () => {
    setHeaderFooterColor("#3b0764");
    setAccentColor("#eab308");
    setFooterStyle("match");
    setMiddleBgColor("#4c1d95");
    setMiddleBgMode("solid");
    setPatternId("none");
    setPatternOpacity("soft");
    setCardTheme("auto");
    setCardBgColor("#ffffff");
    setCustomHeadlineColor("");
    setCustomBodyTextColor("");
    setCurrentPaletteName("ม่วง & ทองอำพัน (Signature)");
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [autoScale, setAutoScale] = useState(0.5);
  const [userZoom, setUserZoom] = useState<number | null>(null);
  const pageViewLoggedRef = useRef(false);

  useEffect(() => {
    if (pageViewLoggedRef.current) return;
    if (typeof window !== "undefined") {
      const todayKey = "dsd_view_" + new Date().toISOString().slice(0, 10);
      try {
        if (!sessionStorage.getItem(todayKey)) {
          sessionStorage.setItem(todayKey, "1");
          pageViewLoggedRef.current = true;
          logEvent({ event: "page_view" });
        }
      } catch {
        if (!pageViewLoggedRef.current) {
          pageViewLoggedRef.current = true;
          logEvent({ event: "page_view" });
        }
      }
    }
  }, []);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const availW = Math.max(160, el.clientWidth - 28);
      const isLg = typeof window !== "undefined" && window.innerWidth >= 1024;
      const topOffset = rect.top > 0 ? rect.top : 20;
      // พื้นที่ความสูงที่เหลือจริงในหน้าจอ ลบส่วนหัวกล่อง มาร์จิน และทูลบาร์
      const availH = isLg
        ? Math.max(200, window.innerHeight - topOffset - 78)
        : window.innerHeight - 100;

      const sW = availW / CANVAS_W;
      const sH = availH / CANVAS_H;
      // ปรับขนาดให้ภาพทั้งใบ (ความกว้างและความสูง) ปรากฏครบ 100% ไม่หลุดขอบล่าง
      const fitScale = isLg ? Math.min(sW, sH) : Math.min(1, sW);
      const finalFit = Math.max(0.25, Math.min(1, fitScale));
      setAutoScale(finalFit);
      if (userZoom === null) {
        setScale(finalFit);
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    window.addEventListener("resize", updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [userZoom]);

  const handleZoomIn = () => {
    const next = Math.min(1.2, (scale || autoScale) + 0.05);
    setUserZoom(next);
    setScale(next);
  };
  const handleZoomOut = () => {
    const next = Math.max(0.2, (scale || autoScale) - 0.05);
    setUserZoom(next);
    setScale(next);
  };
  const handleResetFit = () => {
    setUserZoom(null);
    setScale(autoScale);
  };

  const chips = chipsText.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 3);
  const data: NewsData = {
    agency,
    dateText,
    headline,
    body,
    chips,
    contact,
    photos,
    photoPositions,
    layoutOrder,
    styleId,
    customLogo,
    headerFooterColor,
    accentColor,
    footerStyle,
    middleBgColor,
    middleBgMode,
    patternId,
    patternOpacity,
    cardTheme,
    cardBgColor,
    customHeadlineColor: customHeadlineColor || undefined,
    customBodyTextColor: customBodyTextColor || undefined,
    showWatermark,
    badgeText: badgeText || undefined,
    photoFrame,
    customHeadlineSize: customHeadlineSize || undefined,
    bodyAlign,
  };

  const autoFill = () => {
    setDateText(extractDate(body));
    setHeadline(extractHeadline(body));
    setChipsText(extractChips(body).join(", "));
  };

  const handleFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      alert(`อัปโหลดรูปได้สูงสุด ${MAX_PHOTOS} รูป (กรุณาลบรูปเดิมออกก่อน)`);
      return;
    }

    const fileList = Array.from(files);
    const validFiles = fileList.filter((f) => {
      const isImgType = f.type.startsWith("image/");
      const isImgExt = /\.(jpe?g|png|webp|gif|bmp|heic|jfif)$/i.test(f.name);
      return isImgType || isImgExt;
    });

    if (validFiles.length === 0) {
      alert("กรุณาเลือกไฟล์รูปภาพที่ถูกต้อง เช่น JPG, PNG, WebP");
      return;
    }

    setLoadingPhotos(true);
    try {
      const toProcess = validFiles.slice(0, room);
      const dataUrls = await Promise.all(toProcess.map(processImageFile));
      setPhotos((prev) => [...prev, ...dataUrls]);
    } catch (err) {
      console.error(err);
      setError("ไม่สามารถอ่านรูปภาพบางรูปได้");
    } finally {
      setLoadingPhotos(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removePhoto = (i: number) => {
    setPhotos((p) => p.filter((_, k) => k !== i));
    setPhotoPositions((p) => p.filter((_, k) => k !== i));
  };

  const movePhoto = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= photos.length) return;
    setPhotos((p) => {
      const c = [...p];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
    setPhotoPositions((p) => {
      const c = [...p];
      const tempI = c[i] || "center";
      const tempJ = c[j] || "center";
      c[i] = tempJ;
      c[j] = tempI;
      return c;
    });
  };

  const togglePhotoPosition = (i: number, pos: "top" | "center" | "bottom") => {
    setPhotoPositions((prev) => {
      const copy = [...prev];
      copy[i] = pos;
      return copy;
    });
  };

  const exportPng = useCallback(async () => {
    const node = canvasRef.current;
    if (!node) return;
    setBusy(true);
    setError("");

    const swapped: { img: HTMLImageElement; origSrc: string }[] = [];
    const photoOverlays: {
      canvas: HTMLCanvasElement;
      x: number;
      y: number;
      w: number;
      h: number;
      radius: number;
      rotationRad: number;
    }[] = [];

    try {
      await document.fonts.ready;

      const nodeRect = node.getBoundingClientRect();
      const scaleX = nodeRect.width > 0 ? CANVAS_W / nodeRect.width : 1;
      const scaleY = nodeRect.height > 0 ? CANVAS_H / nodeRect.height : 1;

      // แปลงรูป <img> ทั้งหมดเป็น inline data URL และเก็บ crop canvas สำหรับวาดทับแบบ Synchronous ลงบน 2D Canvas
      // ป้องกันบั๊ก Safari/WebKit/html-to-image ที่วาดรูปใน SVG <foreignObject> ไม่ครบในบางเฟรม
      const imgs = Array.from(node.querySelectorAll("img"));
      await Promise.all(
        imgs.map(async (img) => {
          const origSrc = img.getAttribute("src") || "";
          if (!origSrc) return;
          try {
            if (!img.complete || img.naturalWidth === 0) {
              await new Promise<void>((resolve, reject) => {
                img.addEventListener("load", () => resolve(), { once: true });
                img.addEventListener("error", () => reject(new Error("img load error")), { once: true });
              });
            }
            const nw = img.naturalWidth;
            const nh = img.naturalHeight;
            if (!nw || !nh) return;

            const style = window.getComputedStyle(img);
            const isCover = style.objectFit === "cover";
            const isPhoto = img.getAttribute("data-export-photo") === "true";

            const borderL = parseFloat(style.borderLeftWidth) || 0;
            const borderR = parseFloat(style.borderRightWidth) || 0;
            const borderT = parseFloat(style.borderTopWidth) || 0;
            const borderB = parseFloat(style.borderBottomWidth) || 0;
            const rawRadius = parseFloat(style.borderTopLeftRadius) || 0;

            const targetW = Math.max(
              1,
              Math.round((img.offsetWidth || parseFloat(style.width) || nw) - borderL - borderR)
            );
            const targetH = Math.max(
              1,
              Math.round((img.offsetHeight || parseFloat(style.height) || nh) - borderT - borderB)
            );

            const c = document.createElement("canvas");
            const ctx = c.getContext("2d");
            if (!ctx) return;

            if (isCover) {
              // คงความละเอียดพิกเซลต้นฉบับของบริเวณที่ crop ไว้เต็ม 100% (ไม่ย่อขนาดก่อนวาด)
              const imgRatio = nw / nh;
              const boxRatio = targetW / targetH;
              let sx = 0;
              let sy = 0;
              let sw = nw;
              let sh = nh;
              if (imgRatio > boxRatio) {
                sw = nh * boxRatio;
                sx = (nw - sw) / 2;
              } else {
                sh = nw / boxRatio;
                const pos = style.objectPosition || "";
                if (pos.includes("top") || pos.includes("0%")) {
                  sy = 0;
                } else if (pos.includes("bottom") || pos.includes("100%")) {
                  sy = nh - sh;
                } else {
                  sy = (nh - sh) / 2;
                }
              }
              c.width = Math.max(1, Math.round(sw));
              c.height = Math.max(1, Math.round(sh));
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = "high";
              ctx.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
            } else {
              // คงความละเอียดต้นฉบับเต็ม 100% สำหรับโลโก้และภาพประกอบอื่นๆ
              c.width = nw;
              c.height = nh;
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = "high";
              ctx.drawImage(img, 0, 0, nw, nh);
            }

            if (isPhoto) {
              // คำนวณตำแหน่งจริงเทียบกับ node (1080×1350) โดยไม่สน scale ของพรีวิว
              const rect = img.getBoundingClientRect();
              const centerX = (rect.left - nodeRect.left + rect.width / 2) * scaleX;
              const centerY = (rect.top - nodeRect.top + rect.height / 2) * scaleY;

              // อ่านมุมหมุนจาก parent (กรณี Polaroid)
              let rotationRad = 0;
              const parentTransform = img.parentElement
                ? window.getComputedStyle(img.parentElement).transform
                : "none";
              if (parentTransform && parentTransform !== "none") {
                const m = new DOMMatrixReadOnly(parentTransform);
                rotationRad = Math.atan2(m.b, m.a);
              }

              photoOverlays.push({
                canvas: c,
                x: centerX - targetW / 2,
                y: centerY - targetH / 2,
                w: targetW,
                h: targetH,
                radius: Math.max(0, rawRadius - Math.max(borderL, borderT)),
                rotationRad,
              });
            }

            // ใช้ PNG (lossless) เสมอ เพื่อไม่บีบอัดหรือลดคุณภาพภาพ
            const dataUrl = c.toDataURL("image/png");
            swapped.push({ img, origSrc });
            img.src = dataUrl;
            await img.decode().catch(() => {});
          } catch (imgErr) {
            console.warn("Could not inline image for export:", origSrc, imgErr);
          }
        })
      );

      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await new Promise((r) => setTimeout(r, 150));

      const baseOpts = {
        width: CANVAS_W,
        height: CANVAS_H,
        pixelRatio: 1,
        cacheBust: false,
        style: { transform: "none", transformOrigin: "top left" },
      };

      let baseBlob: Blob | null = null;
      try {
        baseBlob = await toBlob(node, baseOpts);
      } catch (fontErr) {
        console.warn("toBlob with fonts failed, retrying with skipFonts:", fontErr);
        baseBlob = await toBlob(node, { ...baseOpts, skipFonts: true });
      }

      if (!baseBlob) {
        throw new Error("สร้างไฟล์ภาพไม่สำเร็จ (blob ว่าง)");
      }

      // วาดรูปภาพกิจกรรมทับลงบน Canvas จริงแบบ Synchronous เพื่อการันตีว่ามาครบทุกรูป 100%
      const finalCanvas = document.createElement("canvas");
      finalCanvas.width = CANVAS_W;
      finalCanvas.height = CANVAS_H;
      const fctx = finalCanvas.getContext("2d");
      if (!fctx) {
        throw new Error("ไม่สามารถสร้าง 2D Canvas ได้");
      }
      fctx.imageSmoothingEnabled = true;
      fctx.imageSmoothingQuality = "high";

      const baseUrl = URL.createObjectURL(baseBlob);
      try {
        const baseImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = reject;
          im.src = baseUrl;
        });
        fctx.drawImage(baseImg, 0, 0, CANVAS_W, CANVAS_H);
      } finally {
        URL.revokeObjectURL(baseUrl);
      }

      for (const p of photoOverlays) {
        fctx.save();
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        fctx.translate(cx, cy);
        if (p.rotationRad !== 0) {
          fctx.rotate(p.rotationRad);
        }
        const hw = p.w / 2;
        const hh = p.h / 2;
        fctx.beginPath();
        if (typeof fctx.roundRect === "function") {
          fctx.roundRect(-hw, -hh, p.w, p.h, p.radius);
        } else {
          fctx.rect(-hw, -hh, p.w, p.h);
        }
        fctx.clip();
        fctx.drawImage(p.canvas, -hw, -hh, p.w, p.h);
        fctx.restore();
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        finalCanvas.toBlob(resolve, "image/png")
      );
      if (!blob) {
        throw new Error("สร้างไฟล์ภาพไม่สำเร็จ (final blob ว่าง)");
      }

      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = `news-${new Date().toISOString().slice(0, 10)}.png`;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 10000);

      // บันทึกสถิติไปยัง Google Sheet
      logEvent({
        event: "export_png",
        agency_id: agency,
        agency_name: agency,
        style_id: styleId,
        background_id: `pattern-${patternId}`,
        photo_count: photos.length,
        text_length: body.length,
      });
    } catch (e) {
      console.error(e);
      setError("สร้างภาพไม่สำเร็จ ลองลดจำนวน/ขนาดรูปแล้วกดอีกครั้ง");
      logEvent({ event: "error", error_code: "EXPORT_CANVAS_LIMIT" });
    } finally {
      for (const { img, origSrc } of swapped) {
        img.src = origSrc;
      }
      setBusy(false);
    }
  }, [agency, styleId, patternId, photos.length, body.length]);

  const clearPhotos = () => setPhotos([]);

  const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
  const label = "mb-1 block text-sm font-semibold text-slate-700";

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between py-2 sm:py-4">
      <div>
        <main className="mx-auto grid max-w-7xl gap-6 p-4 lg:grid-cols-[480px_1fr] lg:items-start">
          <section className="space-y-4 rounded-2xl bg-white p-5 shadow custom-scrollbar lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h1 className="text-xl font-bold text-slate-800">CAD PR Studio</h1>
            <p className="text-xs text-slate-500">สร้างภาพข่าวประชาสัมพันธ์ 4:5 พร้อมโพสต์</p>
          </div>
          <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-800">
            V.1 online
          </span>
        </div>

        {/* หน่วยงาน (กรอกเองได้อิสระ) */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-sm font-semibold text-slate-700">หน่วยงาน</label>
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="text-blue-600 hover:underline"
              >
                {customLogo ? "เปลี่ยนโลโก้ใหม่" : "เปลี่ยนตราโลโก้"}
              </button>
              {customLogo && (
                <button
                  type="button"
                  onClick={() => setCustomLogo(undefined)}
                  className="text-red-500 hover:underline"
                >
                  ใช้โลโก้กรมฯ
                </button>
              )}
            </div>
          </div>
          <input
            list="agency-list"
            className={field}
            placeholder="พิมพ์ชื่อหน่วยงานของคุณ..."
            value={agency}
            onChange={(e) => setAgency(e.target.value)}
          />
          <datalist id="agency-list">
            {AGENCIES.map((a) => (
              <option key={a.id} value={a.name} />
            ))}
          </datalist>

          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                const url = await processImageFile(f);
                setCustomLogo(url);
              }
              e.target.value = "";
            }}
          />
        </div>

        {/* เนื้อหาข่าว */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label className={label}>เนื้อหาข่าว</label>

            {/* แถบจัดตำแหน่งข้อความ (ซ้าย / กึ่งกลาง / ขวา / กระจาย) */}
            <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setBodyAlign("left")}
                className={`rounded px-2 py-0.5 transition-colors flex items-center gap-1 ${
                  bodyAlign === "left"
                    ? "bg-white text-blue-700 font-bold shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="จัดชิดซ้าย (Left)"
              >
                <span>⬅️</span> ซ้าย
              </button>
              <button
                type="button"
                onClick={() => setBodyAlign("center")}
                className={`rounded px-2 py-0.5 transition-colors flex items-center gap-1 ${
                  bodyAlign === "center"
                    ? "bg-white text-blue-700 font-bold shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="จัดกึ่งกลาง (Center)"
              >
                <span>↔️</span> กึ่งกลาง
              </button>
              <button
                type="button"
                onClick={() => setBodyAlign("right")}
                className={`rounded px-2 py-0.5 transition-colors flex items-center gap-1 ${
                  bodyAlign === "right"
                    ? "bg-white text-blue-700 font-bold shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="จัดชิดขวา (Right)"
              >
                <span>➡️</span> ขวา
              </button>
              <button
                type="button"
                onClick={() => setBodyAlign("justify")}
                className={`rounded px-2 py-0.5 transition-colors flex items-center gap-1 ${
                  bodyAlign === "justify"
                    ? "bg-white text-blue-700 font-bold shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="กระจายข้อความชิดขอบทั้งสองด้าน (Justify)"
              >
                <span>📄</span> กระจายข้อความ
              </button>
            </div>
          </div>

          <textarea
            className={field}
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>{body.length} ตัวอักษร</span>
            <button
              type="button"
              onClick={autoFill}
              className="rounded bg-slate-100 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-200"
            >
              สกัดพาดหัว/วันที่/ป้ายอัตโนมัติ
            </button>
          </div>
        </div>

        {/* พาดหัว */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className={label}>พาดหัว</label>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-400">ขนาดฟอนต์:</span>
              <span
                className={`px-2 py-0.5 rounded font-bold ${
                  customHeadlineSize > 0
                    ? "bg-amber-100 text-amber-800"
                    : "bg-blue-100 text-blue-800"
                }`}
              >
                {customHeadlineSize > 0 ? `${customHeadlineSize} px (กำหนดเอง)` : "อัตโนมัติ"}
              </span>
              {customHeadlineSize > 0 && (
                <button
                  type="button"
                  onClick={() => setCustomHeadlineSize(0)}
                  className="text-blue-600 hover:underline ml-1"
                  title="รีเซ็ตกลับไปคำนวณอัตโนมัติ"
                >
                  ↺ ออโต้
                </button>
              )}
            </div>
          </div>

          <textarea
            className={`${field} resize-y min-h-[58px]`}
            rows={2}
            placeholder="พิมพ์พาดหัวข่าว (กด Enter เพื่อขึ้นบรรทัดใหม่ได้)..."
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
          />

          {/* แถบปรับขนาดฟอนต์พาดหัว */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-medium flex items-center gap-1">
                <span>🔤</span> ปรับขนาดฟอนต์พาดหัว:
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCustomHeadlineSize((prev) => Math.max(20, (prev || 40) - 2))}
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  title="ลดขนาดตัวอักษร 2px"
                >
                  A- (ลด)
                </button>
                <button
                  type="button"
                  onClick={() => setCustomHeadlineSize((prev) => Math.min(72, (prev || 40) + 2))}
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  title="เพิ่มขนาดตัวอักษร 2px"
                >
                  A+ (เพิ่ม)
                </button>
              </div>
            </div>

            {/* สไลเดอร์ปรับขนาดละเอียด 20px - 72px */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400">20px</span>
              <input
                type="range"
                min="20"
                max="72"
                step="1"
                value={customHeadlineSize || 40}
                onChange={(e) => setCustomHeadlineSize(Number(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-blue-600"
              />
              <span className="text-[11px] text-slate-400">72px</span>
            </div>

            {/* ปุ่มลัดเลือกขนาดสำเร็จรูป */}
            <div className="flex flex-wrap gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setCustomHeadlineSize(0)}
                className={`rounded-lg px-2 py-1 transition-all ${
                  customHeadlineSize === 0
                    ? "bg-blue-600 text-white font-bold shadow-xs"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                ⚡ อัตโนมัติ (Auto)
              </button>
              {[
                { label: "เล็ก (28)", size: 28 },
                { label: "กลาง (36)", size: 36 },
                { label: "ใหญ่ (44)", size: 44 },
                { label: "ใหญ่พิเศษ (54)", size: 54 },
              ].map((preset) => (
                <button
                  key={preset.size}
                  type="button"
                  onClick={() => setCustomHeadlineSize(preset.size)}
                  className={`rounded-lg px-2 py-1 transition-all ${
                    customHeadlineSize === preset.size
                      ? "bg-blue-600 text-white font-bold shadow-xs"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>วันที่</label>
            <input className={field} value={dateText} onChange={(e) => setDateText(e.target.value)} />
          </div>
          <div>
            <label className={label}>ข้อความท้ายภาพ</label>
            <input
              className={field}
              placeholder="เช่น เพจ/เบอร์โทร"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className={label}>ป้ายไฮไลต์ (คั่นด้วย , สูงสุด 3)</label>
          <input className={field} value={chipsText} onChange={(e) => setChipsText(e.target.value)} />
        </div>

        {/* รูปภาพกิจกรรม */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-sm font-semibold text-slate-700">
              รูปภาพกิจกรรม ({photos.length}/{MAX_PHOTOS})
            </label>
            <div className="flex gap-2 text-xs">
              {photos.length > 0 && (
                <button type="button" onClick={clearPhotos} className="text-red-500 hover:underline">
                  ล้างรูป
                </button>
              )}
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.jpg,.jpeg,.png,.webp,.bmp,.gif,.heic,.jfif"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />

          {photos.length < MAX_PHOTOS ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-3.5 text-center transition-colors ${
                isDragging
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-slate-300 bg-slate-50 text-slate-600 hover:border-blue-400 hover:bg-slate-100"
              }`}
            >
              <span className="text-2xl">📸</span>
              <p className="mt-1 text-sm font-medium">
                {loadingPhotos ? "กำลังประมวลผลรูปภาพ..." : "คลิกเลือกรูปภาพ หรือลากรูปมาวางที่นี่"}
              </p>
              <p className="text-xs text-slate-400">
                (อัปโหลดได้ 1–6 รูป • เพิ่มได้อีก {MAX_PHOTOS - photos.length} รูป)
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-center text-xs text-slate-500">
              ครบ {MAX_PHOTOS} รูปแล้ว (กดปุ่ม &quot;ลบ&quot; ที่รูปด้านล่างเพื่อเปลี่ยนรูป)
            </div>
          )}

          {photos.length > 0 && (
            <div className="mt-2 grid grid-cols-3 gap-2">
              {photos.map((p, i) => (
                <div
                  key={i}
                  className="group relative rounded-lg border border-slate-200 bg-white p-1 text-center shadow-xs"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p}
                    alt=""
                    style={{ objectPosition: photoPositions[i] || "center" }}
                    className="h-16 w-full rounded object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-black/60 px-1.5 text-[10px] text-white">
                    {i + 1}
                  </span>
                  <div className="mt-1 flex justify-center gap-1 text-xs">
                    <button
                      type="button"
                      onClick={() => movePhoto(i, -1)}
                      disabled={i === 0}
                      className="px-1 text-slate-600 hover:text-black disabled:opacity-20"
                      title="เลื่อนไปซ้าย"
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      className="px-1 font-semibold text-red-600 hover:underline"
                    >
                      ลบ
                    </button>
                    <button
                      type="button"
                      onClick={() => movePhoto(i, 1)}
                      disabled={i === photos.length - 1}
                      className="px-1 text-slate-600 hover:text-black disabled:opacity-20"
                      title="เลื่อนไปขวา"
                    >
                      ▶
                    </button>
                  </div>

                  {/* โฟกัสใบหน้า / มุมมองรูปภาพ */}
                  <div className="mt-1 flex items-center justify-center gap-0.5 text-[9px] bg-slate-50 border border-slate-100 rounded py-0.5">
                    <button
                      type="button"
                      onClick={() => togglePhotoPosition(i, "top")}
                      className={`px-1 py-0.5 rounded transition-colors ${
                        photoPositions[i] === "top"
                          ? "bg-blue-600 text-white font-bold"
                          : "text-slate-600 hover:bg-slate-200"
                      }`}
                      title="เน้นส่วนบน (เห็นใบหน้า/ศีรษะชัดเจน ไม่ถูกตัด)"
                    >
                      บน/หน้า
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePhotoPosition(i, "center")}
                      className={`px-1 py-0.5 rounded transition-colors ${
                        !photoPositions[i] || photoPositions[i] === "center"
                          ? "bg-blue-600 text-white font-bold"
                          : "text-slate-600 hover:bg-slate-200"
                      }`}
                      title="กึ่งกลางรูปภาพ"
                    >
                      กลาง
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePhotoPosition(i, "bottom")}
                      className={`px-1 py-0.5 rounded transition-colors ${
                        photoPositions[i] === "bottom"
                          ? "bg-blue-600 text-white font-bold"
                          : "text-slate-600 hover:bg-slate-200"
                      }`}
                      title="เน้นส่วนล่าง"
                    >
                      ล่าง
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* สไตล์กราฟิก (กรอบรูป/กรอบข้อความ) */}
        <div>
          <label className={label}>สไตล์กราฟิก (กรอบรูป/กรอบข้อความ)</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {STYLES_LIST.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStyleId(s.id)}
                className={`rounded-xl border p-2 text-left transition-all ${
                  styleId === s.id
                    ? "border-blue-600 bg-blue-50 font-bold text-blue-900 ring-2 ring-blue-500/30"
                    : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                }`}
              >
                <div className="text-xs">
                  {s.icon} {s.name}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{s.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* 🎲 สุ่มชุดสีเข้ากัน (ย้ายมาอยู่ใต้สไตล์กราฟิก — สุ่มครบ 4 โซน: หัว-ท้าย, กลาง, กรอบข้อความ, ตัวอักษร) */}
        <div className="rounded-xl bg-gradient-to-r from-purple-50 via-indigo-50 to-blue-50 border border-purple-200/90 p-3.5 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                <span>🎲</span> สุ่มชุดสีเข้ากัน (Magic Color Match)
              </span>
              <p className="text-[10px] text-purple-700 mt-0.5">
                สุ่มสีหัว–ท้าย + พื้นกลาง + กรอบข้อความ + อักษร ให้เข้ากันและอ่านเด่นชัด
              </p>
            </div>
            <button
              type="button"
              onClick={shuffleHarmoniousPalette}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-700 hover:to-indigo-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:shadow transition-all transform active:scale-95 cursor-pointer shrink-0"
            >
              <span>🎲</span>
              <span>สุ่มชุดสีใหม่</span>
            </button>
          </div>

          {/* แสดงชุดสีปัจจุบัน 4 จุดสี + ปุ่มสลับสี / รีเซ็ตมาตรฐานกรมฯ */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-purple-200/70 text-[11px] text-purple-900">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="flex items-center -space-x-1 shrink-0" title="หัว-ท้าย / พื้นกลาง / กรอบข้อความ / อักษร">
                <span
                  className="w-4 h-4 rounded-full border-2 border-white shadow-xs"
                  style={{ backgroundColor: headerFooterColor }}
                  title="สีชุดหัว–ท้าย"
                />
                <span
                  className="w-4 h-4 rounded-full border-2 border-white shadow-xs"
                  style={{ backgroundColor: middleBgColor }}
                  title="สีพื้นหลังตรงกลาง"
                />
                <span
                  className="w-4 h-4 rounded-full border-2 border-white shadow-xs"
                  style={{ backgroundColor: cardTheme === "dark" ? "#0f172a" : cardBgColor || "#ffffff" }}
                  title="สีกรอบข้อความ"
                />
                <span
                  className="w-4 h-4 rounded-full border-2 border-white shadow-xs"
                  style={{ backgroundColor: customHeadlineColor || "#0f172a" }}
                  title="สีตัวอักษร"
                />
              </div>
              <span className="font-semibold truncate">
                {currentPaletteName || "ชุดสีที่ปรับแต่งเอง"}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={swapHeaderMiddleColors}
                className="rounded-md border border-purple-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-purple-800 hover:bg-purple-100 transition"
                title="สลับสีระหว่างหัว–ท้าย กับ พื้นหลังตรงกลาง"
              >
                ⇄ สลับหัว/กลาง
              </button>
              <button
                type="button"
                onClick={resetToDsdDefault}
                className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100 transition"
                title="คืนค่าสีมาตรฐาน"
              >
                ↺ มาตรฐานกรมฯ
              </button>
            </div>
          </div>
        </div>

        {/* 🎨 ปรับแต่งสีและลวดลายแยกอิสระ 4 โซน */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
          {/* โซน 1: สีชุดหัว–ท้าย (รูปที่ 1 & 2) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <span>🎯</span> 1. ชุดสีหัว–ท้าย (แถบบนและล่าง)
              </label>
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setFooterStyle("match")}
                  className={`rounded px-1.5 py-0.5 transition ${
                    footerStyle === "match"
                      ? "bg-blue-600 text-white font-bold"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                  title="แถบท้ายใช้สีเดียวกับแถบหัว"
                >
                  ท้ายสีเดียวกับหัว
                </button>
                <button
                  type="button"
                  onClick={() => setFooterStyle("accent")}
                  className={`rounded px-1.5 py-0.5 transition ${
                    footerStyle === "accent"
                      ? "bg-blue-600 text-white font-bold"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                  title="แถบท้ายใช้สีแถบเน้น (เช่น สีทอง)"
                >
                  ท้ายสีแถบเน้น
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 items-center">
              {[
                { name: "ม่วงเข้ม", color: "#733980" },
                { name: "เหลืองทอง", color: "#edc925" },
                { name: "กรมท่า", color: "#0f2557" },
                { name: "น้ำเงิน", color: "#1e3a8a" },
                { name: "เขียว", color: "#064e3b" },
                { name: "แดง", color: "#881337" },
                { name: "ฟ้า", color: "#075985" },
                { name: "เทาเข้ม", color: "#0f172a" },
                { name: "น้ำตาล", color: "#451a03" },
                { name: "ขาว", color: "#ffffff" },
              ].map((sw) => (
                <button
                  key={sw.color}
                  type="button"
                  onClick={() => {
                    setHeaderFooterColor(sw.color);
                    setCurrentPaletteName("");
                  }}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border transition-all ${
                    headerFooterColor.toLowerCase() === sw.color.toLowerCase()
                      ? "border-blue-600 ring-2 ring-blue-400 bg-white font-bold"
                      : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                  }`}
                  title={`สีหัว–ท้าย: ${sw.name}`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                    style={{ backgroundColor: sw.color }}
                  />
                  <span>{sw.name}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs">
              <div className="flex items-center gap-1.5">
                <label className="text-slate-600 font-medium">สีหัว–ท้ายอิสระ:</label>
                <input
                  type="color"
                  value={headerFooterColor}
                  onChange={(e) => {
                    setHeaderFooterColor(e.target.value);
                    setCurrentPaletteName("");
                  }}
                  className="h-7 w-8 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                  title="จิ้มเลือกสีหัว–ท้ายใดก็ได้"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <label className="text-slate-600 font-medium">⭐ สีเส้นเน้น/ป้าย:</label>
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => {
                    setAccentColor(e.target.value);
                    setCurrentPaletteName("");
                  }}
                  className="h-7 w-8 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                  title="จิ้มเลือกสีเส้นคั่นและป้ายไฮไลต์"
                />
              </div>
            </div>
          </div>

          {/* โซน 2: พื้นหลังตรงกลาง (รูปที่ 3 — พื้นเรียบ/ไล่เฉด ไม่มีลายบังตา) */}
          <div className="space-y-2 border-t border-slate-200 pt-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <span>🖼️</span> 2. พื้นหลังตรงกลาง (แยกอิสระ)
              </label>
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setMiddleBgMode("solid")}
                  className={`rounded px-2 py-0.5 transition ${
                    middleBgMode === "solid"
                      ? "bg-blue-600 text-white font-bold"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  สีเรียบ
                </button>
                <button
                  type="button"
                  onClick={() => setMiddleBgMode("gradient")}
                  className={`rounded px-2 py-0.5 transition ${
                    middleBgMode === "gradient"
                      ? "bg-blue-600 text-white font-bold"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  ไล่เฉดนุ่ม
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 items-center">
              {[
                { name: "ม่วงเข้ม", color: "#733980" },
                { name: "เหลืองทอง", color: "#edc925" },
                { name: "ม่วงอ่อน", color: "#f5f3ff" },
                { name: "กรมท่า", color: "#1e3a8a" },
                { name: "ฟ้าอ่อน", color: "#f0f9ff" },
                { name: "เขียว", color: "#065f46" },
                { name: "มินต์อ่อน", color: "#ecfdf5" },
                { name: "แดง", color: "#991b1b" },
                { name: "ครีมอุ่น", color: "#fefce8" },
                { name: "เทาเข้ม", color: "#1e293b" },
                { name: "ขาวคลีน", color: "#f8fafc" },
              ].map((sw) => (
                <button
                  key={sw.color}
                  type="button"
                  onClick={() => {
                    setMiddleBgColor(sw.color);
                    setCurrentPaletteName("");
                  }}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border transition-all ${
                    middleBgColor.toLowerCase() === sw.color.toLowerCase()
                      ? "border-blue-600 ring-2 ring-blue-400 bg-white font-bold"
                      : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                  }`}
                  title={`สีพื้นหลังตรงกลาง: ${sw.name}`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                    style={{ backgroundColor: sw.color }}
                  />
                  <span>{sw.name}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-0.5 text-xs">
              <label className="text-slate-600 font-medium">สีพื้นกลางอิสระ:</label>
              <input
                type="color"
                value={middleBgColor}
                onChange={(e) => {
                  setMiddleBgColor(e.target.value);
                  setCurrentPaletteName("");
                }}
                className="h-7 w-8 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                title="จิ้มเลือกสีพื้นหลังตรงกลางใดก็ได้"
              />
              <span className="text-[11px] text-slate-400">
                ({middleBgMode === "solid" ? "พื้นสีเรียบ" : "ไล่เฉดนุ่มนวล"})
              </span>
            </div>
          </div>

          {/* โซน 3: ลวดลายพื้นหลังตรงกลาง (Pattern Overlay) */}
          <div className="space-y-2 border-t border-slate-200 pt-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <span>✨</span> 3. ลวดลายพื้นหลัง (ใส่เสริมได้กับทุกสี)
              </label>
              {patternId !== "none" && (
                <button
                  type="button"
                  onClick={() => setPatternId("none")}
                  className="text-[11px] text-blue-600 hover:underline"
                >
                  เอาลายออก
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
              {PATTERNS_LIST.map((pat) => (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() => setPatternId(pat.id)}
                  className={`rounded-lg border p-2 text-left transition-all ${
                    patternId === pat.id
                      ? "border-blue-600 bg-blue-50 font-bold text-blue-900 ring-1 ring-blue-500/40"
                      : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                  }`}
                  title={pat.desc}
                >
                  <div className="text-[11px] truncate">
                    {pat.icon} {pat.name}
                  </div>
                </button>
              ))}
            </div>

            {patternId !== "none" && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-[11px]">
                <span className="text-slate-600 font-medium">ความเข้มลวดลาย:</span>
                <div className="flex items-center gap-1">
                  {[
                    { id: "soft" as PatternOpacity, label: "จางมาก (แนะนำ)" },
                    { id: "medium" as PatternOpacity, label: "ปานกลาง" },
                    { id: "strong" as PatternOpacity, label: "ชัดเจน" },
                  ].map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setPatternOpacity(lvl.id)}
                      className={`rounded px-2 py-0.5 transition ${
                        patternOpacity === lvl.id
                          ? "bg-blue-600 text-white font-bold"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* โซน 4: กรอบข้อความ & สีตัวอักษร */}
          <div className="space-y-2.5 border-t border-slate-200 pt-3">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <span>📝</span> 4. กรอบข้อความ &amp; สีตัวอักษร
            </label>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {[
                { id: "auto" as const, label: "✨ อัตโนมัติ" },
                { id: "white" as const, label: "⚪ กรอบขาว" },
                { id: "glass" as const, label: "🌫️ กระจกใส" },
                { id: "dark" as const, label: "⚫ กรอบเข้ม" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setCardTheme(opt.id);
                    if (opt.id === "white") setCardBgColor("#ffffff");
                    if (opt.id === "dark") setCardBgColor("#0f172a");
                  }}
                  className={`rounded-lg border px-2.5 py-1 transition ${
                    cardTheme === opt.id
                      ? "border-blue-600 bg-blue-50 font-bold text-blue-900"
                      : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              <div className="flex items-center gap-1 ml-auto">
                <span className="text-slate-500">สีกรอบ:</span>
                <input
                  type="color"
                  value={cardBgColor || "#ffffff"}
                  onChange={(e) => {
                    setCardBgColor(e.target.value);
                    setCardTheme("custom");
                  }}
                  className="h-6 w-7 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                  title="จิ้มเลือกสีกรอบข้อความเอง"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">สีอักษรพาดหัว</label>
                  <input
                    type="color"
                    value={customHeadlineColor || "#0f172a"}
                    onChange={(e) => setCustomHeadlineColor(e.target.value)}
                    className="h-5 w-6 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                    title="จิ้มเลือกสีพาดหัวอิสระ"
                  />
                </div>
                <select
                  className={field}
                  value={
                    ["", "#0f172a", "#ffffff", "#d4a437"].includes(customHeadlineColor)
                      ? customHeadlineColor
                      : "__custom__"
                  }
                  onChange={(e) => {
                    if (e.target.value !== "__custom__") setCustomHeadlineColor(e.target.value);
                  }}
                >
                  <option value="">✨ อัตโนมัติ (คมชัดสุด)</option>
                  <option value="#0f172a">⚫ สีดำเข้ม</option>
                  <option value="#ffffff">⚪ สีขาวเด่น</option>
                  <option value="#d4a437">🟡 สีทองพรีเมียม</option>
                  {!["", "#0f172a", "#ffffff", "#d4a437"].includes(customHeadlineColor) && (
                    <option value="__custom__">🎨 สีที่เลือก ({customHeadlineColor})</option>
                  )}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">สีอักษรเนื้อหา</label>
                  <input
                    type="color"
                    value={customBodyTextColor || "#0f172a"}
                    onChange={(e) => setCustomBodyTextColor(e.target.value)}
                    className="h-5 w-6 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                    title="จิ้มเลือกสีเนื้อหาอิสระ"
                  />
                </div>
                <select
                  className={field}
                  value={
                    ["", "#0f172a", "#ffffff"].includes(customBodyTextColor)
                      ? customBodyTextColor
                      : "__custom__"
                  }
                  onChange={(e) => {
                    if (e.target.value !== "__custom__") setCustomBodyTextColor(e.target.value);
                  }}
                >
                  <option value="">✨ อัตโนมัติ (อ่านง่าย 100%)</option>
                  <option value="#0f172a">⚫ สีดำเข้ม</option>
                  <option value="#ffffff">⚪ สีขาวเด่น</option>
                  {!["", "#0f172a", "#ffffff"].includes(customBodyTextColor) && (
                    <option value="__custom__">🎨 สีที่เลือก ({customBodyTextColor})</option>
                  )}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* 🔀 จัดลำดับเนื้อหาในภาพ (เปลี่ยนตำแหน่ง รูป/พาดหัว/ไฮไลต์/เนื้อหา ได้อิสระ) */}
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <span>🔀</span> จัดลำดับตำแหน่งในภาพ (เปลี่ยนตำแหน่งได้)
            </label>
            <button
              type="button"
              onClick={() => setLayoutOrder(["photos", "headline", "chips", "body"])}
              className="text-[11px] text-blue-600 hover:underline"
            >
              ↺ รีเซ็ตลำดับเดิม
            </button>
          </div>

          {/* ปุ่มจัดวางสำเร็จรูป 1-คลิก (Quick Presets) */}
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {[
              {
                id: "classic",
                name: "📸 รูปภาพนำ (มาตรฐาน)",
                order: ["photos", "headline", "chips", "body"] as LayoutBlockId[],
              },
              {
                id: "headline-first",
                name: "📰 พาดหัวบนสุด",
                order: ["headline", "chips", "photos", "body"] as LayoutBlockId[],
              },
              {
                id: "magazine",
                name: "📖 แมกกาซีน (หัว-รูป-เนื้อหา)",
                order: ["headline", "photos", "chips", "body"] as LayoutBlockId[],
              },
              {
                id: "chips-first",
                name: "🔖 ไฮไลต์นำเรื่อง",
                order: ["chips", "headline", "photos", "body"] as LayoutBlockId[],
              },
            ].map((preset) => {
              const isSelected = JSON.stringify(layoutOrder) === JSON.stringify(preset.order);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setLayoutOrder(preset.order)}
                  className={`px-2 py-1.5 rounded-lg border text-left transition-all ${
                    isSelected
                      ? "border-purple-600 bg-purple-50 font-bold text-purple-900 ring-1 ring-purple-500/40"
                      : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>

          {/* ปรับเลื่อนขึ้น-ลง อิสระ */}
          <div className="space-y-1.5 pt-1">
            <p className="text-[11px] text-slate-500 font-medium">กดปุ่ม ▲ / ▼ เพื่อสลับตำแหน่งได้ตามต้องการ:</p>
            {layoutOrder.map((blockId, index) => {
              const blockLabels: Record<LayoutBlockId, { icon: string; title: string }> = {
                photos: { icon: "📸", title: "รูปภาพกิจกรรม" },
                headline: { icon: "🏷️", title: "พาดหัวข่าว" },
                chips: { icon: "🔖", title: "ป้ายไฮไลต์" },
                body: { icon: "📄", title: "เนื้อหาข่าว" },
              };
              const info = blockLabels[blockId];
              return (
                <div
                  key={blockId}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-2xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 font-bold text-[10px] text-slate-600">
                      {index + 1}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {info.icon} {info.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveLayoutBlock(index, -1)}
                      className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-20 transition"
                      title="เลื่อนขึ้น"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      disabled={index === layoutOrder.length - 1}
                      onClick={() => moveLayoutBlock(index, 1)}
                      className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-20 transition"
                      title="เลื่อนลง"
                    >
                      ▼
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {fitStatus === "shrunk" && (
          <p className="rounded bg-amber-50 p-2 text-xs text-amber-800">
            ข่าวค่อนข้างยาว ระบบลดพื้นที่รูปเพื่อให้ข้อความพอดี
          </p>
        )}
        {fitStatus === "overflow" && (
          <p className="rounded bg-red-50 p-2 text-xs text-red-700">
            ข่าวยาวเกินกรอบ แม้ลดขนาดเต็มที่แล้ว กรุณาย่อข้อความ
          </p>
        )}
        {error && <p className="rounded bg-red-50 p-2 text-xs text-red-700">{error}</p>}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={exportPng}
            disabled={busy}
            className="w-full rounded-xl bg-blue-700 py-3 font-bold text-white hover:bg-blue-800 disabled:opacity-60 shadow-md"
          >
            {busy ? "กำลังสร้างภาพ..." : "ดาวน์โหลด PNG (1080×1350)"}
          </button>
        </div>
      </section>

          <section
            ref={boxRef}
            className="min-w-0 rounded-2xl bg-slate-200 p-3 shadow-inner custom-scrollbar lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto flex flex-col items-center justify-start"
          >
            {/* แถบควบคุมขนาดพรีวิวภาพ (Zoom Toolbar) */}
            <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-300/80 text-xs text-slate-700">
              <span className="font-semibold flex items-center gap-1.5">
                <span>🖼️</span> ภาพตัวอย่าง
                <span className="text-[11px] font-normal text-slate-500">
                  ({Math.round(scale * 100)}%{userZoom !== null ? " กำหนดเอง" : " พอดีจอ"})
                </span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="rounded bg-white px-2 py-0.5 border border-slate-300 font-bold hover:bg-slate-100 transition"
                  title="ย่อขนาดภาพ"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={handleResetFit}
                  className={`rounded px-2.5 py-0.5 border font-semibold transition ${
                    userZoom === null
                      ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                      : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                  }`}
                  title="ปรับขนาดภาพให้พอดีหน้าจอเต็มใบ (Fit)"
                >
                  พอดีจอ
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="rounded bg-white px-2 py-0.5 border border-slate-300 font-bold hover:bg-slate-100 transition"
                  title="ขยายขนาดภาพ"
                >
                  +
                </button>
              </div>
            </div>

            <div
              style={{ width: CANVAS_W * scale, height: CANVAS_H * scale }}
              className="mx-auto overflow-hidden shadow-xl rounded-xl transition-all"
            >
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              width: CANVAS_W,
              height: CANVAS_H,
            }}
          >
            <NewsCanvas ref={canvasRef} data={data} onFit={setFitStatus} />
          </div>
        </div>
      </section>
    </main>
  </div>

  {/* เครดิตผู้พัฒนา */}
  <footer className="mx-auto w-full max-w-4xl px-4 py-8">
    <div className="rounded-3xl bg-[#36155e] px-6 py-5 text-white shadow-lg border border-purple-900/40 text-center">
      <p className="text-sm sm:text-base font-medium text-purple-100">
        พัฒนาโดย ทีมไอทีสำนักงานตรวจบัญชีสหกรณ์บุรีรัมย์
      </p>
    </div>
  </footer>
</div>
  );
}
