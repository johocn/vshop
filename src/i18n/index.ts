import { createI18n } from 'vue-i18n';
import zhCN from './locales/zh-CN.json';

export const SUPPORTED_LOCALES = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'];

// 仅首屏加载简体中文；其余语言按需动态加载，避免 5 份语言包（约 280KB）全部打进主包阻塞首页
const LOCALE_LOADERS: Record<string, () => Promise<any>> = {
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
    ja: () => import('./locales/ja.json'),
    ko: () => import('./locales/ko.json'),
};
const loadedLocales = new Set<string>(['zh-CN']);

// 语言持久化：uni storage（H5 落 localStorage，key 为 vshop-locale）
export function initialLocale(): string {
    try {
        const saved = uni.getStorageSync('vshop-locale');
        const locale = typeof saved === 'string' ? saved : '';
        if (SUPPORTED_LOCALES.includes(locale)) return locale;
    } catch (e) {}
    return 'zh-CN';
}

export const i18n = createI18n({
    locale: 'zh-CN',
    fallbackLocale: 'zh-CN',
    messages: { 'zh-CN': zhCN },
});

/** 按需加载语言包并注册到 i18n；已加载或未知语言直接返回 */
export async function ensureLocaleMessages(locale: string): Promise<void> {
    if (!SUPPORTED_LOCALES.includes(locale) || loadedLocales.has(locale)) return;
    const loader = LOCALE_LOADERS[locale];
    if (!loader) return;
    const mod: any = await loader();
    i18n.global.setLocaleMessage(locale, mod?.default ?? mod);
    loadedLocales.add(locale);
}
