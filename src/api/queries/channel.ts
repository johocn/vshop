// 引导查询（解析渠道本身 / 店铺装修模板）走**免闸门** client：
// 它们必须在租户就绪之前就能发出（initTenant 全靠它们），否则会与租户闸门互等死锁。
// 其余查询（authMethods / ssoProviders）走带闸门的业务 client。
import { getBootstrapClient, getGraphQLClient } from '../client';

export async function getActiveChannelConfig() {
    const client = getBootstrapClient();
    return client.request(`query {
        activeChannel {
            id code token
            customFields {
                employeePickupMode
                defaultLocation { lat lng }
                themeTokensOverride
            }
        }
    }`);
}

export async function getAuthMethods() {
    const client = getGraphQLClient();
    return client.request(`query {
        authMethods {
            methods
            wechatAppId
        }
    }`);
}

export async function getSsoProviders() {
    const client = getGraphQLClient();
    return client.request(`query {
        ssoProviders {
            name providerKey protocol baseUrl authorizeUrl clientId scopes channelCode
        }
    }`);
}

export async function resolveChannelByDomain(host: string) {
    const client = getBootstrapClient();
    return client.request(`query ResolveChannelByDomain($host: String!) {
        resolveChannelByDomain(host: $host) {
            token
            code
        }
    }`, { host });
}

export async function resolveChannelByCode(code: string) {
    const client = getBootstrapClient();
    return client.request(`query ResolveChannelByCode($code: String!) {
        resolveChannelByCode(code: $code) {
            token
            code
            customFields {
                shopName
                shopLogo
                shopIntro
                servicePhone
                shopContent
                displayTemplate
                themeId
                shareImageUrl
            }
        }
    }`, { code });
}

/** 首页 UI 显隐开关（独立查询：旧后端未升级时整页初始化不受影响，失败按默认隐藏） */
export async function resolveChannelUiSwitches(code: string) {
    const client = getBootstrapClient();
    return client.request(`query ResolveChannelUiSwitches($code: String!) {
        resolveChannelByCode(code: $code) {
            customFields {
                showTenantSwitch
                showDiyGallery
            }
        }
    }`, { code });
}

/** 全部「可用店铺」（已停用渠道不返回）：店铺切换器 / 平台首页的公开数据源 */
export async function listShopChannels() {
    const client = getBootstrapClient();
    return client.request(`query {
        shopChannels {
            code
            token
            name
            isOfficial
            isDefault
            industryType
            industryGroup
            logo
            rating
            businessStatus
        }
    }`);
}

/** 平台聚合首页「店铺发现」：按大类/细类/关键词/评分/价格区间筛选 + 服务端分页 */
export async function shopDiscovery(input: {
    group?: string;
    industry?: string;
    keyword?: string;
    sort?: string;
    page?: number;
    pageSize?: number;
    /** 评分下限（4.0 / 4.5 等） */
    minRating?: number;
    /** 价格区间下限/上限（元，闭区间） */
    priceMin?: number;
    priceMax?: number;
    /** 用户定位（GCJ-02） */
    lat?: number;
    lng?: number;
    /** 仅返回可配送店铺 */
    onlyServiceable?: boolean;
    /** 有免配送途径 */
    freeDelivery?: boolean;
    /** 起送价上限（分） */
    maxMinOrder?: number;
    /** 预计送达上限（分钟） */
    maxDeliveryMinutes?: number;
    /** 存在优惠标签 */
    hasPromo?: boolean;
} = {}) {
    const client = getBootstrapClient();
    const fields = `
        items {
            code
            name
            isOfficial
            isDefault
            industryType
            industryGroup
            logo
            rating
            businessHours
            businessStatus
            minPrice
            channelId
            monthlySales
            deliveryMinutes
            deliveryFee
            freeShippingThreshold
            promoText
            promoTags
            openNow
            serviceRadiusMeters
            distanceMeters
            serviceable
            geo { lat lng }
            topProducts { id name slug image price sales }
        }
        totalItems
        page
        pageSize
    `;
    return client.request(`query ShopDiscovery(
        $group: String, $industry: String, $keyword: String,
        $sort: String, $page: Int, $pageSize: Int,
        $minRating: Float, $priceMin: Float, $priceMax: Float,
        $lat: Float, $lng: Float,
        $onlyServiceable: Boolean, $freeDelivery: Boolean,
        $maxMinOrder: Int, $maxDeliveryMinutes: Int, $hasPromo: Boolean
    ) {
        shopDiscovery(
            group: $group, industry: $industry, keyword: $keyword,
            sort: $sort, page: $page, pageSize: $pageSize,
            minRating: $minRating, priceMin: $priceMin, priceMax: $priceMax,
            lat: $lat, lng: $lng,
            onlyServiceable: $onlyServiceable, freeDelivery: $freeDelivery,
            maxMinOrder: $maxMinOrder, maxDeliveryMinutes: $maxDeliveryMinutes, hasPromo: $hasPromo
        ) { ${fields} }
    }`, {
        group: input.group ?? null,
        industry: input.industry ?? null,
        keyword: input.keyword ?? null,
        sort: input.sort ?? null,
        page: input.page ?? null,
        pageSize: input.pageSize ?? null,
        minRating: input.minRating ?? null,
        priceMin: input.priceMin ?? null,
        priceMax: input.priceMax ?? null,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        onlyServiceable: input.onlyServiceable ?? null,
        freeDelivery: input.freeDelivery ?? null,
        maxMinOrder: input.maxMinOrder ?? null,
        maxDeliveryMinutes: input.maxDeliveryMinutes ?? null,
        hasPromo: input.hasPromo ?? null,
    });
}

/** 平台首页「今日热销」跨店商品流：服务端按近 30 天销量降序（带所属店铺） */
export async function platformHotProducts(limit = 10) {
    const client = getBootstrapClient();
    return client.request(`query PlatformHotProducts($limit: Int) {
        platformHotProducts(limit: $limit) {
            id name slug image price sales shopCode shopName
        }
    }`, { limit });
}

/** 平台站内商品搜索：按商品名跨店模糊匹配（仅官方店铺），带所属店铺信息 */
export async function platformSearchProducts(input: {
    keyword: string;
    group?: string;
    industry?: string;
    limit?: number;
}) {
    const client = getBootstrapClient();
    return client.request(`query PlatformSearchProducts(
        $keyword: String!, $group: String, $industry: String, $limit: Int
    ) {
        platformSearchProducts(keyword: $keyword, group: $group, industry: $industry, limit: $limit) {
            id name slug image price sales shopCode shopName
        }
    }`, {
        keyword: input.keyword,
        group: input.group ?? null,
        industry: input.industry ?? null,
        limit: input.limit ?? 20,
    });
}

/** 店铺详情页「本店热销」：当前店铺自身商品，服务端按近 30 天销量降序（走租户闸门，确保渠道 token 就绪） */
export async function platformShopHotProducts(limit = 8) {
    const client = getGraphQLClient();
    return client.request(`query PlatformShopHotProducts($limit: Int) {
        platformShopHotProducts(limit: $limit) {
            id name slug image price sales
        }
    }`, { limit });
}

/** 店铺详情页「同城同类好店」：同行业大类的其他官方店铺（带卡片推荐商品） */
export async function similarShops(limit = 6) {
    const client = getGraphQLClient();
    return client.request(`query SimilarShops($limit: Int) {
        similarShops(limit: $limit) {
            code
            name
            industryType
            industryGroup
            logo
            rating
            businessHours
            businessStatus
            minPrice
            geo { lat lng }
            topProducts { id name slug image price sales }
        }
    }`, { limit });
}

export async function getShopTemplate(app: string) {
    const client = getBootstrapClient();
    return client.request(`query GetShopTemplate($app: String!) {
        shopTemplate(app: $app) {
            id
            name
            app
            theme
            pages
            version
            enabled
            updatedAt
        }
    }`, { app });
}

export async function getShopGlobalConfig(app: string) {
    const client = getBootstrapClient();
    return client.request(`query GetShopGlobalConfig($app: String!) {
        shopGlobalConfig(app: $app) {
            id
            app
            themeTokens
            defaults
        }
    }`, { app });
}
