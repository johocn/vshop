<script setup lang="ts">
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app';
import { watch } from 'vue';
import { useTenantStore } from './stores/tenant';
import { useAuthStore } from './stores/auth';
import { useCartStore } from './stores/cart';
import { setupRouteGuard } from './composables/useAuthGuard';
import { applyNavTitle, setupNavTitleInterceptor, startNavTitleWatch, setAppLocale } from './i18n/nav-titles';
import { initialLocale } from './i18n';
import { getActiveOrder } from './api/queries/order';
import { openTenantGate, setSessionToken } from './api/client';
import { flush, installTelemetry } from './utils/telemetry';

// 模板库主题令牌 → 根节点 CSS 变量（H5；小程序由 uni.scss 兜底编译色）
function applyThemeTokens(tokens: Record<string, any>) {
    // #ifdef H5
    const el = document.documentElement;
    if (!el) return;
    if (tokens.primaryColor) {
        el.style.setProperty('--brand-color', tokens.primaryColor);
        el.style.setProperty('--theme-primary', tokens.primaryColor);
    }
    if (tokens.accentColor) {
        el.style.setProperty('--brand-color-light', tokens.accentColor);
        el.style.setProperty('--theme-accent', tokens.accentColor);
    }
    if (tokens.radius !== undefined && tokens.radius !== '') {
        el.style.setProperty('--theme-radius', String(tokens.radius));
    }
    // #endif
}

// 启动期路由观察：覆盖 onLaunch 单次 apply 兜不住的 tabbar 页直载/内部切 tab/分享直达场景
onShow(() => {
    startNavTitleWatch();
});

// 切后台/退出页面时冲一次埋点队列，减少事件丢失
onHide(() => flush());

onLaunch(async (options: any) => {
    // P4-4 埋点/错误上报：尽早在启动阶段装好，后续导航与异常都能采到
    installTelemetry();

    // 非简体中文语言包按需加载（默认简体中文零额外请求），加载后再设置 locale
    const savedLocale = initialLocale();
    if (savedLocale !== 'zh-CN') {
        try { await setAppLocale(savedLocale); } catch (e) { /* 语言包加载失败回退简体中文 */ }
    }
    // 导航标题 i18n：四类导航成功后按目标页应用当前语言标题；启动页同样处理
    setupNavTitleInterceptor();
    applyNavTitle(String(options?.path || 'pages/home/index'));

    const tenantStore = useTenantStore();
    const authStore = useAuthStore();
    const cartStore = useCartStore();

    watch(
        () => tenantStore.themeTokens,
        (tokens) => applyThemeTokens(tokens || {}),
        { immediate: true },
    );

    // Initialize tenant from domain or URL (async)
    await tenantStore.initTenant();
    // 请求的店铺不存在：明示告知并引导去选择店铺（与 nshop 的 404 行为对齐，替代原先的静默回退）
    if (tenantStore.tenantInvalid) {
        const invalidCode = tenantStore.tenantInvalid;
        tenantStore.tenantInvalid = null;
        uni.showModal({
            title: '店铺不存在',
            content: `店铺「${invalidCode}」可能已更名或停用，已为你切换到平台默认店铺。`,
            confirmText: '选择其他店铺',
            cancelText: '知道了',
            success: (res: any) => {
                // #ifdef H5
                if (res.confirm) {
                    const url = new URL(window.location.href);
                    url.searchParams.delete('tenant');
                    uni.reLaunch({ url: '/pages/home/index' });
                }
                // #endif
            },
        });
    }
    // 渠道 token 已就绪，开闸放行所有被挂起的业务请求。
    // 必须早于 restoreSession：闸门语义是「渠道 token 就绪」而非「整体初始化完成」，
    // 否则 restoreSession 里的请求会等 tenantReady，而 tenantReady 又在其之后置位 → 死锁。
    openTenantGate();
    // 同步当前租户的暂存购物车行（按租户隔离）
    cartStore.syncTenant(tenantStore.tenantCode);

    // Restore auth token from storage (must be after initTenant sets token)
    await authStore.restoreSession();
    tenantStore.tenantReady = true;

    // #ifdef H5
    // 「我的」统一在主站后，外卖站（同源 /waimai/）与主站共用一个登录态：
    // 另一标签页登录/退出会写 auth_token/auth_userId，storage 事件让当前页即时跟随，
    // 否则已打开的页面会一直停留在旧的内存态（表现为「主站已登录、外卖未登录」）。
    if (typeof window !== 'undefined') {
        window.addEventListener('storage', (e: StorageEvent) => {
            if (e.key === 'auth_token' || e.key === 'auth_userId') {
                void useAuthStore().restoreSession();
            }
        });
    }
    // #endif

    // Capture invite code from URL ref parameter
    // #ifdef H5
    try {
        const url = new URL(window.location.href);
        const refCode = url.searchParams.get('ref');
        if (refCode) {
            authStore.setInviteCode(refCode);
        }
    } catch (e) {}
    // #endif

    // 小程序: 从 scene 参数解析 r=邀请码
    // #ifdef MP-WEIXIN
    try {
        const scene = options?.query?.scene || options?.scene;
        if (scene) {
            const decoded = decodeURIComponent(scene);
            const params = new URLSearchParams(decoded);
            const refCode = params.get('r');
            if (refCode) {
                authStore.setInviteCode(refCode);
            }
        }
    } catch (e) {}
    // #endif

    // Setup route guard for authenticated pages
    setupRouteGuard();

    // Initialize cart badge (both logged-in and guest)
    try {
        const res: any = await getActiveOrder();
        if (res.activeOrder) cartStore.setOrder(res.activeOrder);
        else cartStore.updateBadge();
    } catch (e) {}

    authStore.onLogin(async () => {
        setSessionToken(''); // clear guest session token, JWT takes over
        try {
            const res: any = await getActiveOrder();
            if (res.activeOrder) cartStore.setOrder(res.activeOrder);
        } catch (e) {}
    });

    authStore.onLogout(() => {
        setSessionToken(''); // clear session token, new anonymous session will be created
        cartStore.clearAllCart();
    });

    // #ifdef H5
    uni.addInterceptor('switchTab', { complete: () => { import('./utils/wechat').then(m => m.resetWxReady()); } });
    uni.addInterceptor('navigateTo', { complete: () => { import('./utils/wechat').then(m => m.resetWxReady()); } });
    uni.addInterceptor('redirectTo', { complete: () => { import('./utils/wechat').then(m => m.resetWxReady()); } });
    // #endif
});
</script>

<style lang="scss">

page {
    background-color: #f5f5f5;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB',
        'Microsoft YaHei', 'Helvetica Neue', Helvetica, Arial, sans-serif;
    font-size: 28rpx;
    color: #333;
}

.container {
    padding: 20rpx;
}
</style>
