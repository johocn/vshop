/** 店铺卡片经济信息格式化（首页/列表页共用） */

/** 配送费：优先展示免配送门槛，其次免配送费，最后按分转元 */
export function formatDeliveryFee(fee?: number | null, threshold?: number | null): string {
    if (threshold && threshold > 0) return `满${Math.floor(threshold / 100)}元免配送`;
    if (fee == null) return '';
    if (fee === 0) return '免配送费';
    return `配送 ¥${(fee / 100).toFixed(1)}`;
}

/** 预计送达：分钟 */
export function formatEta(minutes?: number | null): string {
    if (minutes == null || minutes <= 0) return '';
    return `约${minutes}分钟`;
}

/** 月售：万单以上折合万 */
export function formatSales(sales?: number | null): string {
    if (sales == null || sales <= 0) return '';
    return sales >= 10000 ? `月售${(sales / 10000).toFixed(1)}万` : `月售${sales}`;
}
