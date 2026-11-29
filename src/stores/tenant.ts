import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { i18n } from '../i18n';
import { getActiveChannelConfig, getAuthMethods, getSsoProviders, resolveChannelByDomain, resolveChannelByCode, resolveChannelUiSwitches, listShopChannels, getShopTemplate, getShopGlobalConfig } from '../api/queries/channel';
import { parseShopContent, ShopContent } from '../templates/shared/schema';
import { mergeThemeTokens, mergePageConfig, mergePlatformConfig, parseThemeTokensOverride, resolveHomeLayout, ThemeTokens, type HomeLayout, type PlatformPageConfig } from '../utils/merge-config';

interface SsoProviderInfo {
    name: string;
    providerKey: string;
    protocol: 'zhao-sso' | 'oauth2';
    baseUrl: string;
    authorizeUrl?: string | null;
    clientId: string;
    scopes: string[];
    channelCode?: string | null;
}

function resolveTenantFromUrl(): string | null {
    // #ifdef H5
    try {
        const params = new URLSearchParams(window.location.search);
        return params.get('tenant');
    } catch {}
    // #endif
    return null;
}

/** 平台默认渠道的 code 别名（含 Vendure 原生 code） */
const DEFAULT_CHANNEL_CODES = ['default', '__default_channel__'];
function isDefaultChannelCode(code: string | null | undefined): boolean {
    return !!code && DEFAULT_CHANNEL_CODES.includes(code);
}

/** 行业细类 → 平台大类（与后端 industryGroupOf 保持同口径；旧后端无该字段时前端兜底） */
const INDUSTRY_GROUP_MAP: Record<string, 'food' | 'leisure' | 'life' | 'other'> = {
    catering: 'food',
    entertainment: 'leisure',
    beauty: 'leisure',
    hotel: 'leisure',
    service: 'life',
    education: 'life',
    retail: 'other',
    fresh: 'other',
    other: 'other',
};
function groupOfIndustry(industryType: string | null | undefined): 'food' | 'leisure' | 'life' | 'other' {
    if (!industryType) return 'food';
    return INDUSTRY_GROUP_MAP[industryType] || 'other';
}

export const useTenantStore = defineStore('tenant', () => {
    const token = ref('');
    const tenantCode = ref('default');
    const templateCode = ref('default');
    const paymentMethods = ref<any[]>([]);
    const shippingMethods = ref<any[]>([]);
    const employeePickupMode = ref<'disabled' | 'loose' | 'strict'>('disabled');
    const defaultLocation = ref<{ lat: number; lng: number } | null>(null);
    const authMethods = ref<string[]>([]);
    const wechatAppId = ref('');
    const ssoProviders = ref<SsoProviderInfo[]>([]);
    const tenantReady = ref(false);
    const shopContent = ref<ShopContent | null>(null);
    const rawShopContent = ref<string | null>(null);
    /** 全局配置原文（含 defaults.agreement 协议文案等）；loadTemplateConfig 失败时置 null */
    const rawGlobalConfig = ref<any>(null);
    const themeTokens = ref<ThemeTokens>({});
    const rawThemeOverride = ref<string | null>(null);
    const mergedShopContent = ref<ShopContent | null>(null);
    const shopName = ref('');
    const shopLogo = ref('');
    const shopIntro = ref('');
    const servicePhone = ref('');
    const shareImageUrl = ref('');
    /** 渠道 customFields 原文（layout 五级解析的 L3 数据源）；loadTenantDetails 失败时置 null */
    const rawChannelCfs = ref<Record<string, any> | null>(null);
    /** 首页版式解析结果：L0 'default' ← L1 defaults.home.layout ← L2 pages.home.layout ← L3 displayTemplate */
    const homeLayout = ref<HomeLayout>('default');
    /** 顶部租户切换开关（渠道配置，默认隐藏） */
    const showTenantSwitch = ref(false);
    /** 作品广场入口开关（渠道配置，默认隐藏） */
    const showDiyGallery = ref(false);

    /** 平台聚合首页模式：根路径且非自定义租户域名/无 ?tenant= 时为 true（渲染仿美团聚合首页） */
    const platformMode = ref(false);
    /** 平台首页五级合并配置（L0 内建 ← L1 ← L2 ← L3） */
    const platformConfig = ref<PlatformPageConfig>(mergePlatformConfig(null, null, null));

    /** 请求的租户不存在/已停用：记下原始 code 供 UI 明示（不再静默回退） */
    const tenantInvalid = ref<string | null>(null);

    const tenantName = computed(() => {
        if (shopName.value) return shopName.value;
        const code = tenantCode.value;
        // 平台默认渠道没有店铺名，回退展示平台自营名称，避免把内部 code 露给用户
        if (!code || code.startsWith('__')) return i18n.global.t('category.defaultTenantName');
        return code;
    });

    // 运行时租户表（后端公开查询 shopChannels）：店铺切换器的真实数据源。
    // 不再硬编码租户清单，新增/启用渠道后本前端无需改代码重新构建。
    const shopChannels = ref<Array<{
        code: string;
        name: string;
        isOfficial: boolean;
        isDefault: boolean;
        industryType: string | null;
        industryGroup: 'food' | 'leisure' | 'life' | 'other';
        logo: string | null;
        rating: number | null;
        businessStatus: string | null;
    }>>([]);

    /** 是否存在外卖（catering）租户：决定首页是否展示外卖入口 */
    const hasTakeawayTenants = computed(() => shopChannels.value.some((t) => t.industryType === 'catering'));

    /** H5 域名解析：命中返回渠道 code（含 sessionStorage 缓存），否则 null */
    async function resolveTenantByDomain(): Promise<string | null> {
        // #ifdef H5
        try {
            const host = window.location.hostname;
            if (host && host !== 'localhost' && host !== '127.0.0.1') {
                const cacheKey = `domain_resolve_${host}`;
                const cached = sessionStorage.getItem(cacheKey);
                if (cached) {
                    try {
                        return JSON.parse(cached).code as string;
                    } catch {}
                }
                const res: any = await resolveChannelByDomain(host);
                const result = res?.resolveChannelByDomain;
                if (result) {
                    sessionStorage.setItem(cacheKey, JSON.stringify(result));
                    return result.code as string;
                }
            }
        } catch {}
        // #endif
        return null;
    }

    async function initTenant() {
        // 租户来源优先级（用户确认）：?tenant= > localStorage > 域名 > 默认。
        // ⚠️ 域名解析必须排在后两位。
        // 平台聚合首页规则：根路径（无 ?tenant=）且域名未绑定「独立租户」时进入 platformMode；
        // 平台主域（绑定默认渠道，如 www.lindabang.cn）仍展示聚合首页，不落到单店。
        const fromUrl = resolveTenantFromUrl();
        const domainCode = fromUrl ? null : await resolveTenantByDomain();
        const domainIsTenant = !!domainCode && !isDefaultChannelCode(domainCode);
        platformMode.value = !fromUrl && !domainIsTenant;

        // 平台模式忽略 localStorage 里的历史店铺，避免根路径被旧选择劫持；切店走 ?tenant= 显式进入。
        const stored = (fromUrl || domainIsTenant) ? null : (uni.getStorageSync('tenant_code') as string) || null;
        const requested = fromUrl || stored || null;
        let code = requested || (domainIsTenant ? domainCode : null) || 'default';

        tenantCode.value = code;
        // 传入了不存在的 code（如 ?tenant=nope）时回退平台默认店，
        // 避免停在占位态（店名显示 code、内容与默认店不一致）；同时记下原始 code 供 UI 明示。
        if (!(await loadTenantDetails(code))) {
            tenantInvalid.value = requested || code;
            code = 'default';
            tenantCode.value = code;
            await loadTenantDetails(code);
        } else {
            tenantInvalid.value = null;
        }
        await loadShopChannels();
    }

    /** 拉取可用店铺列表（失败静默：listTenants 会回退为「当前店铺」单项，UI 不空） */
    async function loadShopChannels() {
        try {
            const res: any = await listShopChannels();
            const list = res?.shopChannels;
            if (Array.isArray(list) && list.length) {
                shopChannels.value = list.map((t: any) => ({
                    code: t.code,
                    name: t.name || t.code,
                    isOfficial: !!t.isOfficial,
                    isDefault: !!t.isDefault,
                    industryType: t.industryType ?? null,
                    industryGroup: (t.industryGroup as any) || groupOfIndustry(t.industryType),
                    logo: t.logo ?? null,
                    rating: typeof t.rating === 'number' ? t.rating : null,
                    businessStatus: t.businessStatus ?? null,
                }));
            }
        } catch (e) {
            console.warn('[tenant] loadShopChannels failed', e);
        }
    }

    // Vendure 默认频道的 code 是 __default_channel__，C 端保留 'default' 别名并兜底映射
    /** @returns 是否解析成功（命中渠道）；false 时调用方可回退默认店 */
    async function loadTenantDetails(code: string): Promise<boolean> {
        try {
            let data: any = (await resolveChannelByCode(code))?.resolveChannelByCode;
            if (!data && code === 'default') {
                data = (await resolveChannelByCode('__default_channel__'))?.resolveChannelByCode;
            }
            if (data) {
                token.value = data.token;
                tenantCode.value = data.code;
                const cf = data.customFields || {};
                shopName.value = cf.shopName || '';
                shopLogo.value = cf.shopLogo || '';
                shopIntro.value = cf.shopIntro || '';
                servicePhone.value = cf.servicePhone || '';
                shareImageUrl.value = cf.shareImageUrl || '';
                templateCode.value = cf.displayTemplate || 'default';
                rawChannelCfs.value = (cf && typeof cf === 'object') ? cf : null;
                rawShopContent.value = cf.shopContent || null;
                shopContent.value = parseShopContent(cf.shopContent);
                // L3 店铺覆盖令牌（channel customFields.themeTokensOverride）走 activeChannel 读取，
                // 不放在 resolveChannelByCode 的返回里（后端 ChannelResolveCustomFields 未暴露该字段）。
                // 渠道配置与模板配置互不阻塞：并行拉取；模板合并依赖 rawThemeOverride，
                // 因此合并动作放到两者都完成之后，而不是把 loadTemplateConfig 直接丢进 Promise.all。
                const [, templateRes] = await Promise.all([
                    loadChannelConfig(),
                    fetchTemplateConfig(),
                    applyUiSwitches(data.code),
                ]);
                if (templateRes) applyTemplateConfig(templateRes);
                uni.setStorageSync('tenant_code', data.code);
                return true;
            }
        } catch (e) {
            console.warn('[tenant] loadTenantDetails failed', code, e);
        }
        // 回退默认，保证页面不白屏。
        // token 留空（而不是占位串）：Vendure 收到空 vendure-token 会落到默认渠道，
        // 而未知 token 会让后续所有请求报 ChannelNotFound，导致无法再回退到默认店。
        token.value = '';
        templateCode.value = 'default';
        rawChannelCfs.value = null;
        homeLayout.value = 'default';
        showTenantSwitch.value = false;
        showDiyGallery.value = false;
        shopContent.value = null;
        rawShopContent.value = null;
        rawGlobalConfig.value = null;
        themeTokens.value = {};
        rawThemeOverride.value = null;
        mergedShopContent.value = null;
        platformConfig.value = mergePlatformConfig(null, null, null);
        shopName.value = '';
        shopLogo.value = '';
        shopIntro.value = '';
        servicePhone.value = '';
        shareImageUrl.value = '';
        return false;
    }

    /** 首页 UI 显隐开关：旧后端未支持该字段时保持默认隐藏，不影响主流程 */
    async function applyUiSwitches(code: string): Promise<void> {
        try {
            const res: any = await resolveChannelUiSwitches(code);
            const cf = res?.resolveChannelByCode?.customFields;
            showTenantSwitch.value = cf?.showTenantSwitch === true;
            showDiyGallery.value = cf?.showDiyGallery === true;
        } catch {
            showTenantSwitch.value = false;
            showDiyGallery.value = false;
        }
    }

    /** 拉取模板与全局配置（与渠道配置并行）；失败返回 null，不阻塞租户初始化 */
    async function fetchTemplateConfig(): Promise<{ tplRes: any; cfgRes: any } | null> {
        try {
            const [tplRes, cfgRes] = await Promise.all([
                getShopTemplate('vshop'),
                getShopGlobalConfig('vshop'),
            ]);
            return { tplRes, cfgRes };
        } catch (e) {
            console.warn('[tenant] loadTemplateConfig failed', e);
            return null;
        }
    }

    /** 模板库五级合并：L1 全局配置 → L2 风格模板 → L3 店铺覆盖（channel customFields） */
    function applyTemplateConfig({ tplRes, cfgRes }: { tplRes: any; cfgRes: any }) {
        const template: any = tplRes?.shopTemplate ?? null;
        const globalConfig: any = cfgRes?.shopGlobalConfig ?? null;
        rawGlobalConfig.value = globalConfig;
        themeTokens.value = mergeThemeTokens(
            globalConfig,
            template,
            parseThemeTokensOverride(rawThemeOverride.value),
        );
        const merged = mergePageConfig(
            globalConfig,
            template,
            { shopContent: rawShopContent.value },
            'home',
        );
        const sections = merged?.sections;
        mergedShopContent.value =
            Array.isArray(sections) && sections.length
                ? { version: 1, sections: sections as any[] }
                : null;
        homeLayout.value = resolveHomeLayout(globalConfig, template, rawChannelCfs.value);
        // 平台聚合首页：与店铺首页同一套五级链路（L0 内建 ← L1 ← L2 ← L3）
        platformConfig.value = mergePlatformConfig(globalConfig, template, rawChannelCfs.value);
    }

    async function switchTenant(code: string) {
        tenantCode.value = code;
        await loadTenantDetails(code);
        return true;
    }

    function listTenants(): Array<{ code: string; name: string; template: string }> {
        // 外卖（industryType=catering）租户只在 /waimai/ 展示，不进商城首页切换器。
        // 优先用运行时租户表（后端 shopChannels）；列表有数据但全被过滤时返回空数组（切换器自然隐藏），
        // 只有列表本身拿不到时才回退为「当前店铺」单项。
        if (shopChannels.value.length) {
            return shopChannels.value
                .filter((t) => t.industryType !== 'catering')
                .map((t) => ({
                    code: t.code,
                    name: t.name,
                    template: templateCode.value,
                }));
        }
        return [{ code: tenantCode.value, name: tenantName.value, template: templateCode.value }];
    }

    /** 返回邻达帮平台首页：清除租户上下文并整页跳转到平台主域（无 ?tenant= 即 platformMode） */
    function goPlatformHome() {
        uni.removeStorageSync('tenant_code');
        // #ifdef H5
        // 平台主域优先取 API 域名（独立租户域名访问时也能回到平台）；本地开发回退当前 origin
        const apiBase = (import.meta.env.VITE_API_URL as string) || '';
        const isLocalApi = !apiBase || /localhost|127\.0\.0\.1/i.test(apiBase);
        const origin = isLocalApi ? window.location.origin : new URL(apiBase).origin;
        window.location.href = `${origin}/`;
        // #endif
        // #ifndef H5
        uni.reLaunch({ url: '/pages/home/index' });
        // #endif
    }

    function setPaymentMethods(methods: any[]) { paymentMethods.value = methods; }
    function setShippingMethods(methods: any[]) { shippingMethods.value = methods; }

    async function loadChannelConfig() {
        try {
            const res: any = await getActiveChannelConfig();
            const cf = res?.activeChannel?.customFields;
            if (cf) {
                employeePickupMode.value = cf.employeePickupMode || 'disabled';
                defaultLocation.value = cf.defaultLocation || null;
                rawThemeOverride.value = cf.themeTokensOverride || null;
            }
        } catch (e) {
            console.warn('[tenant] loadChannelConfig failed', e);
        }
    }

    async function loadAuthMethods() {
        try {
            const res: any = await getAuthMethods();
            const data = res?.authMethods || {};
            authMethods.value = data.methods || ['native'];
            wechatAppId.value = data.wechatAppId || '';
        } catch (e) {
            authMethods.value = ['native'];
            wechatAppId.value = '';
        }
    }

    async function loadSsoProviders() {
        try {
            const res: any = await getSsoProviders();
            ssoProviders.value = res?.ssoProviders || [];
        } catch (e) {
            ssoProviders.value = [];
        }
    }

    return {
        token, tenantCode, templateCode, tenantName, paymentMethods, shippingMethods,
        employeePickupMode, defaultLocation, authMethods, wechatAppId, ssoProviders,
        tenantReady, shopContent, rawShopContent, rawChannelCfs, rawGlobalConfig, themeTokens, rawThemeOverride, mergedShopContent,
        homeLayout, platformMode, platformConfig, shopChannels,
        showTenantSwitch, showDiyGallery,
        shopName, shopLogo, shopIntro, servicePhone, shareImageUrl, tenantInvalid,
        hasTakeawayTenants,
        initTenant, switchTenant, listTenants, goPlatformHome,
        setPaymentMethods, setShippingMethods, loadChannelConfig, loadAuthMethods, loadSsoProviders,
    };
});
