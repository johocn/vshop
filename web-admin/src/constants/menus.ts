// 后台功能菜单唯一数据源：Drawer、工作台首页共用，保证两处入口一致
import { D } from '../theme';

export interface MenuItem {
  label: string;
  url?: string;
  tier: 1 | 2 | 3;
  action?: string;
  /** 仅在启用库位功能（binMode = zone/bin）时可见，由 useBinMode 门控 */
  binOnly?: boolean;
  /** 需要的权限点（任一命中即可）；缺省 = 不校验。isSuperAdmin 一律放行（与 buildPlatformGroup 同口径） */
  perm?: string | string[];
}
export interface MenuGroup {
  domain: string;
  color: string;
  grad: string;
  items: MenuItem[];
}

// 权限校验所需的最小接口（与 authStore 对齐，解耦具体 store）
export interface MenuAuthLite {
  isSuperAdmin: boolean;
  hasPermission(p: string): boolean;
}

export const menuGroups: MenuGroup[] = [
  {
    domain: 'menu.domain.product',
    color: D.d1.main,
    grad: D.d1.grad,
    items: [
      { label: 'menu.category', url: '/pages/product/categories/index', tier: 1 },
      { label: 'menu.productCreate', url: '/pages/product/create/index', tier: 1 },
      { label: 'menu.productList', url: '/pages/product/list/index', tier: 1 },
      { label: 'menu.stockWarning', url: '/pages/inventory/stock/index', tier: 2 },
      { label: 'menu.purchaseIn', url: '/pages/inventory/stock-doc/purchase/index', tier: 2 },
      { label: 'menu.transfer', url: '/pages/inventory/stock-doc/transfer/index', tier: 2 },
      { label: 'menu.stocktakeTask', url: '/pages/inventory/stocktake/index', tier: 1, perm: 'StocktakeCount' },
      { label: 'menu.stocktake', url: '/pages/inventory/stock-doc/stocktake/index', tier: 2 },
      { label: 'menu.manualIssue', url: '/pages/inventory/stock-doc/issue/index', tier: 2 },
      { label: 'menu.stockMovements', url: '/pages/inventory/movements/index', tier: 2 },
      { label: 'menu.locationManage', url: '/pages/inventory/locations/index', tier: 2 },
      { label: 'menu.binManage', url: '/pages/inventory/bins/index', tier: 2, binOnly: true },
      { label: 'menu.mediaLibrary', url: '/pages/media/library/index', tier: 3 },
    ],
  },
  {
    domain: 'menu.domain.trade',
    color: D.d2.main,
    grad: D.d2.grad,
    items: [
      { label: 'menu.order', url: '/pages/order/list/index', tier: 1 },
      { label: 'menu.paymentTimeout', url: '/pages/order/payment-timeout/index', tier: 2 },
      { label: 'menu.picking', url: '/pages/order/picking/index', tier: 2 },
      { label: 'menu.ship', url: '/pages/order/ship/index', tier: 2 },
      { label: 'menu.afterSale', url: '/pages/after-sale/list/index', tier: 2 },
      { label: 'menu.review', url: '/pages/review/list/index', tier: 2 },
      { label: 'menu.pos', url: '/pages/pos/index', tier: 2 },
      { label: 'menu.hotelBookings', url: '/pages/hotel/bookings/index', tier: 2 },
      { label: 'menu.settleLedger', url: '/pages/settle/ledger/index', tier: 3 },
    ],
  },
  {
    domain: 'menu.domain.fulfillment',
    color: D.d3.main,
    grad: D.d3.grad,
    items: [
      { label: 'menu.shippingMethod', url: '/pages/shipping/methods/index', tier: 2 },
      { label: 'menu.paymentMethod', url: '/pages/payment/methods/index', tier: 2 },
      { label: 'menu.pickup', url: '/pages/pickup/index', tier: 2 },
      { label: 'menu.pickupRedeem', url: '/pages/pickup/redeem/index', tier: 2 },
      { label: 'menu.campusConfig', url: '/pages/campus/config', tier: 2, perm: 'CampusConfig' },
      { label: 'menu.campusMerchant', url: '/pages/campus/merchant', tier: 1, perm: 'CampusMerchant' },
      { label: 'menu.campusDispatch', url: '/pages/campus/dispatch', tier: 1, perm: 'CampusViewDispatch' },
      { label: 'menu.campusStats', url: '/pages/campus/stats', tier: 1, perm: 'CampusViewDispatch' },
      { label: 'menu.campusSales', url: '/pages/campus/sales', tier: 1, perm: 'CampusViewDispatch' },
      { label: 'menu.campusMonitor', url: '/pages/campus/monitor', tier: 1, perm: 'CampusViewDispatch' },
      { label: 'menu.campusOps', url: '/pages/campus/ops', tier: 1, perm: 'CampusDispatch' },
      { label: 'menu.campusChat', url: '/pages/campus/chat', tier: 1, perm: 'CampusDispatch' },
      // 商家/店主消息中心（§128）：售后与新订单站内信的消费面；按 ManageOwnShop 放给店主角色
      { label: 'menu.campusInbox', url: '/pages/campus/inbox', tier: 1, perm: 'ManageOwnShop' },
      { label: 'menu.campusProducts', url: '/pages/campus/products', tier: 2, perm: 'CampusMerchant' },
      { label: 'menu.campusStoreSettings', url: '/pages/campus/store-settings', tier: 1, perm: 'CampusMerchant' },
      { label: 'menu.campusAds', url: '/pages/campus/ads', tier: 1, perm: ['CampusMerchant', 'CampusConfig'] },
      { label: 'menu.campusLocker', url: '/pages/campus/locker', tier: 1, perm: ['CampusMerchant', 'CampusConfig'] },
      { label: 'menu.campusKitchen', url: '/pages/campus/kitchen', tier: 1, perm: 'CampusMerchant' },
      { label: 'menu.campusAddressChanges', url: '/pages/campus/address-changes', tier: 1, perm: 'CampusConfig' },
      { label: 'menu.campusBuildings', url: '/pages/campus/buildings', tier: 2, perm: 'CampusConfig' },
      { label: 'menu.riderAudit', url: '/pages/rider/audit/index', tier: 1, perm: 'CampusAuditRider' },
      { label: 'menu.riderEarnings', url: '/pages/campus/rider-earnings', tier: 2, perm: 'CampusAuditRider' },
      { label: 'menu.riderTrack', url: '/pages/campus/rider-track', tier: 1, perm: 'CampusViewDispatch' },
      { label: 'menu.riderWithdraw', url: '/pages/rider/withdraw/index', tier: 2, perm: 'CampusAuditRider' },
      { label: 'menu.shippingProfile', url: '/pages/shipping/profile/index', tier: 3 },
      { label: 'menu.paymentProfile', url: '/pages/payment/profile/index', tier: 3 },
    ],
  },
  {
    domain: 'menu.domain.decorate',
    color: D.d4.main,
    grad: D.d4.grad,
    items: [
      { label: 'menu.decorateHome', url: '/pages/decorate/home/index', tier: 1 },
      { label: 'menu.decorateProduct', url: '/pages/decorate/product/index', tier: 2 },
      { label: 'menu.decorateCategory', url: '/pages/decorate/category/index', tier: 2 },
      { label: 'menu.decorateCart', url: '/pages/decorate/cart/index', tier: 2 },
      { label: 'menu.decorateProfile', url: '/pages/decorate/profile/index', tier: 2 },
      { label: 'menu.themeStyle', url: '/pages/decorate/theme/index', tier: 3 },
      { label: 'menu.shopInfo', url: '/pages/decorate/shop-info/index', tier: 3 },
    ],
  },
  {
    domain: 'menu.domain.marketing',
    color: D.d5.main,
    grad: D.d5.grad,
    items: [
      { label: 'menu.couponIssue', url: '/pages/coupon/index', tier: 1 },
      { label: 'menu.couponBundle', url: '/pages/coupon/bundle/index', tier: 2 },
      { label: 'menu.couponSaleOrders', url: '/pages/coupon/sale-orders/index', tier: 2 },
      { label: 'menu.couponSettle', url: '/pages/coupon/settlements/index', tier: 2 },
      { label: 'menu.studentVerify', url: '/pages/coupon/student-verify/index', tier: 2 },
      { label: 'menu.couponTargeted', url: '/pages/coupon/issue/index', tier: 3 },
      { label: 'menu.flashSale', url: '/pages/promotion/flash-sale/index', tier: 2 },
      { label: 'menu.groupBuy', url: '/pages/promotion/group-buy/index', tier: 2 },
      { label: 'menu.memberLevel', url: '/pages/member/level-config/index', tier: 2 },
      { label: 'menu.faqManage', url: '/pages/feedback/faq/index', tier: 2 },
      { label: 'menu.feedbackList', url: '/pages/feedback/list/index', tier: 2 },
      { label: 'menu.circleManage', url: '/pages/circle/posts/index', tier: 2 },
      { label: 'menu.lotteryManage', url: '/pages/lottery/prizes/index', tier: 2 },
      { label: 'menu.pointsGoodsManage', url: '/pages/points/goods/index', tier: 2 },
      { label: 'menu.pointsOrdersManage', url: '/pages/points/orders/index', tier: 2 },
    ],
  },
  {
    domain: 'menu.domain.distribution',
    color: D.d5.main,
    grad: D.d5.grad,
    items: [
      { label: 'menu.distributionRelations', url: '/pages/distribution/relations/index', tier: 2 },
      { label: 'menu.distributionSettle', url: '/pages/distribution/settle/index', tier: 2 },
      { label: 'menu.balanceWithdraw', url: '/pages/balance/withdraw/index', tier: 2 },
    ],
  },
  {
    // t3 代买单工作台（bill-pay-plugin）：仅持 BillPayManage 权限者可见（超管放行）
    domain: 'menu.domain.billpay',
    color: D.d2.main,
    grad: D.d2.grad,
    items: [
      { label: 'menu.billpayOrders', url: '/pages/billpay/orders/index', tier: 1, perm: 'BillPayManage' },
      { label: 'menu.billpayMerchants', url: '/pages/billpay/merchants/index', tier: 2, perm: 'BillPayManage' },
    ],
  },
  {
    domain: 'menu.domain.system',
    color: D.d6.main,
    grad: D.d6.grad,
    items: [
      { label: 'menu.dataDashboard', url: '/pages/data/dashboard/index', tier: 2 },
      { label: 'menu.manual', tier: 3, action: 'manual' },
      { label: 'menu.switchStore', tier: 3, action: 'switchStore' },
      { label: 'menu.logout', tier: 3, action: 'logout' },
    ],
  },
  {
    domain: 'menu.domain.inStore',
    color: D.d5.main,
    grad: D.d5.grad,
    items: [
      { label: 'menu.inStoreRedeem', url: '/pages/in-store/redeem/index', tier: 1 },
      { label: 'menu.inStoreBills', url: '/pages/in-store/bills/index', tier: 2 },
    ],
  },
];

// 平台管理组：按权限渲染（仅持有对应权限者可见）
export function buildPlatformGroup(auth: MenuAuthLite): MenuGroup | null {
  const items: MenuItem[] = [];
  if (auth.isSuperAdmin || auth.hasPermission('TenantManage')) {
    items.push({ label: 'menu.tenantList', url: '/pages/platform/tenants/index', tier: 1 });
  }
  // 商户/门店主数据为平台级数据，仅超管维护
  if (auth.isSuperAdmin) {
    items.push({ label: 'menu.merchantList', url: '/pages/platform/merchants/index', tier: 1 });
    items.push({ label: 'menu.merchantStoreList', url: '/pages/platform/stores/index', tier: 1 });
  }
  if (auth.hasPermission('TenantRoleManage')) {
    items.push({ label: 'menu.roleManage', url: '/pages/platform/roles/index', tier: 2 });
  }
  if (auth.hasPermission('TenantMemberManage')) {
    items.push({ label: 'menu.memberManage', url: '/pages/platform/members/index', tier: 2 });
  }
  if (auth.isSuperAdmin || auth.hasPermission('UpdateProduct')) {
    items.push({ label: 'menu.roomTemplates', url: '/pages/platform/room-templates/index', tier: 3 });
  }
  if (auth.isSuperAdmin || auth.hasPermission('ShopTemplatesRead')) {
    items.push({ label: 'menu.styleTemplates', url: '/pages/platform/templates/index', tier: 3 });
  }
  if (auth.isSuperAdmin || auth.hasPermission('ShopTemplatesUpdate')) {
    items.push({ label: 'menu.globalConfig', url: '/pages/platform/global-config/index', tier: 3 });
  }
  if (auth.isSuperAdmin || auth.hasPermission('CampusViewDispatch')) {
    items.push({ label: 'menu.adStats', url: '/pages/platform/ad-stats/index', tier: 3 });
    // 平台级系统监控：复用 C 端埋点/错误上报看板，补一个平台入口
    items.push({ label: 'menu.systemMonitor', url: '/pages/campus/monitor', tier: 3 });
  }
  if (auth.isSuperAdmin || auth.hasPermission('UpdateProduct')) {
    items.push({ label: 'menu.productApproval', url: '/pages/platform/product-approval/index', tier: 3 });
  }
  if (auth.isSuperAdmin || auth.hasPermission('ReadOrder')) {
    items.push({ label: 'menu.reconcile', url: '/pages/platform/reconcile/index', tier: 3 });
  }
  // 公众号运营（平台级能力，仅超管可见）
  if (auth.isSuperAdmin) {
    items.push({ label: 'menu.wechatMenu', url: '/pages/wechat/menu/index', tier: 3 });
    items.push({ label: 'menu.wechatFans', url: '/pages/wechat/fans/index', tier: 3 });
    items.push({ label: 'menu.wechatTemplates', url: '/pages/wechat/templates/index', tier: 3 });
  }
  if (!items.length) return null;
  return { domain: 'menu.domain.platform', color: D.d7.main, grad: D.d7.grad, items };
}

/** showBins 为真时（binMode = zone/bin）才展示 binOnly 菜单项；perm 项按权限过滤，超管放行 */
export function visibleMenus(auth: MenuAuthLite, showBins = false): MenuGroup[] {
  const pg = buildPlatformGroup(auth);
  const visible = (i: MenuItem): boolean => {
    if (i.binOnly && !showBins) return false;
    if (i.perm && !(auth.isSuperAdmin || (Array.isArray(i.perm) ? i.perm : [i.perm]).some((p) => auth.hasPermission(p)))) return false;
    return true;
  };
  // 过滤后为空的组不再渲染（既有的 6 个域都还有其它项，故对现状无视觉影响）
  const base = menuGroups
    .map((g) => ({ ...g, items: g.items.filter(visible) }))
    .filter((g) => g.items.length > 0);
  return [...base, ...(pg ? [pg] : [])];
}