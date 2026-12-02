import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { createWechatSubscribeAuthUrl } from '../api/queries/wechat';
import { useAuthStore } from '../stores/auth';

/** 仅微信内置浏览器可打开公众号一次性订阅授权页 */
function isWechatH5(): boolean {
    // #ifdef H5
    try {
        return /MicroMessenger/i.test(navigator.userAgent);
    } catch {
        return false;
    }
    // #endif
    return false;
}

/**
 * 公众号一次性订阅消息授权入口。
 * 三个入口页共用：个人中心、订单详情、支付结果。
 */
export function useWechatSubscribe() {
    const { t } = useI18n();
    const authStore = useAuthStore();
    const available = isWechatH5();
    const loading = ref(false);

    async function openAuth() {
        if (!available) {
            uni.showToast({ title: t('wechatSubscribe.onlyWechat'), icon: 'none' });
            return;
        }
        if (!authStore.isLoggedIn) {
            uni.showToast({ title: t('wechatSubscribe.needLogin'), icon: 'none' });
            setTimeout(() => uni.navigateTo({ url: '/pages/login/index' }), 400);
            return;
        }
        if (loading.value) return;
        loading.value = true;
        try {
            // #ifdef H5
            // 记住来源页，授权回跳并确认后返回原页面（sessionStorage 同一标签页仍保留）
            try {
                sessionStorage.setItem('wechat_subscribe_back', window.location.hash.replace(/^#/, ''));
            } catch {}
            // 保留当前站点路径与租户参数，只替换 hash 路由到回调页
            const base = window.location.origin + window.location.pathname + window.location.search;
            const redirectUrl = base + '#/pkg-user/pages/subscribe-callback';
            const res = await createWechatSubscribeAuthUrl(redirectUrl);
            window.location.href = res.url;
            return;
            // #endif
        } catch (e: any) {
            uni.showToast({ title: e?.message || t('wechatSubscribe.failed'), icon: 'none' });
        } finally {
            loading.value = false;
        }
    }

    return { available, loading, openAuth };
}
