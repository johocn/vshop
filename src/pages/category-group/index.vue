<template>
  <view class="cg">
    <!-- 顶部返回 + 搜索 -->
    <view class="cg-head">
      <text class="cg-back" @click="goBack">‹</text>
      <view class="cg-search">
        <text class="cg-search__icon">⌕</text>
        <input
          v-model="keyword"
          class="cg-search__input"
          type="text"
          confirm-type="search"
          placeholder="搜索店铺、商品"
          placeholder-class="cg-search__ph"
          @focus="searchFocused = true"
          @blur="onSearchBlur"
          @confirm="applyFilters"
        />
        <text v-if="keyword" class="cg-search__clear" @click="clearKeyword">×</text>
      </view>
    </view>

    <!-- 定位：与平台首页共用定位基准（地址 > GPS > 手动城市），距离按该位置估算 -->
    <view class="cg-loc" @click="openLocSheet">
      <text class="cg-loc__pin">◎</text>
      <text
        class="cg-loc__label"
        :class="{ 'is-locating': locStatus === 'locating', 'is-failed': locStatus === 'failed' }"
      >{{ locText }}</text>
      <text v-if="locSourceText" class="cg-loc__tag">{{ locSourceText }}</text>
      <text class="cg-loc__switch">切换 ›</text>
    </view>

    <!-- 搜索建议：历史 + 热词 + 店铺直达 -->
    <SearchSuggest
      v-if="searchFocused"
      :keyword="keyword"
      :history="historyList"
      :hot="hotKeywords"
      :shops="suggestShops"
      @pick="pickSuggest"
      @pick-shop="openShop"
      @clear-history="clearHistory"
    />

    <!-- 大类切换 -->
    <scroll-view class="cg-tabs" scroll-x :show-scrollbar="false">
      <view
        v-for="t in tabs"
        :key="t.key"
        class="cg-tab"
        :class="{ active: group === t.key }"
        @click="switchGroup(t.key)"
      >
        {{ t.label }}
      </view>
    </scroll-view>

    <!-- 排序 + 结果数 -->
    <view class="cg-bar">
      <view class="cg-bar__sorts">
        <text
          v-for="s in sorts"
          :key="s.key"
          class="cg-sort"
          :class="{ active: sort === s.key }"
          @click="switchSort(s.key)"
        >
          {{ s.label }}
        </text>
      </view>
      <text class="cg-total">共 {{ total }} 家</text>
    </view>

    <!-- 细类筛选 -->
    <scroll-view class="cg-chips" scroll-x :show-scrollbar="false">
      <view class="cg-chip" :class="{ on: !industry }" @click="selectIndustry('')">全部细类</view>
      <view
        v-for="o in industryOptions"
        :key="o.key"
        class="cg-chip"
        :class="{ on: industry === o.key }"
        @click="selectIndustry(o.key)"
      >{{ o.label }}</view>
    </scroll-view>

    <!-- 价格 / 评分筛选（服务端过滤，结果数实时体现） -->
    <view class="cg-filter">
      <view class="cg-filter__row">
        <text class="cg-filter__label">价格</text>
        <scroll-view class="cg-filter__scroll" scroll-x :show-scrollbar="false">
          <view
            v-for="o in PRICE_OPTS"
            :key="o.key"
            class="cg-filter__chip"
            :class="{ on: priceRange === o.key }"
            @click="selectPrice(o.key)"
          >{{ o.label }}</view>
        </scroll-view>
      </view>
      <view class="cg-filter__row">
        <text class="cg-filter__label">评分</text>
        <view class="cg-filter__chips">
          <view
            v-for="o in RATING_OPTS"
            :key="o.key"
            class="cg-filter__chip"
            :class="{ on: ratingFilter === o.key }"
            @click="selectRating(o.key)"
          >{{ o.label }}</view>
        </view>
      </view>
      <view class="cg-filter__row">
        <text class="cg-filter__label">服务</text>
        <view class="cg-filter__chips">
          <text
            class="cg-filter__chip"
            :class="{ on: filterFreeDelivery }"
            @click="toggleFilter('free')"
          >免配送费</text>
          <text
            class="cg-filter__chip"
            :class="{ on: filterFast }"
            @click="toggleFilter('fast')"
          >30分钟内</text>
          <text
            class="cg-filter__chip"
            :class="{ on: filterPromo }"
            @click="toggleFilter('promo')"
          >有优惠</text>
        </view>
      </view>
    </view>

    <!-- 营业状态筛选 -->
    <view class="cg-status">
      <text
        v-for="o in STATUS_OPTS"
        :key="o.key"
        class="cg-status__item"
        :class="{ on: statusFilter === o.key }"
        @click="selectStatus(o.key)"
      >{{ o.label }}</text>
    </view>

    <!-- 商品结果（有关键词时展示，按店铺分组；点击直达商品详情） -->
    <view v-if="keyword.trim() && productGroups.length" class="cg-goods">
      <view v-for="g in productGroups" :key="g.shopCode" class="cg-goods__group">
        <view class="cg-goods__head">
          <text class="cg-goods__shop">{{ g.shopName }}</text>
          <text class="cg-goods__enter" @click="openShopByCode(g)">进店 ›</text>
        </view>
        <view class="cg-goods__grid">
          <view v-for="p in g.items" :key="p.id" class="cg-goods__item" @click="openProduct(p)">
            <view class="cg-goods__cover">
              <image v-if="p.image" :src="cdnImage(p.image, { width: 240 })" class="cg-goods__img" mode="aspectFill" />
              <text v-else class="cg-goods__char">{{ (p.name || '?').slice(0, 1) }}</text>
            </view>
            <text class="cg-goods__name">{{ p.name }}</text>
            <text class="cg-goods__price">¥{{ yuan(p.price) }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 列表（定位可用时展示距离；评分/起送价有数据才展示） -->
    <view v-if="items.length" class="cg-list">
      <view
        v-for="s in items"
        :key="s.code"
        class="cg-shop"
        :class="{ 'is-unserviceable': isUnserviceable(s) }"
        @click="onShopTap(s)"
      >
        <view class="cg-shop__logo" :class="'is-' + s.industryGroup">
          <image v-if="s.logo" :src="s.logo" class="cg-shop__img" mode="aspectFill" />
          <text v-else class="cg-shop__char">{{ s.displayName.slice(0, 1) }}</text>
        </view>
        <view class="cg-shop__info">
          <view class="cg-shop__title">
            <text class="cg-shop__name">{{ s.displayName }}</text>
            <text v-if="s.isOfficial" class="cg-shop__badge">官方</text>
          </view>
          <view class="cg-shop__meta">
            <text class="cg-shop__tag">{{ industryLabel(s.industryType) }}</text>
            <text class="cg-shop__dot">·</text>
            <text class="cg-shop__status" :class="{ closed: s.businessStatus === 'closed' }">
              {{ s.businessStatus === 'closed' ? '休息中' : '营业中' }}
            </text>
            <text v-if="distanceText(s)" class="cg-shop__dot">·</text>
            <text v-if="distanceText(s)" class="cg-shop__dist">{{ distanceText(s) }}</text>
          </view>
          <view v-if="econLine(s)" class="cg-shop__extra">{{ econLine(s) }}</view>
          <view v-if="s.promoTags?.length" class="cg-shop__promos">
            <text v-for="t in s.promoTags" :key="t" class="cg-shop__promo">{{ t }}</text>
          </view>
          <text v-if="isUnserviceable(s)" class="cg-shop__out">超出配送范围</text>
        </view>
        <text class="cg-shop__go">{{ s.industryGroup === 'food' ? '去点单' : '进店' }} ›</text>
      </view>
    </view>

    <view v-if="loading" class="cg-empty">正在加载…</view>
    <view v-else-if="!items.length" class="cg-empty">
      {{ keyword.trim() ? (productGroups.length ? '店铺结果为空，可查看上方商品结果' : '暂无匹配店铺') : '该筛选下暂无店铺' }}
    </view>
    <view v-else-if="finished" class="cg-end">— 已经到底啦 —</view>

    <PlatformLocationSheet
      v-model:visible="locSheetVisible"
      :label="locText"
      :source="locBase?.source || ''"
      :status="locStatus"
      :reason="locReason"
      @relocate="onRelocate"
      @pick-city="onPickCity"
      @pick-map="onPickMap"
    />
    <PlatformMapPicker
      v-model:visible="mapPickerVisible"
      :center="userLoc"
      @confirm="onMapConfirm"
    />
    <RegionPicker
      v-model:visible="regionPickerVisible"
      :init-province="locBase?.province || ''"
      :init-city="locBase?.city || ''"
      :init-district="locBase?.district || ''"
      @confirm="onPickRegion"
    />
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { onLoad, onReachBottom } from '@dcloudio/uni-app';
import { shopDiscovery, platformSearchProducts } from '../../api/queries/channel';
import { useTenantStore } from '../../stores/tenant';
import { useSearchHistory } from '../../composables/useSearchHistory';
import { reportError, track } from '../../utils/telemetry';
import { cdnImage } from '../../utils/image';
import { formatDeliveryFee, formatEta, formatSales } from '../../utils/shopDisplay';
import SearchSuggest from '../../components/SearchSuggest.vue';
import PlatformLocationSheet from '../../components/PlatformLocationSheet.vue';
import PlatformMapPicker from '../../components/PlatformMapPicker.vue';
import RegionPicker from '../../components/RegionPicker.vue';
import { usePlatformLocation } from '../../composables/usePlatformLocation';

const TABS = [
  { key: 'all', label: '全部' },
  { key: 'leisure', label: '休闲娱乐' },
  { key: 'life', label: '生活服务' },
  { key: 'other', label: '商超购物' },
];
const SORTS = [
  { key: 'recommend', label: '综合推荐' },
  { key: 'distance', label: '距离最近' },
  { key: 'name', label: '店铺名称' },
  { key: 'deliveryTime', label: '送达最快' },
];
const STATUS_OPTS = [
  { key: 'all', label: '全部状态' },
  { key: 'open', label: '营业中' },
  { key: 'closed', label: '休息中' },
];
/** 价格区间（元，按店铺起送/起售价）：空 key 表示不限，min/max 为闭区间 */
const PRICE_OPTS: Array<{ key: string; label: string; min?: number; max?: number }> = [
  { key: '', label: '不限' },
  { key: '0-50', label: '¥50以下', min: 0, max: 50 },
  { key: '50-100', label: '¥50-100', min: 50, max: 100 },
  { key: '100-200', label: '¥100-200', min: 100, max: 200 },
  { key: '200+', label: '¥200以上', min: 200 },
];
/** 评分下限（服务端 minRating） */
const RATING_OPTS = [
  { key: '', label: '不限' },
  { key: '4.0', label: '4.0分以上' },
  { key: '4.5', label: '4.5分以上' },
];
const INDUSTRY_LABEL: Record<string, string> = {
  catering: '外卖',
  entertainment: '休闲娱乐',
  beauty: '美容美发',
  hotel: '酒店民宿',
  service: '生活服务',
  education: '教育培训',
  retail: '商超零售',
  fresh: '生鲜果蔬',
  other: '其他',
};
/** 细类筛选：仅展示当前大类下的细类（餐饮统一走外卖，不在此列） */
const INDUSTRY_BY_GROUP: Record<string, string[]> = {
  all: ['entertainment', 'beauty', 'hotel', 'service', 'education', 'retail', 'fresh'],
  leisure: ['entertainment', 'beauty', 'hotel'],
  life: ['service', 'education'],
  other: ['retail', 'fresh'],
};

const tabs = TABS;
const sorts = SORTS;
const tenant = useTenantStore();
const group = ref('all');
const industry = ref('');
const keyword = ref('');
const sort = ref('recommend');
const statusFilter = ref('all');
const priceRange = ref('');
const ratingFilter = ref('');
/** 服务筛选（服务端过滤） */
const filterFreeDelivery = ref(false);
const filterFast = ref(false);
const filterPromo = ref(false);
/** 搜索建议面板：聚焦时展示（失焦延迟收起，保证建议项点击能命中） */
const searchFocused = ref(false);
const allItems = ref<any[]>([]);
/** 商品搜索结果（仅关键词非空时请求；按店铺分组展示在店铺列表上方） */
const products = ref<any[]>([]);
const loading = ref(false);
const visibleCount = ref(12);
const PAGE_SIZE = 12;
const { list: historyList, add: addHistory, clear: clearHistory } = useSearchHistory();
/** 同一关键词只上报一次搜索埋点（切换筛选/排序会复用关键词重新加载） */
let reportedKeyword = '';
/** 与平台首页共用定位基准（地址 > GPS > 手动城市）；首帧水合，距离不闪 */
const {
  base: locBase,
  coords: userLoc,
  approx: locApprox,
  label: locText,
  status: locStatus,
  reason: locReason,
  hydrate: hydrateLocation,
  autoResolve,
  relocate: relocateGps,
  applyRegion,
  applyPoint,
} = usePlatformLocation();
hydrateLocation();
const locSheetVisible = ref(false);
const regionPickerVisible = ref(false);
const mapPickerVisible = ref(false);
/** 定位来源标签（仅定位成功时展示） */
const locSourceText = computed(() => {
  const source = locBase.value?.source;
  if (source === 'gps') return 'GPS';
  if (source === 'address') return '默认地址';
  if (source === 'city') return '手动选择';
  return '';
});
/** 用户主动切换过排序后，定位完成不再覆盖其选择 */
let sortTouched = false;

/** 搜索建议店铺候选：与列表同源（运行时租户表） */
const suggestShops = computed(() =>
  (tenant.shopChannels ?? []).map((t) => ({
    code: t.code,
    name: t.name || (t.isDefault ? '平台自营店' : t.code),
    industryGroup: t.industryGroup,
  })),
);

/** 热门搜索：运营配置优先；留空时按行业名与店铺名自动生成（数据驱动，无需前端写死） */
const hotKeywords = computed(() => {
  const configured = (tenant.platformConfig?.search?.hotKeywords ?? [])
    .map((k) => String(k || '').trim())
    .filter(Boolean);
  if (configured.length) return [...new Set(configured)].slice(0, 10);
  const set = new Set<string>();
  for (const t of tenant.shopChannels ?? []) {
    if (t.industryType === 'catering') continue;
    const label = INDUSTRY_LABEL[t.industryType || ''];
    if (label) set.add(label);
  }
  for (const s of suggestShops.value) set.add(s.name);
  return [...set].filter(Boolean).slice(0, 8);
});

const industryOptions = computed(() =>
  (INDUSTRY_BY_GROUP[group.value] ?? []).map((k) => ({ key: k, label: INDUSTRY_LABEL[k] || k })),
);

function industryLabel(code?: string | null): string {
  if (!code) return '';
  return INDUSTRY_LABEL[code] || code;
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function distanceOf(s: any): number | null {
  if (!userLoc.value || !s?.geo) return null;
  return haversineKm(userLoc.value, s.geo);
}

function distanceText(s: any): string {
  const d = distanceOf(s);
  if (d == null) return '';
  const text = d < 1 ? `${Math.max(1, Math.round(d * 1000))}m` : `${d.toFixed(1)}km`;
  return locApprox.value ? `约${text}` : text;
}

/** 店铺是否超出配送范围：有定位且已配置配送半径时判定 */
function isUnserviceable(s: any): boolean {
  if (!userLoc.value || s?.serviceRadiusMeters == null) return false;
  const d = distanceOf(s);
  return d != null && d * 1000 > Number(s.serviceRadiusMeters);
}

/** 经济信息一行：评分/月售/起送/配送费/预计送达（无数据自动省略） */
function econLine(s: any): string {
  const parts: string[] = [];
  const rating = Number(s?.rating);
  if (Number.isFinite(rating) && rating > 0) parts.push(`★ ${rating.toFixed(1)}`);
  const sales = formatSales(s?.monthlySales);
  if (sales) parts.push(sales);
  if (typeof s?.minPrice === 'number' && s.minPrice > 0) parts.push(`起送 ¥${s.minPrice}`);
  const fee = formatDeliveryFee(s?.deliveryFee, s?.freeShippingThreshold);
  if (fee) parts.push(fee);
  const eta = formatEta(s?.deliveryMinutes);
  if (eta) parts.push(eta);
  return parts.join(' · ');
}

/** 点击店铺：超出配送范围时提示，不进入店铺 */
function onShopTap(s: any) {
  if (isUnserviceable(s)) {
    uni.showToast({ title: `「${s.displayName || s.name || s.code}」超出当前配送范围`, icon: 'none' });
    return;
  }
  openShop(s);
}

/** 客户端筛选/排序：细类与关键词走服务端，营业状态与距离排序在本地完成 */
const filtered = computed(() => {
  let list = allItems.value;
  if (statusFilter.value !== 'all') {
    list = list.filter((s) =>
      statusFilter.value === 'closed' ? s.businessStatus === 'closed' : s.businessStatus !== 'closed',
    );
  }
  if (sort.value === 'name') {
    list = [...list].sort((a, b) => String(a.displayName || a.code).localeCompare(String(b.displayName || b.code)));
  } else if (sort.value === 'distance' && userLoc.value) {
    list = [...list].sort((a, b) => {
      const da = distanceOf(a);
      const db = distanceOf(b);
      if (da == null && db == null) return 0;
      if (da == null) return 1;
      if (db == null) return -1;
      return da - db;
    });
  }
  return list;
});

const items = computed(() => filtered.value.slice(0, visibleCount.value));
const total = computed(() => filtered.value.length);
const finished = computed(() => visibleCount.value >= filtered.value.length);

/** 商品结果按店铺聚合：同店商品归到一组，组内保持服务端排序 */
const productGroups = computed(() => {
  const map = new Map<string, { shopCode: string; shopName: string; items: any[] }>();
  for (const p of products.value) {
    const key = String(p.shopCode || '');
    if (!key) continue;
    let g = map.get(key);
    if (!g) {
      g = { shopCode: key, shopName: p.shopName || key, items: [] };
      map.set(key, g);
    }
    g.items.push(p);
  }
  return [...map.values()];
});

async function load() {
  if (loading.value) return;
  loading.value = true;
  const price = PRICE_OPTS.find((o) => o.key === priceRange.value);
  const kw = keyword.value.trim();
  try {
    // 店铺结果与商品结果并行请求；商品搜索失败只影响商品区块，不影响店铺列表
    const [res, prod] = await Promise.all([
      shopDiscovery({
        group: group.value,
        industry: industry.value || undefined,
        keyword: keyword.value.trim() || undefined,
        sort: sort.value,
        page: 1,
        pageSize: 50,
        priceMin: price?.min,
        priceMax: price?.max,
        minRating: ratingFilter.value ? Number(ratingFilter.value) : undefined,
        lat: userLoc.value?.lat,
        lng: userLoc.value?.lng,
        freeDelivery: filterFreeDelivery.value || undefined,
        maxDeliveryMinutes: filterFast.value ? 30 : undefined,
        hasPromo: filterPromo.value || undefined,
      }),
      kw
        ? platformSearchProducts({
            keyword: kw,
            group: group.value,
            industry: industry.value || undefined,
            limit: 20,
          }).catch((e) => {
            reportError(e);
            return null;
          })
        : Promise.resolve(null),
    ]);
    const data: any = res?.shopDiscovery;
    allItems.value = (data?.items ?? []).map((s: any) => ({
      ...s,
      displayName: s.name || (s.isDefault ? '平台自营店' : s.code),
    }));
    products.value = (prod as any)?.platformSearchProducts ?? [];
    visibleCount.value = PAGE_SIZE;
    // 搜索词分析：结果页统一上报一次，含无结果（shops/products 均为 0）
    if (kw && kw !== reportedKeyword) {
      reportedKeyword = kw;
      track('platform_search', {
        keyword: kw,
        shops: allItems.value.length,
        products: products.value.length,
      });
    }
  } catch (e) {
    allItems.value = [];
    products.value = [];
    // 分类页加载失败纳入错误监控（此前静默吞掉）
    reportError(e);
  } finally {
    loading.value = false;
  }
}

function applyFilters() {
  const q = keyword.value.trim();
  if (q) addHistory(q);
  searchFocused.value = false;
  load();
}

/** 点击搜索建议词：回填并直接搜索 */
function pickSuggest(term: string) {
  keyword.value = term;
  applyFilters();
}

/** 失焦延迟收起：先让建议项的点击事件完成，再隐藏面板（300ms 覆盖弱网/低端机点击延迟） */
function onSearchBlur() {
  setTimeout(() => {
    searchFocused.value = false;
  }, 300);
}

function switchGroup(key: string) {
  if (group.value === key) return;
  group.value = key;
  industry.value = '';
  load();
}

/** 排序：切到「距离」需定位可用；与首页一致，定位失败保留当前排序 */
async function switchSort(key: string) {
  if (sort.value === key) return;
  if (key === 'distance' && !userLoc.value) {
    const loc = await relocateGps();
    if (!loc) {
      uni.showToast({ title: '无法获取定位，已保留当前排序', icon: 'none' });
      return;
    }
  }
  sortTouched = true;
  sort.value = key;
  visibleCount.value = PAGE_SIZE;
  load();
}

function selectIndustry(key: string) {
  if (industry.value === key) return;
  industry.value = key;
  load();
}

function selectStatus(key: string) {
  if (statusFilter.value === key) return;
  statusFilter.value = key;
  visibleCount.value = PAGE_SIZE;
}

/** 价格区间：切换后重新请求（服务端过滤） */
function selectPrice(key: string) {
  if (priceRange.value === key) return;
  priceRange.value = key;
  visibleCount.value = PAGE_SIZE;
  load();
}

/** 评分下限：切换后重新请求（服务端过滤） */
function selectRating(key: string) {
  if (ratingFilter.value === key) return;
  ratingFilter.value = key;
  visibleCount.value = PAGE_SIZE;
  load();
}

/** 服务筛选：切换后重新请求（服务端过滤） */
function toggleFilter(kind: 'free' | 'fast' | 'promo') {
  if (kind === 'free') filterFreeDelivery.value = !filterFreeDelivery.value;
  if (kind === 'fast') filterFast.value = !filterFast.value;
  if (kind === 'promo') filterPromo.value = !filterPromo.value;
  visibleCount.value = PAGE_SIZE;
  load();
}

function clearKeyword() {
  keyword.value = '';
  load();
}

function goBack() {
  uni.navigateBack({
    fail: () => uni.reLaunch({ url: '/pages/home/index' }),
  });
}

function openShop(shop: any) {
  // #ifdef H5
  if (shop.industryGroup === 'food') {
    window.location.href = '/waimai/';
  } else {
    window.location.href = `/?tenant=${encodeURIComponent(shop.code)}`;
  }
  // #endif
}

/** 价格单位分 → 元（整数不显示小数，与平台首页一致） */
function yuan(cents: number): string {
  const n = Number(cents) || 0;
  return (n / 100).toFixed(n % 100 === 0 ? 0 : 2);
}

/** 商品直达：带所属店铺上下文进入商品详情（slug 路由；无 slug 时回退店铺首页） */
function openProduct(p: any) {
  // #ifdef H5
  if (!p?.slug) {
    window.location.href = `/?tenant=${encodeURIComponent(p.shopCode)}`;
    return;
  }
  window.location.href = `/?tenant=${encodeURIComponent(p.shopCode)}#/pkg-product/pages/detail?slug=${encodeURIComponent(p.slug)}`;
  // #endif
}

/** 商品分组头部「进店」：复用店铺跳转逻辑 */
function openShopByCode(g: any) {
  openShop({ code: g.shopCode });
}

function redirectWaimai() {
  // #ifdef H5
  window.location.href = '/waimai/';
  // #endif
}

/** 定位入口：与平台首页同一套弹层与回退策略 */
function openLocSheet() {
  locSheetVisible.value = true;
}

async function onRelocate() {
  const loc = await relocateGps();
  if (loc) {
    uni.showToast({ title: '定位已更新', icon: 'none' });
    return;
  }
  uni.showToast({
    title: locReason.value === 'denied' ? '定位权限被拒绝：请允许微信/浏览器定位，或用「地图选点」' : '定位失败，请稍后重试',
    icon: 'none',
  });
}

function onPickCity() {
  locSheetVisible.value = false;
  regionPickerVisible.value = true;
}

/** 打开地图选点（与定位弹层互斥） */
function onPickMap() {
  locSheetVisible.value = false;
  mapPickerVisible.value = true;
}

/** 地图选点确认：以所选坐标作为定位基准，距离随之更新 */
function onMapConfirm(point: { lat: number; lng: number }) {
  if (!applyPoint(point.lat, point.lng)) {
    uni.showToast({ title: '位置无效，请重新选择', icon: 'none' });
    return;
  }
  uni.showToast({ title: '已切换位置', icon: 'none' });
}

function onPickRegion(region: any) {
  if (!applyRegion(region)) {
    uni.showToast({ title: '城市中心暂不可用（需配置地图服务）', icon: 'none' });
    return;
  }
  uni.showToast({ title: '已切换位置', icon: 'none' });
}

onLoad((options: any) => {
  const g = options?.group;
  if (g === 'food') {
    redirectWaimai();
    return;
  }
  if (g && TABS.some(t => t.key === g)) group.value = g;
  industry.value = options?.industry || '';
  keyword.value = options?.keyword || '';
  load();
  // 默认按距离优先：已有定位基准立即生效；否则等待解析完成，失败保持综合推荐
  if (userLoc.value) {
    sort.value = 'distance';
  }
  void autoResolve().then((loc) => {
    if (loc && !sortTouched && sort.value !== 'name') {
      sort.value = 'distance';
      visibleCount.value = PAGE_SIZE;
    }
  });
});

onReachBottom(() => {
  if (visibleCount.value < filtered.value.length) visibleCount.value += PAGE_SIZE;
});
</script>

<style lang="scss" scoped>
.cg {
  min-height: 100vh;
  background: $bg-color;
  padding-bottom: 40rpx;
}

.cg-head {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 20rpx 24rpx;
  background: linear-gradient(135deg, var(--brand-color, #ff7a45) 0%, #ff4d4f 100%);
}

.cg-back {
  flex: 0 0 auto;
  width: 56rpx;
  height: 56rpx;
  line-height: 52rpx;
  text-align: center;
  font-size: 44rpx;
  color: #fff;
}

.cg-search {
  flex: 1;
  display: flex;
  align-items: center;
  height: 68rpx;
  padding: 0 24rpx;
  background: #fff;
  border-radius: 999rpx;

  &__icon { font-size: 30rpx; color: #999; margin-right: 10rpx; }
  &__input { flex: 1; font-size: 26rpx; color: #333; }
  &__ph { color: #bbb; }
  &__clear { padding: 0 10rpx; color: #bbb; font-size: 32rpx; }
}

/* 定位条：与平台首页共用基准，展示来源与切换入口 */
.cg-loc {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 14rpx 28rpx;
  background: #fff;
  border-top: 1rpx solid #f5f5f5;
  font-size: 24rpx;
  color: #666;

  &__pin { color: #ff5a3c; }
  &__label {
    max-width: 40%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 500;
    color: #333;

    &.is-locating { color: #999; }
    &.is-failed { color: #ff5a3c; text-decoration: underline; text-underline-offset: 4rpx; }
  }
  &__tag {
    font-size: 18rpx;
    color: #ff5a3c;
    border: 1rpx solid #ffd2c8;
    border-radius: 999rpx;
    padding: 0 10rpx;
  }
  &__switch { margin-left: auto; font-size: 22rpx; color: #ff5a3c; }
}

.cg-tabs {
  white-space: nowrap;
  background: #fff;
  padding: 18rpx 12rpx 6rpx;
}

.cg-tab {
  display: inline-block;
  padding: 10rpx 28rpx;
  margin: 0 8rpx;
  font-size: 26rpx;
  color: #666;
  border-radius: 999rpx;

  &.active {
    color: #fff;
    background: linear-gradient(135deg, #ff9a44 0%, #ff5a3c 100%);
    font-weight: 600;
  }
}

.cg-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 24rpx;
  background: #fff;
  border-top: 1rpx solid #f5f5f5;

  &__sorts { display: flex; gap: 32rpx; }
}

.cg-sort {
  font-size: 26rpx;
  color: #666;

  &.active { color: #ff5a3c; font-weight: 600; }
}

.cg-total { font-size: 22rpx; color: #999; }

.cg-chips {
  white-space: nowrap;
  background: #fff;
  padding: 8rpx 12rpx 12rpx;
  border-top: 1rpx solid #f5f5f5;
}

.cg-chip {
  display: inline-block;
  padding: 8rpx 24rpx;
  margin: 0 8rpx;
  font-size: 24rpx;
  color: #666;
  background: #f5f6f8;
  border-radius: 999rpx;

  &.on { color: #ff5a3c; background: #fff1ec; font-weight: 600; }
}

.cg-filter {
  padding: 4rpx 24rpx;
  background: #fff;
  border-top: 1rpx solid #f5f5f5;

  &__row {
    display: flex;
    align-items: center;
    gap: 16rpx;
    padding: 10rpx 0;
  }
  &__label {
    flex: 0 0 auto;
    width: 64rpx;
    font-size: 22rpx;
    color: #999;
  }
  &__scroll {
    flex: 1;
    white-space: nowrap;
  }
  &__chips {
    flex: 1;
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
  }
  &__chip {
    display: inline-block;
    padding: 8rpx 22rpx;
    margin-right: 12rpx;
    font-size: 24rpx;
    color: #666;
    background: #f5f6f8;
    border-radius: 999rpx;

    &.on {
      color: #ff5a3c;
      background: #fff1ec;
      font-weight: 600;
    }
  }
}

.cg-status {
  display: flex;
  gap: 16rpx;
  padding: 0 24rpx 16rpx;
  background: #fff;

  &__item {
    padding: 8rpx 24rpx;
    font-size: 24rpx;
    color: #666;
    background: #f5f6f8;
    border-radius: 999rpx;

    &.on { color: #fff; background: linear-gradient(135deg, #ff9a44 0%, #ff5a3c 100%); font-weight: 600; }
  }
}

.cg-goods {
  margin: 20rpx 24rpx 0;
  background: #fff;
  border-radius: 20rpx;
  padding: 4rpx 24rpx 8rpx;

  &__group {
    padding-top: 16rpx;
    border-bottom: 1rpx solid #f5f5f5;

    &:last-child { border-bottom: none; }
  }
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8rpx 0;
  }
  &__shop { font-size: 26rpx; font-weight: 600; color: #222; }
  &__enter { font-size: 22rpx; color: #ff5a3c; }
  &__grid {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
    padding-bottom: 16rpx;
  }
  &__item { width: calc((100% - 32rpx) / 3); }
  &__cover {
    width: 100%;
    height: 160rpx;
    border-radius: 14rpx;
    overflow: hidden;
    background: #f5f6f8;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  &__img { width: 100%; height: 100%; }
  &__char { color: #bbb; font-size: 40rpx; font-weight: 700; }
  &__name {
    display: block;
    margin-top: 8rpx;
    font-size: 22rpx;
    color: #333;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__price {
    display: block;
    margin-top: 4rpx;
    font-size: 24rpx;
    color: #ff5a3c;
    font-weight: 600;
  }
}

.cg-list {
  margin: 20rpx 24rpx 0;
  background: #fff;
  border-radius: 20rpx;
  padding: 0 24rpx;
}

.cg-shop {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #f5f5f5;

  &:last-child { border-bottom: none; }

  &__logo {
    flex: 0 0 auto;
    width: 100rpx;
    height: 100rpx;
    border-radius: 20rpx;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;

    &.is-food { background: linear-gradient(135deg, #ff9a44 0%, #ff5a3c 100%); }
    &.is-leisure { background: linear-gradient(135deg, #7b61ff 0%, #b44dff 100%); }
    &.is-life { background: linear-gradient(135deg, #17b8a6 0%, #2f80ed 100%); }
    &.is-other { background: linear-gradient(135deg, #ffb347 0%, #ffcc33 100%); }
  }
  &__img { width: 100%; height: 100%; }
  &__char { color: #fff; font-size: 38rpx; font-weight: 700; }
  &__info { flex: 1; min-width: 0; }
  &__title { display: flex; align-items: center; gap: 10rpx; }
  &__name {
    font-size: 30rpx;
    font-weight: 600;
    color: #222;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__badge {
    flex: 0 0 auto;
    font-size: 18rpx;
    color: #fff;
    background: #ff5a3c;
    padding: 2rpx 10rpx;
    border-radius: 6rpx;
  }
  &__meta { display: flex; align-items: center; margin-top: 10rpx; }
  &__tag {
    font-size: 20rpx;
    color: #ff5a3c;
    background: #fff1ec;
    padding: 2rpx 12rpx;
    border-radius: 6rpx;
  }
  &__dot { color: #ccc; margin: 0 8rpx; font-size: 20rpx; }
  &__status { font-size: 22rpx; color: #52c41a; &.closed { color: #999; } }
  &__dist { font-size: 22rpx; color: #999; }
  &__extra { display: flex; align-items: center; gap: 16rpx; margin-top: 8rpx; color: #999; }
  &.is-unserviceable { opacity: .55; }
  &__promos { display: flex; flex-wrap: wrap; gap: 8rpx; margin-top: 8rpx; }
  &__promo {
    font-size: 20rpx;
    color: #ff5a3c;
    border: 1rpx solid #ffd2c8;
    border-radius: 6rpx;
    padding: 2rpx 10rpx;
  }
  &__out { display: block; margin-top: 8rpx; font-size: 22rpx; color: #999; }
  &__rating { font-size: 22rpx; color: #ff9f1c; }
  &__minprice { font-size: 22rpx; color: #999; }
  &__go { flex: 0 0 auto; font-size: 24rpx; color: #ff5a3c; }
}

.cg-empty,
.cg-end {
  text-align: center;
  color: #aaa;
  font-size: 24rpx;
  padding: 60rpx 0;
}
</style>
