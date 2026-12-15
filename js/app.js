import {
  BRAND_COLORS,
  findClosestBrandColorFromMedia,
  getContrastTextColor,
} from './colorMatch.js';
import {
  COVER_TEMPLATES,
  hasMediaZone,
  LAYOUT_LABELS,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
} from './defaults.js';
import { ensureAssetsLoaded, exportAllZip, exportSlidePng, exportSlideVideo } from './exporter.js';
import { renderSlideElement } from './renderer.js';
import { store } from './state.js';

const els = {
  viewSingleBtn: document.getElementById('viewSingleBtn'),
  viewGridBtn: document.getElementById('viewGridBtn'),
  randomizeAllColorsBtn: document.getElementById('randomizeAllColorsBtn'),
  resetBtn: document.getElementById('resetBtn'),
  exportPngBtn: document.getElementById('exportPngBtn'),
  exportVideoBtn: document.getElementById('exportVideoBtn'),
  exportZipBtn: document.getElementById('exportZipBtn'),

  slideCountPill: document.getElementById('slideCountPill'),
  slideList: document.getElementById('slideList'),
  addSlideBtn: document.getElementById('addSlideBtn'),
  addFullMediaBtn: document.getElementById('addFullMediaBtn'),
  autoAlternateBtn: document.getElementById('autoAlternateBtn'),

  stageSingle: document.getElementById('stageSingle'),
  stageGrid: document.getElementById('stageGrid'),
  stageViewport: document.getElementById('stageViewport'),
  stageScaleBox: document.getElementById('stageScaleBox'),
  prevSlideBtn: document.getElementById('prevSlideBtn'),
  nextSlideBtn: document.getElementById('nextSlideBtn'),
  stageSlideInfo: document.getElementById('stageSlideInfo'),
  stageMediaHint: document.getElementById('stageMediaHint'),
  carouselGridTrack: document.getElementById('carouselGridTrack'),

  // Cover templates
  coverCategoryTabs: document.getElementById('coverCategoryTabs'),
  coverPresetGrid: document.getElementById('coverPresetGrid'),

  // Global controls
  coverTitleInput: document.getElementById('coverTitleInput'),
  footerSyncPreview: document.getElementById('footerSyncPreview'),
  coverTitleColor: document.getElementById('coverTitleColor'),
  coverTitleColorHex: document.getElementById('coverTitleColorHex'),
  coverBarColor: document.getElementById('coverBarColor'),
  coverBarColorHex: document.getElementById('coverBarColorHex'),
  coverBarSwatches: document.getElementById('coverBarSwatches'),
  randomCoverBarBtn: document.getElementById('randomCoverBarBtn'),
  matchCoverBarBtn: document.getElementById('matchCoverBarBtn'),
  coverTitleSize: document.getElementById('coverTitleSize'),
  coverTitleSizeVal: document.getElementById('coverTitleSizeVal'),
  coverTitleWeight: document.getElementById('coverTitleWeight'),
  coverTitleLineHeight: document.getElementById('coverTitleLineHeight'),
  coverTitleLineHeightVal: document.getElementById('coverTitleLineHeightVal'),
  showCoverFooter: document.getElementById('showCoverFooter'),
  autoMatchColor: document.getElementById('autoMatchColor'),

  // Current slide controls
  currentSlideHeading: document.getElementById('currentSlideHeading'),
  currentLayoutBadge: document.getElementById('currentLayoutBadge'),
  layoutSelectGroup: document.getElementById('layoutSelectGroup'),
  slideLayoutSelect: document.getElementById('slideLayoutSelect'),

  mediaControlsGroup: document.getElementById('mediaControlsGroup'),
  mediaZoneFieldset: document.getElementById('mediaZoneFieldset'),
  removeMediaBtn: document.getElementById('removeMediaBtn'),
  mediaDropzone: document.getElementById('mediaDropzone'),
  mediaFileInput: document.getElementById('mediaFileInput'),
  dropzoneEmpty: document.getElementById('dropzoneEmpty'),
  dropzoneLoaded: document.getElementById('dropzoneLoaded'),
  mediaTypeTag: document.getElementById('mediaTypeTag'),
  mediaFileName: document.getElementById('mediaFileName'),
  mediaFramingControls: document.getElementById('mediaFramingControls'),
  mediaFitSelect: document.getElementById('mediaFitSelect'),
  mediaZoom: document.getElementById('mediaZoom'),
  mediaZoomVal: document.getElementById('mediaZoomVal'),
  mediaPosX: document.getElementById('mediaPosX'),
  mediaPosXVal: document.getElementById('mediaPosXVal'),
  mediaPosY: document.getElementById('mediaPosY'),
  mediaPosYVal: document.getElementById('mediaPosYVal'),

  videoControls: document.getElementById('videoControls'),
  videoPlayPauseBtn: document.getElementById('videoPlayPauseBtn'),
  videoMuteBtn: document.getElementById('videoMuteBtn'),
  videoScrubber: document.getElementById('videoScrubber'),
  videoTimeVal: document.getElementById('videoTimeVal'),

  bodyControlsGroup: document.getElementById('bodyControlsGroup'),
  bodyTextInput: document.getElementById('bodyTextInput'),
  bodyFontSize: document.getElementById('bodyFontSize'),
  bodyFontSizeVal: document.getElementById('bodyFontSizeVal'),
  bodyLineHeight: document.getElementById('bodyLineHeight'),
  bodyLineHeightVal: document.getElementById('bodyLineHeightVal'),
  bodyAlignSelect: document.getElementById('bodyAlignSelect'),
  bodyTextColor: document.getElementById('bodyTextColor'),
  bodyTextColorHex: document.getElementById('bodyTextColorHex'),
  autoTextContrastBtn: document.getElementById('autoTextContrastBtn'),
  cardOpacityGroup: document.getElementById('cardOpacityGroup'),
  cardOpacity: document.getElementById('cardOpacity'),
  cardOpacityVal: document.getElementById('cardOpacityVal'),

  bgControlsGroup: document.getElementById('bgControlsGroup'),
  slideBgColorField: document.getElementById('slideBgColorField'),
  slideBgColor: document.getElementById('slideBgColor'),
  slideBgColorHex: document.getElementById('slideBgColorHex'),
  slideBgSwatches: document.getElementById('slideBgSwatches'),
  randomSlideBgBtn: document.getElementById('randomSlideBgBtn'),
  matchSlideBgBtn: document.getElementById('matchSlideBgBtn'),
  footerToneSelect: document.getElementById('footerToneSelect'),

  toastContainer: document.getElementById('toastContainer'),
};

let viewMode = 'single'; // 'single' | 'grid'
let coverCategoryFilter = 'all';
let activeVideoListenersCleanup = null;

function showToast(message, isError = false) {
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' error' : ''}`;
  toast.textContent = message;
  els.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

function updateRangeFill(inputEl) {
  if (!inputEl) return;
  const min = Number(inputEl.min || 0);
  const max = Number(inputEl.max || 100);
  const val = Number(inputEl.value || 0);
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  inputEl.style.setProperty('--val-pct', `${pct}%`);
}

function buildBrandSwatches(container, onPick) {
  container.innerHTML = '';
  for (const c of BRAND_COLORS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch';
    btn.dataset.color = c.hex;
    btn.style.background = c.hex;
    btn.title = `${c.name} (${c.hex})`;
    btn.addEventListener('click', () => onPick(c.hex));
    container.appendChild(btn);
  }
}

function markActiveSwatch(container, activeHex) {
  const target = (activeHex || '').toUpperCase();
  container.querySelectorAll('.swatch').forEach((btn) => {
    btn.classList.toggle('active', (btn.dataset.color || '').toUpperCase() === target);
  });
}

function renderCoverPresets() {
  const activeTplId = store.state.global.coverTemplateId;
  const filtered =
    coverCategoryFilter === 'all'
      ? COVER_TEMPLATES
      : COVER_TEMPLATES.filter((t) => t.category === coverCategoryFilter);

  els.coverPresetGrid.innerHTML = '';
  for (const tpl of filtered) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `cover-preset-card${tpl.id === activeTplId ? ' active' : ''}`;
    card.title = `${tpl.categoryLabel} · ${tpl.label}`;

    const mini = document.createElement('div');
    mini.className = 'cover-mini-art';

    const top = document.createElement('div');
    top.className = 'cover-mini-top';
    top.style.backgroundImage = `url('${tpl.topStrip}')`;

    const mid = document.createElement('div');
    mid.className = 'cover-mini-mid';

    const bar = document.createElement('div');
    bar.className = 'cover-mini-bar';
    bar.style.background = tpl.defaultBarColor;

    const bot = document.createElement('div');
    bot.className = 'cover-mini-bot';
    bot.style.backgroundImage = `url('${tpl.bottomStrip}')`;

    mini.append(top, mid, bar, bot);

    const lbl = document.createElement('span');
    lbl.className = 'cover-preset-label';
    lbl.textContent = tpl.label;

    card.append(mini, lbl);
    card.addEventListener('click', () => {
      store.setCoverTemplate(tpl.id);
      ensureAssetsLoaded(tpl.id).catch(() => {});
      showToast(`已套用封面範本：${tpl.categoryLabel} (${tpl.label})`);
    });

    els.coverPresetGrid.appendChild(card);
  }
}

function updateStageScale() {
  if (viewMode !== 'single') return;
  const rect = els.stageViewport.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const scale = Math.min(rect.width / SLIDE_WIDTH, rect.height / SLIDE_HEIGHT, 1);
  const w = Math.floor(SLIDE_WIDTH * scale);
  const h = Math.floor(SLIDE_HEIGHT * scale);
  els.stageScaleBox.style.width = `${w}px`;
  els.stageScaleBox.style.height = `${h}px`;

  const canvas = els.stageScaleBox.querySelector('.slide-canvas');
  if (canvas) {
    canvas.style.transform = `scale(${scale})`;
  }
}

function renderStage() {
  const { slides, activeIndex, global } = store.state;
  const slide = slides[activeIndex];
  const total = slides.length;
  const footerTitle = store.getFooterTitle();
  const mediaObj = store.getMedia(slide.id);

  els.stageScaleBox.innerHTML = '';
  const el = renderSlideElement({
    slide,
    index: activeIndex,
    total,
    globalState: global,
    footerTitle,
    mediaObj,
    interactive: true,
  });
  els.stageScaleBox.appendChild(el);
  updateStageScale();

  attachStageInteractions(el, slide, mediaObj);

  els.prevSlideBtn.disabled = activeIndex === 0;
  els.nextSlideBtn.disabled = activeIndex === total - 1;
  els.stageSlideInfo.textContent = `${activeIndex + 1} / ${total} · ${LAYOUT_LABELS[slide.layout] || slide.layout}`;
  els.stageMediaHint.style.visibility = hasMediaZone(slide.layout) ? 'visible' : 'hidden';
}

function attachStageInteractions(slideEl, slide, mediaObj) {
  if (!hasMediaZone(slide.layout)) return;

  const zone = slideEl.querySelector('.slide-media-zone');
  if (!zone) return;

  const emptyOverlay = zone.querySelector('[data-action="upload-media"]');
  if (emptyOverlay) {
    emptyOverlay.addEventListener('click', () => els.mediaFileInput.click());
  }

  const dropTarget = slide.layout === 'framed-text' ? slideEl : zone;
  dropTarget.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('drag-target');
  });
  dropTarget.addEventListener('dragleave', () => {
    zone.classList.remove('drag-target');
  });
  dropTarget.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('drag-target');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleMediaFile(file);
  });

  if (mediaObj) {
    const dragSurface = slide.layout === 'framed-text' ? slideEl : zone;
    dragSurface.style.cursor = 'grab';
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let originPosX = slide.mediaPosX ?? 50;
    let originPosY = slide.mediaPosY ?? 50;

    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const nextX = Math.min(100, Math.max(0, Math.round(originPosX - dx * 0.2)));
      const nextY = Math.min(100, Math.max(0, Math.round(originPosY - dy * 0.2)));
      store.updateActiveSlide({ mediaPosX: nextX, mediaPosY: nextY });
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      zone.classList.remove('dragging');
      dragSurface.style.cursor = 'grab';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    dragSurface.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      originPosX = store.getActiveSlide().mediaPosX ?? 50;
      originPosY = store.getActiveSlide().mediaPosY ?? 50;
      zone.classList.add('dragging');
      dragSurface.style.cursor = 'grabbing';
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }
}

function renderThumbnails() {
  const { slides, activeIndex, global } = store.state;
  const total = slides.length;
  const footerTitle = store.getFooterTitle();

  els.slideCountPill.textContent = `${total} 頁`;
  els.slideList.innerHTML = '';

  slides.forEach((slide, idx) => {
    const card = document.createElement('div');
    card.className = `slide-thumb-card${idx === activeIndex ? ' active' : ''}`;
    card.addEventListener('click', () => store.setActiveIndex(idx));

    const previewBox = document.createElement('div');
    previewBox.className = 'thumb-preview-box';
    previewBox.appendChild(
      renderSlideElement({
        slide,
        index: idx,
        total,
        globalState: global,
        footerTitle,
        mediaObj: store.getMedia(slide.id),
        interactive: false,
      })
    );

    const meta = document.createElement('div');
    meta.className = 'thumb-meta';

    const topRow = document.createElement('div');
    topRow.className = 'thumb-top-row';
    const numSpan = document.createElement('span');
    numSpan.className = 'thumb-num';
    numSpan.textContent = `${idx + 1}/${total}`;
    const tagSpan = document.createElement('span');
    tagSpan.className = 'thumb-tag';
    tagSpan.textContent = LAYOUT_LABELS[slide.layout] || slide.layout;
    topRow.append(numSpan, tagSpan);

    const excerpt = document.createElement('div');
    excerpt.className = 'thumb-excerpt';
    if (slide.layout === 'cover') {
      excerpt.textContent = footerTitle || '封面';
    } else if (slide.layout === 'full-media') {
      excerpt.textContent = store.getMedia(slide.id)?.fileName || '全圖 / 影片區域';
    } else {
      excerpt.textContent = (slide.bodyText || '').replace(/\s+/g, ' ').slice(0, 26) || '（空白內文）';
    }

    const actions = document.createElement('div');
    actions.className = 'thumb-actions';

    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'thumb-icon-btn';
    upBtn.textContent = '↑';
    upBtn.title = '上移';
    upBtn.disabled = idx <= 1;
    upBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.moveSlide(idx, idx - 1);
    });

    const downBtn = document.createElement('button');
    downBtn.type = 'button';
    downBtn.className = 'thumb-icon-btn';
    downBtn.textContent = '↓';
    downBtn.title = '下移';
    downBtn.disabled = idx === 0 || idx === total - 1;
    downBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.moveSlide(idx, idx + 1);
    });

    const dupBtn = document.createElement('button');
    dupBtn.type = 'button';
    dupBtn.className = 'thumb-icon-btn';
    dupBtn.textContent = '❐';
    dupBtn.title = '複製此頁';
    dupBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.duplicateSlide(idx);
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'thumb-icon-btn del';
    delBtn.textContent = '✕';
    delBtn.title = idx === 0 ? '封面頁不可刪除' : '刪除此頁';
    delBtn.disabled = idx === 0;
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.deleteSlide(idx);
    });

    actions.append(upBtn, downBtn, dupBtn, delBtn);
    meta.append(topRow, excerpt, actions);
    card.append(previewBox, meta);
    els.slideList.appendChild(card);
  });
}

function renderGrid() {
  if (viewMode !== 'grid') return;
  const { slides, activeIndex, global } = store.state;
  const total = slides.length;
  const footerTitle = store.getFooterTitle();

  els.carouselGridTrack.innerHTML = '';
  slides.forEach((slide, idx) => {
    const card = document.createElement('div');
    card.className = `grid-card${idx === activeIndex ? ' active' : ''}`;
    card.addEventListener('click', () => {
      store.setActiveIndex(idx);
      setViewMode('single');
    });

    const frame = document.createElement('div');
    frame.className = 'grid-card-frame';
    frame.appendChild(
      renderSlideElement({
        slide,
        index: idx,
        total,
        globalState: global,
        footerTitle,
        mediaObj: store.getMedia(slide.id),
        interactive: false,
      })
    );

    const cap = document.createElement('div');
    cap.className = 'grid-card-caption';
    cap.innerHTML = `<span><strong>${idx + 1}/${total}</strong> · ${LAYOUT_LABELS[slide.layout] || slide.layout}</span><span>編輯 →</span>`;

    card.append(frame, cap);
    els.carouselGridTrack.appendChild(card);
  });
}

function applyMatchedColorForSlide(slideIndex, mediaObj, notifyToast = true) {
  if (!mediaObj || !mediaObj.el) return;
  const slide = store.state.slides[slideIndex];
  if (!slide) return;
  const matched = findClosestBrandColorFromMedia(mediaObj.el);
  if (slide.layout === 'cover') {
    store.updateGlobal({
      coverBarColor: matched.hex,
      coverTitleColor: getContrastTextColor(matched.hex),
    });
  } else {
    store.updateSlide(slideIndex, {
      bgColor: matched.hex,
      textColor: getContrastTextColor(matched.hex),
    });
  }
  if (notifyToast) {
    showToast(`已配對最接近品牌色：${matched.name} (${matched.hex})`);
  }
}

function syncControls() {
  const { global, slides, activeIndex } = store.state;
  const slide = slides[activeIndex];
  const mediaObj = store.getMedia(slide.id);
  const coverMediaObj = store.getMedia(slides[0]?.id);

  // Cover preset grid highlight
  renderCoverPresets();

  // Global controls
  if (document.activeElement !== els.coverTitleInput) {
    els.coverTitleInput.value = global.coverTitle;
  }
  els.footerSyncPreview.textContent = `頁底顯示：${store.getFooterTitle() || '（空）'}`;
  els.coverTitleColor.value = global.coverTitleColor;
  els.coverTitleColorHex.textContent = global.coverTitleColor.toUpperCase();
  els.coverBarColor.value = global.coverBarColor;
  els.coverBarColorHex.textContent = global.coverBarColor.toUpperCase();
  markActiveSwatch(els.coverBarSwatches, global.coverBarColor);

  els.coverTitleSize.value = String(global.coverTitleSize);
  els.coverTitleSizeVal.textContent = `${global.coverTitleSize}px`;
  updateRangeFill(els.coverTitleSize);

  els.coverTitleWeight.value = String(global.coverTitleWeight);
  els.coverTitleLineHeight.value = String(global.coverTitleLineHeight);
  els.coverTitleLineHeightVal.textContent = Number(global.coverTitleLineHeight).toFixed(2);
  updateRangeFill(els.coverTitleLineHeight);

  els.showCoverFooter.checked = Boolean(global.showCoverFooter);
  els.autoMatchColor.checked = global.autoMatchColor !== false;
  els.matchCoverBarBtn.disabled = !coverMediaObj;

  // Current slide header
  els.currentSlideHeading.textContent = `第 ${activeIndex + 1} / ${slides.length} 頁`;
  els.currentLayoutBadge.textContent = LAYOUT_LABELS[slide.layout] || slide.layout;

  const isCover = slide.layout === 'cover';
  els.layoutSelectGroup.classList.toggle('hidden', isCover);
  if (!isCover) {
    els.slideLayoutSelect.value = slide.layout;
  }

  // Media controls
  const showMedia = hasMediaZone(slide.layout);
  els.mediaZoneFieldset.classList.toggle('hidden', !showMedia);
  if (showMedia) {
    const hasM = Boolean(mediaObj);
    els.dropzoneEmpty.classList.toggle('hidden', hasM);
    els.dropzoneLoaded.classList.toggle('hidden', !hasM);
    els.mediaFramingControls.classList.toggle('hidden', !hasM);

    if (hasM) {
      els.mediaTypeTag.textContent = mediaObj.type === 'video' ? 'VID' : 'IMG';
      els.mediaFileName.textContent = mediaObj.fileName;
      els.mediaFitSelect.value = slide.mediaFit || 'cover';

      els.mediaZoom.value = String(slide.mediaZoom || 100);
      els.mediaZoomVal.textContent = `${slide.mediaZoom || 100}%`;
      updateRangeFill(els.mediaZoom);

      els.mediaPosX.value = String(slide.mediaPosX ?? 50);
      els.mediaPosXVal.textContent = `${slide.mediaPosX ?? 50}%`;
      updateRangeFill(els.mediaPosX);

      els.mediaPosY.value = String(slide.mediaPosY ?? 50);
      els.mediaPosYVal.textContent = `${slide.mediaPosY ?? 50}%`;
      updateRangeFill(els.mediaPosY);
    }
  }

  // Video controls
  const isVideo = Boolean(mediaObj && mediaObj.type === 'video' && mediaObj.el);
  els.videoControls.classList.toggle('hidden', !isVideo);
  els.exportVideoBtn.disabled = !isVideo;
  bindVideoControls(isVideo ? mediaObj.el : null);

  // Body controls
  const isFullMedia = slide.layout === 'full-media';
  els.bodyControlsGroup.classList.toggle('hidden', isCover || isFullMedia);
  if (!isCover && !isFullMedia) {
    if (document.activeElement !== els.bodyTextInput) {
      els.bodyTextInput.value = slide.bodyText || '';
    }
    els.bodyFontSize.value = String(slide.fontSize || 33);
    els.bodyFontSizeVal.textContent = `${slide.fontSize || 33}px`;
    updateRangeFill(els.bodyFontSize);

    els.bodyLineHeight.value = String(slide.lineHeight || 1.8);
    els.bodyLineHeightVal.textContent = Number(slide.lineHeight || 1.8).toFixed(2);
    updateRangeFill(els.bodyLineHeight);

    els.bodyAlignSelect.value = slide.textAlign || 'justify';
    els.bodyTextColor.value = slide.textColor || '#020309';
    els.bodyTextColorHex.textContent = (slide.textColor || '#020309').toUpperCase();

    els.cardOpacityGroup.classList.toggle('hidden', slide.layout !== 'framed-text');
    const opacityPct = Math.round((slide.cardOpacity ?? 0.9) * 100);
    els.cardOpacity.value = String(opacityPct);
    els.cardOpacityVal.textContent = `${opacityPct}%`;
    updateRangeFill(els.cardOpacity);
  }

  // Block Color & Footer
  els.bgControlsGroup.classList.toggle('hidden', isCover);
  if (!isCover) {
    els.slideBgColorField.classList.toggle('hidden', isFullMedia);
    els.slideBgColor.value = slide.bgColor || '#F6F5F5';
    els.slideBgColorHex.textContent = (slide.bgColor || '#F6F5F5').toUpperCase();
    markActiveSwatch(els.slideBgSwatches, slide.bgColor);
    els.matchSlideBgBtn.disabled = !mediaObj;
    els.footerToneSelect.value = slide.footerTone || 'auto';
  }
}

function bindVideoControls(vid) {
  if (activeVideoListenersCleanup) {
    activeVideoListenersCleanup();
    activeVideoListenersCleanup = null;
  }
  if (!vid) return;

  const updateUI = () => {
    els.videoPlayPauseBtn.textContent = vid.paused ? '播放' : '暫停';
    els.videoMuteBtn.textContent = vid.muted ? '靜音中' : '聲音開啟';
    els.videoScrubber.max = String(vid.duration || 1);
    els.videoScrubber.value = String(vid.currentTime || 0);
    els.videoTimeVal.textContent = `${(vid.currentTime || 0).toFixed(1)}s`;
    updateRangeFill(els.videoScrubber);
  };

  vid.addEventListener('play', updateUI);
  vid.addEventListener('pause', updateUI);
  vid.addEventListener('timeupdate', updateUI);
  vid.addEventListener('loadedmetadata', updateUI);
  updateUI();

  activeVideoListenersCleanup = () => {
    vid.removeEventListener('play', updateUI);
    vid.removeEventListener('pause', updateUI);
    vid.removeEventListener('timeupdate', updateUI);
    vid.removeEventListener('loadedmetadata', updateUI);
  };
}

function handleMediaFile(file) {
  const targetIndex = store.state.activeIndex;
  const activeSlide = store.state.slides[targetIndex];
  if (!activeSlide || !hasMediaZone(activeSlide.layout)) {
    showToast('此版面沒有媒體區域，請切換為上圖下文或上文下圖', true);
    return;
  }

  const isVideo = file.type.startsWith('video/');
  const isImage = file.type.startsWith('image/');
  if (!isVideo && !isImage) {
    showToast('請上傳圖片或影片檔案 (JPG, PNG, WebP, MP4, MOV, WebM)', true);
    return;
  }

  const url = URL.createObjectURL(file);
  if (isVideo) {
    const vid = document.createElement('video');
    vid.src = url;
    vid.loop = true;
    vid.muted = true;
    vid.playsInline = true;
    vid.autoplay = true;
    let colorMatched = false;

    vid.onloadeddata = () => {
      if (!colorMatched && activeSlide.layout !== 'full-media' && store.state.global.autoMatchColor !== false) {
        colorMatched = true;
        applyMatchedColorForSlide(targetIndex, { type: 'video', el: vid }, true);
      }
    };
    vid.onloadedmetadata = () => {
      vid.play().catch(() => {});
      store.setMedia(activeSlide.id, {
        type: 'video',
        url,
        fileName: file.name,
        el: vid,
        width: vid.videoWidth,
        height: vid.videoHeight,
      });
      showToast(`已載入影片：${file.name}`);
    };
    vid.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('影片格式無法解碼，請嘗試 MP4 (H.264) 或 WebM', true);
    };
  } else {
    const img = new Image();
    img.src = url;
    img.onload = () => {
      const mediaObj = {
        type: 'image',
        url,
        fileName: file.name,
        el: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
      };
      store.setMedia(activeSlide.id, mediaObj);
      if (activeSlide.layout !== 'full-media' && store.state.global.autoMatchColor !== false) {
        applyMatchedColorForSlide(targetIndex, mediaObj, true);
      } else {
        showToast(`已載入圖片：${file.name}`);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('圖片無法讀取', true);
    };
  }
}

function setViewMode(mode) {
  viewMode = mode;
  const isSingle = mode === 'single';
  els.viewSingleBtn.classList.toggle('active', isSingle);
  els.viewSingleBtn.setAttribute('aria-selected', String(isSingle));
  els.viewGridBtn.classList.toggle('active', !isSingle);
  els.viewGridBtn.setAttribute('aria-selected', String(!isSingle));
  els.stageSingle.classList.toggle('hidden', !isSingle);
  els.stageGrid.classList.toggle('hidden', isSingle);
  if (isSingle) {
    renderStage();
  } else {
    renderGrid();
  }
}

function renderAll() {
  renderThumbnails();
  syncControls();
  if (viewMode === 'single') {
    renderStage();
  } else {
    renderGrid();
  }
}

function wireEvents() {
  // Build the 9-color brand swatch grids
  buildBrandSwatches(els.coverBarSwatches, (hex) => {
    store.updateGlobal({
      coverBarColor: hex,
      coverTitleColor: getContrastTextColor(hex),
    });
  });
  buildBrandSwatches(els.slideBgSwatches, (hex) => {
    store.updateActiveSlide({
      bgColor: hex,
      textColor: getContrastTextColor(hex),
    });
  });

  // Accordion collapse toggles
  document.querySelectorAll('.accordion-header').forEach((header) => {
    header.addEventListener('click', () => {
      const section = header.closest('.accordion-section');
      const collapsed = section.classList.toggle('collapsed');
      header.setAttribute('aria-expanded', String(!collapsed));
    });
  });

  // Cover category filter tabs
  els.coverCategoryTabs.querySelectorAll('.cat-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      coverCategoryFilter = tab.dataset.cat || 'all';
      els.coverCategoryTabs.querySelectorAll('.cat-tab').forEach((b) => {
        b.classList.toggle('active', b === tab);
      });
      renderCoverPresets();
    });
  });

  store.subscribe(() => renderAll());

  // View Switch
  els.viewSingleBtn.addEventListener('click', () => setViewMode('single'));
  els.viewGridBtn.addEventListener('click', () => setViewMode('grid'));
  els.randomizeAllColorsBtn.addEventListener('click', () => {
    store.randomizeAllColors();
    showToast('已為全套貼文隨機套用 9 款品牌底色');
  });

  // Stage Navigation
  els.prevSlideBtn.addEventListener('click', () => store.setActiveIndex(store.state.activeIndex - 1));
  els.nextSlideBtn.addEventListener('click', () => store.setActiveIndex(store.state.activeIndex + 1));

  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowLeft') store.setActiveIndex(store.state.activeIndex - 1);
    if (e.key === 'ArrowRight') store.setActiveIndex(store.state.activeIndex + 1);
  });

  const ro = new ResizeObserver(() => updateStageScale());
  ro.observe(els.stageViewport);

  // Left sidebar actions
  els.addSlideBtn.addEventListener('click', () => store.addSlide());
  els.addFullMediaBtn.addEventListener('click', () => store.addFullMediaSlide());
  els.autoAlternateBtn.addEventListener('click', () => {
    store.applyAlternatingPattern();
    showToast('已套用「上圖下文 / 上文下圖」交錯排列');
  });

  // Global & Cover controls
  els.coverTitleInput.addEventListener('input', (e) => {
    store.updateGlobal({ coverTitle: e.target.value });
  });
  els.coverTitleColor.addEventListener('input', (e) => {
    store.updateGlobal({ coverTitleColor: e.target.value });
  });
  els.coverBarColor.addEventListener('input', (e) => {
    store.updateGlobal({
      coverBarColor: e.target.value,
      coverTitleColor: getContrastTextColor(e.target.value),
    });
  });
  els.randomCoverBarBtn.addEventListener('click', () => {
    const hex = store.randomizeSlideColor(0);
    if (hex) showToast(`隨機封面色塊：${hex}`);
  });
  els.matchCoverBarBtn.addEventListener('click', () => {
    const coverSlide = store.state.slides[0];
    const coverMedia = coverSlide ? store.getMedia(coverSlide.id) : null;
    if (coverMedia) applyMatchedColorForSlide(0, coverMedia, true);
  });
  els.coverTitleSize.addEventListener('input', (e) => {
    updateRangeFill(e.target);
    store.updateGlobal({ coverTitleSize: Number(e.target.value) });
  });
  els.coverTitleWeight.addEventListener('change', (e) => {
    store.updateGlobal({ coverTitleWeight: Number(e.target.value) });
  });
  els.coverTitleLineHeight.addEventListener('input', (e) => {
    updateRangeFill(e.target);
    store.updateGlobal({ coverTitleLineHeight: Number(e.target.value) });
  });
  els.showCoverFooter.addEventListener('change', (e) => {
    store.updateGlobal({ showCoverFooter: e.target.checked });
  });
  els.autoMatchColor.addEventListener('change', (e) => {
    store.updateGlobal({ autoMatchColor: e.target.checked });
  });

  // Cover title color quick swatches
  document.querySelectorAll('.swatch-row[data-target="coverTitleColor"] .swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.updateGlobal({ coverTitleColor: btn.dataset.color });
    });
  });

  // Current slide layout
  els.slideLayoutSelect.addEventListener('change', (e) => {
    const nextLayout = e.target.value;
    const patch = { layout: nextLayout };
    if (nextLayout === 'intro' && store.getActiveSlide().fontSize === 33) {
      patch.fontSize = 49.5;
    } else if (nextLayout !== 'intro' && store.getActiveSlide().fontSize === 49.5) {
      patch.fontSize = 33;
    }
    store.updateActiveSlide(patch);
  });

  // Media upload dropzone
  els.mediaDropzone.addEventListener('click', (e) => {
    if (e.target === els.removeMediaBtn) return;
    els.mediaFileInput.click();
  });
  els.mediaDropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      els.mediaFileInput.click();
    }
  });
  els.mediaDropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    els.mediaDropzone.classList.add('dragover');
  });
  els.mediaDropzone.addEventListener('dragleave', () => {
    els.mediaDropzone.classList.remove('dragover');
  });
  els.mediaDropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    els.mediaDropzone.classList.remove('dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleMediaFile(file);
  });

  els.mediaFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handleMediaFile(file);
    e.target.value = '';
  });

  els.removeMediaBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const active = store.getActiveSlide();
    if (active) store.clearMedia(active.id);
  });

  // Framing controls
  els.mediaFitSelect.addEventListener('change', (e) => store.updateActiveSlide({ mediaFit: e.target.value }));
  els.mediaZoom.addEventListener('input', (e) => {
    updateRangeFill(e.target);
    store.updateActiveSlide({ mediaZoom: Number(e.target.value) });
  });
  els.mediaPosX.addEventListener('input', (e) => {
    updateRangeFill(e.target);
    store.updateActiveSlide({ mediaPosX: Number(e.target.value) });
  });
  els.mediaPosY.addEventListener('input', (e) => {
    updateRangeFill(e.target);
    store.updateActiveSlide({ mediaPosY: Number(e.target.value) });
  });

  // Video controls
  els.videoPlayPauseBtn.addEventListener('click', () => {
    const media = store.getMedia(store.getActiveSlide()?.id);
    if (!media || media.type !== 'video') return;
    if (media.el.paused) {
      media.el.play().catch(() => {});
    } else {
      media.el.pause();
    }
  });

  els.videoMuteBtn.addEventListener('click', () => {
    const media = store.getMedia(store.getActiveSlide()?.id);
    if (!media || media.type !== 'video') return;
    media.el.muted = !media.el.muted;
    els.videoMuteBtn.textContent = media.el.muted ? '靜音中' : '聲音開啟';
  });

  els.videoScrubber.addEventListener('input', (e) => {
    const media = store.getMedia(store.getActiveSlide()?.id);
    if (!media || media.type !== 'video') return;
    media.el.pause();
    media.el.currentTime = Number(e.target.value);
    updateRangeFill(e.target);
  });

  // Body & Typography
  els.bodyTextInput.addEventListener('input', (e) => store.updateActiveSlide({ bodyText: e.target.value }));
  els.bodyFontSize.addEventListener('input', (e) => {
    updateRangeFill(e.target);
    store.updateActiveSlide({ fontSize: Number(e.target.value) });
  });
  els.bodyLineHeight.addEventListener('input', (e) => {
    updateRangeFill(e.target);
    store.updateActiveSlide({ lineHeight: Number(e.target.value) });
  });
  els.bodyAlignSelect.addEventListener('change', (e) => store.updateActiveSlide({ textAlign: e.target.value }));
  els.bodyTextColor.addEventListener('input', (e) => store.updateActiveSlide({ textColor: e.target.value }));
  els.autoTextContrastBtn.addEventListener('click', () => {
    const active = store.getActiveSlide();
    if (active) store.updateActiveSlide({ textColor: getContrastTextColor(active.bgColor) });
  });
  els.cardOpacity.addEventListener('input', (e) => {
    updateRangeFill(e.target);
    store.updateActiveSlide({ cardOpacity: Number(e.target.value) / 100 });
  });

  // Block color & footer
  els.slideBgColor.addEventListener('input', (e) => {
    store.updateActiveSlide({
      bgColor: e.target.value,
      textColor: getContrastTextColor(e.target.value),
    });
  });
  els.randomSlideBgBtn.addEventListener('click', () => {
    const hex = store.randomizeSlideColor(store.state.activeIndex);
    if (hex) showToast(`隨機底色塊：${hex}`);
  });
  els.matchSlideBgBtn.addEventListener('click', () => {
    const active = store.getActiveSlide();
    const media = active ? store.getMedia(active.id) : null;
    if (media) applyMatchedColorForSlide(store.state.activeIndex, media, true);
  });
  els.footerToneSelect.addEventListener('change', (e) => store.updateActiveSlide({ footerTone: e.target.value }));

  // Exports & Reset
  els.resetBtn.addEventListener('click', () => {
    store.resetToDefaults();
    showToast('已還原為預設範本');
  });

  els.exportPngBtn.addEventListener('click', async () => {
    const { slides, activeIndex, global } = store.state;
    const slide = slides[activeIndex];
    try {
      els.exportPngBtn.disabled = true;
      await exportSlidePng(slide, activeIndex, slides.length, global, store.getFooterTitle(), store.getMedia(slide.id));
      showToast(`已匯出第 ${activeIndex + 1} 頁 PNG (1080×1350)`);
    } catch (err) {
      showToast(err.message || '匯出失敗', true);
    } finally {
      els.exportPngBtn.disabled = false;
    }
  });

  els.exportZipBtn.addEventListener('click', async () => {
    try {
      els.exportZipBtn.disabled = true;
      els.exportZipBtn.textContent = '打包匯出中...';
      await exportAllZip(store.state, store.mediaStore, store.getFooterTitle());
      showToast(`已匯出全部 ${store.state.slides.length} 張 PNG (ZIP)`);
    } catch (err) {
      showToast(err.message || '匯出 ZIP 失敗', true);
    } finally {
      els.exportZipBtn.disabled = false;
      els.exportZipBtn.textContent = '↓ 匯出全部頁面 (ZIP)';
    }
  });

  els.exportVideoBtn.addEventListener('click', async () => {
    const { slides, activeIndex, global } = store.state;
    const slide = slides[activeIndex];
    const mediaObj = store.getMedia(slide.id);
    try {
      els.exportVideoBtn.disabled = true;
      els.exportVideoBtn.textContent = '錄製 0%';
      await exportSlideVideo(slide, activeIndex, slides.length, global, store.getFooterTitle(), mediaObj, (pct) => {
        els.exportVideoBtn.textContent = `錄製 ${pct}%`;
      });
      showToast(`已匯出第 ${activeIndex + 1} 頁 1080×1350 WebM 影片`);
    } catch (err) {
      showToast(err.message || '影片匯出失敗', true);
    } finally {
      els.exportVideoBtn.textContent = '匯出影片';
      const currentMedia = store.getMedia(store.getActiveSlide()?.id);
      els.exportVideoBtn.disabled = !(currentMedia && currentMedia.type === 'video');
    }
  });
}

async function init() {
  ensureAssetsLoaded(store.state.global.coverTemplateId).catch(() => {});
  wireEvents();
  renderAll();
}

init();
