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
          @confirm="applyFilters"
        />
        <text v-if="keyword" class="cg-search__clear" @click="clearKeyword">×</text>
      </view>
    </view>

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

    <!-- 排序 + 结果数 + 细类过滤 -->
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
    <view v-if="industry" class="cg-filter">
      <text class="cg-filter__text">已筛选：{{ industryLabel(industry) }}</text>
      <text class="cg-filter__clear" @click="clearIndustry">清除</text>
    </view>

    <!-- 列表 -->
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
          </view>
        </view>
        <text class="cg-shop__go">{{ s.industryGroup === 'food' ? '去点单' : '进店' }} ›</text>
      </view>
    </view>

    <view v-if="loading" class="cg-empty">正在加载…</view>
    <view v-else-if="!items.length" class="cg-empty">该分类下暂无店铺</view>
    <view v-else-if="finished" class="cg-end">— 已经到底啦 —</view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad, onReachBottom } from '@dcloudio/uni-app';
import { shopDiscovery } from '../../api/queries/channel';

const TABS = [
  { key: 'all', label: '全部' },
  { key: 'leisure', label: '休闲娱乐' },
  { key: 'life', label: '生活服务' },
  { key: 'other', label: '商超购物' },
];
const SORTS = [
  { key: 'recommend', label: '综合推荐' },
  { key: 'name', label: '店铺名称' },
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

const tabs = TABS;
const sorts = SORTS;
const group = ref('all');
const industry = ref('');
const keyword = ref('');
const sort = ref('recommend');
const items = ref<any[]>([]);
const page = ref(1);
const total = ref(0);
const loading = ref(false);
const finished = ref(false);
const PAGE_SIZE = 12;

function industryLabel(code?: string | null): string {
  if (!code) return '';
  return INDUSTRY_LABEL[code] || code;
}

async function load(reset = false) {
  if (loading.value) return;
  if (reset) {
    page.value = 1;
    finished.value = false;
    total.value = 0;
  }
  if (finished.value) return;
  loading.value = true;
  try {
    const res: any = await shopDiscovery({
      group: group.value,
      industry: industry.value || undefined,
      keyword: keyword.value.trim() || undefined,
      sort: sort.value,
      page: page.value,
      pageSize: PAGE_SIZE,
    });
    const data = res?.shopDiscovery;
    const mapped = (data?.items ?? []).map((s: any) => ({
      ...s,
      displayName: s.name || (s.isDefault ? '平台自营店' : s.code),
    }));
    items.value = reset ? mapped : [...items.value, ...mapped];
    total.value = data?.totalItems ?? items.value.length;
    finished.value = items.value.length >= total.value;
    page.value += 1;
  } catch (e) {
    finished.value = true;
  } finally {
    loading.value = false;
  }
}

function applyFilters() {
  load(true);
}

function switchGroup(key: string) {
  if (group.value === key) return;
  group.value = key;
  industry.value = '';
  load(true);
}

function switchSort(key: string) {
  if (sort.value === key) return;
  sort.value = key;
  load(true);
}

function clearKeyword() {
  keyword.value = '';
  load(true);
}

function clearIndustry() {
  industry.value = '';
  load(true);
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
  load(true);
});

onReachBottom(() => load(false));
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

.cg-filter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 16rpx 24rpx 0;
  padding: 14rpx 20rpx;
  background: #fff1ec;
  border-radius: 12rpx;

  &__text { font-size: 24rpx; color: #ff5a3c; }
  &__clear { font-size: 24rpx; color: #999; }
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
