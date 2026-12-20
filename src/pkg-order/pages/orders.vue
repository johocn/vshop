<template>
  <view class="orders-page">
    <view class="orders-tabs">
      <text v-for="t in tabs" :key="t.value" class="orders-tab" :class="{ active: activeTab === t.value }" @click="switchTab(t.value)">{{ tabLabel(t.key) }}</text>
    </view>
    <!-- 来源筛选：聚合外卖与其他店铺订单后，可按来源收窄（客户端过滤，不影响服务端分页） -->
    <view class="orders-scopes">
      <text v-for="s in scopes" :key="s.value" class="orders-scope" :class="{ active: scope === s.value }" @click="switchScope(s.value)">{{ tabLabel(s.key) }}</text>
    </view>
    <scroll-view class="orders-page__scroll" scroll-y @scrolltolower="loadMore" refresher-enabled @refresherrefresh="onRefresh" :refresher-triggered="refreshing">
      <view v-for="order in visibleOrders" :key="order.id" class="order-card" @click="goDetail(order)">
        <view class="order-card__header">
          <view class="order-card__source">
            <text v-if="storeLabel(order)" class="order-card__store">{{ storeLabel(order) }}</text>
            <text v-if="isTakeaway(order)" class="order-card__tag">{{ t('order.takeawayTag') }}</text>
          </view>
          <text class="order-card__state">{{ statusLabel(order.state) }}</text>
        </view>
        <view class="order-card__code">{{ order.code }}</view>
        <view v-for="line in order.lines?.slice(0, 3)" :key="line.id" class="order-card__line">
          <VImage :src="line.featuredAsset?.preview || ''" width="100rpx" height="100rpx" />
          <text class="order-card__name">{{ line.productVariant?.name }}</text>
          <text class="order-card__qty">x{{ line.quantity }}</text>
        </view>
        <view class="order-card__footer">
          <text>{{ t('order.totalQty', { n: order.totalQuantity }) }}</text>
          <PriceTag :price="order.totalWithTax" />
        </view>
        <view class="order-card__actions" v-if="!isTakeaway(order) && (canReview(order) || isFullyReviewed(order))">
          <button v-if="canReview(order)" class="order-card__review-btn" @click.stop="goEvaluate(order.code)">{{ t('review.myOrderReviewBtn') }}</button>
          <text v-else class="order-card__reviewed">{{ t('review.reviewed') }}</text>
        </view>
      </view>
      <view class="orders-page__footer">
        <LoadingSkeleton v-if="loading" type="list" :count="3" />
        <text v-else-if="!hasMore && visibleOrders.length > 0" class="footer-text">{{ t('common.noMore') }}</text>
        <EmptyState v-if="!loading && visibleOrders.length === 0" :text="t('order.empty')" />
      </view>
    </scroll-view>
  </view>
</template>
<script setup lang="ts">
import { ref, computed } from 'vue';
import { onShow, onReachBottom, onPullDownRefresh } from '@dcloudio/uni-app';
import { useI18n } from 'vue-i18n';
import { getOrdersAcrossChannels } from '../../api/queries/order';
import { getMyReviews } from '../../api/queries/review';
import { useAuthStore } from '../../stores/auth';
import { useTenantStore } from '../../stores/tenant';
import VImage from '../../components/VImage.vue';
import PriceTag from '../../components/PriceTag.vue';
import EmptyState from '../../components/EmptyState.vue';
import LoadingSkeleton from '../../components/LoadingSkeleton.vue';
const { t } = useI18n();
const auth = useAuthStore();
const tenantStore = useTenantStore();
const orders = ref<any[]>([]);
const reviewedLineIds = ref<Set<string>>(new Set());
const loading = ref(false);
const hasMore = ref(true);
const refreshing = ref(false);
const activeTab = ref('');
/** 来源筛选：all=全部（外卖+门店商品混排）/ takeaway=外卖 / shop=门店商品 */
const scope = ref<'all' | 'takeaway' | 'shop'>('all');
const scopes = [
    { value: 'all', key: 'order.scopeAll' },
    { value: 'takeaway', key: 'order.scopeTakeaway' },
    { value: 'shop', key: 'order.scopeShop' },
];
// Tab/状态 → i18n key（与 order-detail 共用 order.* 状态命名空间）
const tabs = [
    { value: '', key: 'order.all' }, { value: 'ArrangingPayment', key: 'order.pending' },
    { value: 'PaymentAuthorized,PaymentSettled', key: 'order.paid' }, { value: 'Delivered', key: 'order.shipped' },
    { value: 'Cancelled', key: 'order.cancelled' },
];
// 订单状态 → i18n key（两页共享同一组 order.* 文案）
const STATUS_KEY: Record<string, string> = {
    ArrangingPayment: 'order.pending', Created: 'order.pending',
    PaymentAuthorized: 'order.paid', PaymentSettled: 'order.paid',
    Delivered: 'order.shipped', Shipped: 'order.shipped',
    Cancelled: 'order.cancelled',
};
function tabLabel(key: string): string {
    return t(key);
}
function statusLabel(state: string): string {
    const k = STATUS_KEY[state];
    return k ? t(k) : state;
}
/** 外卖渠道 code 集合（渠道行业类型 catering），用于来源标记与详情分流 */
const takeawayCodes = computed(() => new Set(
    (tenantStore.shopChannels || [])
        .filter((c: any) => c.industryType === 'catering')
        .map((c: any) => c.code),
));
/** 外卖单判定：渠道行业为餐饮，或带校园/骑手履约路由（历史单据兜底） */
function isTakeaway(order: any): boolean {
    if (order.channelCode && takeawayCodes.value.has(order.channelCode)) return true;
    return !!order.customFields?.fulfillmentRoute;
}
/** 来源店铺名：后端回填 channelName；内部渠道 code 不直出，回退当前店铺名 / 平台自营 */
function storeLabel(order: any): string {
    const code = String(order?.channelCode || '');
    const name = String(order?.channelName || '');
    const isInternal = !name || name === code || /^__|^default$/.test(name);
    if (!isInternal) return name;
    if (code && code === tenantStore.tenantCode) return tenantStore.tenantName || '';
    return '';
}
const visibleOrders = computed(() => {
    if (scope.value === 'all') return orders.value;
    return orders.value.filter((o: any) => (scope.value === 'takeaway' ? isTakeaway(o) : !isTakeaway(o)));
});
let skip = 0;
const take = 10;
onShow(() => {
    // 「我的订单」入口可带 ?type=takeaway 直达外卖订单
    const pages = getCurrentPages();
    const page: any = pages[pages.length - 1];
    const type = page?.options?.type;
    if (type === 'takeaway' && scope.value !== 'takeaway') {
        scope.value = 'takeaway';
        orders.value = [];
        skip = 0;
        hasMore.value = true;
    }
    if (orders.value.length === 0) loadData();
    loadReviewedLines();
});

/** 拉一次我的评价，用 orderLineId 建 Set，供入口按钮判定未评/已评 */
async function loadReviewedLines() {
    if (!auth.isLoggedIn) {
        reviewedLineIds.value = new Set();
        return;
    }
    try {
        const res: any = await getMyReviews();
        const set = new Set<string>();
        for (const r of res.myReviews || []) {
            if (r.orderLineId && r.status !== 'deleted') set.add(String(r.orderLineId));
        }
        reviewedLineIds.value = set;
    } catch (e) {
        console.error(e);
    }
}

/** 可评价：订单已送达/已完成，且存在未评 line */
function canReview(order: any): boolean {
    if (!auth.isLoggedIn) return false;
    if (!['Delivered', 'Completed'].includes(order?.state)) return false;
    return (order?.lines || []).some((l: any) => !reviewedLineIds.value.has(String(l.id)));
}

/** 全部已评：状态到位但没有未评 line */
function isFullyReviewed(order: any): boolean {
    if (!auth.isLoggedIn) return false;
    if (!['Delivered', 'Completed'].includes(order?.state)) return false;
    return (order?.lines || []).length > 0 && (order?.lines || []).every((l: any) => reviewedLineIds.value.has(String(l.id)));
}

function goEvaluate(code: string) {
    uni.navigateTo({ url: '/pkg-order/pages/order-evaluate?code=' + code });
}
onReachBottom(() => loadMore());
onPullDownRefresh(async () => { await refreshData(); uni.stopPullDownRefresh(); });
async function loadData() {
    if (loading.value || !hasMore.value) return;
    loading.value = true;
    try {
        const filter: any = { take, skip, sort: { createdAt: 'DESC' as const } };
        if (activeTab.value) {
            const states = activeTab.value.split(',').filter(Boolean);
            filter.filter = { state: states.length > 1 ? { in: states } : { eq: states[0] } };
        }
        const res: any = await getOrdersAcrossChannels(filter);
        const items = res.myOrdersAcrossChannels?.items || [];
        orders.value = [...orders.value, ...items];
        const total = res.myOrdersAcrossChannels?.totalItems || 0;
        skip += items.length;
        hasMore.value = orders.value.length < total;
    } catch (e) { console.error(e); }
    loading.value = false;
}
function loadMore() { loadData(); }
async function refreshData() { skip = 0; hasMore.value = true; orders.value = []; await loadData(); }
async function onRefresh() { refreshing.value = true; await refreshData(); refreshing.value = false; }
function switchTab(val: string) { activeTab.value = val; skip = 0; hasMore.value = true; orders.value = []; loadData(); }
function switchScope(val: 'all' | 'takeaway' | 'shop') { scope.value = val; }
/**
 * 订单详情分流：外卖单在 `/waimai/` 独立应用内（含骑手轨迹/售后等能力），整页跳转过去；
 * 其他店铺单在当前应用内打开，并带上订单所属渠道 code（跨渠道单需要指定 vendure-token 才能查到）。
 */
function goDetail(order: any) {
    const code = order?.code;
    if (!code) return;
    if (isTakeaway(order)) {
        // #ifdef H5
        window.location.href = '/waimai/#/pkg-order/pages/order-detail?code=' + encodeURIComponent(code);
        return;
        // #endif
    }
    const channel = order?.channelCode && order.channelCode !== tenantStore.tenantCode
        ? '&channel=' + encodeURIComponent(order.channelCode)
        : '';
    uni.navigateTo({ url: '/pkg-order/pages/order-detail?code=' + code + channel });
}
</script>
<style lang="scss" scoped>
.orders-page { display: flex; flex-direction: column; height: 100vh; &__scroll { flex: 1; box-sizing: border-box; padding: 0 20rpx; } &__footer { padding: 30rpx; text-align: center; } }
.orders-tabs { display: flex; background: #fff; border-bottom: 1rpx solid $border-color; }
.orders-tab { flex: 1; text-align: center; padding: 20rpx 0; font-size: 26rpx; position: relative; &.active { color: $brand-color; &::after { content: ''; position: absolute; bottom: 0; left: 30%; right: 30%; height: 4rpx; background: $brand-color; border-radius: 4rpx; } } }
.orders-scopes { display: flex; gap: 16rpx; padding: 16rpx 20rpx; background: #fff; border-bottom: 1rpx solid $border-color; }
.orders-scope { padding: 8rpx 26rpx; font-size: 24rpx; color: #666; background: #f5f5f5; border-radius: 999rpx; &.active { color: #fff; background: $brand-color; } }
.order-card { background: #fff; border-radius: $radius-md; padding: 20rpx; margin-top: 20rpx; &__header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8rpx; font-size: 24rpx; color: $text-color-secondary; } &__source { display: flex; align-items: center; gap: 12rpx; min-width: 0; } &__store { max-width: 380rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: $text-color; } &__tag { flex-shrink: 0; font-size: 20rpx; color: $brand-color; border: 1rpx solid $brand-color; border-radius: 6rpx; padding: 0 8rpx; } &__state { color: $brand-color; flex-shrink: 0; } &__code { font-size: 22rpx; color: #999; margin-bottom: 12rpx; } &__line { display: flex; align-items: center; gap: 16rpx; padding: 8rpx 0; } &__name { flex: 1; font-size: 26rpx; } &__qty { font-size: 24rpx; color: #999; } &__footer { display: flex; justify-content: space-between; align-items: center; margin-top: 16rpx; padding-top: 16rpx; border-top: 1rpx solid $border-color; } }
.footer-text { font-size: 24rpx; color: #999; }
.order-card__actions { display: flex; justify-content: flex-end; align-items: center; margin-top: 16rpx; }
.order-card__review-btn { height: 64rpx; line-height: 64rpx; padding: 0 32rpx; font-size: 26rpx; border-radius: 32rpx; border: 1rpx solid $brand-color; background: #fff; color: $brand-color; }
.order-card__reviewed { font-size: 24rpx; color: #999; }
</style>
