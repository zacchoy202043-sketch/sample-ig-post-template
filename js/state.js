import { getContrastTextColor, pickRandomBrandColor } from './colorMatch.js';
import { createDefaultState, createFullMediaSlide, getCoverTemplate, getNextSlideDefaults } from './defaults.js';

const STORAGE_KEY = 'sample_ig_template_v3';

class Store {
  constructor() {
    this.state = this.loadState();
    this.mediaStore = new Map(); // slideId -> { type, url, fileName, el, width, height }
    this.listeners = new Set();
  }

  loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const fallback = createDefaultState();
      if (!parsed || !Array.isArray(parsed.slides) || parsed.slides.length === 0) {
        return fallback;
      }
      return {
        global: { ...fallback.global, ...(parsed.global || {}) },
        slides: parsed.slides.map((s) => ({
          ...fallback.slides[2],
          ...s,
        })),
        activeIndex: Math.min(Math.max(0, parsed.activeIndex || 0), parsed.slides.length - 1),
      };
    } catch {
      return createDefaultState();
    }
  }

  saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify(reason = 'update') {
    this.saveState();
    for (const fn of this.listeners) {
      fn(this.state, reason);
    }
  }

  getActiveSlide() {
    return this.state.slides[this.state.activeIndex] || this.state.slides[0];
  }

  getFooterTitle() {
    return (this.state.global.coverTitle || '').replace(/\s*\n+\s*/g, '');
  }

  setActiveIndex(index) {
    const clamped = Math.min(Math.max(0, index), this.state.slides.length - 1);
    if (clamped !== this.state.activeIndex) {
      this.state.activeIndex = clamped;
      this.notify('navigation');
    }
  }

  updateGlobal(patch) {
    this.state.global = { ...this.state.global, ...patch };
    this.notify('global');
  }

  setCoverTemplate(templateId) {
    const tpl = getCoverTemplate(templateId);
    this.state.global = {
      ...this.state.global,
      coverTemplateId: tpl.id,
      coverBarColor: tpl.defaultBarColor,
      coverTitleColor: tpl.defaultTitleColor,
    };
    this.notify('global');
  }

  updateSlide(index, patch) {
    const slide = this.state.slides[index];
    if (!slide) return;
    this.state.slides[index] = { ...slide, ...patch };
    this.notify('slide');
  }

  updateActiveSlide(patch) {
    this.updateSlide(this.state.activeIndex, patch);
  }

  randomizeSlideColor(index = this.state.activeIndex) {
    const slide = this.state.slides[index];
    if (!slide) return null;
    if (slide.layout === 'cover') {
      const nextHex = pickRandomBrandColor(this.state.global.coverBarColor);
      this.updateGlobal({
        coverBarColor: nextHex,
        coverTitleColor: getContrastTextColor(nextHex),
      });
      return nextHex;
    }
    const prevHex = index > 0 ? this.state.slides[index - 1].bgColor : slide.bgColor;
    const nextHex = pickRandomBrandColor(prevHex === slide.bgColor ? slide.bgColor : prevHex);
    this.updateSlide(index, {
      bgColor: nextHex,
      textColor: getContrastTextColor(nextHex),
    });
    return nextHex;
  }

  randomizeAllColors() {
    let prevHex = this.state.global.coverBarColor;
    const coverHex = pickRandomBrandColor(prevHex);
    this.state.global = {
      ...this.state.global,
      coverBarColor: coverHex,
      coverTitleColor: getContrastTextColor(coverHex),
    };
    prevHex = coverHex;

    this.state.slides = this.state.slides.map((s) => {
      if (s.layout === 'cover' || s.layout === 'full-media') return s;
      const nextHex = pickRandomBrandColor(prevHex);
      prevHex = nextHex;
      return {
        ...s,
        bgColor: nextHex,
        textColor: getContrastTextColor(nextHex),
      };
    });
    this.notify('colors');
  }

  addSlide(afterIndex = this.state.slides.length - 1) {
    const insertIdx = Math.min(Math.max(1, afterIndex + 1), this.state.slides.length);
    const newSlide = getNextSlideDefaults(this.state.slides);
    this.state.slides.splice(insertIdx, 0, newSlide);
    this.state.activeIndex = insertIdx;
    this.notify('structure');
    return newSlide;
  }

  addFullMediaSlide(afterIndex = this.state.slides.length - 1) {
    const insertIdx = Math.min(Math.max(1, afterIndex + 1), this.state.slides.length);
    const newSlide = createFullMediaSlide();
    this.state.slides.splice(insertIdx, 0, newSlide);
    this.state.activeIndex = insertIdx;
    this.notify('structure');
    return newSlide;
  }

  duplicateSlide(index) {
    const src = this.state.slides[index];
    if (!src) return;
    const copy = {
      ...src,
      id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      layout: src.layout === 'cover' ? 'media-top' : src.layout,
    };
    const insertIdx = index + 1;
    this.state.slides.splice(insertIdx, 0, copy);
    this.state.activeIndex = insertIdx;
    this.notify('structure');
  }

  deleteSlide(index) {
    if (index === 0 || this.state.slides.length <= 1) return;
    const [removed] = this.state.slides.splice(index, 1);
    if (removed) {
      this.clearMedia(removed.id, true);
    }
    if (this.state.activeIndex >= this.state.slides.length) {
      this.state.activeIndex = this.state.slides.length - 1;
    } else if (this.state.activeIndex > index) {
      this.state.activeIndex -= 1;
    }
    this.notify('structure');
  }

  moveSlide(fromIndex, toIndex) {
    if (fromIndex === 0 || toIndex === 0) return;
    if (fromIndex < 1 || toIndex < 1) return;
    if (fromIndex >= this.state.slides.length || toIndex >= this.state.slides.length) return;
    const activeId = this.getActiveSlide()?.id;
    const [item] = this.state.slides.splice(fromIndex, 1);
    this.state.slides.splice(toIndex, 0, item);
    if (activeId) {
      const nextIdx = this.state.slides.findIndex((s) => s.id === activeId);
      if (nextIdx !== -1) this.state.activeIndex = nextIdx;
    }
    this.notify('structure');
  }

  applyAlternatingPattern() {
    let expectTop = true;
    for (let i = 1; i < this.state.slides.length; i++) {
      const s = this.state.slides[i];
      if (s.layout === 'media-top' || s.layout === 'media-bottom') {
        s.layout = expectTop ? 'media-top' : 'media-bottom';
        expectTop = !expectTop;
      }
    }
    this.notify('structure');
  }

  setMedia(slideId, mediaObj) {
    this.clearMedia(slideId, true);
    this.mediaStore.set(slideId, mediaObj);
    this.notify('media');
  }

  getMedia(slideId) {
    return this.mediaStore.get(slideId) || null;
  }

  clearMedia(slideId, silent = false) {
    const existing = this.mediaStore.get(slideId);
    if (existing) {
      if (existing.type === 'video' && existing.el) {
        existing.el.pause();
        existing.el.removeAttribute('src');
        existing.el.load();
      }
      if (existing.url) {
        URL.revokeObjectURL(existing.url);
      }
      this.mediaStore.delete(slideId);
    }
    if (!silent) {
      this.notify('media');
    }
  }

  resetToDefaults() {
    for (const slideId of Array.from(this.mediaStore.keys())) {
      this.clearMedia(slideId, true);
    }
    localStorage.removeItem(STORAGE_KEY);
    this.state = createDefaultState();
    this.notify('reset');
  }
}

export const store = new Store();
