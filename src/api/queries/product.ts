import { getGraphQLClient, getChannelClient } from '../client';
import { PRODUCT_CARD_FRAGMENT, PRODUCT_DETAIL_FRAGMENT } from '../fragments';

export async function searchProducts(input: {
    term?: string; facetValueFilters?: Array<{ or: string[] }>; collectionSlug?: string;
    take?: number; skip?: number; sort?: string; groupByProduct?: boolean;
}) {
    const client = getGraphQLClient();
    const query = `
        ${PRODUCT_CARD_FRAGMENT}
        query SearchProducts($input: SearchInput!) {
            search(input: $input) {
                items { ...ProductCard }
                totalItems
                facetValues { facetValue { id name } count }
            }
        }
    `;
    return client.request(query, { input: { groupByProduct: true, take: 20, ...input } });
}

export async function getProduct(slug: string) {
    const client = getGraphQLClient();
    const query = `
        ${PRODUCT_DETAIL_FRAGMENT}
        query GetProduct($slug: String!) {
            product(slug: $slug) { ...ProductDetail }
        }
    `;
    return client.request(query, { slug });
}

/** 指定渠道查商品详情：平台首页跨店直接加购时用目标租户 token，避免默认渠道 25 元价格/查不到商品 */
export async function getProductInChannel(slug: string, channelToken: string) {
    const client = getChannelClient(channelToken);
    const query = `
        ${PRODUCT_DETAIL_FRAGMENT}
        query GetProductInChannel($slug: String!) {
            product(slug: $slug) { ...ProductDetail }
        }
    `;
    return client.request(query, { slug });
}

export async function getCollections(options?: { take?: number }) {
    const client = getGraphQLClient();
    const query = `
        query GetCollections($options: CollectionListOptions) {
            collections(options: $options) {
                items { id name slug parent { name } featuredAsset { preview } }
                totalItems
            }
        }
    `;
    return client.request(query, { options: { take: 50, ...options } });
}

/**
 * 秒杀/拼团只拿到 productId，需补拉商品名与图（shop-api 的活动类型不暴露商品详情）
 * @returns Product[]，查不到的 id 不会出现在结果里（调用方按 id 映射，缺失即跳过该条）
 */
export async function getProductsByIds(ids: string[]) {
    const list = (ids || []).filter(Boolean);
    if (list.length === 0) return [];
    const client = getGraphQLClient();
    const query = `
        query GetProductsByIds($ids: [String!]!) {
            products(options: { filter: { id: { in: $ids } }, take: 50 }) {
                items {
                    id name slug
                    featuredAsset { preview }
                    variants { id priceWithTax }
                }
            }
        }
    `;
    const res: any = await client.request(query, { ids: list });
    return res.products?.items || [];
}