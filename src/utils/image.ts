/**
 * 图片 CDN 统一处理（C 端）：集中处理「前缀替换 + 尺寸/质量参数」，未配置时原样返回。
 *
 * 构建期环境变量（.env.*）：
 * - VITE_IMAGE_CDN_PREFIX：CDN 前缀，如 https://cdn.example.com（仅拼接站内相对路径 /assets/...）
 * - VITE_IMAGE_CDN_PARAMS：参数模板，如 x-oss-process=image/resize,w_{w}/quality,q_{q}
 *   {w}/{q} 分别替换为调用方传入的 width/quality（默认 400/80）
 *
 * 说明：参数模板只对 http(s) 绝对地址追加，避免影响 data:/blob: 本地图片；
 * 未配置任何变量时等价于直出原 URL，本地开发与未上 CDN 的部署行为不变。
 */
const PREFIX = String(import.meta.env.VITE_IMAGE_CDN_PREFIX || '')
    .trim()
    .replace(/\/+$/, '');
const PARAMS = String(import.meta.env.VITE_IMAGE_CDN_PARAMS || '').trim();

export interface CdnImageOptions {
    /** 目标宽度（px），用于替换参数模板中的 {w} */
    width?: number;
    /** 质量 1-100，用于替换参数模板中的 {q} */
    quality?: number;
}

export function cdnImage(src?: string | null, opts: CdnImageOptions = {}): string {
    if (!src) return '';
    let url = String(src).trim();
    if (!url) return '';
    if (/^(data:|blob:)/i.test(url)) return url;

    // 前缀只作用于站内相对路径；绝对地址（含协议或 //）保持原样
    if (PREFIX && url.startsWith('/') && !url.startsWith('//')) {
        url = PREFIX + url;
    }
    if (!PARAMS || !/^https?:\/\//i.test(url)) return url;

    const w = Math.max(1, Math.round(opts.width ?? 400));
    const q = Math.max(1, Math.min(100, Math.round(opts.quality ?? 80)));
    const param = PARAMS.replace(/\{w\}/g, String(w)).replace(/\{q\}/g, String(q)).replace(/^[?&]/, '');
    if (!param) return url;
    return url + (url.includes('?') ? '&' : '?') + param;
}
