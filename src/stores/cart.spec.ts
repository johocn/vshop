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

const tenantState = vi.hoisted(() => ({
    tenantCode: 't22',
    tenantName: '1元测试店',
    token: 'tok-22',
}));
vi.mock('./tenant', () => ({ useTenantStore: () => tenantState }));

import { useCartStore } from './cart';

describe('平台购物车按租户分组', () => {
    beforeEach(() => {
        storage.clear();
        tenantState.tenantCode = 't22';
        tenantState.tenantName = '1元测试店';
        tenantState.token = 'tok-22';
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

    it('双租户 1 元 / 25 元：分组各自绑定 token，切换租户不串订单/不串价', () => {
        const cart = useCartStore();
        // A 租户 1 元商品加购
        cart.syncTenant('t22');
        cart.setOrder({ id: 'order-a', totalQuantity: 1, totalWithTax: 100, lines: [{ id: 'line-a', unitPriceWithTax: 100, quantity: 1 }] });
        // B 租户 25 元商品加购（使用独立 token 登记）
        cart.setGroupOrder('tok-25', {
            id: 'order-b', totalQuantity: 2, totalWithTax: 5000,
            lines: [{ id: 'line-b', unitPriceWithTax: 2500, quantity: 2 }],
        }, { tenantCode: 't25', tenantName: '25元测试店' });
        expect(cart.groups).toHaveLength(2);
        expect(cart.groups.find((g) => g.tenantCode === 't22')?.channelToken).toBe('tok-22');
        expect(cart.groups.find((g) => g.tenantCode === 't25')?.channelToken).toBe('tok-25');
        expect(cart.totalQuantity).toBe(3);
        // 切到 B 租户：只清当前内存订单，A 分组仍保留；B 订单按自身 token 展示 25 元
        tenantState.tenantCode = 't25';
        tenantState.tenantName = '25元测试店';
        tenantState.token = 'tok-25';
        cart.clearCart(); // 移除当前租户分组前先模拟切换：不应影响 A
        cart.setOrder({ id: 'order-b', totalQuantity: 2, totalWithTax: 5000, lines: [{ id: 'line-b', unitPriceWithTax: 2500, quantity: 2 }] });
        expect(cart.groups.find((g) => g.tenantCode === 't22')).toBeTruthy();
        expect(cart.groups.find((g) => g.tenantCode === 't25')?.quantity).toBe(2);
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
