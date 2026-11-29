<template>
  <view class="page">
    <view class="seg">
      <view class="seg-item" :class="{ on: range === 'today' }" @tap="switchRange('today')">{{ $t('campusStats.range.today') }}</view>
      <view class="seg-item" :class="{ on: range === '7d' }" @tap="switchRange('7d')">{{ $t('campusStats.range.near7') }}</view>
      <view class="seg-item" :class="{ on: range === '30d' }" @tap="switchRange('30d')">{{ $t('campusStats.range.near30') }}</view>
    </view>

    <!-- KPI 2×2 -->
    <view class="stat">
      <view class="stat-card">
        <text class="num">{{ loaded ? stats.kpis.totalOrders : '—' }}</text>
        <text class="lbl">{{ $t('campusStats.kpi.orders') }}</text>
      </view>
      <view class="stat-card">
        <text class="num">{{ loaded ? stats.kpis.onTimeRate + '%' : '—' }}</text>
        <text class="lbl">{{ $t('campusStats.kpi.onTime') }}</text>
      </view>
    </view>
    <view class="stat">
      <view class="stat-card">
        <text class="num">{{ loaded ? stats.kpis.avgDeliveryMinutes + $t('campusStats.unit.min') : '—' }}</text>
        <text class="lbl">{{ $t('campusStats.kpi.avgDelivery') }}</text>
      </view>
      <view class="stat-card">
        <text class="num">{{ loaded ? stats.kpis.timeoutCompensated : '—' }}</text>
        <text class="lbl">{{ $t('campusStats.kpi.compensated') }}</text>
      </view>
    </view>

    <!-- 单量 + 准点率趋势 -->
    <view class="card">
      <text class="sec">{{ $t('campusStats.trend.title') }}</text>
      <CampusStatsChart v-if="loaded" canvas-id="campusStatsChart" :points="stats.dailyTrend" />
    </view>

    <!-- 环节耗时（接单/在途两段，无出餐时间戳不伪造） -->
    <view class="card">
      <text class="sec">{{ $t('campusStats.stages.title') }}</text>
      <view v-for="s in stats.stages" :key="s.key" class="trow">
        <text class="tday">{{ $t('campusStats.stages.' + s.key) }}</text>
        <view class="tbar"><view class="tfill" :style="{ width: stageWidth(s.avgMinutes) }" /></view>
        <text class="tval">{{ s.avgMinutes }}{{ $t('campusStats.unit.min') }}</text>
      </view>
    </view>

    <!-- 超时归因 -->
    <view class="card">
      <text class="sec">{{ $t('campusStats.attribution.title') }}</text>
      <template v-if="attrTotal > 0">
        <view v-for="a in attrRows" :key="a.key" class="trow">
          <text class="tday">{{ $t('campusStats.attribution.' + a.key) }}</text>
          <view class="tbar"><view class="tfill" :class="a.key" :style="{ width: attrWidth(a.count) }" /></view>
          <text class="tval">{{ a.count }}</text>
        </view>
      </template>
      <text v-else class="muted">{{ $t('campusStats.attribution.none') }}</text>
    </view>

    <!-- 店铺准点对比 -->
    <view class="card">
      <text class="sec">{{ $t('campusStats.stores.title') }}</text>
      <view v-if="stats.storeComparison.length" class="thead">
        <text class="hname">{{ $t('campusStats.stores.colStore') }}</text>
        <text class="hcnt">{{ $t('campusStats.stores.colOrders') }}</text>
        <text class="hqty">{{ $t('campusStats.stores.colOnTime') }}</text>
      </view>
      <view v-if="stats.storeComparison.length" class="top">
        <view v-for="s in stats.storeComparison" :key="s.channelId" class="top-row">
          <text class="name">{{ s.channelName }}</text>
          <text class="cnt">{{ s.orders }}</text>
          <text class="qty" :class="{ bad: s.onTimeRate < 80 }">{{ s.onTimeRate }}%</text>
        </view>
      </view>
      <text v-else class="muted">{{ $t('campusStats.stores.empty') }}</text>
    </view>

    <!-- R1 接力专项（P2-3）：分段准时 / 交接等待 / 预约覆盖兑现 / 丢餐与成本 -->
    <view class="card">
      <text class="sec">{{ $t('campusStats.relay.title') }}</text>
      <template v-if="relay && relay.kpis.relayOrders > 0">
        <view class="relay-grid">
          <view class="ri"><text class="v">{{ relay.kpis.relayOrders }}</text><text class="k">{{ $t('campusStats.relay.kpiRelayOrders') }}</text></view>
          <view class="ri"><text class="v">{{ relay.kpis.leg1OnTimeRate }}%</text><text class="k">{{ $t('campusStats.relay.kpiLeg1') }}</text></view>
          <view class="ri"><text class="v">{{ relay.kpis.leg2OnTimeRate }}%</text><text class="k">{{ $t('campusStats.relay.kpiLeg2') }}</text></view>
          <view class="ri"><text class="v">{{ relay.kpis.handoverWaitP50 }}{{ $t('campusStats.unit.min') }}</text><text class="k">{{ $t('campusStats.relay.kpiWaitP50') }}</text></view>
          <view class="ri"><text class="v">{{ relay.kpis.handoverWaitP95 }}{{ $t('campusStats.unit.min') }}</text><text class="k">{{ $t('campusStats.relay.kpiWaitP95') }}</text></view>
          <view class="ri"><text class="v">{{ relay.kpis.reserveCoverage }}%</text><text class="k">{{ $t('campusStats.relay.kpiCoverage') }}</text></view>
          <view class="ri"><text class="v">{{ relay.kpis.reserveFulfillRate }}%</text><text class="k">{{ $t('campusStats.relay.kpiFulfill') }}</text></view>
          <view class="ri"><text class="v">{{ relay.kpis.lostRate }}%</text><text class="k">{{ $t('campusStats.relay.kpiLost') }}</text></view>
          <view class="ri"><text class="v">{{ (relay.kpis.avgRelayCostFen / 100).toFixed(2) }}</text><text class="k">{{ $t('campusStats.relay.kpiCost') }}</text></view>
        </view>
        <text class="sub">{{ $t('campusStats.relay.lateTitle') }}</text>
        <view v-for="a in lateRows" :key="a.key" class="trow">
          <text class="tday">{{ $t('campusStats.relay.' + a.key) }}</text>
          <view class="tbar"><view class="tfill" :style="{ width: lateWidth(a.count) }" /></view>
          <text class="tval">{{ a.count }}</text>
        </view>
        <text class="sub">{{ $t('campusStats.relay.pointTitle') }}</text>
        <view class="pt-head">
          <text class="pn">{{ $t('campusStats.relay.colPoint') }}</text>
          <text class="pv">{{ $t('campusStats.relay.colOrders') }}</text>
          <text class="pv">{{ $t('campusStats.relay.colLeg1') }}</text>
          <text class="pv">{{ $t('campusStats.relay.colWait') }}</text>
          <text class="pv">{{ $t('campusStats.relay.colLeg2') }}</text>
          <text class="pv">{{ $t('campusStats.relay.colLost') }}</text>
        </view>
        <view v-for="p in relay.byPoint" :key="p.handoverPoint" class="pt-row">
          <text class="pn">{{ p.handoverPoint }}</text>
          <text class="pv">{{ p.orders }}</text>
          <text class="pv" :class="{ bad: p.leg1OnTimeRate < 90 }">{{ p.leg1OnTimeRate }}%</text>
          <text class="pv">{{ p.handoverWaitP50 }}{{ $t('campusStats.unit.min') }}</text>
          <text class="pv" :class="{ bad: p.leg2OnTimeRate < 90 }">{{ p.leg2OnTimeRate }}%</text>
          <text class="pv" :class="{ bad: p.lostRate > 0 }">{{ p.lostRate }}%</text>
        </view>
        <text class="sub">{{ $t('campusStats.relay.hourTitle') }}</text>
        <view v-for="h in relay.byHour" :key="h.hour" class="trow">
          <text class="tday">{{ hourLabel(h.hour) }}</text>
          <view class="tbar"><view class="tfill" :style="{ width: hourWidth(h.orders) }" /></view>
          <text class="tval">{{ h.orders }} · {{ h.handoverWaitP50 }}{{ $t('campusStats.unit.min') }}</text>
        </view>
      </template>
      <text v-else class="muted">{{ $t('campusStats.relay.empty') }}</text>
    </view>

    <!-- 驻点排班建议（P2-4）：近 4 周同星期几同时段单量 → 建议人数与驻点缺口 -->
    <view class="card">
      <text class="sec">{{ $t('campusStats.staffing.title') }}</text>
      <text class="sub">{{ $t('campusStats.staffing.subtitle') }}</text>
      <template v-if="staffing && staffing.gaps.length">
        <text v-if="staffing.totalGap > 0" class="warn">{{ $t('campusStats.staffing.gapWarn') }}</text>
        <text v-else class="ok">{{ $t('campusStats.staffing.gapNone') }}</text>
        <view class="sf-head">
          <text class="sfn">{{ $t('campusStats.staffing.colPoint') }}</text>
          <text class="sfv">{{ $t('campusStats.staffing.colHour') }}</text>
          <text class="sfv">{{ $t('campusStats.staffing.colSuggested') }}</text>
          <text class="sfv">{{ $t('campusStats.staffing.colTagged') }}</text>
          <text class="sfv">{{ $t('campusStats.staffing.colGap') }}</text>
        </view>
        <view v-for="g in staffing.gaps" :key="g.handoverPoint" class="sf-row">
          <text class="sfn">{{ g.handoverPoint }}</text>
          <text class="sfv">{{ hourLabel(g.peakHour) }}</text>
          <text class="sfv">{{ g.suggestedRiders }}</text>
          <text class="sfv">{{ g.taggedRiders }}</text>
          <text class="sfv" :class="{ bad: g.maxGap > 0 }">{{ g.maxGap }}</text>
        </view>
      </template>
      <text v-else class="muted">{{ $t('campusStats.staffing.empty') }}</text>
    </view>

    <text v-if="err" class="err">{{ err }} <text class="retry" @tap="load">{{ $t('campusStats.retry') }}</text></text>
    <view style="height: 40rpx" />
  </view>
</template>

<script lang="ts" setup>
// 配送数据看板（方案 A）：跨店铺聚合 campusDeliveryStats，今日/7日/30日三档窗口。
// 口径：准点率=deliveredAt ≤ promisedAt+各店 grace；环节耗时=接单/在途两段（无出餐时间戳不伪造数据段）。
import { computed, ref } from 'vue';
import CampusStatsChart from '../../components/CampusStatsChart.vue';
import {
  campusDeliveryStats,
  campusRelayStaffingPlan,
  campusRelayStats,
  type CampusDeliveryStats,
  type CampusRelayStaffingPlan,
  type CampusRelayStats,
} from '../../apis/campus';
import { usePermGuard } from '../../composables/usePermGuard';

usePermGuard('CampusViewDispatch');

const range = ref<'today' | '7d' | '30d'>('7d');
const loaded = ref(false);
const err = ref('');
const stats = ref<CampusDeliveryStats>({
  range: '7d',
  windowStart: '',
  kpis: { totalOrders: 0, onTimeRate: 0, avgDeliveryMinutes: 0, timeoutCompensated: 0 },
  dailyTrend: [],
  stages: [],
  attribution: { merchant: 0, rider: 0, platform: 0 },
  storeComparison: [],
});
const relay = ref<CampusRelayStats | null>(null);
const staffing = ref<CampusRelayStaffingPlan | null>(null);

async function load(): Promise<void> {
  err.value = '';
  try {
    stats.value = await campusDeliveryStats(range.value);
    loaded.value = true;
  } catch (e) {
    console.error('campusDeliveryStats failed', e);
    loaded.value = false;
    err.value = String(e?.message || e).slice(0, 120);
  }
}

function switchRange(r: 'today' | '7d' | '30d'): void {
  if (range.value === r) return;
  range.value = r;
  load();
  void loadRelay();
}

/* R1 接力看板 / 驻点排班：独立容错，接口异常不影响主看板 */
async function loadRelay(): Promise<void> {
  try {
    relay.value = await campusRelayStats(range.value);
  } catch (e) {
    console.error('campusRelayStats failed', e);
    relay.value = null;
  }
}

async function loadStaffing(): Promise<void> {
  try {
    staffing.value = await campusRelayStaffingPlan();
  } catch (e) {
    console.error('campusRelayStaffingPlan failed', e);
    staffing.value = null;
  }
}

const lateRows = computed(() => {
  const b = relay.value?.lateBreakdown;
  return [
    { key: 'lateLeg1', count: b?.leg1Late ?? 0 },
    { key: 'lateWait', count: b?.handoverWait ?? 0 },
    { key: 'lateLeg2', count: b?.leg2Late ?? 0 },
    { key: 'lateNone', count: b?.none ?? 0 },
  ];
});
const lateMax = computed(() => Math.max(...lateRows.value.map(r => r.count), 1));
function lateWidth(v: number): string {
  if (v <= 0) return '0%';
  return `${Math.max(2, Math.round((v / lateMax.value) * 100))}%`;
}
const hourMax = computed(() => Math.max(...(relay.value?.byHour ?? []).map(h => h.orders), 1));
function hourWidth(v: number): string {
  if (v <= 0) return '0%';
  return `${Math.max(2, Math.round((v / hourMax.value) * 100))}%`;
}
function hourLabel(h: number): string {
  return `${String(h).padStart(2, '0')}:00`;
}

const stageMax = computed(() => stats.value.stages.reduce((m, s) => Math.max(m, s.avgMinutes), 0));
function stageWidth(v: number): string {
  if (stageMax.value <= 0 || v <= 0) return '0%';
  return `${Math.max(2, Math.round((v / stageMax.value) * 100))}%`;
}

const attrTotal = computed(
  () => stats.value.attribution.merchant + stats.value.attribution.rider + stats.value.attribution.platform,
);
const attrRows = computed(() => [
  { key: 'merchant', count: stats.value.attribution.merchant },
  { key: 'rider', count: stats.value.attribution.rider },
  { key: 'platform', count: stats.value.attribution.platform },
]);
function attrWidth(v: number): string {
  const max = Math.max(...attrRows.value.map((r) => r.count), 1);
  if (v <= 0) return '0%';
  return `${Math.max(2, Math.round((v / max) * 100))}%`;
}

load();
void loadRelay();
void loadStaffing();
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; background: $wa-bg; padding: 24rpx 32rpx 40rpx;
  .seg { display: flex; gap: 16rpx; margin-bottom: 20rpx;
    .seg-item { flex: 1; text-align: center; padding: 16rpx 0; border-radius: $wa-radius; background: $wa-card; font-size: 26rpx; color: $wa-muted;
      &.on { background: $wa-accent; color: #fff; font-weight: 600; } } }
  .stat { display: flex; gap: 20rpx; margin-bottom: 20rpx;
    .stat-card { flex: 1; background: $wa-card; border-radius: $wa-radius; padding: 36rpx 16rpx; display: flex; flex-direction: column; align-items: center;
      .num { font-size: 40rpx; font-weight: 600; color: $wa-accent; }
      .lbl { font-size: 24rpx; color: $wa-muted; margin-top: 12rpx; } } }
  .card { background: $wa-card; border-radius: $wa-radius; padding: 28rpx 24rpx; margin-bottom: 20rpx;
    .sec { display: block; font-size: 28rpx; color: $wa-ink; font-weight: 600; margin-bottom: 20rpx; }
    .trow { display: flex; align-items: center; padding: 10rpx 0;
      .tday { width: 120rpx; font-size: 24rpx; color: $wa-muted; }
      .tbar { flex: 1; height: 16rpx; background: $wa-bg; border-radius: 8rpx; margin-right: 16rpx; overflow: hidden;
        .tfill { height: 100%; background: $wa-accent; border-radius: 8rpx;
          &.merchant { background: #ff6600; }
          &.rider { background: #2563eb; }
          &.platform { background: #999; } } }
      .tval { font-size: 24rpx; color: $wa-ink; } }
    .thead { display: flex; padding: 8rpx 0 12rpx; border-bottom: 1rpx solid $wa-rule;
      .hname { flex: 1; font-size: 22rpx; color: $wa-muted; }
      .hcnt { width: 140rpx; font-size: 22rpx; color: $wa-muted; text-align: right; }
      .hqty { width: 140rpx; font-size: 22rpx; color: $wa-muted; text-align: right; } }
    .top-row { display: flex; align-items: center; padding: 16rpx 0; border-bottom: 1rpx solid $wa-rule;
      &:last-child { border-bottom: none; }
      .name { flex: 1; font-size: 26rpx; color: $wa-ink; margin-right: 12rpx; }
      .cnt { width: 140rpx; font-size: 24rpx; color: $wa-ink; text-align: right; margin-right: 0; }
      .qty { width: 140rpx; font-size: 24rpx; color: $wa-ink; font-weight: 600; text-align: right;
        &.bad { color: $wa-danger; } } }
    .sub { display: block; font-size: 22rpx; color: $wa-muted; margin: 8rpx 0 12rpx; }
    .relay-grid { display: flex; flex-wrap: wrap; gap: 12rpx; margin-bottom: 12rpx;
      .ri { width: calc(33.33% - 8rpx); background: $wa-bg; border-radius: 12rpx; padding: 16rpx 8rpx; text-align: center;
        .v { display: block; font-size: 28rpx; font-weight: 600; color: $wa-accent; }
        .k { display: block; font-size: 20rpx; color: $wa-muted; margin-top: 6rpx; } } }
    .pt-head, .pt-row { display: flex; align-items: center; padding: 10rpx 0; border-bottom: 1rpx solid $wa-rule;
      .pn { flex: 1; font-size: 22rpx; color: $wa-ink; }
      .pv { width: 96rpx; font-size: 22rpx; color: $wa-ink; text-align: right;
        &.bad { color: $wa-danger; } }
      &.pt-head .pn, &.pt-head .pv { color: $wa-muted; }
      &:last-child { border-bottom: none; } }
    .sf-head, .sf-row { display: flex; align-items: center; padding: 12rpx 0; border-bottom: 1rpx solid $wa-rule;
      .sfn { flex: 1; font-size: 24rpx; color: $wa-ink; }
      .sfv { width: 120rpx; font-size: 24rpx; color: $wa-ink; text-align: right;
        &.bad { color: $wa-danger; font-weight: 600; } }
      &.sf-head .sfn, &.sf-head .sfv { color: $wa-muted; font-size: 22rpx; }
      &:last-child { border-bottom: none; } }
    .warn { display: block; color: $wa-danger; font-size: 24rpx; margin-bottom: 8rpx; }
    .ok { display: block; color: #16a34a; font-size: 24rpx; margin-bottom: 8rpx; }
  }
  .muted { display: block; text-align: center; color: $wa-muted; font-size: 26rpx; padding: 30rpx 0; }
  .err { display: block; text-align: center; color: $wa-danger; font-size: 24rpx; padding: 12rpx 0;
    .retry { color: $wa-accent; margin-left: 12rpx; } }
}
</style>
