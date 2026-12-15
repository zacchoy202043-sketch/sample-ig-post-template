import { getCoverTemplate, getFooterColors, hasMediaZone, hexToRgb } from './defaults.js';

function applyMediaTransform(el, slide) {
  const fit = slide.mediaFit || 'cover';
  const zoom = (slide.mediaZoom || 100) / 100;
  const posX = slide.mediaPosX ?? 50;
  const posY = slide.mediaPosY ?? 50;
  el.style.objectFit = fit;
  el.style.objectPosition = `${posX}% ${posY}%`;
  el.style.transformOrigin = `${posX}% ${posY}%`;
  el.style.transform = zoom !== 1 ? `scale(${zoom})` : 'none';
}

function buildMediaZone(slide, mediaObj, interactive) {
  const zone = document.createElement('div');
  zone.className = 'slide-media-zone';
  if (interactive) zone.classList.add('interactive');
  if (mediaObj) zone.classList.add('has-media');

  if (mediaObj) {
    if (mediaObj.type === 'video') {
      if (interactive && mediaObj.el) {
        const vid = mediaObj.el;
        vid.className = 'slide-media-element';
        applyMediaTransform(vid, slide);
        zone.appendChild(vid);
      } else {
        const vidClone = document.createElement('video');
        vidClone.className = 'slide-media-element';
        vidClone.src = mediaObj.url;
        vidClone.muted = true;
        vidClone.playsInline = true;
        vidClone.preload = 'metadata';
        applyMediaTransform(vidClone, slide);
        zone.appendChild(vidClone);
      }
    } else {
      const img = document.createElement('img');
      img.className = 'slide-media-element';
      img.src = mediaObj.url;
      img.alt = mediaObj.fileName || '';
      img.draggable = false;
      applyMediaTransform(img, slide);
      zone.appendChild(img);
    }
  } else if (interactive) {
    const emptyOverlay = document.createElement('div');
    emptyOverlay.className = 'slide-media-empty-overlay';
    emptyOverlay.dataset.action = 'upload-media';
    const badge = document.createElement('div');
    badge.className = 'slide-media-empty-badge';
    badge.textContent = '點擊或拖放上傳圖片 / 影片';
    emptyOverlay.appendChild(badge);
    zone.appendChild(emptyOverlay);
  }

  return zone;
}

function buildBodyParagraph(slide) {
  const p = document.createElement('p');
  p.className = 'slide-body-text';
  p.textContent = slide.bodyText || '';
  p.style.fontSize = `${slide.fontSize || 33}px`;
  p.style.lineHeight = String(slide.lineHeight || 1.8);
  p.style.textAlign = slide.textAlign || 'justify';
  p.style.color = slide.textColor || '#020309';
  return p;
}

function buildFooter(slide, index, total, footerTitle, mediaObj, coverTemplate) {
  const footer = document.createElement('div');
  footer.className = 'slide-footer';
  const colors = getFooterColors(slide, coverTemplate);
  if (colors.overMedia && mediaObj) {
    footer.classList.add('over-media');
  }

  const numSpan = document.createElement('span');
  numSpan.className = 'slide-footer-num';
  numSpan.textContent = `${index + 1}/${total}`;
  numSpan.style.color = colors.numColor;

  const titleSpan = document.createElement('span');
  titleSpan.className = 'slide-footer-title';
  titleSpan.textContent = footerTitle;
  titleSpan.style.color = colors.titleColor;

  footer.appendChild(numSpan);
  footer.appendChild(titleSpan);
  return footer;
}

export function renderSlideElement({
  slide,
  index,
  total,
  globalState,
  footerTitle,
  mediaObj,
  interactive = false,
}) {
  const root = document.createElement('div');
  root.className = `slide-canvas layout-${slide.layout}`;
  root.dataset.slideId = slide.id;

  const coverTemplate = getCoverTemplate(globalState.coverTemplateId);

  if (slide.layout === 'cover') {
    const topStrip = document.createElement('div');
    topStrip.className = 'slide-cover-top-strip';
    topStrip.style.backgroundImage = `url('${coverTemplate.topStrip}')`;
    root.appendChild(topStrip);

    root.appendChild(buildMediaZone(slide, mediaObj, interactive));

    const bar = document.createElement('div');
    bar.className = 'slide-cover-bar';
    bar.style.background = globalState.coverBarColor || coverTemplate.defaultBarColor;

    const title = document.createElement('h1');
    title.className = 'slide-cover-title';
    title.textContent = globalState.coverTitle || '';
    title.style.color = globalState.coverTitleColor || coverTemplate.defaultTitleColor;
    title.style.fontSize = `${globalState.coverTitleSize || 70}px`;
    title.style.fontWeight = String(globalState.coverTitleWeight || 700);
    title.style.lineHeight = String(globalState.coverTitleLineHeight || 1.2);
    bar.appendChild(title);
    root.appendChild(bar);

    const bottomStrip = document.createElement('div');
    bottomStrip.className = 'slide-bottom-strip';
    bottomStrip.style.backgroundImage = `url('${coverTemplate.bottomStrip}')`;
    root.appendChild(bottomStrip);

    if (globalState.showCoverFooter) {
      root.appendChild(buildFooter(slide, index, total, footerTitle, mediaObj, coverTemplate));
    }
    return root;
  }

  if (slide.layout === 'intro') {
    const topBox = document.createElement('div');
    topBox.className = 'slide-intro-top';
    topBox.style.background = slide.bgColor || '#F6F5F5';
    topBox.appendChild(buildBodyParagraph(slide));
    root.appendChild(topBox);

    const bottomStrip = document.createElement('div');
    bottomStrip.className = 'slide-bottom-strip';
    bottomStrip.style.backgroundImage = `url('${coverTemplate.bottomStrip}')`;
    root.appendChild(bottomStrip);

    root.appendChild(buildFooter(slide, index, total, footerTitle, mediaObj, coverTemplate));
    return root;
  }

  if (slide.layout === 'media-top' || slide.layout === 'media-bottom') {
    const mediaZone = buildMediaZone(slide, mediaObj, interactive);
    const textPanel = document.createElement('div');
    textPanel.className = 'slide-text-panel';
    textPanel.style.background = slide.bgColor || '#FADE62';
    textPanel.appendChild(buildBodyParagraph(slide));

    if (slide.layout === 'media-top') {
      root.appendChild(mediaZone);
      root.appendChild(textPanel);
    } else {
      root.appendChild(textPanel);
      root.appendChild(mediaZone);
    }
    root.appendChild(buildFooter(slide, index, total, footerTitle, mediaObj, coverTemplate));
    return root;
  }

  if (slide.layout === 'framed-text') {
    root.appendChild(buildMediaZone(slide, mediaObj, interactive));

    const card = document.createElement('div');
    card.className = 'slide-framed-card';
    const { r, g, b } = hexToRgb(slide.bgColor || '#F6F5F5');
    const alpha = slide.cardOpacity ?? 0.9;
    card.style.background = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    card.appendChild(buildBodyParagraph(slide));
    root.appendChild(card);

    root.appendChild(buildFooter(slide, index, total, footerTitle, mediaObj, coverTemplate));
    return root;
  }

  if (slide.layout === 'full-media') {
    root.appendChild(buildMediaZone(slide, mediaObj, interactive));
    root.appendChild(buildFooter(slide, index, total, footerTitle, mediaObj, coverTemplate));
    return root;
  }

  if (hasMediaZone(slide.layout)) {
    root.appendChild(buildMediaZone(slide, mediaObj, interactive));
  }
  root.appendChild(buildFooter(slide, index, total, footerTitle, mediaObj, coverTemplate));
  return root;
}
