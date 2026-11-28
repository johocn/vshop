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
          placeholder="搜索店铺"
          placeholder-class="cg-search__ph"
          @focus="searchFocused = true"
          @blur="onSearchBlur"
          @confirm="applyFilters"
        />
        <text v-if="keyword" class="cg-search__clear" @click="clearKeyword">×</text>
      </view>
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

    <!-- 列表（定位可用时展示距离；评分/起送价有数据才展示） -->
    <view v-if="items.length" class="cg-list">
      <view v-for="s in items" :key="s.code" class="cg-shop" @click="openShop(s)">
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
          <view v-if="s.rating != null || s.minPrice != null" class="cg-shop__extra">
            <text v-if="s.rating != null" class="cg-shop__rating">★ {{ s.rating.toFixed(1) }}</text>
            <text v-if="s.minPrice != null" class="cg-shop__minprice">起送 ¥{{ s.minPrice }}</text>
          </view>
        </view>
        <text class="cg-shop__go">{{ s.industryGroup === 'food' ? '去点单' : '进店' }} ›</text>
      </view>
    </view>

    <view v-if="loading" class="cg-empty">正在加载…</view>
    <view v-else-if="!items.length" class="cg-empty">该筛选下暂无店铺</view>
    <view v-else-if="finished" class="cg-end">— 已经到底啦 —</view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { onLoad, onReachBottom } from '@dcloudio/uni-app';
import { shopDiscovery } from '../../api/queries/channel';
import { useTenantStore } from '../../stores/tenant';
import { useSearchHistory } from '../../composables/useSearchHistory';
import { reportError } from '../../utils/telemetry';
import SearchSuggest from '../../components/SearchSuggest.vue';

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
/** 搜索建议面板：聚焦时展示（失焦延迟收起，保证建议项点击能命中） */
const searchFocused = ref(false);
const allItems = ref<any[]>([]);
const loading = ref(false);
const visibleCount = ref(12);
const PAGE_SIZE = 12;
const { list: historyList, add: addHistory, clear: clearHistory } = useSearchHistory();
/** 客户端定位（距离排序用）；失败则排序回退，不影响列表 */
const userLoc = ref<{ lat: number; lng: number } | null>(null);

/** 搜索建议店铺候选：与列表同源（运行时租户表） */
const suggestShops = computed(() =>
  (tenant.shopChannels ?? []).map((t) => ({
    code: t.code,
    name: t.name || (t.isDefault ? '平台自营店' : t.code),
    industryGroup: t.industryGroup,
  })),
);

/** 热门搜索：行业名优先，其次店铺名（数据驱动，无需前端写死） */
const hotKeywords = computed(() => {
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
  return d < 1 ? `${Math.max(1, Math.round(d * 1000))}m` : `${d.toFixed(1)}km`;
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

async function load() {
  if (loading.value) return;
  loading.value = true;
  const price = PRICE_OPTS.find((o) => o.key === priceRange.value);
  try {
    const res: any = await shopDiscovery({
      group: group.value,
      industry: industry.value || undefined,
      keyword: keyword.value.trim() || undefined,
      // 距离排序在客户端完成，服务端按 recommend 拉取全量候选
      sort: sort.value === 'name' ? 'name' : 'recommend',
      page: 1,
      pageSize: 50,
      // 价格/评分走服务端过滤：结果数与分页统计保持一致
      priceMin: price?.min,
      priceMax: price?.max,
      minRating: ratingFilter.value ? Number(ratingFilter.value) : undefined,
    });
    const data = res?.shopDiscovery;
    allItems.value = (data?.items ?? []).map((s: any) => ({
      ...s,
      displayName: s.name || (s.isDefault ? '平台自营店' : s.code),
    }));
    visibleCount.value = PAGE_SIZE;
  } catch (e) {
    allItems.value = [];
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

function ensureLocation(): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      // H5 下 uni.getLocation 失败可能同时返回 rejected Promise，吞掉避免 unhandledrejection 误报
      const ret: any = uni.getLocation({
        type: 'gcj02',
        success: (r: any) => {
          userLoc.value = { lat: r.latitude, lng: r.longitude };
          resolve(true);
        },
        fail: () => resolve(false),
      });
      if (ret && typeof ret.catch === 'function') ret.catch(() => resolve(false));
    } catch {
      resolve(false);
    }
  });
}

async function switchSort(key: string) {
  if (sort.value === key) return;
  if (key === 'distance' && !userLoc.value) {
    const ok = await ensureLocation();
    if (!ok) {
      uni.showToast({ title: '无法获取定位，已保留当前排序', icon: 'none' });
      return;
    }
  }
  sort.value = key;
  visibleCount.value = PAGE_SIZE;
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

function redirectWaimai() {
  // #ifdef H5
  window.location.href = '/waimai/';
  // #endif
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
  // 默认按距离优先：定位成功切「距离最近」，定位失败/拒绝保持综合推荐
  void ensureLocation().then((ok) => {
    if (ok) {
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
  &__extra { display: flex; align-items: center; gap: 16rpx; margin-top: 8rpx; }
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
