import { useTenantStore } from '../stores/tenant';
import { useCartStore } from '../stores/cart';
import { resetClient } from '../api/client';

export type BatchItemStatus = 'pending' | 'done' | 'failed';

export interface BatchItem {
    tenantCode: string;
    tenantName: string;
    channelToken: string;
    status: BatchItemStatus;
    orderCode?: string;
    message?: string;
}

export interface BatchState {
    items: BatchItem[];
    currentIndex: number;
    updatedAt: number;
}

const BATCH_KEY = 'platform_batch_checkout_v1';
const BATCH_TTL_MS = 2 * 60 * 60 * 1000;

export function getBatchState(): BatchState | null {
    try {
        const raw = uni.getStorageSync(BATCH_KEY);
        if (!raw) return null;
        const state = (typeof raw === 'string' ? JSON.parse(raw) : raw) as BatchState;
        if (!state || !Array.isArray(state.items) || !state.items.length) return null;
        if (state.updatedAt && Date.now() - state.updatedAt > BATCH_TTL_MS) {
            clearBatchState();
            return null;
        }
        return state;
    } catch {
        return null;
    }
}

export function saveBatchState(state: BatchState) {
    try {
        state.updatedAt = Date.now();
        uni.setStorageSync(BATCH_KEY, JSON.stringify(state));
    } catch {
        /* ignore */
    }
}

export function clearBatchState() {
    try {
        uni.removeStorageSync(BATCH_KEY);
    } catch {
        /* ignore */
    }
}

export function currentBatchItem(state: BatchState | null): BatchItem | null {
    if (!state) return null;
    return state.items[state.currentIndex] || null;
}

/** 找当前项之后的下一个 pending 租户（跳过已完成/失败项） */
export function nextPendingBatchIndex(state: BatchState, afterIndex: number): number {
    return state.items.findIndex((it, i) => i > afterIndex && it.status === 'pending');
}

/** 标记某租户批次项失败（部分失败场景：跳过该店继续下一家） */
export function markBatchItemFailed(state: BatchState, tenantCode: string, message = ''): number {
    const idx = state.items.findIndex((it) => it.tenantCode === tenantCode && it.status === 'pending');
    if (idx < 0) return nextPendingBatchIndex(state, -1);
    state.items[idx] = { ...state.items[idx], status: 'failed', message };
    const next = nextPendingBatchIndex(state, idx);
    if (next >= 0) state.currentIndex = next;
    saveBatchState(state);
    return next;
}

/** 汇总批次内已生成订单号 */
export function batchDoneCodes(state: BatchState | null): string[] {
    if (!state) return [];
    const codes: string[] = [];
    state.items.forEach((it) => {
        if (it.status === 'done' && it.orderCode) {
            it.orderCode.split(',').filter(Boolean).forEach((c) => codes.push(c));
        }
    });
    return codes;
}

/**
 * 切到指定租户并进入其结算页。
 * H5 通过 ?tenant=code + hash 路由整页刷新，确保所有请求都带目标租户 token；
 * 小程序切租户 + resetClient 后跳转，避免旧租户订单/价格残留。
 */
export async function openTenantCheckout(tenantCode: string, batch = false, replace = false): Promise<void> {
    const route = '/pkg-order/pages/checkout' + (batch ? '?batch=1' : '');
    // #ifdef H5
    try {
        const url = new URL(window.location.href);
        url.searchParams.set('tenant', tenantCode);
        url.hash = '#' + route;
        window.location.href = url.toString();
        return;
    } catch {
        /* 回退下面 uni 导航 */
    }
    // #endif
    // #ifndef H5
    const tenant = useTenantStore();
    const cart = useCartStore();
    if (tenant.tenantCode !== tenantCode) {
        // 仅清当前内存订单，保留平台购物车各租户分组
        cart.setOrder(null);
        cart.syncTenant(tenantCode);
        await tenant.switchTenant(tenantCode);
        resetClient();
    } else {
        cart.syncTenant(tenantCode);
    }
    if (replace) uni.redirectTo({ url: route });
    else uni.navigateTo({ url: route });
    // #endif
}
