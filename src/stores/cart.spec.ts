import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

const storage = new Map<string, string>();
vi.stubGlobal('uni', {
    getStorageSync: (k: string) => storage.get(k) ?? '',
    setStorageSync: (k: string, v: any) => { storage.set(k, String(v)); },
    removeStorageSync: (k: string) => { storage.delete(k); },
    setTabBarBadge: vi.fn(),
    removeTabBarBadge: vi.fn(),
});

vi.mock('./tenant', () => ({
    useTenantStore: () => ({
        tenantCode: 't22',
        tenantName: '测试店铺',
        token: 'tok-22',
    }),
}));

import { useCartStore } from './cart';

describe('平台购物车按租户分组', () => {
    beforeEach(() => {
        storage.clear();
        setActivePinia(createPinia());
    });

    it('setOrder 自动登记当前租户分组并带 channelToken', () => {
        const cart = useCartStore();
        cart.syncTenant('t22');
        cart.setOrder({ id: 'o1', totalQuantity: 2, lines: [] });
        expect(cart.groups).toHaveLength(1);
        expect(cart.groups[0]).toMatchObject({ tenantCode: 't22', channelToken: 'tok-22', quantity: 2 });
        expect(cart.totalQuantity).toBe(2);
    });

    it('暂存行按租户隔离，切换租户不串商品', () => {
        const cart = useCartStore();
        cart.syncTenant('t22');
        cart.setPendingLines([{ variantId: 'v1', quantity: 1 }]);
        cart.syncTenant('t33');
        expect(cart.pendingLines).toEqual([]);
        cart.setPendingLines([{ variantId: 'v25', quantity: 3 }]);
        expect(cart.getPendingLinesForTenant('t22')).toEqual([{ variantId: 'v1', quantity: 1 }]);
        expect(cart.getPendingLinesForTenant('t33')).toEqual([{ variantId: 'v25', quantity: 3 }]);
    });

    it('不同租户分组独立登记，退出登录清空全部', () => {
        const cart = useCartStore();
        cart.syncTenant('t22');
        cart.setOrder({ id: 'o1', totalQuantity: 1, lines: [] });
        cart.registerGroup({ tenantCode: 't33', tenantName: '25元店', channelToken: 'tok-33', quantity: 4 });
        expect(cart.groups).toHaveLength(2);
        expect(cart.totalQuantity).toBe(5);
        cart.clearAllCart();
        expect(cart.groups).toEqual([]);
        expect(cart.totalQuantity).toBe(0);
    });
});
