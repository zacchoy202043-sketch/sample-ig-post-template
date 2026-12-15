import { getContrastTextColor, getRelativeLuminance, hexToRgb, pickRandomBrandColor } from './colorMatch.js';

export { hexToRgb };

export const SLIDE_WIDTH = 1080;
export const SLIDE_HEIGHT = 1350;

export const LAYOUT_LABELS = {
  cover: '封面 Cover',
  intro: '引言大字頁',
  'media-top': '上圖下文',
  'media-bottom': '上文下圖',
  'framed-text': '全文框頁',
  'full-media': '全圖頁',
};

export const COVER_CATEGORIES = [
  { id: 'game', label: '動畫及遊戲' },
  { id: 'general', label: '雜文 General' },
  { id: 'film', label: '電影 Film' },
];

export const COVER_TEMPLATES = [
  {
    id: 'game-1',
    category: 'game',
    categoryLabel: '動畫及遊戲',
    label: '動畫遊戲 A',
    topStrip: 'assets/cover-top-strip.png',
    bottomStrip: 'assets/bottom-strip.png',
    defaultBarColor: '#D54231',
    defaultTitleColor: '#FFFFFF',
    bottomFooterTone: 'light',
  },
  {
    id: 'game-2',
    category: 'game',
    categoryLabel: '動畫及遊戲',
    label: '動畫遊戲 B',
    topStrip: 'assets/game-2-top.png',
    bottomStrip: 'assets/game-2-bottom.png',
    defaultBarColor: '#341200',
    defaultTitleColor: '#FFFFFF',
    bottomFooterTone: 'light',
  },
  {
    id: 'general-1',
    category: 'general',
    categoryLabel: '雜文 General',
    label: '雜文 A',
    topStrip: 'assets/general-1-top.png',
    bottomStrip: 'assets/general-1-bottom.png',
    defaultBarColor: '#D1E8CD',
    defaultTitleColor: '#020309',
    bottomFooterTone: 'dark',
  },
  {
    id: 'general-2',
    category: 'general',
    categoryLabel: '雜文 General',
    label: '雜文 B',
    topStrip: 'assets/general-2-top.png',
    bottomStrip: 'assets/general-2-bottom.png',
    defaultBarColor: '#FADE62',
    defaultTitleColor: '#020309',
    bottomFooterTone: 'dark',
  },
  {
    id: 'film-1',
    category: 'film',
    categoryLabel: '電影 Film',
    label: '電影 A',
    topStrip: 'assets/film-1-top.png',
    bottomStrip: 'assets/film-1-bottom.png',
    defaultBarColor: '#F1E1E1',
    defaultTitleColor: '#020309',
    bottomFooterTone: 'dark',
  },
  {
    id: 'film-2',
    category: 'film',
    categoryLabel: '電影 Film',
    label: '電影 B',
    topStrip: 'assets/film-2-top.png',
    bottomStrip: 'assets/film-2-bottom.png',
    defaultBarColor: '#C8EFFC',
    defaultTitleColor: '#020309',
    bottomFooterTone: 'dark',
  },
];

export function getCoverTemplate(id) {
  return COVER_TEMPLATES.find((t) => t.id === id) || COVER_TEMPLATES[0];
}

export const DEFAULT_GLOBAL = {
  coverTemplateId: 'game-1',
  coverTitle: '毒品之外：Rockstar Games\n的遊戲迷幻史',
  coverTitleColor: '#FFFFFF',
  coverTitleSize: 70,
  coverTitleWeight: 700,
  coverTitleLineHeight: 1.2,
  coverBarColor: '#D54231',
  showCoverFooter: false,
  autoMatchColor: true,
};

export function createDefaultSlides() {
  return [
    {
      id: 'slide-1',
      layout: 'cover',
      bgColor: '#211815',
      bodyText: '',
      fontSize: 33,
      lineHeight: 1.8,
      textAlign: 'justify',
      textColor: '#020309',
      cardOpacity: 0.9,
      footerTone: 'auto',
      mediaFit: 'cover',
      mediaZoom: 100,
      mediaPosX: 50,
      mediaPosY: 50,
    },
    {
      id: 'slide-2',
      layout: 'intro',
      bgColor: '#F6F5F5',
      bodyText:
        'SAMPLE辦過一場題為《哲學迷幻史》的讀書會，揭露哲學家為何鍾情於藥物體驗。在電子遊戲領域，Rockstar Games也以多款遊戲譜出屬於自己的藥物迷幻史。對他們而言，毒品並非犯罪遊戲的背景裝飾，而是刻畫遊戲故事脈絡不可或缺的元素。在Rockstar迷人的虛幻世界中，毒品究竟如何以微光點綴世界？',
      fontSize: 49.5,
      lineHeight: 1.8,
      textAlign: 'justify',
      textColor: '#020309',
      cardOpacity: 0.9,
      footerTone: 'auto',
      mediaFit: 'cover',
      mediaZoom: 100,
      mediaPosX: 50,
      mediaPosY: 50,
    },
    {
      id: 'slide-3',
      layout: 'media-top',
      bgColor: '#FADE62',
      bodyText:
        '在《碧血狂殺2》（Red Dead Redemption 2）的西部背景中，主角Arthur可以咀嚼可卡因口香糖（Cocaine Gum），獲得回復耐力等增益。乍看之下，這像是Rockstar為了貼合時代背景而創造的荒誕道具。實際上，在十九世紀末的美國，真的有一種名為Coca-Bola的可卡因咀嚼膏，主要用於協助戒酒、戒煙甚至是戒除鴉片依賴。諷刺的是，這件商品最後因為自身含有可卡因。',
      fontSize: 33,
      lineHeight: 1.8,
      textAlign: 'justify',
      textColor: '#020309',
      cardOpacity: 0.9,
      footerTone: 'auto',
      mediaFit: 'cover',
      mediaZoom: 100,
      mediaPosX: 50,
      mediaPosY: 50,
    },
    {
      id: 'slide-4',
      layout: 'media-bottom',
      bgColor: '#C8EFFC',
      bodyText:
        '來到《黑色洛城》（L.A.Noire）的戰後時期，當時美國正經歷一場大麻恐慌文化，媒體紛紛將大麻誇大為只要接觸就會陷入瘋狂、暴力甚至精神崩潰的「魔鬼毒品」。遊戲中有個DLC名為Reefer Madness（大麻狂熱），與1936年美國上映的反大麻宣傳電影同名。由於電影的戲劇情節過度誇張，後來人們重新觀看的時候，反而把它當成一部荒誕和帶有喜劇色彩的Cult片。Rockstar還特地發表官方聲明，表示DLC和這部電影沒有直接關係，',
      fontSize: 33,
      lineHeight: 1.8,
      textAlign: 'justify',
      textColor: '#020309',
      cardOpacity: 0.9,
      footerTone: 'auto',
      mediaFit: 'cover',
      mediaZoom: 100,
      mediaPosX: 50,
      mediaPosY: 50,
    },
    {
      id: 'slide-5',
      layout: 'framed-text',
      bgColor: '#F6F5F5',
      bodyText:
        '到了《俠盜獵車手V》（Grand Theft Auto V），想必你還記得遊戲裡陳先生那句半桶水的普通話台詞：「我操他媽的，真是爽翻了」，如同這句話所說，《GTA V》就像是嗑藥嗑爽後製作的產物，畢竟遊戲中的毒品描寫褪去了嚴肅的犯罪敘事色彩，多了三分幽默和惡搞。而且遊戲設定的年份是2013年的美國，恰好處於大麻合法化的轉折點，這或許只是巧合，但無法否認《GTA V》的風格確實變得更加戲謔。在支線任務Grass Roots（哈草戰士）裡，有三名主角吸食同一款大麻，卻彼此看見不同幻覺的有趣描寫。Michael看見了外星人，於是拿起機槍瘋狂掃射；Trevor則看到了一群小丑，拿起散彈槍大開殺戒；唯獨Franklin沒有看到幻覺，甚至還反嗆說這大麻味道淡得跟屎一樣。就像是在大麻的影響下，劇情開始變得荒誕和失序，但這其實只是Rockstar嘗試尋找另一種適合當代美國的諷刺手法。',
      fontSize: 33,
      lineHeight: 1.8,
      textAlign: 'justify',
      textColor: '#020309',
      cardOpacity: 0.9,
      footerTone: 'auto',
      mediaFit: 'cover',
      mediaZoom: 100,
      mediaPosX: 50,
      mediaPosY: 50,
    },
    {
      id: 'slide-6',
      layout: 'media-bottom',
      bgColor: '#F1E1E1',
      bodyText:
        '毒品從來不只是化學物質，而是一種社會產品，它的身份和象徵會隨時代、文化、經濟利益及權力結構而改變。Rockstar對毒品的描寫，也隨著時代背景不斷變化。或許從成癮的角度來看，他們的遊戲就像是電子大麻，無論在哪一個時代，總能掀起一股瘋狂的熱潮。剛發售的《GTA VI》，當中的毒品描寫又會譜出怎樣的樂章，就要留待現在的玩家告訴我們了。',
      fontSize: 33,
      lineHeight: 1.8,
      textAlign: 'justify',
      textColor: '#020309',
      cardOpacity: 0.9,
      footerTone: 'auto',
      mediaFit: 'cover',
      mediaZoom: 100,
      mediaPosX: 50,
      mediaPosY: 50,
    },
  ];
}

export function createDefaultState() {
  return {
    global: { ...DEFAULT_GLOBAL },
    slides: createDefaultSlides(),
    activeIndex: 0,
  };
}

export function hasMediaZone(layout) {
  return (
    layout === 'cover' ||
    layout === 'media-top' ||
    layout === 'media-bottom' ||
    layout === 'framed-text' ||
    layout === 'full-media'
  );
}

export function createFullMediaSlide() {
  return {
    id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layout: 'full-media',
    bgColor: '#020309',
    bodyText: '',
    fontSize: 33,
    lineHeight: 1.8,
    textAlign: 'justify',
    textColor: '#FFFFFF',
    cardOpacity: 0.9,
    footerTone: 'auto',
    mediaFit: 'cover',
    mediaZoom: 100,
    mediaPosX: 50,
    mediaPosY: 50,
  };
}

export function getNextSlideDefaults(slides) {
  let nextLayout = 'media-top';
  for (let i = slides.length - 1; i >= 0; i--) {
    if (slides[i].layout === 'media-top') {
      nextLayout = 'media-bottom';
      break;
    }
    if (slides[i].layout === 'media-bottom') {
      nextLayout = 'media-top';
      break;
    }
  }

  const prevBg = slides.length > 0 ? slides[slides.length - 1].bgColor : '';
  const nextBg = pickRandomBrandColor(prevBg);

  return {
    id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layout: nextLayout,
    bgColor: nextBg,
    bodyText: '在此輸入這一段落的內文文字。你可以隨時調整文字大小、行距與底色塊，並點擊黑色區域上傳對應的圖片或影片。',
    fontSize: 33,
    lineHeight: 1.8,
    textAlign: 'justify',
    textColor: getContrastTextColor(nextBg),
    cardOpacity: 0.9,
    footerTone: 'auto',
    mediaFit: 'cover',
    mediaZoom: 100,
    mediaPosX: 50,
    mediaPosY: 50,
  };
}

export function getFooterColors(slide, coverTemplate = COVER_TEMPLATES[0]) {
  if (slide.footerTone === 'light') {
    return {
      numColor: '#F6F5F5',
      titleColor: '#F6F5F5',
      overMedia: slide.layout === 'media-bottom' || slide.layout === 'full-media',
    };
  }
  if (slide.footerTone === 'dark') {
    return { numColor: '#020309', titleColor: '#020309', overMedia: false };
  }

  // Auto mode
  if (slide.layout === 'cover' || slide.layout === 'intro') {
    const isLightText = (coverTemplate?.bottomFooterTone || 'light') === 'light';
    const col = isLightText ? '#F6F5F5' : '#020309';
    return { numColor: col, titleColor: col, overMedia: false };
  }

  if (slide.layout === 'media-bottom' || slide.layout === 'full-media') {
    return { numColor: '#FFFFFF', titleColor: '#FFFFFF', overMedia: true };
  }

  const lum = getRelativeLuminance(slide.bgColor);
  if (lum < 0.35) {
    return { numColor: '#F6F5F5', titleColor: '#F6F5F5', overMedia: false };
  }
  return {
    numColor: '#020309',
    titleColor: '#020309',
    overMedia: false,
  };
}
