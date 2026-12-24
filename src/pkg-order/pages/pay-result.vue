<template>
  <view class="pay-result">
    <view class="pay-result__icon">
      <text v-if="status === 'success'" style="font-size: 120rpx;">✅</text>
      <text v-else-if="status === 'pending'" style="font-size: 120rpx;">⏳</text>
      <text v-else style="font-size: 120rpx;">❌</text>
    </view>
    <text class="pay-result__title">{{ statusText }}</text>
    <text v-if="status === 'pending'" class="pay-result__hint">{{ t('payResult.confirmHint') }}</text>
    <text v-if="unpaidCount > 0" class="pay-result__unpaid">{{ t('payResult.unpaidCount', { n: unpaidCount }) }}</text>
    <text v-if="warnText" class="pay-result__warn">{{ warnText }}</text>
    <text v-if="orderCodes.length === 1" class="pay-result__code">{{ t('order.orderNo') }}: {{ orderCodes[0] }}</text>
    <view v-else class="pay-result__codes">
      <text class="pay-result__codes-title">{{ t('payResult.ordersCount', { n: orderCodes.length }) }}</text>
      <view v-for="code in orderCodes" :key="code" class="pay-result__code-item">
        <text>{{ t('order.orderNo') }}: {{ code }}</text>
        <text class="pay-result__code-state">{{ stateLabel(code) }}</text>
        <text class="pay-result__code-link" @click="viewOrder(code)">{{ t('payResult.view') }}</text>
      </view>
    </view>
    <view v-if="unpaidCount > 0" class="pay-result__actions">
      <button class="btn-primary" :disabled="retrying" @click="retryUnpaid">
        {{ retrying ? t('payResult.retrying') : t('payResult.retryPay', { n: unpaidCount }) }}
      </button>
    </view>
    <view v-if="subscribeAvailable && status === 'success'" class="pay-result__actions">
      <button class="btn-secondary" :disabled="subscribeLoading" @click="openAuth">
        {{ subscribeLoading ? t('wechatSubscribe.opening') : t('wechatSubscribe.enable') }}
      </button>
    </view>
    <view v-if="batchSummary.length" class="batch-list">
      <text class="batch-list__title">{{ t('payResult.batchSummary') }}</text>
      <view v-for="it in batchSummary" :key="it.tenantCode" class="batch-list__item">
        <view class="batch-list__row">
          <text class="batch-list__shop">{{ it.tenantName || it.tenantCode }}</text>
          <text class="batch-list__status" :class="'is-' + it.status">{{ batchStatusText(it) }}</text>
        </view>
        <text v-if="it.orderCode" class="batch-list__code">{{ it.orderCode }}</text>
      </view>
    </view>
    <view v-if="batchFailedCount > 0" class="batch-failed">
      {{ t('payResult.batchFailed', { n: batchFailedCount }) }}
    </view>
    <view v-if="batchNext" class="batch-next">
      <text class="batch-next__text">{{ t('payResult.batchNext', { name: batchNext.tenantName || batchNext.tenantCode }) }}</text>
      <button class="btn-primary" @click="continueBatch">{{ t('payResult.continueBatch') }}</button>
    </view>
    <view class="pay-result__actions">
      <button class="btn-primary" @click="viewOrder(unpaidCodes[0] || orderCodes[0] || '')">{{ primaryLabel }}</button>
      <button v-if="status === 'pending'" class="btn-secondary" :disabled="refreshing" @click="refreshStatus">
        {{ refreshing ? t('common.loading') : t('payResult.refreshStatus') }}
      </button>
      <button class="btn-secondary" @click="goHome">{{ t('payResult.continueShopping') }}</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app';
import { useCartStore } from '../../stores/cart';
import { addItemToOrder } from '../../api/mutations/cart';
import { getMyOrderByCode } from '../../api/queries/order';
import { getMyMarketplaceSellerOrders, payMarketplaceSellerOrder } from '../../api/queries/marketplace';
import { handlePayment, isWechatpayMethod, type PaymentMethod } from '../../composables/usePayment';
import { track, flush, reportError } from '../../utils/telemetry';
import { takeRecommendAttribution } from '../../utils/recommend-attribution';
import { useWechatSubscribe } from '../../composables/useWechatSubscribe';
import { getBatchState, clearBatchState, openTenantCheckout, type BatchItem } from '../../utils/platform-batch';

const { t } = useI18n();
const cart = useCartStore();
const { available: subscribeAvailable, loading: subscribeLoading, openAuth } = useWechatSubscribe();

const SETTLED_STATES = ['PaymentSettled', 'Complete', 'Delivered', 'Shipped'];
const POLL_INTERVAL = 3000;
const MAX_ATTEMPTS = 20;

const status = ref<'success' | 'pending' | 'fail'>('pending');
const timedOut = ref(false);
const orderCodes = ref<string[]>([]);
const orderStates = ref<Record<string, string>>({});
// 订单号 → 订单所属渠道 code（批量结算跨店订单，查看详情时需带该渠道才能查到）
const orderChannelMap = ref<Record<string, string>>({});
// 支付失败/未完成、需要用户重试的订单号（聚合单的商家子单常见）
const unpaidCodes = ref<string[]>([]);
// 重试时沿用的支付方式（由结算页透传）
const retryMethod = ref('');
const warnText = ref('');
const refreshing = ref(false);
const retrying = ref(false);
const batchNext = ref<BatchItem | null>(null);
const batchSummary = ref<BatchItem[]>([]);
const batchFailedCount = ref(0);

function batchStatusText(it: BatchItem): string {
    if (it.status === 'done') return t('payResult.batchStatusDone');
    if (it.status === 'failed') return t('payResult.batchStatusFailed');
    return t('payResult.batchStatusPending');
}
// 归因只上报一次（轮询/切前台可能多次触发成功态）
let attributionReported = false;
let timer: ReturnType<typeof setInterval> | null = null;
let attempts = 0;

/** 仍未结算的待支付笔数（轮询更新后自动收敛） */
const unpaidCount = computed(() =>
    unpaidCodes.value.filter((c) => !SETTLED_STATES.includes(orderStates.value[c] || '')).length,
);

const statusText = computed(() => {
    if (status.value === 'success') return t('payment.paySuccess');
    if (status.value === 'fail') return t('payment.payFailed');
    if (unpaidCount.value > 0) return t('payResult.partialPending', { n: unpaidCount.value });
    return timedOut.value ? t('payResult.confirming') : t('payment.payPending');
});

/** pending 态主按钮变「继续支付」：跳订单详情，详情页已有「去支付」按钮 */
const primaryLabel = computed(() => (status.value === 'pending' ? t('pointsGoods.continuePay') : t('payResult.viewOrder')));

function stateLabel(code: string): string {
    const st = orderStates.value[code];
    if (!st) return unpaidCodes.value.includes(code) ? t('payResult.unpaid') : t('payResult.querying');
    if (SETTLED_STATES.includes(st)) return t('payResult.paid');
    if (st === 'Cancelled') return t('order.cancelled');
    if (unpaidCodes.value.includes(code)) return t('payResult.unpaid');
    return t('order.pending');
}

/** 全部结算 → success；任一取消 → fail；否则 false（继续轮询） */
function evaluate(): boolean {
    const states = orderCodes.value.map(c => orderStates.value[c]).filter(Boolean);
    if (states.length === 0) return false;
    if (states.every(s => SETTLED_STATES.includes(s))) {
        status.value = 'success';
        return true;
    }
    if (states.some(s => s === 'Cancelled')) {
        status.value = 'fail';
        return true;
    }
    return false;
}

/**
 * 推荐商品下单归因：支付成功后核对订单行，命中首页推荐点击的商品则上报
 * platform_recommend_order（模块 + 成交金额，单位分），用于后台统计推荐位 GMV。
 */
async function reportRecommendAttribution() {
    if (attributionReported) return;
    attributionReported = true;
    try {
        for (const code of orderCodes.value) {
            if (!SETTLED_STATES.includes(orderStates.value[code] || '')) continue;
            const res: any = await getMyOrderByCode(code);
            const lines: any[] = res?.myOrderByCode?.lines ?? [];
            if (!lines.length) continue;
            const hits = takeRecommendAttribution(
                lines.map((l: any) => ({
                    productId: l?.productVariant?.productId,
                    amount: Number(l?.linePriceWithTax || 0),
                })),
            );
            for (const h of hits) {
                track('platform_recommend_order', {
                    module: h.module,
                    productId: h.productId,
                    orderCode: code,
                    amount: h.amount,
                });
            }
        }
        flush();
    } catch (e) {
        reportError(e);
    }
}

async function pollOnce(): Promise<boolean> {
    for (const code of orderCodes.value) {
        const known = orderStates.value[code];
        if (known && SETTLED_STATES.includes(known)) continue; // 已结算不再查
        try {
            // 跨渠道查本人订单：批量结算的订单归属各自店铺渠道，当前渠道 orderByCode 查不到其他店铺订单
            const res: any = await getMyOrderByCode(code);
            const ord = res?.myOrderByCode;
            const st = ord?.state;
            if (st) orderStates.value = { ...orderStates.value, [code]: st };
            if (ord?.channelCode) {
                orderChannelMap.value = { ...orderChannelMap.value, [code]: String(ord.channelCode) };
            }
        } catch (e) {
            console.warn('[pay-result] query order failed', code, e); // 网络失败静默重试
        }
    }
    const done = evaluate();
    // 结算成功后再拉一次订单行做推荐归因（只做一次）
    if (done && status.value === 'success') void reportRecommendAttribution();
    return done;
}

function startPolling() {
    stopPolling();
    attempts = 0;
    timer = setInterval(async () => {
        attempts++;
        const done = await pollOnce();
        if (done || attempts >= MAX_ATTEMPTS) {
            stopPolling();
            if (!done) timedOut.value = true; // 超时：提示确认中，不误判失败
        }
    }, POLL_INTERVAL);
}

function stopPolling() {
    if (timer) {
        clearInterval(timer);
        timer = null;
    }
}

/** 批量结算：在线支付返回结果页后，找出下一家待结算租户 */
function refreshBatchNext() {
    const state = getBatchState();
    if (!state) {
        batchNext.value = null;
        return;
    }
    // 多订单支付列表/进度：展示本批次所有租户（已完成订单号 / 失败 / 待结算）
    batchSummary.value = state.items;
    const next = state.items.find((it) => it.status === 'pending');
    if (!next) {
        clearBatchState();
        batchNext.value = null;
        return;
    }
    batchNext.value = next;
}

async function continueBatch() {
    const next = batchNext.value;
    if (!next) return;
    batchNext.value = null;
    await openTenantCheckout(next.tenantCode, true, true);
}

onShow(async () => {
    refreshBatchNext();
    const pending = [...cart.pendingLines];
    if (pending.length > 0) {
        // 进入本页代表本次结算已结束：未勾选行（未购买）必须回填，不能丢弃
        for (const p of pending) {
            try {
                await addItemToOrder(p.variantId, p.quantity);
            } catch (e) {
                console.warn('[pay-result] restore pending line failed', p, e);
            }
        }
        cart.clearPendingLines();
    }
    // 从支付渠道返回/切后台再回来：立即再查一次，避免停留在过期状态
    if (orderCodes.value.length === 0 || status.value === 'success') return;
    const done = await pollOnce();
    if (done) {
        stopPolling();
        return;
    }
    timedOut.value = false;
    startPolling();
});

onLoad((query: any) => {
    // 不再信任 URL status：真实状态以订单查询轮询为准；
    // unpaid/method 只用于展示「N 笔待支付」与重试入口，最终仍以轮询结果为准。
    const single = query?.code;
    const multi = query?.codes;
    if (single) {
        orderCodes.value = [single];
    } else if (multi) {
        orderCodes.value = String(multi).split(',').filter(Boolean);
    }
    if (query?.unpaid) {
        unpaidCodes.value = String(query.unpaid).split(',').filter(Boolean);
    }
    if (query?.method) {
        retryMethod.value = String(query.method);
    }
    if (query?.warn === 'seller-list-unavailable') {
        warnText.value = t('payResult.sellerListWarn');
    }
    if (query?.batchFailed) {
        batchFailedCount.value = Number(query.batchFailed) || 0;
    }
    if (orderCodes.value.length > 0) {
        startPolling();
    } else {
        status.value = 'fail';
    }
});

onUnload(() => stopPolling());

/** 手动刷新：重查一次并恢复轮询（超时后不再永久 pending） */
async function refreshStatus() {
    if (refreshing.value || orderCodes.value.length === 0) return;
    refreshing.value = true;
    try {
        timedOut.value = false;
        const done = await pollOnce();
        if (done) {
            stopPolling();
        } else {
            startPolling();
            uni.showToast({ title: t('payResult.stillPending'), icon: 'none' });
        }
    } finally {
        refreshing.value = false;
    }
}

/**
 * 重试未支付子单：聚合单的商家子单由 payMarketplaceSellerOrder(orderId) 支持按单重付，
 * 不依赖 active order（与 addPaymentToOrder 的会话限制不同）。
 */
async function retryUnpaid() {
    if (retrying.value || unpaidCodes.value.length === 0) return;
    if (!retryMethod.value) {
        uni.showToast({ title: t('payResult.retryNoMethod'), icon: 'none' });
        return;
    }
    retrying.value = true;
    let failed = 0;
    try {
        const listRes: any = await getMyMarketplaceSellerOrders();
        const subs = listRes?.myMarketplaceSellerOrders || [];
        for (const code of unpaidCodes.value) {
            const sub = subs.find((o: any) => o.code === code && o.state === 'ArrangingPayment');
            if (!sub) continue;
            try {
                const payRes: any = await payMarketplaceSellerOrder(sub.id, retryMethod.value, {});
                const order = payRes?.payMarketplaceSellerOrder;
                if (!order || order.errorCode) throw new Error(order?.message || '');
                if (order.state === 'PaymentSettled') continue;
                // 微信支付 PaymentAuthorized 后必须调起收银台；货到付款等即时授权方式直接跳过
                if (order.state === 'PaymentAuthorized' && !isWechatpayMethod(retryMethod.value)) continue;
                const lastPayment = order.payments?.[order.payments.length - 1];
                const result = await handlePayment(retryMethod.value as PaymentMethod, {
                    ...lastPayment,
                    orderCode: order.code,
                    orderState: order.state,
                });
                if (!result.success) throw new Error(result.message || '');
            } catch (e) {
                failed++;
                console.warn('[pay-result] retry unpaid order failed', code, e);
            }
        }
        const done = await pollOnce();
        if (done) {
            stopPolling();
        } else if (failed === 0) {
            startPolling();
        }
        if (failed > 0) {
            uni.showToast({ title: t('payResult.retryFailed', { n: failed }), icon: 'none' });
        }
    } catch (e: any) {
        console.warn('[pay-result] retryUnpaid failed', e);
        uni.showToast({ title: t('payResult.retryNoMethod'), icon: 'none' });
    } finally {
        retrying.value = false;
    }
}

function viewOrder(code: string) {
    if (!code) return;
    const ch = orderChannelMap.value[code];
    const channel = ch ? '&channel=' + encodeURIComponent(ch) : '';
    uni.redirectTo({ url: '/pkg-order/pages/order-detail?code=' + code + channel });
}
function goHome() {
    uni.switchTab({ url: '/pages/home/index' });
}
</script>

<style lang="scss" scoped>
.batch-list {
    margin: 24rpx 0; padding: 20rpx 24rpx; border-radius: 16rpx; background: #f8f8f8;
    display: flex; flex-direction: column; gap: 14rpx;
    &__title { font-size: 28rpx; font-weight: bold; color: #333; }
    &__item { display: flex; flex-direction: column; gap: 4rpx; padding-top: 12rpx; border-top: 1rpx solid #eee; }
    &__row { display: flex; justify-content: space-between; align-items: center; gap: 16rpx; }
    &__shop { font-size: 26rpx; color: #333; }
    &__status { font-size: 24rpx; color: #999;
        &.is-done { color: #2aa15a; }
        &.is-failed { color: #e64340; }
        &.is-pending { color: #f59a23; }
    }
    &__code { font-size: 22rpx; color: #999; }
}
.batch-failed {
    margin: 16rpx 0; padding: 16rpx 20rpx; border-radius: 12rpx;
    background: #fff2f0; color: #e64340; font-size: 24rpx;
}
.batch-next {
    margin: 24rpx 0; padding: 24rpx; border-radius: 16rpx; background: #f2eeff;
    display: flex; flex-direction: column; gap: 16rpx; align-items: center;
    &__text { font-size: 28rpx; color: #333; }
}
.pay-result {
    min-height: 100vh; display: flex; flex-direction: column; align-items: center; padding: 120rpx 40rpx;
    &__icon { margin-bottom: 30rpx; }
    &__title { font-size: 36rpx; font-weight: bold; margin-bottom: 16rpx; }
    &__hint { font-size: 24rpx; color: $text-color-secondary; margin-bottom: 16rpx; }
    &__unpaid { font-size: 26rpx; color: #cf1322; font-weight: bold; margin-bottom: 16rpx; }
    &__warn { font-size: 24rpx; color: #b8860b; margin-bottom: 16rpx; text-align: center; }
    &__code { font-size: 26rpx; color: $text-color-secondary; margin-bottom: 60rpx; }
    &__codes { width: 100%; margin-bottom: 60rpx; }
    &__codes-title { display: block; font-size: 28rpx; font-weight: bold; margin-bottom: 16rpx; text-align: center; }
    &__code-item { display: flex; justify-content: space-between; align-items: center; padding: 16rpx 20rpx; background: #f7f7f7; border-radius: $radius-md; margin-bottom: 12rpx; font-size: 26rpx; color: $text-color-secondary; }
    &__code-state { color: $brand-color; }
    &__code-link { color: $brand-color; }
    &__actions { width: 100%; display: flex; flex-direction: column; gap: 20rpx; }
}
.btn-primary { background: $brand-color; color: #fff; border-radius: $radius-md; height: 88rpx; font-size: 30rpx; border: none; }
.btn-secondary { background: #fff; color: $text-color; border: 1rpx solid $border-color; border-radius: $radius-md; height: 88rpx; font-size: 30rpx; }
</style>
