import { createSSRApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { i18n } from './i18n';
import { reportError } from './utils/telemetry';

// #ifdef H5
// 腾讯地图 Key 注入：uni-app H5 的 uni.getLocation 在浏览器定位失败/被拒后，
// 依赖 window.__uniConfig.qqMapKey 走腾讯 IP 粗定位兜底（与外卖结算页新增地址同一方案）。
const qqMapKey = (import.meta as any).env?.VITE_QQMAP_KEY as string | undefined;
if (qqMapKey) {
    const w = window as any;
    const cfg = w.__uniConfig ?? (w.__uniConfig = {});
    cfg.qqMapKey = qqMapKey;
    cfg.sdkConfigs = {
        ...(cfg.sdkConfigs || {}),
        maps: { ...((cfg.sdkConfigs || {}).maps || {}), qqmap: { key: qqMapKey } },
    };
}
// #endif

export function createApp() {
    const app = createSSRApp(App);
    const pinia = createPinia();
    app.use(pinia);
    app.use(i18n);
    // P4-4 组件内未捕获异常也统一上报（与 window 级监听互补）
    app.config.errorHandler = (err) => reportError(err);
    return { app };
}
