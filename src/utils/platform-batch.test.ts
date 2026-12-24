import { beforeEach, describe, expect, it, vi } from 'vitest';

const storage = new Map<string, string>();
vi.stubGlobal('uni', {
    getStorageSync: (k: string) => storage.get(k) ?? '',
    setStorageSync: (k: string, v: any) => { storage.set(k, String(v)); },
    removeStorageSync: (k: string) => { storage.delete(k); },
});
vi.mock('../stores/tenant', () => ({ useTenantStore: () => ({ tenantCode: 't22', switchTenant: vi.fn() }) }));
vi.mock('../stores/cart', () => ({ useCartStore: () => ({ setOrder: vi.fn(), syncTenant: vi.fn() }) }));
vi.mock('../api/client', () => ({ resetClient: vi.fn() }));

import {
    getBatchState, saveBatchState, clearBatchState, nextPendingBatchIndex,
    markBatchItemFailed, batchDoneCodes,
} from './platform-batch';

describe('平台跨租户批量结算状态', () => {
    beforeEach(() => storage.clear());

    it('保存后按 TTL 读取，并找到下一家 pending 租户', () => {
        saveBatchState({
            currentIndex: 0,
            updatedAt: Date.now(),
            items: [
                { tenantCode: 't22', tenantName: '1元店', channelToken: 'tok22', status: 'pending' },
                { tenantCode: 't33', tenantName: '25元店', channelToken: 'tok33', status: 'pending' },
            ],
        });
        const state = getBatchState();
        expect(state?.items).toHaveLength(2);
        state!.items[0].status = 'done';
        expect(nextPendingBatchIndex(state!, 0)).toBe(1);
        clearBatchState();
        expect(getBatchState()).toBeNull();
    });

    it('部分失败：标记 failed、跳到下一家，并汇总已完成订单号', () => {
        const state = {
            currentIndex: 0,
            updatedAt: Date.now(),
            items: [
                { tenantCode: 't22', tenantName: '1元店', channelToken: 'tok22', status: 'done' as const, orderCode: 'A1' },
                { tenantCode: 't33', tenantName: '25元店', channelToken: 'tok33', status: 'pending' as const },
                { tenantCode: 't44', tenantName: '第三家', channelToken: 'tok44', status: 'pending' as const },
            ],
        };
        saveBatchState(state);
        const next = markBatchItemFailed(state, 't33', 'skipped');
        expect(next).toBe(2);
        expect(state.items[1].status).toBe('failed');
        expect(state.currentIndex).toBe(2);
        expect(batchDoneCodes(state)).toEqual(['A1']);
        expect(getBatchState()?.items[1].status).toBe('failed');
    });

    it('超过 2 小时的批次自动失效', () => {
        storage.set('platform_batch_checkout_v1', JSON.stringify({
            currentIndex: 0,
            updatedAt: Date.now() - 3 * 60 * 60 * 1000,
            items: [{ tenantCode: 't22', tenantName: '店', channelToken: 'tok', status: 'pending' }],
        }));
        expect(getBatchState()).toBeNull();
    });
});
