import { getCoverTemplate, getFooterColors, hexToRgb, SLIDE_HEIGHT, SLIDE_WIDTH } from './defaults.js';

const FONT_STACK = "'Helvetica Neue', Helvetica, 'Noto Sans TC', 'Source Han Sans TC', 'PingFang TC', 'Heiti TC', sans-serif";

const imageCache = new Map();

function loadImage(src) {
  if (imageCache.has(src)) return imageCache.get(src);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`無法載入素材: ${src}`));
    img.src = src;
  });
  imageCache.set(src, p);
  return p;
}

export async function ensureAssetsLoaded(coverTemplateId) {
  const tpl = getCoverTemplate(coverTemplateId);
  const [topStrip, bottomStrip] = await Promise.all([
    loadImage(tpl.topStrip),
    loadImage(tpl.bottomStrip),
    document.fonts.ready,
  ]);
  return { topStrip, bottomStrip, tpl };
}

function drawMediaFramed(ctx, boxX, boxY, boxW, boxH, mediaObj, slide) {
  ctx.fillStyle = '#020309';
  ctx.fillRect(boxX, boxY, boxW, boxH);

  if (!mediaObj || !mediaObj.el) return;
  const el = mediaObj.el;
  const mw = mediaObj.type === 'video' ? el.videoWidth : el.naturalWidth;
  const mh = mediaObj.type === 'video' ? el.videoHeight : el.naturalHeight;
  if (!mw || !mh) return;

  const fit = slide.mediaFit || 'cover';
  const baseScale = fit === 'contain' ? Math.min(boxW / mw, boxH / mh) : Math.max(boxW / mw, boxH / mh);
  const dw = mw * baseScale;
  const dh = mh * baseScale;

  const posX = (slide.mediaPosX ?? 50) / 100;
  const posY = (slide.mediaPosY ?? 50) / 100;
  const ox = (boxW - dw) * posX;
  const oy = (boxH - dh) * posY;

  const zoom = (slide.mediaZoom || 100) / 100;
  const anchorX = boxX + boxW * posX;
  const anchorY = boxY + boxH * posY;

  ctx.save();
  ctx.beginPath();
  ctx.rect(boxX, boxY, boxW, boxH);
  ctx.clip();

  if (zoom !== 1) {
    ctx.translate(anchorX, anchorY);
    ctx.scale(zoom, zoom);
    ctx.translate(-anchorX, -anchorY);
  }
  ctx.drawImage(el, boxX + ox, boxY + oy, dw, dh);
  ctx.restore();
}

function tokenizeParagraph(text) {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === ' ' || ch === '\t') {
      tokens.push({ text: ' ', isSpace: true });
      i++;
    } else if (/[\x21-\x7E]/.test(ch)) {
      let word = ch;
      i++;
      while (i < text.length && /[\x21-\x7E]/.test(text[i])) {
        word += text[i];
        i++;
      }
      tokens.push({ text: word, isSpace: false, isLatin: true });
    } else {
      tokens.push({ text: ch, isSpace: false, isLatin: false });
      i++;
    }
  }
  return tokens;
}

function measureWithTracking(ctx, str, tracking) {
  if (!str) return 0;
  let total = 0;
  for (let i = 0; i < str.length; i++) {
    total += ctx.measureText(str[i]).width + (i < str.length - 1 ? tracking : 0);
  }
  return total;
}

function drawTrackedText(ctx, str, x, y, tracking) {
  let cx = x;
  for (let i = 0; i < str.length; i++) {
    ctx.fillText(str[i], cx, y);
    cx += ctx.measureText(str[i]).width + tracking;
  }
}

function wrapMixedText(ctx, text, maxWidth, tracking) {
  const paragraphs = (text || '').split('\n');
  const lines = [];

  for (const para of paragraphs) {
    if (para === '') {
      lines.push({ text: '', isLastInPara: true });
      continue;
    }
    const tokens = tokenizeParagraph(para);
    let current = '';

    for (const tok of tokens) {
      if (tok.isSpace && current === '') continue;
      const candidate = current + tok.text;
      if (measureWithTracking(ctx, candidate, tracking) <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push({ text: current.replace(/\s+$/, ''), isLastInPara: false });
        }
        if (tok.isSpace) {
          current = '';
        } else if (measureWithTracking(ctx, tok.text, tracking) > maxWidth && tok.text.length > 1) {
          let chunk = '';
          for (const c of tok.text) {
            if (measureWithTracking(ctx, chunk + c, tracking) <= maxWidth) {
              chunk += c;
            } else {
              if (chunk) lines.push({ text: chunk, isLastInPara: false });
              chunk = c;
            }
          }
          current = chunk;
        } else {
          current = tok.text;
        }
      }
    }
    if (current) {
      lines.push({ text: current.replace(/\s+$/, ''), isLastInPara: true });
    }
  }
  return lines;
}

function drawBodyBlock(ctx, slide, boxX, boxY, boxW, boxH) {
  const fontSize = slide.fontSize || 33;
  const lineHeight = (slide.lineHeight || 1.8) * fontSize;
  const tracking = (slide.layout === 'intro' ? 0.06 : 0.04) * fontSize;
  const align = slide.textAlign || 'justify';

  ctx.save();
  ctx.font = `500 ${fontSize}px ${FONT_STACK}`;
  ctx.fillStyle = slide.textColor || '#020309';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const lines = wrapMixedText(ctx, slide.bodyText || '', boxW, tracking);
  const halfLeading = (lineHeight - fontSize) / 2;

  for (let idx = 0; idx < lines.length; idx++) {
    const lineObj = lines[idx];
    const lineY = boxY + halfLeading + idx * lineHeight;
    if (lineY + fontSize > boxY + boxH + 40) break;

    const line = lineObj.text;
    if (!line) continue;

    if (align === 'justify' && !lineObj.isLastInPara && line.length > 1) {
      const glyphs = Array.from(line);
      let glyphsWidth = 0;
      const widths = glyphs.map((g) => {
        const w = ctx.measureText(g).width;
        glyphsWidth += w;
        return w;
      });
      const extraGap = (boxW - glyphsWidth) / (glyphs.length - 1);
      if (extraGap <= fontSize * 0.85) {
        let cx = boxX;
        for (let i = 0; i < glyphs.length; i++) {
          ctx.fillText(glyphs[i], cx, lineY);
          cx += widths[i] + extraGap;
        }
        continue;
      }
    }

    drawTrackedText(ctx, line, boxX, lineY, tracking);
  }
  ctx.restore();
}

function drawCoverTitle(ctx, globalState) {
  const fontSize = globalState.coverTitleSize || 70;
  const weight = globalState.coverTitleWeight || 700;
  const lh = (globalState.coverTitleLineHeight || 1.2) * fontSize;
  const tracking = 0.028 * fontSize;
  const barX = 0;
  const barY = 1002.6;
  const barW = SLIDE_WIDTH;
  const barH = 212.3;
  const padX = 32;
  const maxW = barW - padX * 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(barX, barY, barW, barH);
  ctx.clip();
  ctx.font = `${weight} ${fontSize}px ${FONT_STACK}`;
  ctx.fillStyle = globalState.coverTitleColor || '#FFFFFF';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  const lines = wrapMixedText(ctx, globalState.coverTitle || '', maxW, tracking);
  if (lines.length === 0) {
    ctx.restore();
    return;
  }

  const firstMetrics = ctx.measureText(lines[0].text || '中');
  const lastMetrics = ctx.measureText(lines[lines.length - 1].text || '中');
  const firstAscent = firstMetrics.actualBoundingBoxAscent || fontSize * 0.84;
  const lastDescent = lastMetrics.actualBoundingBoxDescent || fontSize * 0.14;
  const inkHeight = firstAscent + (lines.length - 1) * lh + lastDescent;
  const firstBaselineY = barY + (barH - inkHeight) / 2 + firstAscent;

  lines.forEach((lineObj, i) => {
    drawTrackedText(ctx, lineObj.text, padX, firstBaselineY + i * lh, tracking);
  });
  ctx.restore();
}

function drawFooter(ctx, slide, index, total, footerTitle, mediaObj, coverTemplate) {
  const colors = getFooterColors(slide, coverTemplate);
  const yBaseline = SLIDE_HEIGHT - 44;

  ctx.save();
  ctx.textBaseline = 'alphabetic';
  if (colors.overMedia && mediaObj) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 2;
  }

  // Page number left — exact same 20px size as footer title
  ctx.font = `500 20px ${FONT_STACK}`;
  ctx.fillStyle = colors.numColor;
  ctx.textAlign = 'left';
  ctx.fillText(`${index + 1}/${total}`, 108, yBaseline);

  // Synced title right — 20px
  ctx.font = `400 20px ${FONT_STACK}`;
  ctx.fillStyle = colors.titleColor;
  ctx.textAlign = 'right';
  let titleText = footerTitle || '';
  const maxTitleWidth = 720;
  if (ctx.measureText(titleText).width > maxTitleWidth) {
    while (titleText.length > 1 && ctx.measureText(`${titleText}…`).width > maxTitleWidth) {
      titleText = titleText.slice(0, -1);
    }
    titleText = `${titleText}…`;
  }
  ctx.fillText(titleText, SLIDE_WIDTH - 108, yBaseline);
  ctx.restore();
}

export function renderSlideToCanvas(canvas, slide, index, total, globalState, footerTitle, mediaObj, strips) {
  canvas.width = SLIDE_WIDTH;
  canvas.height = SLIDE_HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);

  const coverTemplate = strips?.tpl || getCoverTemplate(globalState.coverTemplateId);

  if (slide.layout === 'cover') {
    drawMediaFramed(ctx, 0, 134.3, SLIDE_WIDTH, 868.3, mediaObj, slide);

    if (strips?.topStrip) {
      ctx.drawImage(strips.topStrip, 0, 0, SLIDE_WIDTH, 134.3);
    }
    ctx.fillStyle = globalState.coverBarColor || coverTemplate.defaultBarColor;
    ctx.fillRect(0, 1002.6, SLIDE_WIDTH, 212.3);
    drawCoverTitle(ctx, globalState);

    if (strips?.bottomStrip) {
      ctx.drawImage(strips.bottomStrip, 0, SLIDE_HEIGHT - 135.1, SLIDE_WIDTH, 135.1);
    }
    if (globalState.showCoverFooter) {
      drawFooter(ctx, slide, index, total, footerTitle, mediaObj, coverTemplate);
    }
    return;
  }

  if (slide.layout === 'intro') {
    ctx.fillStyle = slide.bgColor || '#F6F5F5';
    ctx.fillRect(0, 0, SLIDE_WIDTH, 1215);
    drawBodyBlock(ctx, slide, 108, 102, SLIDE_WIDTH - 216, 1215 - 162);

    if (strips?.bottomStrip) {
      ctx.drawImage(strips.bottomStrip, 0, SLIDE_HEIGHT - 135.1, SLIDE_WIDTH, 135.1);
    }
    drawFooter(ctx, slide, index, total, footerTitle, mediaObj, coverTemplate);
    return;
  }

  if (slide.layout === 'media-top') {
    drawMediaFramed(ctx, 0, 0, SLIDE_WIDTH, 675, mediaObj, slide);
    ctx.fillStyle = slide.bgColor || '#FADE62';
    ctx.fillRect(0, 675, SLIDE_WIDTH, 675);
    drawBodyBlock(ctx, slide, 108, 675 + 78, SLIDE_WIDTH - 216, 675 - 198);
    drawFooter(ctx, slide, index, total, footerTitle, mediaObj, coverTemplate);
    return;
  }

  if (slide.layout === 'media-bottom') {
    ctx.fillStyle = slide.bgColor || '#C8EFFC';
    ctx.fillRect(0, 0, SLIDE_WIDTH, 675);
    drawBodyBlock(ctx, slide, 108, 102, SLIDE_WIDTH - 216, 675 - 142);
    drawMediaFramed(ctx, 0, 675, SLIDE_WIDTH, 675, mediaObj, slide);
    drawFooter(ctx, slide, index, total, footerTitle, mediaObj, coverTemplate);
    return;
  }

  if (slide.layout === 'framed-text') {
    drawMediaFramed(ctx, 0, 0, SLIDE_WIDTH, SLIDE_HEIGHT, mediaObj, slide);
    const { r, g, b } = hexToRgb(slide.bgColor || '#F6F5F5');
    const alpha = slide.cardOpacity ?? 0.9;
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    ctx.fillRect(39, 36, 1001, 1277);
    drawBodyBlock(ctx, slide, 39 + 69, 36 + 68, 1001 - 138, 1277 - 178);
    drawFooter(ctx, slide, index, total, footerTitle, mediaObj, coverTemplate);
    return;
  }

  if (slide.layout === 'full-media') {
    drawMediaFramed(ctx, 0, 0, SLIDE_WIDTH, SLIDE_HEIGHT, mediaObj, slide);
    drawFooter(ctx, slide, index, total, footerTitle, mediaObj, coverTemplate);
  }
}

function canvasToBlob(canvas, type = 'image/png') {
  return new Promise((resolve) => canvas.toBlob(resolve, type));
}

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function exportSlidePng(slide, index, total, globalState, footerTitle, mediaObj) {
  const strips = await ensureAssetsLoaded(globalState.coverTemplateId);
  const canvas = document.createElement('canvas');
  renderSlideToCanvas(canvas, slide, index, total, globalState, footerTitle, mediaObj, strips);
  const blob = await canvasToBlob(canvas, 'image/png');
  const num = String(index + 1).padStart(2, '0');
  const suffix = slide.layout === 'cover' ? 'cover' : 'page';
  triggerDownload(blob, `SAMPLE_IG_${num}_${suffix}.png`);
}

// Zero-dependency CRC32 + Store-mode ZIP builder
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBlob(entries) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    const localHeader = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(localHeader);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    new Uint8Array(localHeader, 30).set(nameBytes);

    const centralHeader = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(centralHeader);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    new Uint8Array(centralHeader, 46).set(nameBytes);

    localParts.push(new Uint8Array(localHeader), data);
    centralParts.push(new Uint8Array(centralHeader));
    offset += 30 + nameBytes.length + data.length;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], {
    type: 'application/zip',
  });
}

export async function exportAllZip(state, mediaStore, footerTitle) {
  const strips = await ensureAssetsLoaded(state.global.coverTemplateId);
  const canvas = document.createElement('canvas');
  const entries = [];
  const total = state.slides.length;

  for (let i = 0; i < total; i++) {
    const slide = state.slides[i];
    const mediaObj = mediaStore.get(slide.id) || null;
    renderSlideToCanvas(canvas, slide, i, total, state.global, footerTitle, mediaObj, strips);
    const blob = await canvasToBlob(canvas, 'image/png');
    const data = new Uint8Array(await blob.arrayBuffer());
    const num = String(i + 1).padStart(2, '0');
    const suffix = slide.layout === 'cover' ? 'cover' : 'page';
    entries.push({ name: `SAMPLE_IG_${num}_${suffix}.png`, data });
  }

  const zipBlob = buildZipBlob(entries);
  triggerDownload(zipBlob, 'SAMPLE_IG_Post_1080x1350.zip');
}

export async function exportSlideVideo(slide, index, total, globalState, footerTitle, mediaObj, onStatus) {
  if (!mediaObj || mediaObj.type !== 'video' || !mediaObj.el) {
    throw new Error('本頁尚未上傳影片');
  }
  const strips = await ensureAssetsLoaded(globalState.coverTemplateId);

  const vid = mediaObj.el;
  const prevTime = vid.currentTime;
  const wasPaused = vid.paused;
  const wasLoop = vid.loop;
  const wasMuted = vid.muted;

  const canvas = document.createElement('canvas');
  canvas.width = SLIDE_WIDTH;
  canvas.height = SLIDE_HEIGHT;

  const mimeCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  if (!mimeType) {
    throw new Error('瀏覽器不支援 WebM 影片錄製');
  }

  const stream = canvas.captureStream(30);
  const chunks = [];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 6_000_000,
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const maxDurationMs = Math.min((vid.duration || 10) * 1000, 60_000);

  return new Promise((resolve, reject) => {
    let rafId = 0;
    let stopTimer = 0;
    let stopped = false;

    const finish = () => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(rafId);
      clearTimeout(stopTimer);
      vid.removeEventListener('ended', finish);
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    };

    recorder.onstop = () => {
      vid.loop = wasLoop;
      vid.muted = wasMuted;
      vid.currentTime = prevTime;
      if (!wasPaused) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }

      const blob = new Blob(chunks, { type: mimeType });
      const num = String(index + 1).padStart(2, '0');
      triggerDownload(blob, `SAMPLE_IG_${num}_video.webm`);
      resolve();
    };

    recorder.onerror = (err) => {
      finish();
      reject(err);
    };

    const drawLoop = () => {
      if (stopped) return;
      renderSlideToCanvas(canvas, slide, index, total, globalState, footerTitle, mediaObj, strips);
      if (onStatus && vid.duration) {
        const pct = Math.min(99, Math.round((vid.currentTime / Math.min(vid.duration, 60)) * 100));
        onStatus(pct);
      }
      rafId = requestAnimationFrame(drawLoop);
    };

    vid.pause();
    vid.loop = false;
    vid.muted = true;
    vid.currentTime = 0;

    vid.onseeked = () => {
      vid.onseeked = null;
      recorder.start(200);
      vid.play().catch(() => {});
      drawLoop();
      vid.addEventListener('ended', finish);
      stopTimer = setTimeout(finish, maxDurationMs + 150);
    };
  });
}
