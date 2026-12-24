import { GraphQLClient } from 'graphql-request';
import { getGraphQLClient, getChannelClient, getShopApiUrl, getSessionToken } from '../client';
import { useAuthStore } from '../../stores/auth';
import { ORDER_FRAGMENT } from '../fragments';

export async function getActiveOrder() {
    const client = getGraphQLClient();
    const query = `${ORDER_FRAGMENT}
        query ActiveOrder { activeOrder { ...OrderDetail } }`;
    return client.request(query);
}

/** 指定渠道查 activeOrder：平台购物车按租户分组展示时使用，避免串到当前/默认渠道 */
export async function getActiveOrderInChannel(channelToken: string) {
    const client = getChannelClient(channelToken);
    const query = `${ORDER_FRAGMENT}
        query ActiveOrderInChannel { activeOrder { ...OrderDetail } }`;
    return client.request(query);
}

export async function getOrder(id: string) {
    const client = getGraphQLClient();
    const query = `${ORDER_FRAGMENT}
        query GetOrder($id: ID!) { order(id: $id) { ...OrderDetail } }`;
    return client.request(query, { id });
}

export async function getOrders(options?: { take?: number; skip?: number }) {
    const client = getGraphQLClient();
    const query = `${ORDER_FRAGMENT}
        query GetOrders($options: OrderListOptions) { myOrders(options: $options) { items { ...OrderDetail } totalItems } }`;
    return client.request(query, { options: { take: 10, sort: { createdAt: 'DESC' }, ...options } });
}

/**
 * 跨渠道「我的订单」：同一顾客在平台默认店、各店铺渠道与外卖渠道下的订单混排分页。
 * myOrders 按当前渠道过滤，只能看到当前店铺的单；聚合由 shop-api 的
 * myOrdersAcrossChannels 提供（server: cjk-plugin my-orders-shop.resolver）。
 * channelCode/channelName 用于列表标注来源店铺与跳转对应渠道详情。
 */
export async function getOrdersAcrossChannels(options?: { take?: number; skip?: number; filter?: any }) {
    const client = getGraphQLClient();
    const query = `${ORDER_FRAGMENT}
        query GetOrdersAcrossChannels($options: OrderListOptions) {
            myOrdersAcrossChannels(options: $options) {
                items { ...OrderDetail channelCode channelName }
                totalItems
            }
        }`;
    return client.request(query, { options: { take: 10, sort: { createdAt: 'DESC' }, ...options } });
}

/**
 * 指定渠道查单：跨渠道订单详情页用（订单归属下单时的渠道，当前渠道上下文可能不同）。
 * 会话（Authorization）是全局的，vendure-token 只切换 activeChannel —— 用独立 client 固定请求头，
 * 避免被全局 client 的 tenantStore.token 覆盖。
 */
export async function getOrderByCodeInChannel(code: string, channelToken: string) {
    const authStore = useAuthStore();
    const headers: Record<string, string> = { 'vendure-token': channelToken };
    const bearer = authStore.token || getSessionToken();
    if (bearer) headers['Authorization'] = 'Bearer ' + bearer;
    const client = new GraphQLClient(getShopApiUrl(), { headers });
    const query = `${ORDER_FRAGMENT}
        query OrderByCodeInChannel($code: String!) { orderByCode(code: $code) { ...OrderDetail } }`;
    return client.request(query, { code });
}

export async function getOrderByCode(code: string) {
    const client = getGraphQLClient();
    const query = `${ORDER_FRAGMENT}
        query OrderByCode($code: String!) { orderByCode(code: $code) { ...OrderDetail } }`;
    return client.request(query, { code });
}

/**
 * 按订单号跨渠道查本人订单（支付结果页轮询 / 批量结算多订单状态用）。
 * 后端 myOrderByCode 按顾客维度跨全部渠道查并校验归属，回填 channelCode/channelName；
 * 当前渠道 token 查其他店铺订单会失败（orderByCode 按渠道过滤），因此批量多单必须用这个。
 * 只取轻量字段：不查 shippingLines（其 shippingMethod 解析按当前渠道过滤，跨渠道会报非空错误），
 * 需要完整详情时用返回的 channelCode 换渠道 token 走 getOrderByCodeInChannel。
 */
export async function getMyOrderByCode(code: string) {
    const client = getGraphQLClient();
    const query = `query MyOrderByCode($code: String!) {
        myOrderByCode(code: $code) {
            id code state total channelCode channelName
            lines { id quantity unitPrice linePriceWithTax productVariant { id name productId } }
        }
    }`;
    return client.request(query, { code });
}

/**
 * C 端查询本人订单的包裹（含承运商/运单号）。shop-api 由 logistics-plugin 提供，
 * 内部按 activeUserId 做归属校验。
 */
export async function getMyOrderPackages(orderId: string) {
    const client = getGraphQLClient();
    const query = `query MyOrderPackages($orderId: ID!) {
        myOrderPackages(orderId: $orderId) { code status trackingNo carrierName courierName }
    }`;
    return client.request(query, { orderId });
}

/**
 * C 端查询本人订单的物流轨迹（按 fulfillment 关联）。shop-api 由 logistics-plugin 提供，
 * 内部校验订单归属（customer.user.id 与 activeUserId 比较）。
 */
export async function getMyOrderTracks(orderId: string) {
    const client = getGraphQLClient();
    const query = `query MyOrderTracks($orderId: ID!) {
        myOrderTracks(orderId: $orderId) {
            id fulfillmentId trackingNo carrierCode carrierName status trackInfo signedAt lastSyncedAt
        }
    }`;
    return client.request(query, { orderId });
}

export async function getEligibleShippingMethods() {
    const client = getGraphQLClient();
    const query = `query { eligibleShippingMethods { id name code price priceWithTax description } }`;
    return client.request(query);
}

/**
 * 按购物车商品的 ShippingProfile 交集查询可用配送方式
 * 返回 null 表示 profileIds 为空（回退到 eligibleShippingMethods）
 */
export async function getEligibleShippingMethodsByProfile(profileIds: string[]) {
    if (!profileIds || profileIds.length === 0) return null;
    const client = getGraphQLClient();
    const query = `query($profileIds: [ID!]!) {
        eligibleShippingMethodsByProfile(profileIds: $profileIds) { id code name }
    }`;
    return client.request(query, { profileIds });
}

/**
 * 按购物车商品的 PaymentProfile 交集查询可用支付方式
 */
export async function getEligiblePaymentMethodsByProfile(profileIds: string[]) {
    if (!profileIds || profileIds.length === 0) return null;
    const client = getGraphQLClient();
    const query = `query($profileIds: [ID!]!) {
        eligiblePaymentMethodsByProfile(profileIds: $profileIds) { id code name }
    }`;
    return client.request(query, { profileIds });
}

/**
 * 租户默认支付档案 / 全局微信支付兜底（无商品级支付档案时使用）
 */
export async function getPaymentMethodsForChannel() {
    const client = getGraphQLClient();
    const query = `query {
        resolvePaymentMethodsForChannel { id code name }
    }`;
    return client.request(query);
}

/**
 * 按购物车商品的 ShippingProfile 交集查询允许的自提点
 * 返回 null 表示未约束（展示全部），返回 [] 表示约束但交集为空，返回 [locations] 表示交集
 */
export async function getEligiblePickupLocationsByProfile(profileIds: string[]) {
    if (!profileIds || profileIds.length === 0) return null;
    const client = getGraphQLClient();
    const query = `query($profileIds: [ID!]!) {
        eligiblePickupLocationsByProfile(profileIds: $profileIds) { id name type address phoneNumber businessHours }
    }`;
    return client.request(query, { profileIds });
}

/**
 * 检查是否任一 Profile 约束了自提点
 * 用于区分 eligiblePickupLocationsByProfile 返回 [] 的两种情况：
 * - false → 未约束，展示全部自提点
 * - true  → 约束了但交集为空，展示"无可用自提点"
 */
export async function checkPickupLocationConstraint(profileIds: string[]) {
    if (!profileIds || profileIds.length === 0) return false;
    const client = getGraphQLClient();
    const query = `query($profileIds: [ID!]!) {
        checkPickupLocationConstraint(profileIds: $profileIds)
    }`;
    return client.request(query, { profileIds });
}