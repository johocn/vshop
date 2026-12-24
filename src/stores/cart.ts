import { ref, computed } from 'vue';
import { defineStore } from 'pinia';
import { useTenantStore } from './tenant';

const CART_TAB_INDEX = 2;
const PENDING_KEY = 'cart_pending_lines';
const PENDING_PREFIX = 'cart_pending_lines:';
const GROUPS_KEY = 'cart_groups_v1';

export interface PlatformCartGroup {
    tenantCode: string;
    tenantName: string;
    channelToken: string;
    quantity: number;
    updatedAt: number;
}

function readJson<T>(key: string, fallback: T): T {
    try {
        const raw = uni.getStorageSync(key);
        if (!raw) return fallback;
        return (typeof raw === 'string' ? JSON.parse(raw) : raw) as T;
    } catch {
        return fallback;
    }
}

export const useCartStore = defineStore('cart', () => {
    const order = ref<any>(null);
    const loading = ref(false);
    /** 平台购物车分组（每个租户一组，token 独立，不混单） */
    const groups = ref<PlatformCartGroup[]>(readJson<PlatformCartGroup[]>(GROUPS_KEY, []));
    let activeTenantCode = '';

    /** 未勾选（未购买）行的暂存：当前租户视图；实际按租户 key 分别持久化 */
    const pendingLines = ref<Array<{ variantId: string; quantity: number }>>([]);

    function persistGroups() {
        try {
            uni.setStorageSync(GROUPS_KEY, JSON.stringify(groups.value));
        } catch {
            /* ignore */
        }
    }

    function pendingKey(code: string) {
        return PENDING_PREFIX + (code || 'default');
    }

    function getPendingLinesForTenant(code: string): Array<{ variantId: string; quantity: number }> {
        return readJson<Array<{ variantId: string; quantity: number }>>(pendingKey(code), []);
    }

    function setPendingLinesForTenant(code: string, lines: Array<{ variantId: string; quantity: number }>) {
        const key = pendingKey(code);
        const list = lines || [];
        try {
            if (list.length) uni.setStorageSync(key, JSON.stringify(list));
            else uni.removeStorageSync(key);
        } catch {
            /* ignore */
        }
        if (code === activeTenantCode) pendingLines.value = list;
    }

    /** 切换当前租户时同步其暂存行；兼容迁移旧版全局 cart_pending_lines */
    function syncTenant(code: string) {
        activeTenantCode = code || 'default';
        let lines = getPendingLinesForTenant(activeTenantCode);
        if (!lines.length) {
            const legacy = readJson<Array<{ variantId: string; quantity: number }>>(PENDING_KEY, []);
            if (legacy.length) {
                lines = legacy;
                setPendingLinesForTenant(activeTenantCode, lines);
                try { uni.removeStorageSync(PENDING_KEY); } catch { /* ignore */ }
            }
        }
        pendingLines.value = lines;
    }

    function setPendingLines(lines: Array<{ variantId: string; quantity: number }>) {
        const code = activeTenantCode || currentTenant().tenantCode || 'default';
        setPendingLinesForTenant(code, lines || []);
    }

    function clearPendingLines() {
        const code = activeTenantCode || currentTenant().tenantCode || 'default';
        setPendingLinesForTenant(code, []);
    }

    function currentTenant() {
        try {
            const t = useTenantStore();
            return { tenantCode: t.tenantCode || 'default', tenantName: t.tenantName || '', channelToken: t.token || '' };
        } catch {
            return { tenantCode: 'default', tenantName: '', channelToken: '' };
        }
    }

    function registerGroup(meta: { tenantCode: string; tenantName?: string; channelToken: string; quantity?: number }) {
        const code = String(meta.tenantCode || '').trim();
        const token = String(meta.channelToken || '').trim();
        if (!code || !token) return;
        const idx = groups.value.findIndex((g) => g.tenantCode === code || g.channelToken === token);
        const next: PlatformCartGroup = {
            tenantCode: code,
            tenantName: meta.tenantName || (idx >= 0 ? groups.value[idx].tenantName : code),
            channelToken: token,
            quantity: meta.quantity !== undefined ? Math.max(0, Number(meta.quantity) || 0) : (idx >= 0 ? groups.value[idx].quantity : 0),
            updatedAt: Date.now(),
        };
        if (idx >= 0) groups.value.splice(idx, 1, next);
        else groups.value.push(next);
        persistGroups();
        updateBadge();
    }

    /** 更新某分组订单摘要（数量）；仅用于角标和分组列表，不持久化完整订单 */
    function setGroupOrder(channelToken: string, newOrder: any, meta?: { tenantCode?: string; tenantName?: string }) {
        const token = String(channelToken || '').trim();
        if (!token) return;
        let idx = groups.value.findIndex((g) => g.channelToken === token);
        const tenant = currentTenant();
        if (idx < 0 && meta?.tenantCode) {
            registerGroup({ tenantCode: meta.tenantCode, tenantName: meta.tenantName, channelToken: token, quantity: newOrder?.totalQuantity || 0 });
            idx = groups.value.findIndex((g) => g.channelToken === token);
        }
        if (idx >= 0) {
            const qty = Math.max(0, Number(newOrder?.totalQuantity) || 0);
            groups.value.splice(idx, 1, { ...groups.value[idx], quantity: qty, updatedAt: Date.now() });
            persistGroups();
        }
        if (token === tenant.channelToken) {
            order.value = newOrder || null;
        }
        updateBadge();
    }

    function removeGroup(tenantCode: string) {
        const idx = groups.value.findIndex((g) => g.tenantCode === tenantCode);
        if (idx >= 0) {
            groups.value.splice(idx, 1);
            persistGroups();
        }
        setPendingLinesForTenant(tenantCode, []);
        updateBadge();
    }

    const totalQuantity = computed(() => {
        const sum = groups.value.reduce((s, g) => s + (Number(g.quantity) || 0), 0);
        return sum > 0 ? sum : (order.value?.totalQuantity || 0);
    });
    const totalPrice = computed(() => order.value?.totalWithTax || 0);
    const lines = computed(() => order.value?.lines || []);
    const isEmpty = computed(() => totalQuantity.value === 0);

    /**
     * 按商家分组购物车行（兼容旧模板；平台购物车按租户分组在 cart 页面渲染）。
     */
    const groupedLines = computed(() => {
        const result: Array<{ key: string; name: string; lines: any[] }> = [];
        const index = new Map<string, number>();
        lines.value.forEach((line: any) => {
            const merchantRef = line?.productVariant?.customFields?.merchantRef;
            const key = merchantRef ? String(merchantRef) : 'self';
            if (!index.has(key)) {
                index.set(key, result.length);
                result.push({ key, name: merchantRef ? `商家 ${merchantRef}` : '自营', lines: [] });
            }
            result[index.get(key)!].lines.push(line);
        });
        return result;
    });

    function updateBadge() {
        const qty = totalQuantity.value;
        if (qty > 0) {
            uni.setTabBarBadge({ index: CART_TAB_INDEX, text: String(qty) });
        } else {
            uni.removeTabBarBadge({ index: CART_TAB_INDEX });
        }
    }

    /** 设置当前租户订单；自动登记/更新该租户分组（token 为空不登记，避免默认渠道） */
    function setOrder(newOrder: any, meta?: { tenantCode?: string; tenantName?: string; channelToken?: string }) {
        order.value = newOrder;
        if (newOrder) {
            const tenant = currentTenant();
            const code = meta?.tenantCode || tenant.tenantCode;
            const token = meta?.channelToken || tenant.channelToken;
            if (code && token) {
                registerGroup({
                    tenantCode: code,
                    tenantName: meta?.tenantName || tenant.tenantName,
                    channelToken: token,
                    quantity: newOrder.totalQuantity || 0,
                });
            }
        }
        updateBadge();
    }

    /** 仅清当前租户订单（切租户/当前租户登出），其他租户分组保留 */
    function clearCart() {
        order.value = null;
        const tenant = currentTenant();
        const idx = groups.value.findIndex((g) => g.tenantCode === tenant.tenantCode);
        if (idx >= 0) {
            groups.value.splice(idx, 1);
            persistGroups();
        }
        updateBadge();
    }

    /** 退出登录：清空全部租户购物车分组与暂存行 */
    function clearAllCart() {
        const codes = groups.value.map((g) => g.tenantCode);
        groups.value = [];
        order.value = null;
        pendingLines.value = [];
        persistGroups();
        codes.forEach((c) => {
            try { uni.removeStorageSync(pendingKey(c)); } catch { /* ignore */ }
        });
        try { uni.removeStorageSync(PENDING_KEY); } catch { /* ignore */ }
        try { uni.removeStorageSync('platform_batch_checkout_v1'); } catch { /* ignore */ }
        updateBadge();
    }

    function formatPrice(cents: number): string {
        return (cents / 100).toFixed(2);
    }

    return {
        order, loading, groups, totalQuantity, totalPrice, lines, groupedLines, isEmpty,
        setOrder, setGroupOrder, registerGroup, removeGroup,
        clearCart, clearAllCart, formatPrice, updateBadge,
        pendingLines, syncTenant, setPendingLines, clearPendingLines,
        getPendingLinesForTenant, setPendingLinesForTenant,
    };
});
