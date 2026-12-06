// 五级合并纯函数（youshop 侧，与 nshop 同一套语义）：
// L0 全局默认（代码内建） ← L1 全局配置(ShopGlobalConfig) ← L2 风格模板(ShopTemplate)
//   ← L3 店铺覆盖(channel customFields) ← L4 页面/模块内建默认（各页消费方）
// 合并规则：逐级深合并，未配置项回退上一级；数组/标量直接覆盖。

import { PALETTE_PRESETS } from './palette-presets';
import type { PaletteToken } from './palette-presets';

export interface ThemeTokens {
  primaryColor?: string;
  accentColor?: string;
  radius?: number | string;
  [key: string]: unknown;
}

export interface ThemePaletteData {
  scheme?: string;
  name?: string;
  tokens?: PaletteToken;
}

export interface ShopGlobalConfigData {
  id?: string;
  app?: string;
  themeTokens?: Record<string, any> | null;
  defaults?: Record<string, any> | null;
}

export interface ShopTemplateData {
  id?: string;
  name?: string;
  app?: string;
  theme?: Record<string, any> | null;
  pages?: Record<string, any> | null;
  version?: number;
  enabled?: boolean;
}

/** 页面 key → L3 店铺覆盖 channel.customFields 字段名 */
export const PAGE_CF_FIELD: Record<string, string> = {
  product: 'detailConfig',
  home: 'shopContent',
  category: 'pageCategoryConfig',
  cart: 'pageCartConfig',
  profile: 'pageProfileConfig',
};

function isPlainObject(v: unknown): v is Record<string, any> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** 深合并：仅普通对象递归合并；数组/标量直接覆盖；null/undefined 跳过 */
export function deepMerge<T extends Record<string, any>>(
  ...sources: (T | null | undefined)[]
): T {
  const out: Record<string, any> = {};
  for (const src of sources) {
    if (!isPlainObject(src)) continue;
    for (const [k, v] of Object.entries(src)) {
      if (v === undefined || v === null) continue;
      if (isPlainObject(v) && isPlainObject(out[k])) {
        out[k] = deepMerge(out[k], v);
      } else {
        out[k] = v;
      }
    }
  }
  return out as T;
}

/** 解析模板 theme 中的配色：优先按 palette.scheme 从预设查询并展开 tokens；
 *  无 scheme 或未知 scheme → 回退 {}，有 scheme 且带显式 tokens 时二者并存（显式覆盖预设）。 */
export function resolvePaletteTokens(template: ShopTemplateData | null): PaletteToken | null {
  const palette = template?.theme?.palette as ThemePaletteData | null | undefined;
  if (!palette || typeof palette !== 'object') return null;
  const preset = typeof palette.scheme === 'string' ? PALETTE_PRESETS[palette.scheme] : undefined;
  const presetTokens = preset ? preset.tokens : {};
  return deepMerge<PaletteToken>({}, presetTokens, palette.tokens ?? null);
}

/** 解析渠道 L3 令牌覆盖（Vendure text customField）；坏 JSON/非对象 → null（视为不覆盖） */
export function parseThemeTokensOverride(raw: string | null | undefined): Record<string, any> | null {
  return parseJsonText(raw);
}

/** 主题令牌合并：L1 全局 themeTokens ← L2 模板（palette 展开 + 显式 theme）← L3 店铺覆盖 */
export function mergeThemeTokens(
  globalConfig: ShopGlobalConfigData | null,
  template: ShopTemplateData | null,
  channelThemeOverride?: Record<string, any> | null,
): ThemeTokens {
  return deepMerge<ThemeTokens>(
    {},
    globalConfig?.themeTokens ?? null,
    resolvePaletteTokens(template),
    template?.theme ?? null,
    channelThemeOverride ?? null,
  );
}

/** 解析店铺覆盖 JSON 字符串（Vendure text customField）；坏 JSON/非对象 → null */
export function parseJsonText(raw: string | null | undefined): Record<string, any> | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return isPlainObject(v) ? v : null;
  } catch {
    return null;
  }
}

/** 单页五级合并：L0 {} ← L1 defaults[page] ← L2 template.pages[page] ← L3 店铺覆盖 JSON */
export function mergePageConfig(
  globalConfig: ShopGlobalConfigData | null,
  template: ShopTemplateData | null,
  channelCfs: Record<string, any> | null,
  page: string,
): Record<string, any> | null {
  const field = PAGE_CF_FIELD[page];
  const shopRaw = field ? channelCfs?.[field] ?? null : null;
  const shop =
    typeof shopRaw === 'string'
      ? parseJsonText(shopRaw)
      : isPlainObject(shopRaw)
        ? shopRaw
        : null;
  const merged = deepMerge(
    {},
    globalConfig?.defaults?.[page] ?? null,
    template?.pages?.[page] ?? null,
    shop,
  );
  return Object.keys(merged).length ? merged : null;
}

/** 版式注册白名单（与 src/templates/layouts.ts LAYOUT_COMPONENTS 同步；'dynamic' = 积木装修渲染器） */
export const KNOWN_LAYOUTS = ['default', 'fresh', 'marketplace', 'dynamic', 'usemall', 'platform'] as const;
export type HomeLayout = (typeof KNOWN_LAYOUTS)[number];

// ===== 平台聚合首页（仿美团）· 五级可回退配置 =====
// L0 代码内建默认（本文件 PLATFORM_DEFAULT_CONFIG）
// ← L1 全局配置 ShopGlobalConfig.defaults.platform
// ← L2 风格模板 ShopTemplate.pages.platform
// ← L3 店铺覆盖 channel.customFields.platformContent（JSON 文本）
// ← L4 模板组件内各字段兜底
// 合并规则与店铺首页一致：逐级深合并，数组/标量直接覆盖，null/undefined 跳过。

/** 平台首页行业大类（food 不生成频道卡，统一从外卖入口进入） */
export const PLATFORM_GROUPS = ['food', 'leisure', 'life', 'other'] as const;
export type PlatformGroup = (typeof PLATFORM_GROUPS)[number];

/** 平台首页可显隐的区块 key（运营可整体下架某一区块，未配置视为显示） */
export const PLATFORM_MODULE_KEYS = [
  'notice',
  'nav',
  'banner',
  'coupon',
  'ad',
  'channels',
  'nearby',
  'hot',
  'recommend',
] as const;
export type PlatformModuleKey = (typeof PLATFORM_MODULE_KEYS)[number];

export interface PlatformBannerSlide {
  title: string;
  subtitle?: string;
  /** 有图用图，无图回退 CSS 渐变 */
  image?: string;
  link?: string;
  /** 渐变背景（CSS 值），未配置用主题色 */
  background?: string;
  /** 投放开始时间（ISO/`YYYY-MM-DDTHH:mm`），留空表示立即生效 */
  startAt?: string;
  /** 投放结束时间（同上），留空表示长期有效 */
  endAt?: string;
  /** 是否启用（默认 true；关闭后首页不展示该 Banner，配置保留便于随时恢复） */
  enabled?: boolean;
}

export interface PlatformNavItem {
  label: string;
  /** 首字图标（无 image 时展示） */
  short?: string;
  image?: string;
  /** 站内路由（/pages/...）或外部地址；/waimai/ 表示外卖子应用 */
  link: string;
  /** 是否启用（默认 true；关闭后首页不展示该入口，配置保留便于随时恢复） */
  enabled?: boolean;
  /** 角标文案（如「新」「热」），留空不展示 */
  badge?: string;
}

export interface PlatformCouponItem {
  amount: string;
  title: string;
  desc?: string;
  /** 点击跳转：站内路由 / 外链；留空则不可点击 */
  link?: string;
  /** 投放开始时间（ISO/`YYYY-MM-DDTHH:mm`），留空表示立即生效 */
  startAt?: string;
  /** 投放结束时间（同上），留空表示长期有效 */
  endAt?: string;
  /** 是否启用（默认 true；关闭后首页不展示，不影响已发券） */
  enabled?: boolean;
}

export interface PlatformChannelCard {
  group: Exclude<PlatformGroup, 'food'>;
  label: string;
  sub?: string;
  link: string;
  /** 是否启用（默认 true；关闭后首页不展示该频道卡，配置保留便于随时恢复） */
  enabled?: boolean;
}

/** 首页广告位投放（运营售卖位）：素材 + 跳转 + 排期 + 启停 */
export interface PlatformAdItem {
  /** 投放 ID：埋点与后台统计维度（新增时自动生成，老数据缺省时按序号补齐） */
  id: string;
  title: string;
  subtitle?: string;
  /** 素材图（无图回退主题色底 + 标题） */
  image?: string;
  /** 点击跳转：站内路由 / 外链 / `/waimai/` / `/?tenant=<code>` 店铺首页 */
  link: string;
  /** 投放开始时间（ISO/`YYYY-MM-DDTHH:mm`），留空表示立即生效 */
  startAt?: string;
  /** 投放结束时间（同上），留空表示长期有效 */
  endAt?: string;
  /** 是否启用（默认 true；暂停投放不影响已记录统计） */
  enabled?: boolean;
}

/** 公告单条（多条按序轮播） */
export interface PlatformNoticeItem {
  text: string;
  /** 点击跳转：站内路由 / 外链 / `/?tenant=<code>`；留空不可点击 */
  link?: string;
}

/** 首页公告条（运营位）：文案 + 跳转 + 排期 + 启停；未启用或无有效文案时不展示 */
export interface PlatformNotice {
  enabled?: boolean;
  text?: string;
  /** 左侧角标文案（默认「公告」；留空回退默认） */
  tag?: string;
  /** 点击跳转：站内路由 / 外链 / `/?tenant=<code>`；留空不可点击 */
  link?: string;
  /** 多条公告按序轮播；为空时回退 text/link 单条 */
  items?: PlatformNoticeItem[];
  /** 投放开始时间（ISO/`YYYY-MM-DDTHH:mm`），留空表示立即生效 */
  startAt?: string;
  /** 投放结束时间（同上），留空表示长期有效 */
  endAt?: string;
  /** 多条轮播间隔（毫秒，默认 4000，夹紧 2000–10000） */
  interval?: number;
}

export interface PlatformPageConfig {
  /** 首页底部文案（默认「已经到底啦」；两端装饰横线自动保留） */
  footer?: { text?: string };
  /** 首页顶部标题（定位行右侧，默认「同城精选」） */
  header?: { title?: string };
  /** Banner：轮播条目 + 轮播间隔（毫秒，默认 4000，夹紧 2000–10000） */
  banner?: { slides?: PlatformBannerSlide[]; interval?: number };
  nav?: { items?: PlatformNavItem[] };
  /** 神券位：标题 + 更多入口（留空不展示该入口）+ 券列表（空列表自动隐藏区块） */
  coupon?: { title?: string; moreLink?: string; items?: PlatformCouponItem[] };
  /** 行业频道卡：是否展示「N 家店铺」数量文案（默认 true）+ 卡片列表 */
  channelCards?: { showCount?: boolean; items?: PlatformChannelCard[] };
  /** 首页广告位投放：标题 + 投放列表（空列表自动隐藏区块） */
  ad?: { title?: string; items?: PlatformAdItem[] };
  /** 搜索建议热词（运营可配置；留空时前端按行业与店铺名自动生成）+ 搜索框占位文案 + 按钮文案 */
  search?: { hotKeywords?: string[]; placeholder?: string; buttonText?: string };
  /** 今日热销：区块标题 + 更多入口（链接留空时不展示）+ 最多展示商品数（留空回退「今日热销」/10；数量夹紧 1–20）+ 销量文案模板（{n} 为数量占位；留空回退「已售 {n}」） */
  hot?: { title?: string; moreLink?: string; limit?: number; salesText?: string };
  /** 猜你喜欢：区块标题 + 更多入口（入口链接留空时不展示）+ 空态文案 + 卡片副标题后缀（默认「同城好店」） */
  recommend?: { title?: string; moreLink?: string; emptyText?: string; cardSubtitle?: string };
  /** 附近店铺：区块标题 + 「全部」入口（入口链接留空时不展示；未配置该对象时保留默认入口）+ 空态文案 */
  nearby?: { title?: string; moreLink?: string; emptyText?: string };
  /** 首页公告条（启停 + 文案 + 排期） */
  notice?: PlatformNotice;
  shop?: {
    nearbyLimit?: number;
    recommendLimit?: number;
    /** 附近店铺排序策略：distance 距离优先（默认，需定位成功；无定位回退综合）/ recommend 综合推荐 / rating 评分优先（无评分排后） */
    sortBy?: 'distance' | 'recommend' | 'rating';
    /** 店铺卡片推荐商品数量：1–10，默认 10（服务端最多返回 10 个，横向滑动展示） */
    goodsPerShop?: number;
    /** 店铺卡片是否展示距离文案（默认 true；无定位/无距离数据时本身不展示） */
    showDistance?: boolean;
    /** 店铺卡片右下入口文案：food（外卖）默认「去点单」，其他默认「进店」 */
    actionText?: { food?: string; other?: string };
    /** 店铺卡片营业状态文案：open 默认「营业中」，closed 默认「休息中」 */
    statusText?: { open?: string; closed?: string };
    /** 运营置顶店铺 code 列表：按顺序排在「附近店铺」「猜你喜欢」最前，不在列表中的忽略 */
    pinned?: string[];
    /** 运营屏蔽店铺 code 列表：从「附近店铺」「猜你喜欢」中过滤掉 */
    hidden?: string[];
  };
  /** 首页模块显示开关：false 隐藏对应区块；未配置视为显示（仅控制整块显隐，不改变块内数据） */
  modules?: Partial<Record<PlatformModuleKey, boolean>>;
  /** 首页模块展示顺序：仅影响区块视觉顺序；缺失的 key 按默认顺序补到末尾，未知 key 忽略 */
  modulesOrder?: PlatformModuleKey[];
}

/** L0：平台首页内建默认（无任何后台配置时即按此渲染） */
export const PLATFORM_DEFAULT_CONFIG: PlatformPageConfig = {
  banner: {
    slides: [
      { title: '同城好店 · 一站直达', subtitle: '外卖 / 休闲 / 生活服务', background: 'linear-gradient(135deg, #ff7a45 0%, #ff4d4f 100%)' },
      { title: '休闲娱乐 到店即享', subtitle: 'KTV · 洗浴 · 酒店民宿', background: 'linear-gradient(135deg, #7b61ff 0%, #b44dff 100%)' },
      { title: '生活服务 上门到家', subtitle: '维修 · 家政 · 教育培训', background: 'linear-gradient(135deg, #17b8a6 0%, #2f80ed 100%)' },
    ],
  },
  nav: {
    items: [
      { label: '外卖', short: '外', link: '/waimai/' },
      { label: '休闲娱乐', short: '娱', link: '/pages/category-group/index?group=leisure' },
      { label: '生活服务', short: '生', link: '/pages/category-group/index?group=life' },
      { label: '商超零售', short: '超', link: '/pages/category-group/index?group=other&industry=retail' },
      { label: '生鲜果蔬', short: '鲜', link: '/pages/category-group/index?group=other&industry=fresh' },
      { label: '酒店民宿', short: '酒', link: '/pages/category-group/index?group=leisure&industry=hotel' },
      { label: '美容美发', short: '美', link: '/pages/category-group/index?group=leisure&industry=beauty' },
      { label: '教育培训', short: '教', link: '/pages/category-group/index?group=life&industry=education' },
    ],
  },
  coupon: {
    title: '神券',
    items: [
      { amount: '¥10', title: '新客立减', desc: '满 30 可用', link: '/pkg-promotion/pages/coupons' },
      { amount: '¥20', title: '店铺专享', desc: '满 100 可用', link: '/pkg-promotion/pages/coupons' },
      { amount: '免配送', title: '外卖神券', desc: '限外卖订单', link: '/pkg-promotion/pages/coupons' },
    ],
  },
  channelCards: {
    showCount: true,
    items: [
      { group: 'leisure', label: '休闲娱乐', sub: 'KTV · 洗浴 · 酒店民宿', link: '/pages/category-group/index?group=leisure' },
      { group: 'life', label: '生活服务', sub: '维修 · 家政 · 教育培训', link: '/pages/category-group/index?group=life' },
      { group: 'other', label: '商超购物', sub: '零售 · 生鲜 · 其他', link: '/pages/category-group/index?group=other' },
    ],
  },
  shop: { nearbyLimit: 6, recommendLimit: 12, goodsPerShop: 10, showDistance: true, actionText: { food: '去点单', other: '进店' }, statusText: { open: '营业中', closed: '休息中' }, pinned: [], hidden: [] },
  ad: { title: '精选推广', items: [] },
  /** 今日热销销量文案模板：{n} 为数量占位（后台可覆盖） */
  hot: { salesText: '已售 {n}' },
  search: { hotKeywords: [] },
  notice: { enabled: false, text: '' },
  modules: {
    notice: true,
    nav: true,
    banner: true,
    coupon: true,
    ad: true,
    channels: true,
    nearby: true,
    hot: true,
    recommend: true,
  },
  modulesOrder: [...PLATFORM_MODULE_KEYS],
};

/** 平台首页五级合并：L0 内建 ← L1 defaults.platform ← L2 pages.platform ← L3 platformContent */
export function mergePlatformConfig(
  globalConfig: ShopGlobalConfigData | null,
  template: ShopTemplateData | null,
  channelCfs: Record<string, any> | null,
): PlatformPageConfig {
  return deepMerge<PlatformPageConfig>(
    {},
    PLATFORM_DEFAULT_CONFIG,
    (globalConfig?.defaults as any)?.platform ?? null,
    template?.pages?.platform ?? null,
    parseJsonText(channelCfs?.platformContent),
  );
}

/** layout 五级解析：L0 'default' ← L1 defaults.home.layout ← L2 pages.home.layout ← L3 displayTemplate；
 *  坏值/未知值回 'default'（纯函数，SSR/双端安全） */
export function resolveHomeLayout(
  globalConfig: ShopGlobalConfigData | null,
  template: ShopTemplateData | null,
  channelCfs: Record<string, any> | null,
): HomeLayout {
  const pick = (v: unknown): string | null =>
    typeof v === 'string' && v && KNOWN_LAYOUTS.includes(v as HomeLayout) ? v : null;
  const l1 = pick((globalConfig?.defaults as any)?.home?.layout);
  const l2 = pick(template?.pages?.home?.layout);
  const l3 = pick(channelCfs?.displayTemplate);
  return (l3 ?? l2 ?? l1 ?? 'default') as HomeLayout;
}
