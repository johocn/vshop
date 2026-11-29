/**
 * 高德 JS API（Web 端公开 Key，请在控制台配置域名白名单：www.lindabang.cn）
 * 仅 H5 使用：地图选点。当前 Key 仅用于底图渲染，区划/逆地理仍走后端地图服务。
 */
const AMAP_JS_KEY = '1a30f3c017f7ac95798bedbfd1ba9cd2';
const AMAP_SDK_URL = `https://webapi.amap.com/maps?v=1.4.15&key=${encodeURIComponent(AMAP_JS_KEY)}`;

let sdkPromise: Promise<any> | null = null;

/** 单例加载 SDK，避免重复插脚本 */
export function loadAmapSdk(): Promise<any> {
  // #ifdef H5
  const w: any = window;
  if (w.AMap) return Promise.resolve(w.AMap);
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = AMAP_SDK_URL;
    s.async = true;
    s.onload = () => (w.AMap ? resolve(w.AMap) : reject(new Error('AMap 未初始化')));
    s.onerror = () => {
      sdkPromise = null;
      reject(new Error('地图加载失败'));
    };
    document.head.appendChild(s);
  });
  return sdkPromise;
  // #endif
  // #ifndef H5
  return Promise.reject(new Error('unsupported'));
  // #endif
}
