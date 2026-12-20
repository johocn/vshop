// #ifdef H5
declare const wx: any;

let wxLoadPromise: Promise<void> | null = null;
let wxReadyPromise: Promise<void> | null = null;

/** Dynamically load WeChat JS-SDK script */
function loadWechatJS(): Promise<void> {
    if (wxLoadPromise) return wxLoadPromise;
    wxLoadPromise = new Promise((resolve, reject) => {
        if (typeof window === 'undefined') { resolve(); return; }
        if (typeof wx !== 'undefined') { resolve(); return; }
        const script = document.createElement('script');
        script.src = 'https://res.wx.qq.com/open/js/jweixin-1.6.0.js';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load WeChat JS-SDK'));
        document.head.appendChild(script);
    });
    return wxLoadPromise;
}

/** Check if current browser is WeChat */
export function isWechatBrowser(): boolean {
    try { return /MicroMessenger/i.test(navigator.userAgent); } catch { return false; }
}

/**
 * 同源签名端点：vendure wechat-auth-plugin 的公开只读接口，
 * GET /wechat-auth/jssdk-signature?url=，返回 { appId, timestamp, nonceStr, signature }。
 * 生产 C 端与接口同域（VITE_API_URL=站点域名），因此优先走它，避免渠道没配 zhao-sso provider 时拿不到签名。
 */
function signatureEndpoint(url: string): string {
    let base = '';
    try { base = (import.meta as any).env?.VITE_API_URL || ''; } catch { base = ''; }
    return `${base}/wechat-auth/jssdk-signature?url=${encodeURIComponent(url)}`;
}

async function fetchSameOriginSignature(url: string): Promise<{ appId?: string; timestamp?: number; nonceStr?: string; signature?: string } | null> {
    try {
        const res = await fetch(signatureEndpoint(url), { method: 'GET', headers: { Accept: 'application/json' } });
        if (!res.ok) {
            console.warn('[wechat] same-origin signature http', res.status);
            return null;
        }
        const data = await res.json();
        if (!data?.signature) {
            console.warn('[wechat] same-origin signature empty:', data);
            return null;
        }
        return data;
    } catch (e) {
        console.warn('[wechat] same-origin signature failed:', e);
        return null;
    }
}

/** 从当前渠道 zhao-sso provider 取 JS-SDK 签名（同源接口不可用时的历史兜底） */
async function fetchJssdkSignature(url: string): Promise<{ appId?: string; timestamp?: number; nonceStr?: string; signature?: string } | null> {
    const direct = await fetchSameOriginSignature(url);
    if (direct) return direct;

    const { useTenantStore } = await import('../stores/tenant');
    let tenant = useTenantStore();
    let provider = tenant.ssoProviders.find((p) => p.protocol === 'zhao-sso');
    // ssoProviders 通常仅在登录页加载；直接在分享页签名时懒加载一次后重试
    if (!provider) {
        try { await tenant.loadSsoProviders(); } catch { /* 忽略 */ }
        provider = tenant.ssoProviders.find((p) => p.protocol === 'zhao-sso');
    }
    if (!provider?.baseUrl) {
        console.warn('[wechat] signature: no zhao-sso provider baseUrl');
        return null;
    }
    try {
        const res = await fetch(`${provider.baseUrl}/v1/auth/jssdk-signature`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url, appType: 'official_account' }),
        });
        if (!res.ok) return null;
        return await res.json();
    } catch (e) {
        console.warn('[wechat] signature fetch failed:', e);
        return null;
    }
}

/** Initialize wx.config with zhao-sso signature */
async function initWxConfig(): Promise<void> {
    const url = window.location.href.split('#')[0];
    const sig = await fetchJssdkSignature(url);
    if (!sig?.signature) {
        // 签名不可用时静默降级：抛错由 ensureWxReady 的调用方(catch)兜底
        throw new Error('jssdk signature unavailable');
    }
    wx.config({
        debug: false,
        appId: sig.appId,
        timestamp: sig.timestamp,
        nonceStr: sig.nonceStr,
        signature: sig.signature,
        jsApiList: [
            'updateAppMessageShareData',
            'updateTimelineShareData',
            'onMenuShareAppMessage',
            'onMenuShareTimeline',
            // 微信内定位：H5 的 navigator.geolocation 在微信里常被拒，JS-SDK 才是可靠通路
            'getLocation',
        ],
        openTagList: [],
    });
    return new Promise<void>((resolve, reject) => {
        wx.ready(() => resolve());
        wx.error((err: any) => reject(err));
    });
}

/** Ensure wx is ready - singleton promise */
export function ensureWxReady(): Promise<void> {
    if (!isWechatBrowser()) return Promise.resolve();
    if (wxReadyPromise) return wxReadyPromise;
    wxReadyPromise = loadWechatJS().then(() => initWxConfig());
    return wxReadyPromise;
}

/** Reset wx ready state (e.g. after SPA navigation with URL change) */
export function resetWxReady() {
    wxReadyPromise = null;
}

/**
 * 微信内获取当前定位（gcj02）。
 * 微信浏览器的 navigator.geolocation 常因权限策略失败，JS-SDK getLocation 才是可靠通路；
 * 非微信环境、签名不可用、用户拒绝都返回 null，由调用方降级到浏览器定位/地图手动选点。
 */
export function getWxLocation(): Promise<{ lat: number; lng: number } | null> {
    if (!isWechatBrowser()) return Promise.resolve(null);
    return ensureWxReady()
        .then(() => new Promise<{ lat: number; lng: number } | null>((resolve) => {
            try {
                wx.getLocation({
                    type: 'gcj02',
                    success: (res: any) => {
                        const lat = Number(res?.latitude);
                        const lng = Number(res?.longitude);
                        resolve(Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null);
                    },
                    fail: () => resolve(null),
                    cancel: () => resolve(null),
                });
            } catch {
                resolve(null);
            }
        }))
        .catch(() => null);
}
// #endif
