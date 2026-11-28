<template>
  <view class="page">
    <view class="head">
      <view class="head-top">
        <view>
          <text class="title">{{ $t('adStats.title') }}</text>
          <text class="sub">{{ $t('adStats.subtitle') }}</text>
        </view>
        <text class="refresh" @tap="load">{{ $t('adStats.refresh') }}</text>
      </view>
    </view>

    <text v-if="loading" class="muted">{{ $t('adStats.loading') }}</text>
    <text v-else-if="err" class="muted">{{ err }}</text>

    <template v-else>
      <view class="kpis">
        <view class="kpi">
          <text class="num">{{ stats.totalImpressions }}</text>
          <text class="lbl">{{ $t('adStats.kpiImpressions') }}</text>
        </view>
        <view class="kpi">
          <text class="num">{{ stats.totalClicks }}</text>
          <text class="lbl">{{ $t('adStats.kpiClicks') }}</text>
        </view>
        <view class="kpi">
          <text class="num">{{ overallCtr }}</text>
          <text class="lbl">{{ $t('adStats.kpiCtr') }}</text>
        </view>
      </view>

      <view class="card">
        <text class="sec">{{ $t('adStats.channelTitle') }}</text>
        <view v-if="channelRows.length">
          <view class="trow th">
            <text class="tname">{{ $t('adStats.colName') }}</text>
            <text class="tval">{{ $t('adStats.colImpression') }}</text>
            <text class="tval">{{ $t('adStats.colClick') }}</text>
            <text class="tval">{{ $t('adStats.colCtr') }}</text>
          </view>
          <view v-for="r in channelRows" :key="r.group" class="trow">
            <text class="tname">{{ r.label }}</text>
            <text class="tval">{{ r.impressions }}</text>
            <text class="tval">{{ r.clicks }}</text>
            <text class="tval">{{ r.ctr }}</text>
          </view>
        </view>
        <text v-else class="muted">{{ $t('adStats.empty') }}</text>
      </view>

      <view class="card">
        <text class="sec">{{ $t('adStats.bannerTitle') }}</text>
        <view v-if="bannerRows.length">
          <view class="trow th">
            <text class="tname">{{ $t('adStats.colBanner') }}</text>
            <text class="tval">{{ $t('adStats.colImpression') }}</text>
            <text class="tval">{{ $t('adStats.colClick') }}</text>
            <text class="tval">{{ $t('adStats.colCtr') }}</text>
          </view>
          <view v-for="r in bannerRows" :key="r.title" class="trow">
            <text class="tname">{{ r.title }}</text>
            <text class="tval">{{ r.impressions }}</text>
            <text class="tval">{{ r.clicks }}</text>
            <text class="tval">{{ r.ctr }}</text>
          </view>
        </view>
        <text v-else class="muted">{{ $t('adStats.empty') }}</text>
      </view>

      <view class="card">
        <text class="sec">{{ $t('adStats.couponTitle') }}</text>
        <view v-if="couponRows.length">
          <view class="trow th">
            <text class="tname">{{ $t('adStats.colCoupon') }}</text>
            <text class="tval">{{ $t('adStats.colClick') }}</text>
          </view>
          <view v-for="r in couponRows" :key="r.title" class="trow">
            <text class="tname">{{ r.title }}</text>
            <text class="tval">{{ r.clicks }}</text>
          </view>
        </view>
        <text v-else class="muted">{{ $t('adStats.empty') }}</text>
      </view>

      <view class="card">
        <text class="sec">{{ $t('adStats.recommendTitle') }}</text>
        <view v-if="recommendRows.length">
          <view class="trow th">
            <text class="tname">{{ $t('adStats.colModule') }}</text>
            <text class="tval">{{ $t('adStats.colImpression') }}</text>
            <text class="tval">{{ $t('adStats.colClick') }}</text>
            <text class="tval">{{ $t('adStats.colCtr') }}</text>
            <text class="tval">{{ $t('adStats.colOrder') }}</text>
            <text class="tval">{{ $t('adStats.colRevenue') }}</text>
          </view>
          <view v-for="r in recommendRows" :key="r.module" class="trow">
            <text class="tname">{{ r.label }}</text>
            <text class="tval">{{ r.impressions }}</text>
            <text class="tval">{{ r.clicks }}</text>
            <text class="tval">{{ r.ctr }}</text>
            <text class="tval">{{ r.orders }}</text>
            <text class="tval">¥{{ r.revenue }}</text>
          </view>
        </view>
        <text v-else class="muted">{{ $t('adStats.empty') }}</text>
      </view>

      <view class="card">
        <text class="sec">{{ $t('adStats.adTitle') }}</text>
        <view v-if="adRows.length">
          <view class="trow th">
            <text class="tname">{{ $t('adStats.colAd') }}</text>
            <text class="tval">{{ $t('adStats.colImpression') }}</text>
            <text class="tval">{{ $t('adStats.colClick') }}</text>
            <text class="tval">{{ $t('adStats.colCtr') }}</text>
          </view>
          <view v-for="r in adRows" :key="r.id" class="trow">
            <text class="tname">{{ r.title }}</text>
            <text class="tval">{{ r.impressions }}</text>
            <text class="tval">{{ r.clicks }}</text>
            <text class="tval">{{ r.ctr }}</text>
          </view>
        </view>
        <text v-else class="muted">{{ $t('adStats.empty') }}</text>
      </view>

      <view class="card">
        <text class="sec">{{ $t('adStats.searchTitle') }}</text>
        <view v-if="searchRows.length">
          <view class="trow th">
            <text class="tname">{{ $t('adStats.colKeyword') }}</text>
            <text class="tval">{{ $t('adStats.colSearch') }}</text>
            <text class="tval">{{ $t('adStats.colZero') }}</text>
          </view>
          <view v-for="r in searchRows" :key="r.keyword" class="trow">
            <text class="tname">{{ r.keyword }}</text>
            <text class="tval">{{ r.count }}</text>
            <text class="tval">{{ r.zeroCount }}</text>
          </view>
        </view>
        <text v-else class="muted">{{ $t('adStats.empty') }}</text>
      </view>

      <text class="hint">{{ $t('adStats.hint') }}</text>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { fetchPlatformAdStats, type PlatformAdStats } from '../../../apis/telemetry';
import { usePermGuard } from '../../../composables/usePermGuard';

usePermGuard('CampusViewDispatch');

const GROUP_LABEL: Record<string, string> = {
  leisure: '休闲娱乐',
  life: '生活服务',
  other: '商超购物',
};

/** 推荐商品模块：C 端上报的 module 值 → 展示名 */
const MODULE_LABEL: Record<string, string> = {
  nearby: '附近店铺',
  likes: '猜你喜欢',
  hot: '今日热销',
  shop_hot: '本店热销',
  similar: '同类好店',
};

const loading = ref(true);
const err = ref('');
const stats = ref<PlatformAdStats>({
  totalImpressions: 0,
  totalClicks: 0,
  groups: [],
  banners: [],
  coupons: [],
  recommends: [],
  ads: [],
  searches: [],
});

function ctr(impressions: number, clicks: number): string {
  if (!impressions) return '—';
  return `${((clicks / impressions) * 100).toFixed(1)}%`;
}

const channelRows = computed(() =>
  [...stats.value.groups]
    .map((r) => ({
      ...r,
      label: GROUP_LABEL[r.group] || r.group,
      ctr: ctr(r.impressions, r.clicks),
    }))
    .sort((a, b) => b.clicks - a.clicks),
);

const bannerRows = computed(() =>
  [...stats.value.banners]
    .map((r) => ({ ...r, ctr: ctr(r.impressions, r.clicks) }))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions),
);

/** 神券位：按点击降序（点击为券位吸引力的唯一可观测指标） */
const couponRows = computed(() => [...stats.value.coupons].sort((a, b) => b.clicks - a.clicks));

const recommendRows = computed(() =>
  [...stats.value.recommends]
    .map((r) => ({
      ...r,
      label: MODULE_LABEL[r.module] || r.module,
      ctr: ctr(r.impressions, r.clicks),
      // revenue 服务端以「分」累计，展示为元（两位小数）
      revenue: ((Number(r.revenue) || 0) / 100).toFixed(2),
    }))
    .sort((a, b) => b.clicks - a.clicks),
);

/** 广告位投放：按点击降序；CTR 同其他表口径 */
const adRows = computed(() =>
  [...stats.value.ads]
    .map((r) => ({ ...r, ctr: ctr(r.impressions, r.clicks) }))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions),
);

const overallCtr = computed(() => ctr(stats.value.totalImpressions, stats.value.totalClicks));

/** 搜索词分析：服务端已按搜索次数降序，这里仅防御性排序 */
const searchRows = computed(() => [...stats.value.searches].sort((a, b) => b.count - a.count));

async function load() {
  loading.value = true;
  err.value = '';
  try {
    stats.value = await fetchPlatformAdStats();
  } catch (e: any) {
    err.value = String(e?.message || e);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<style lang="scss" scoped>
.page {
  padding: 24rpx;
}
.head {
  padding: 8rpx 4rpx 20rpx;
}
.head-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}
.title {
  display: block;
  font-size: 36rpx;
  font-weight: 600;
  color: #1f2937;
}
.sub {
  display: block;
  margin-top: 6rpx;
  font-size: 24rpx;
  color: #8a94a6;
}
.refresh {
  padding: 8rpx 20rpx;
  font-size: 24rpx;
  color: #4f8cff;
  background: #eef4ff;
  border-radius: 999rpx;
}
.muted {
  display: block;
  padding: 24rpx 4rpx;
  font-size: 26rpx;
  color: #8a94a6;
}
.kpis {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
  margin-bottom: 20rpx;
}
.kpi {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx 12rpx;
  text-align: center;
}
.num {
  display: block;
  font-size: 40rpx;
  font-weight: 700;
  color: #1f2937;
}
.lbl {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #8a94a6;
}
.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
}
.sec {
  display: block;
  font-size: 28rpx;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 12rpx;
}
.trow {
  display: flex;
  align-items: center;
  padding: 14rpx 0;
  border-top: 1rpx solid #f3f4f6;
  font-size: 26rpx;
  color: #374151;
}
.trow.th {
  border-top: none;
  font-size: 22rpx;
  color: #9ca3af;
}
.tname {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tval {
  flex: 0 0 130rpx;
  text-align: right;
}
.hint {
  display: block;
  padding: 8rpx 4rpx;
  font-size: 22rpx;
  color: #9ca3af;
  line-height: 1.5;
}
</style>
