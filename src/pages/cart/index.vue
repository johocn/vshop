<template>
  <view class="cart-page">
    <view v-if="!auth.isLoggedIn" class="cart-guest">
      <text class="cart-guest__text">{{ t('cart.guestTip') }}</text>
      <button class="cart-guest__btn" @click="goLogin">{{ t('cart.goLogin') }}</button>
    </view>

    <view v-if="auth.isLoggedIn && groups.length > 0" class="cart-list">
      <view v-if="groups.length > 1" class="cart-platform-tip">{{ t('cart.platformSplitTip') }}</view>
      <view v-for="group in groups" :key="group.tenantCode" class="cart-group">
        <view class="cart-group__header">
          <view class="cart-group__left" @click="toggleGroup(group)">
            <text class="check-icon">{{ groupAllSelected(group) ? '☑' : '☐' }}</text>
            <text class="cart-group__name">{{ group.tenantName || group.tenantCode }}</text>
          </view>
          <text class="cart-group__count">{{ t('cart.itemCount', { n: group.lines.length }) }}</text>
        </view>
        <view v-for="line in group.lines" :key="line.id" class="cart-item" :class="{ 'cart-item--invalid': lineState(line) === 'invalid' }">
          <view class="cart-item__check" @click="toggleSelect(line.id)">
            <text class="check-icon">{{ isSelected(line.id) ? '☑' : '☐' }}</text>
          </view>
          <VImage :src="line.featuredAsset?.preview || ''" width="160rpx" height="160rpx" class="cart-item__img" />
          <view class="cart-item__info">
            <text class="cart-item__name">{{ line.productVariant?.name }}</text>
            <text class="cart-item__spec">{{ line.productVariant?.options?.map((o:any)=>o.name).join(' ') }}</text>
            <view class="cart-item__tags" v-if="lineState(line) !== 'normal'">
              <text v-if="lineState(line) === 'invalid'" class="tag tag--invalid">{{ t('cart.delisted') }}</text>
              <text v-else class="tag tag--warn">{{ lowStockText(line) }}</text>
            </view>
            <view class="cart-item__bottom">
              <PriceTag :price="line.unitPriceWithTax" />
              <view class="qty-control">
                <text class="qty-btn" @click="changeQty(line, -1)">-</text>
                <text class="qty-num">{{ line.quantity }}</text>
                <text class="qty-btn" @click="changeQty(line, 1)">+</text>
              </view>
            </view>
          </view>
          <text class="cart-item__del" @click="removeLine(line.id)">×</text>
        </view>
        <view class="cart-group__footer">
          <text class="cart-group__total">{{ t('cart.total') }}: <text class="price">¥{{ groupTotalYuan(group) }}</text></text>
          <button class="cart-group__btn" :disabled="groupSelectedCount(group) === 0" @click="goCheckoutGroup(group)">
            {{ t('cart.checkoutCount', { n: groupSelectedCount(group) }) }}
          </button>
        </view>
      </view>
    </view>

    <EmptyState v-else-if="auth.isLoggedIn && !loading" :text="t('cart.empty')" />

    <view class="cart-reco" v-if="auth.isLoggedIn && reco.length > 0">
      <text class="cart-reco__title">{{ t('cart.recommend') }}</text>
      <view class="cart-reco__grid">
        <view v-for="p in reco" :key="p.productId" class="reco-card" @click="goDetail(p.slug)">
          <VImage :src="p.productAsset?.preview || ''" width="100%" height="260rpx" />
          <text class="reco-card__name">{{ p.productName }}</text>
          <PriceTag :price="getMinPrice(p.priceWithTax)" />
        </view>
      </view>
    </view>

    <view class="cart-footer" v-if="auth.isLoggedIn && groups.length > 0">
      <view class="cart-footer__left" @click="toggleAll">
        <text class="check-icon">{{ allSelected ? '☑' : '☐' }}</text>
        <text>{{ t('cart.selectAll') }}</text>
      </view>
      <view class="cart-footer__right">
        <text class="cart-footer__total">{{ t('cart.total') }}: <text class="price">¥{{ totalYuan }}</text></text>
        <button v-if="groups.length === 1" class="cart-footer__btn" :disabled="selectedCount === 0" @click="goCheckout">
          {{ t('cart.checkoutCount', { n: selectedCount }) }}
        </button>
        <button v-else class="cart-footer__btn" :disabled="selectedGroupCount === 0 || batchStarting" @click="startBatchCheckout">
          {{ batchStarting ? t('checkout.processing') : t('cart.batchCheckout', { n: selectedGroupCount }) }}
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { useI18n } from 'vue-i18n';
import { useCartStore } from '../../stores/cart';
import { useUIStore } from '../../stores/ui';
import { useTenantStore } from '../../stores/tenant';
import { useAuthStore } from '../../stores/auth';
import { getActiveOrderInChannel } from '../../api/queries/order';
import { adjustOrderLine, addItemToOrder, removeOrderLine } from '../../api/mutations/cart';
import { resetClient } from '../../api/client';
import { saveBatchState, openTenantCheckout } from '../../utils/platform-batch';
import VImage from '../../components/VImage.vue';
import PriceTag from '../../components/PriceTag.vue';
import EmptyState from '../../components/EmptyState.vue';
import { cartLineState, lowStockText } from '../../utils/flash-normalize';
import { searchProducts } from '../../api/queries/product';

interface CartGroupView {
    tenantCode: string;
    tenantName: string;
    channelToken: string;
    order: any;
    lines: any[];
}

const { t } = useI18n();
const cart = useCartStore();
const ui = useUIStore();
const auth = useAuthStore();
const tenant = useTenantStore();
const loading = ref(true);
const batchStarting = ref(false);
const groups = ref<CartGroupView[]>([]);
const selectedIds = ref<Set<string>>(new Set());
const reco = ref<any[]>([]);

const allLines = computed(() => groups.value.flatMap((g) => g.lines));
const selectableLines = computed(() => allLines.value.filter((l: any) => cartLineState(l) !== 'invalid'));
const selectableCount = computed(() => selectableLines.value.length);
const allSelected = computed(() => selectableCount.value > 0 && selectedIds.value.size === selectableCount.value);
const selectedCount = computed(() => {
    let n = 0;
    selectableLines.value.forEach((l: any) => { if (selectedIds.value.has(l.id)) n += 1; });
    return n;
});
const selectedGroupCount = computed(() => groups.value.filter((g) => groupSelectedCount(g) > 0).length);
const totalYuan = computed(() => {
    let total = 0;
    groups.value.forEach((g) => {
        g.lines.forEach((l: any) => {
            if (selectedIds.value.has(l.id)) total += l.unitPriceWithTax * l.quantity;
        });
    });
    return (total / 100).toFixed(2);
});

onShow(async () => {
    // 冷启动时 onShow 早于 App.onLaunch 的 initTenant + restoreSession 完成，等就绪后再取数
    await waitTenantReady();
    if (!auth.isLoggedIn) {
        loading.value = false;
        return;
    }
    cart.syncTenant(tenant.tenantCode);
    await loadPlatformCart();
    void loadReco();
});

/** 等待 App.onLaunch 初始化完成（tenantReady）；异常时最多等 8s，避免永久骨架屏 */
function waitTenantReady(): Promise<void> {
    if (tenant.tenantReady) return Promise.resolve();
    return new Promise<void>((resolve) => {
        const stop = watch(
            () => tenant.tenantReady,
            (ready) => {
                if (ready) {
                    stop();
                    resolve();
                }
            },
        );
        setTimeout(() => {
            stop();
            resolve();
        }, 8000);
    });
}

async function loadReco() {
    if (!auth.isLoggedIn) { reco.value = []; return; }
    try {
        const res: any = await searchProducts({ take: 8 });
        reco.value = (res.search?.items || []).slice(0, 4);
    } catch (e) {
        reco.value = [];
    }
}

function getMinPrice(price: any): number { return price?.value ?? price?.min ?? 0; }
function goDetail(slug: string) { uni.navigateTo({ url: '/pkg-product/pages/detail?slug=' + slug }); }
function goLogin() {
    uni.navigateTo({ url: '/pages/login/index' });
}

/**
 * 加载平台购物车：按已登记租户分组，各自用独立 channelToken 查 activeOrder / 回填暂存行。
 * 每组独立结算，禁止用当前租户或空 token 代查其他租户，防止 1 元/25 元串价。
 */
async function loadPlatformCart() {
    loading.value = true;
    try {
        const candidates = [...cart.groups];
        if (tenant.token && tenant.tenantCode && !candidates.some((g) => g.tenantCode === tenant.tenantCode)) {
            candidates.push({
                tenantCode: tenant.tenantCode,
                tenantName: tenant.tenantName,
                channelToken: tenant.token,
                quantity: 0,
                updatedAt: Date.now(),
            });
        }
        const results = await Promise.all(candidates.map(async (meta) => {
            const token = String(meta.channelToken || '').trim();
            if (!token) return null;
            // 先回填该租户暂存行（未勾选行），失败保留在该租户暂存里
            const pending = cart.getPendingLinesForTenant(meta.tenantCode);
            const failed: Array<{ variantId: string; quantity: number }> = [];
            for (const p of pending) {
                try {
                    await addItemToOrder(p.variantId, p.quantity, token);
                } catch (e) {
                    failed.push(p);
                }
            }
            if (pending.length) {
                cart.setPendingLinesForTenant(meta.tenantCode, failed);
                if (failed.length) ui.showToast(t('cart.restoreFail', { n: failed.length }));
            }
            let order: any = null;
            try {
                const res: any = await getActiveOrderInChannel(token);
                order = res?.activeOrder || null;
            } catch (e) {
                order = null;
            }
            if (!order || !(order.lines || []).length) {
                // 空分组且无暂存行则移除登记；当前租户保留为当前订单空态
                if (!failed.length && meta.tenantCode !== tenant.tenantCode) cart.removeGroup(meta.tenantCode);
                return null;
            }
            return {
                tenantCode: meta.tenantCode,
                tenantName: meta.tenantName || (meta.tenantCode === tenant.tenantCode ? tenant.tenantName : meta.tenantCode),
                channelToken: token,
                order,
                lines: order.lines || [],
            } as CartGroupView;
        }));
        const list = results.filter(Boolean) as CartGroupView[];
        groups.value = list;
        // 同步所有分组数量到角标/本地登记
        list.forEach((g) => {
            cart.setGroupOrder(g.channelToken, g.order, { tenantCode: g.tenantCode, tenantName: g.tenantName });
        });
        const currentGroup = list.find((g) => g.channelToken === tenant.token);
        if (!currentGroup) {
            cart.setGroupOrder(tenant.token, null, { tenantCode: tenant.tenantCode, tenantName: tenant.tenantName });
        }
        const ids = new Set<string>();
        list.forEach((g) => g.lines.forEach((l: any) => {
            if (cartLineState(l) !== 'invalid') ids.add(l.id);
        }));
        selectedIds.value = ids;
    } finally {
        loading.value = false;
    }
}

function findGroupByLine(lineId: string): CartGroupView | undefined {
    return groups.value.find((g) => g.lines.some((l: any) => l.id === lineId));
}

function isSelected(id: string) { return selectedIds.value.has(id); }

function lineState(line: any) {
    return cartLineState(line);
}

function groupSelectable(group: CartGroupView) {
    return group.lines.filter((l: any) => cartLineState(l) !== 'invalid');
}
function groupAllSelected(group: CartGroupView) {
    const list = groupSelectable(group);
    return list.length > 0 && list.every((l: any) => selectedIds.value.has(l.id));
}
function groupSelectedCount(group: CartGroupView) {
    return groupSelectable(group).filter((l: any) => selectedIds.value.has(l.id)).length;
}
function groupTotalYuan(group: CartGroupView) {
    let total = 0;
    group.lines.forEach((l: any) => {
        if (selectedIds.value.has(l.id)) total += l.unitPriceWithTax * l.quantity;
    });
    return (total / 100).toFixed(2);
}

function toggleSelect(id: string) {
    const line = allLines.value.find((l: any) => l.id === id);
    if (line && lineState(line) === 'invalid') {
        ui.showToast(t('cart.delistedTip'));
        return;
    }
    const s = new Set(selectedIds.value);
    if (s.has(id)) s.delete(id); else s.add(id);
    selectedIds.value = s;
}

function toggleGroup(group: CartGroupView) {
    const s = new Set(selectedIds.value);
    const list = groupSelectable(group);
    if (groupAllSelected(group)) {
        list.forEach((l: any) => s.delete(l.id));
    } else {
        list.forEach((l: any) => s.add(l.id));
    }
    selectedIds.value = s;
}

function toggleAll() {
    if (allSelected.value) {
        selectedIds.value = new Set();
    } else {
        const ids = new Set<string>();
        selectableLines.value.forEach((l: any) => ids.add(l.id));
        selectedIds.value = ids;
    }
}

async function changeQty(line: any, delta: number) {
    const newQty = line.quantity + delta;
    if (newQty <= 0) { removeLine(line.id); return; }
    const group = findGroupByLine(line.id);
    if (!group) return;
    try {
        await adjustOrderLine(line.id, newQty, group.channelToken);
        await loadPlatformCart();
    } catch (e: any) { ui.showToast(e.message); }
}

async function removeLine(id: string) {
    const group = findGroupByLine(id);
    if (!group) return;
    uni.showModal({
        title: t('common.confirm'), content: t('cart.removeConfirm'),
        success: async (res: any) => {
            if (res.confirm) {
                try {
                    await removeOrderLine(id, group.channelToken);
                    selectedIds.value.delete(id);
                    await loadPlatformCart();
                    ui.showToast(t('cart.removed'), 'success');
                } catch (e: any) { ui.showToast(e.message); }
            }
        },
    });
}

async function goCheckoutGroup(group: CartGroupView) {
    const selected = group.lines.filter((l: any) => selectedIds.value.has(l.id));
    if (selected.length === 0) {
        ui.showToast(t('cart.delistedTip'));
        return;
    }
    const unselected = group.lines.filter((l: any) => !selectedIds.value.has(l.id));
    // 未勾选行只暂存可再次下单的变体；暂存按租户隔离，避免带到其他店铺
    const stash = unselected
        .filter((l: any) => lineState(l) !== 'invalid')
        .map((l: any) => ({ variantId: l.productVariant?.id, quantity: l.quantity }))
        .filter((x: any) => !!x.variantId);
    try {
        for (const l of unselected) {
            await removeOrderLine(l.id, group.channelToken);
        }
    } catch (e: any) {
        ui.showToast(e.message);
        await loadPlatformCart();
        return;
    }
    cart.setPendingLinesForTenant(group.tenantCode, stash);
    const isCurrent = group.channelToken === tenant.token && group.tenantCode === tenant.tenantCode;
    if (isCurrent) {
        cart.syncTenant(group.tenantCode);
        uni.navigateTo({ url: '/pkg-order/pages/checkout' });
        return;
    }
    // 跨租户结算：切到目标租户上下文再进入其结算页，确保结算页所有查询/下单都带该租户 token
    cart.setOrder(group.order, {
        tenantCode: group.tenantCode,
        tenantName: group.tenantName,
        channelToken: group.channelToken,
    });
    cart.syncTenant(group.tenantCode);
    // #ifdef H5
    try {
        const url = new URL(window.location.href);
        url.searchParams.set('tenant', group.tenantCode);
        url.hash = '#/pkg-order/pages/checkout';
        window.location.href = url.toString();
        return;
    } catch { /* 回退下面 navigateTo */ }
    // #endif
    await tenant.switchTenant(group.tenantCode);
    resetClient();
    uni.navigateTo({ url: '/pkg-order/pages/checkout' });
}

async function goCheckout() {
    if (groups.value.length !== 1) return;
    await goCheckoutGroup(groups.value[0]);
}

/**
 * 跨租户批量结算编排：把每个已选店铺的未勾选行暂存后，
 * 按租户顺序逐个进入各自结算页；每家提交后由结算页推进下一家，最终分别生成订单。
 */
async function startBatchCheckout() {
    if (batchStarting.value) return;
    const selectedGroups = groups.value.filter((g) => groupSelectedCount(g) > 0);
    if (selectedGroups.length === 0) {
        ui.showToast(t('cart.delistedTip'));
        return;
    }
    if (selectedGroups.length === 1) {
        await goCheckoutGroup(selectedGroups[0]);
        return;
    }
    batchStarting.value = true;
    try {
        for (const group of selectedGroups) {
            const unselected = group.lines.filter((l: any) => !selectedIds.value.has(l.id));
            const stash = unselected
                .filter((l: any) => lineState(l) !== 'invalid')
                .map((l: any) => ({ variantId: l.productVariant?.id, quantity: l.quantity }))
                .filter((x: any) => !!x.variantId);
            for (const l of unselected) {
                await removeOrderLine(l.id, group.channelToken);
            }
            cart.setPendingLinesForTenant(group.tenantCode, stash);
        }
        const items = selectedGroups.map((g) => ({
            tenantCode: g.tenantCode,
            tenantName: g.tenantName,
            channelToken: g.channelToken,
            status: 'pending' as const,
        }));
        saveBatchState({ items, currentIndex: 0, updatedAt: Date.now() });
        await openTenantCheckout(items[0].tenantCode, true, false);
    } catch (e: any) {
        ui.showToast(e?.message || String(e));
        await loadPlatformCart();
    } finally {
        batchStarting.value = false;
    }
}
</script>

<style lang="scss" scoped>
.cart-page { min-height: 100vh; padding-bottom: calc(120rpx + 50px); background: $bg-color; }
.cart-list { padding: 20rpx; }
.cart-platform-tip { font-size: 24rpx; color: #999; background: #fff7ef; border-radius: $radius-md; padding: 16rpx 20rpx; margin-bottom: 16rpx; }
.cart-group { background: #fff; border-radius: $radius-md; padding: 20rpx; margin-bottom: 20rpx;
    &__header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16rpx; }
    &__left { display: flex; align-items: center; gap: 10rpx; }
    &__name { font-size: 30rpx; font-weight: bold; }
    &__count { font-size: 24rpx; color: #999; }
    &__footer { display: flex; align-items: center; justify-content: space-between; padding-top: 16rpx; border-top: 1rpx solid $border-color; }
    &__total { font-size: 26rpx; .price { font-size: 32rpx; color: $price-color; font-weight: bold; } }
    &__btn { background: $brand-color; color: #fff; font-size: 26rpx; height: 64rpx; line-height: 64rpx; padding: 0 32rpx; border-radius: 32rpx; border: none; &[disabled] { opacity: 0.5; } }
}
.cart-item {
    display: flex; align-items: flex-start; gap: 16rpx; background: $bg-color; padding: 20rpx; border-radius: $radius-md; margin-bottom: 16rpx; position: relative;
    &__check { padding: 10rpx; }
    &__img { border-radius: $radius-sm; flex-shrink: 0; }
    &__info { flex: 1; display: flex; flex-direction: column; gap: 8rpx; }
    &__name { font-size: 26rpx; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    &__spec { font-size: 22rpx; color: #999; }
    &__bottom { display: flex; justify-content: space-between; align-items: center; margin-top: 8rpx; }
    &__del { position: absolute; top: 16rpx; right: 16rpx; font-size: 32rpx; color: #ccc; padding: 8rpx; }
}
.cart-item--invalid { opacity: 0.55; }
.cart-item__tags { display: flex; gap: 8rpx; }
.tag { font-size: 20rpx; border-radius: 6rpx; padding: 2rpx 10rpx;
    &--invalid { color: #999; background: #f0f0f0; }
    &--warn { color: #fff; background: $price-color; }
}
.check-icon { font-size: 36rpx; color: $brand-color; }
.cart-guest { display: flex; flex-direction: column; align-items: center; gap: 30rpx; padding: 160rpx 40rpx;
    &__text { font-size: 28rpx; color: $text-color-secondary; }
    &__btn { background: $brand-color; color: #fff; font-size: 28rpx; border-radius: 40rpx; padding: 0 60rpx; height: 72rpx; line-height: 72rpx; }
}
.cart-reco { padding: 20rpx; &__title { font-size: 30rpx; font-weight: bold; display: block; margin-bottom: 16rpx; } &__grid { display: flex; flex-wrap: wrap; justify-content: space-between; } }
.reco-card { width: 48%; background: #fff; border-radius: $radius-md; overflow: hidden; margin-bottom: 20rpx;
    &__name { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 24rpx; padding: 10rpx 12rpx 6rpx; height: 64rpx; }
}
.qty-control { display: flex; align-items: center; gap: 0; border: 1rpx solid $border-color; border-radius: $radius-sm; }
.qty-btn { width: 56rpx; height: 48rpx; text-align: center; line-height: 48rpx; font-size: 28rpx; background: #f5f5f5; }
.qty-num { width: 64rpx; height: 48rpx; text-align: center; line-height: 48rpx; font-size: 26rpx; border-left: 1rpx solid $border-color; border-right: 1rpx solid $border-color; }
.cart-footer {
    position: fixed; bottom: 50px; left: 0; right: 0; height: 100rpx; background: #fff; display: flex; align-items: center; justify-content: space-between; padding: 0 20rpx; box-shadow: $shadow;
    &__left { display: flex; align-items: center; gap: 12rpx; font-size: 28rpx; }
    &__right { display: flex; align-items: center; gap: 20rpx; }
    &__total { font-size: 26rpx; .price { font-size: 32rpx; color: $price-color; font-weight: bold; } }
    &__btn { background: $brand-color; color: #fff; font-size: 28rpx; height: 72rpx; padding: 0 40rpx; border-radius: 40rpx; border: none; &[disabled] { opacity: 0.5; } }
}
</style>
