/**
 * 提交前订单一致性判断：页面展示订单 id 必须与当前渠道服务端 activeOrder.id 一致。
 * 不一致说明租户切换/闸门异常/订单已变化，必须阻止提交，避免 A 租户订单用 B 租户价格提交。
 */
export function isActiveOrderConsistent(expectedOrderId: string | null | undefined, currentOrder: any): boolean {
    if (!expectedOrderId || !currentOrder) return false;
    return String(currentOrder.id) === String(expectedOrderId);
}
