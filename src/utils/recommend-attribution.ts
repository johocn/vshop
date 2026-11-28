/**
 * 平台首页推荐商品「下单归因」（C 端）
 *
 * 链路：点击推荐商品（附近店铺/猜你喜欢/今日热销）时记录商品与模块 →
 * 支付成功页核对订单行是否包含该商品 → 命中则上报 platform_recommend_order，
 * 供后台统计推荐位带来的下单数与成交金额（GMV）。
 *
 * 约束：记录存本地（同源跨租户跳转可用），24 小时过期，命中即消费，避免重复归因。
 */
const KEY = 'platform_recommend_clicks';
const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_RECORDS = 10;

interface RecommendClick {
    productId: string;
    module: string;
    at: number;
}

function read(): RecommendClick[] {
    try {
        const raw: any = uni.getStorageSync(KEY);
        const list: any[] = Array.isArray(raw) ? raw : typeof raw === 'string' && raw ? JSON.parse(raw) : [];
        const now = Date.now();
        return list.filter(
            c => c && c.productId && typeof c.at === 'number' && now - c.at <= TTL_MS,
        ) as RecommendClick[];
    } catch {
        return [];
    }
}

function write(list: RecommendClick[]) {
    try {
        uni.setStorageSync(KEY, list);
    } catch {
        // 存储失败不影响业务
    }
}

/** 记录一次推荐商品点击（同商品重复点击只保留最新一条） */
export function rememberRecommendClick(input: { productId?: string | number; module: string }): void {
    try {
        const id = String(input.productId ?? '');
        if (!id || !input.module) return;
        const list = read().filter(c => c.productId !== id);
        list.push({ productId: id, module: input.module, at: Date.now() });
        write(list.slice(-MAX_RECORDS));
    } catch {
        // 忽略
    }
}

/**
 * 支付成功后核对订单行：命中推荐点击的商品则消费记录，
 * 返回每条命中的 { module, productId, amount(分) }（amount 取订单行成交金额）。
 */
export function takeRecommendAttribution(
    lines: Array<{ productId?: string | null; amount: number }>,
): Array<{ module: string; productId: string; amount: number }> {
    try {
        const clicks = read();
        if (!clicks.length) return [];
        const remaining = new Map(clicks.map(c => [c.productId, c]));
        const hits: Array<{ module: string; productId: string; amount: number }> = [];
        for (const line of lines) {
            const id = String(line?.productId ?? '');
            const hit = id ? remaining.get(id) : undefined;
            if (!hit) continue;
            hits.push({
                module: hit.module,
                productId: id,
                amount: Math.max(0, Math.round(Number(line.amount) || 0)),
            });
            remaining.delete(id);
        }
        if (hits.length) write(clicks.filter(c => remaining.has(c.productId)));
        return hits;
    } catch {
        return [];
    }
}
