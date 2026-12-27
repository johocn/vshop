// 拾光达（校内配送）域 admin-api 调用：店铺配置列表 + upsert
// 后端：campus-delivery-plugin admin-api（campusStoreConfigs / campusUpdateStoreConfig，
// 权限 CampusConfig）。金额字段均为「分」，页面层用 utils/money 做分↔元转换。
import { getAdminClient } from './client';

export interface CampusRouteCarrier {
  route: string;
  carrier: string; // R1: merchant|owned；R3: campus|owned|external
}

export interface CampusHandoverPoint {
  route: string; // R1 / R2
  name: string;
  address: string | null;
  phone: string | null;
  lat: number;
  lng: number;
  /** 无收货坐标时的兜底默认点（每条路线仅一个） */
  isDefault: boolean;
}

export interface CampusProviderShopNo {
  provider: string; // dada | meituan
  shopNo: string;
}

export interface CampusStoreConfig {
  channelId: string;
  channelName: string;
  channelToken: string;
  /** 商户取货店铺坐标（多商户，p48）：空数组=未建店，下单回退渠道门店坐标 */
  stores: CampusMerchantStoreRow[];
  routesEnabled: string[];
  routeFirstLeg: CampusRouteCarrier[];
  handoverPoints: CampusHandoverPoint[];
  providerShopNo: CampusProviderShopNo[];
  merchantAcceptMinutes: number;
  externalPushTimeoutMinutes: number;
  externalFallbackMinutes: number;
  storeLat: number | null;
  storeLng: number | null;
  deliveryMinutes: number | null;
  minOrderAmount: number | null;
  deliveryFee: number | null;
  storeAddress: string | null;
  storePhone: string | null;
  storeNotice: string | null;
  errandBaseFee: number | null;
  thirdPartyBaseFee: number | null;
  freeShippingThreshold: number | null;
  /** 配送费阶梯 JSON：[{minAmount:分, fee:分}]（null=不启用） */
  deliveryFeeTiers: string | null;
  /** 结构化满减规则 JSON：[{thresholdFen:分, discountFen:分}]，null=未配置（C 端回落 promoText 文本解析） */
  promoRules: string | null;
  notifyTemplateAccepted: string | null;
  notifyTemplateRiderAssigned: string | null;
  notifyTemplateCookingDone: string | null;
  notifyTemplateDelivered: string | null;
  notifyTemplateExceptionHandled: string | null;
  notifyTemplateOrderPlaced: string | null;
  notifyTemplatePaymentPending: string | null;
  notifyTemplateCancelled: string | null;
  notifyTemplateAfterSales: string | null;
  notifyTemplateAddressChanged: string | null;
  h5BaseUrl: string | null;
  printMode: string; // 'off' | 'onPaid' | 'onAccepted'
  /** 打印通道（P1-4）：local=本地 C-Lodop / feie=飞鹅 / yilianyun=易联云 */
  printProvider: string;
  printAccount: string | null;
  printDeviceSn: string | null;
  printDeviceKey: string | null;
  printCopies: number;
  timeoutCompensationEnabled: boolean;
  timeoutGraceMinutes: number;
  timeoutCompensationWindowHours: number;
  timeoutCompensationCouponTemplateId: string | null;
  /** 动态计价配置 JSON 字符串（null=关闭） */
  dynamicPricing: string | null;
  privacyNumberEnabled: boolean;
  privacyNumberProvider: string;
  /** 实际生效的服务商：aliyun/tencent 未接入时回落 mask */
  privacyNumberEffectiveProvider: string;
  /** 配置值≠生效值：号码保护未真正启用，页面需提示运营 */
  privacyNumberDegraded: boolean;
  privacyNumberNote: string | null;
  privacyNumberTtlMinutes: number;
  privacyNumberPrefix: string | null;
  foodLicenseNo: string | null;
  foodLicenseImage: string | null;
  foodLicenseExpiry: string | null;
  foodSafetyGrade: string | null;
  foodSafetyCommitmentImage: string | null;
  kitchenLiveUrl: string | null;
  kitchenLiveEnabled: boolean;
  packingFeeEnabled: boolean;
  packingFeeMode: string;
  packingFeeAmount: number;
  packingFeeCap: number | null;
  packingFeeLabel: string | null;
  /** 小程序上架配置（P2-1） */
  mpAppId: string | null;
  mpCategory: string | null;
  mpVersion: string | null;
  mpListingStatus: string; // draft | inReview | online | rejected | offline
  mpPrivacyUrl: string | null;
  mpReviewNote: string | null;
  /** 上架前检查是否齐全（AppID/类目/版本/隐私指引/客服电话/食品许可证） */
  mpReady: boolean;
  /** 上架前检查缺项 key：appId / category / version / privacyUrl / contactPhone / licenseNo */
  mpMissing: string[];
  /** 语音/拍照搜索服务商（P2-2）：mock / none */
  voiceSearchProvider: string;
  imageSearchProvider: string;
}

export interface CampusStoreConfigInput {
  routesEnabled: string[];
  routeFirstLeg?: CampusRouteCarrier[] | null;
  handoverPoints?: CampusHandoverPoint[] | null;
  providerShopNo?: CampusProviderShopNo[] | null;
  merchantAcceptMinutes?: number | null;
  externalPushTimeoutMinutes?: number | null;
  externalFallbackMinutes?: number | null;
  storeLat?: number | null;
  storeLng?: number | null;
  deliveryMinutes?: number | null;
  minOrderAmount?: number | null;
  deliveryFee?: number | null;
  storeAddress?: string | null;
  storePhone?: string | null;
  storeNotice?: string | null;
  errandBaseFee?: number | null;
  thirdPartyBaseFee?: number | null;
  freeShippingThreshold?: number | null;
  /** 配送费阶梯 JSON：[{minAmount:分, fee:分}]；null 关闭 */
  deliveryFeeTiers?: string | null;
  /** 结构化满减规则 JSON：[{thresholdFen:分, discountFen:分}]；null=清空 */
  promoRules?: string | null;
  notifyTemplateAccepted?: string | null;
  notifyTemplateRiderAssigned?: string | null;
  notifyTemplateCookingDone?: string | null;
  notifyTemplateDelivered?: string | null;
  notifyTemplateExceptionHandled?: string | null;
  notifyTemplateOrderPlaced?: string | null;
  notifyTemplatePaymentPending?: string | null;
  notifyTemplateCancelled?: string | null;
  notifyTemplateAfterSales?: string | null;
  notifyTemplateAddressChanged?: string | null;
  h5BaseUrl?: string | null;
  printMode?: string | null;
  printProvider?: string | null;
  printAccount?: string | null;
  printDeviceSn?: string | null;
  printDeviceKey?: string | null;
  printCopies?: number | null;
  timeoutCompensationEnabled?: boolean | null;
  timeoutGraceMinutes?: number | null;
  timeoutCompensationWindowHours?: number | null;
  timeoutCompensationCouponTemplateId?: string | null;
  dynamicPricing?: string | null;
  privacyNumberEnabled?: boolean | null;
  privacyNumberProvider?: string | null;
  privacyNumberTtlMinutes?: number | null;
  privacyNumberPrefix?: string | null;
  foodLicenseNo?: string | null;
  foodLicenseImage?: string | null;
  foodLicenseExpiry?: string | null;
  foodSafetyGrade?: string | null;
  foodSafetyCommitmentImage?: string | null;
  kitchenLiveUrl?: string | null;
  kitchenLiveEnabled?: boolean | null;
  packingFeeEnabled?: boolean | null;
  packingFeeMode?: string | null;
  packingFeeAmount?: number | null;
  packingFeeCap?: number | null;
  packingFeeLabel?: string | null;
  mpAppId?: string | null;
  mpCategory?: string | null;
  mpVersion?: string | null;
  mpListingStatus?: string | null;
  mpPrivacyUrl?: string | null;
  mpReviewNote?: string | null;
  voiceSearchProvider?: string | null;
  imageSearchProvider?: string | null;
}

const FIELDS =
  'channelId channelName channelToken stores { id channelId name address phone lat lng isDefault enabled } routesEnabled routeFirstLeg { route carrier } handoverPoints { route name address phone lat lng isDefault } providerShopNo { provider shopNo } merchantAcceptMinutes externalPushTimeoutMinutes externalFallbackMinutes storeLat storeLng deliveryMinutes minOrderAmount deliveryFee storeAddress storePhone storeNotice errandBaseFee thirdPartyBaseFee freeShippingThreshold deliveryFeeTiers promoRules notifyTemplateAccepted notifyTemplateRiderAssigned notifyTemplateCookingDone notifyTemplateDelivered notifyTemplateExceptionHandled notifyTemplateOrderPlaced notifyTemplatePaymentPending notifyTemplateCancelled notifyTemplateAfterSales notifyTemplateAddressChanged h5BaseUrl printMode printProvider printAccount printDeviceSn printDeviceKey printCopies timeoutCompensationEnabled timeoutGraceMinutes timeoutCompensationWindowHours timeoutCompensationCouponTemplateId dynamicPricing privacyNumberEnabled privacyNumberProvider privacyNumberTtlMinutes privacyNumberPrefix foodLicenseNo foodLicenseImage foodLicenseExpiry foodSafetyGrade foodSafetyCommitmentImage kitchenLiveUrl kitchenLiveEnabled packingFeeEnabled packingFeeMode packingFeeAmount packingFeeCap packingFeeLabel mpAppId mpCategory mpVersion mpListingStatus mpPrivacyUrl mpReviewNote mpReady mpMissing voiceSearchProvider imageSearchProvider';

/** 商户取货店铺坐标（多商户，p48） */
export interface CampusMerchantStoreRow {
  id: string;
  channelId: string;
  name: string;
  address: string | null;
  phone: string | null;
  lat: number;
  lng: number;
  isDefault: boolean;
  enabled: boolean;
}

export interface CampusMerchantStoreInput {
  name?: string | null;
  address?: string | null;
  phone?: string | null;
  lat?: number | null;
  lng?: number | null;
  isDefault?: boolean | null;
  enabled?: boolean | null;
}

const STORE_FIELDS = 'id channelId name address phone lat lng isDefault enabled';

export async function campusMerchantStores(channelId: string): Promise<CampusMerchantStoreRow[]> {
  const res = await getAdminClient().request<{ campusMerchantStores: CampusMerchantStoreRow[] }>(
    `query ($channelId: ID!) { campusMerchantStores(channelId: $channelId) { ${STORE_FIELDS} } }`,
    { channelId },
  );
  return res.campusMerchantStores;
}

export async function campusCreateMerchantStore(
  channelId: string,
  input: CampusMerchantStoreInput,
): Promise<CampusMerchantStoreRow> {
  const res = await getAdminClient().request<{ campusCreateMerchantStore: CampusMerchantStoreRow }>(
    `mutation ($channelId: ID!, $input: CampusMerchantStoreInput!) {
      campusCreateMerchantStore(channelId: $channelId, input: $input) { ${STORE_FIELDS} }
    }`,
    { channelId, input },
  );
  return res.campusCreateMerchantStore;
}

export async function campusUpdateMerchantStore(
  channelId: string,
  id: string,
  input: CampusMerchantStoreInput,
): Promise<CampusMerchantStoreRow> {
  const res = await getAdminClient().request<{ campusUpdateMerchantStore: CampusMerchantStoreRow }>(
    `mutation ($channelId: ID!, $id: ID!, $input: CampusMerchantStoreInput!) {
      campusUpdateMerchantStore(channelId: $channelId, id: $id, input: $input) { ${STORE_FIELDS} }
    }`,
    { channelId, id, input },
  );
  return res.campusUpdateMerchantStore;
}

export async function campusDeleteMerchantStore(channelId: string, id: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusDeleteMerchantStore: boolean }>(
    `mutation ($channelId: ID!, $id: ID!) { campusDeleteMerchantStore(channelId: $channelId, id: $id) }`,
    { channelId, id },
  );
  return res.campusDeleteMerchantStore;
}

export async function campusStoreConfigs(): Promise<CampusStoreConfig[]> {
  const res = await getAdminClient().request<{ campusStoreConfigs: CampusStoreConfig[] }>(
    `query { campusStoreConfigs { ${FIELDS} } }`,
  );
  return res.campusStoreConfigs;
}

export async function campusUpdateStoreConfig(
  channelId: string,
  input: CampusStoreConfigInput,
): Promise<CampusStoreConfig> {
  const res = await getAdminClient().request<{ campusUpdateStoreConfig: CampusStoreConfig }>(
    `mutation ($channelId: ID!, $input: CampusStoreConfigInput!) {
      campusUpdateStoreConfig(channelId: $channelId, input: $input) { ${FIELDS} }
    }`,
    { channelId, input },
  );
  return res.campusUpdateStoreConfig;
}

export interface CampusEnsureProfileResult {
  profileId: string;
  profileName: string;
  linkedMethodCodes: string[];
  missingMethodCodes: string[];
  boundVariantCount: number;
}

/** R2/R4 档案冲突治本：get-or-create 渠道合并默认配送档案并补绑未绑档案变体（幂等） */
export async function campusEnsureDefaultShippingProfile(
  channelId: string,
): Promise<CampusEnsureProfileResult> {
  const res = await getAdminClient().request<{ campusEnsureDefaultShippingProfile: CampusEnsureProfileResult }>(
    `mutation ($channelId: ID!) {
      campusEnsureDefaultShippingProfile(channelId: $channelId) {
        profileId profileName linkedMethodCodes missingMethodCodes boundVariantCount
      }
    }`,
    { channelId },
  );
  return res.campusEnsureDefaultShippingProfile;
}

// ===== 商家接单工作台（CampusMerchant 权限，渠道隔离 = 商家角色绑定渠道）=====

export interface MerchantBoardLine {
  name: string;
  quantity: number;
  price: number;
  /** 商品缩略图（缺图为 null） */
  image: string | null;
}

export interface MerchantBoardOrder {
  id: string;
  code: string;
  createdAt: string;
  total: number;
  shipping: number;
  building: string;
  zone: string;
  slotText: string;
  route: string;
  riderName: string | null;
  note: string | null; // 顾客整单备注（工作台展示 + 小票打印）
  printedAt: string | null; // 小票最近打印时间（null=未打）
  provider: string | null; // 外部快递：dada | meituan
  thirdPartyNo: string | null; // 外部快递平台单号
  handoverCode: string | null; // 交接码（第一段送达交接点后生成，骑手取货核对）
  /** 配送状态：assigned=已接单未取餐 / in_progress=已取餐在途 */
  deliveryStatus: string | null;
  customerPhone: string | null; // 顾客手机号（脱敏，号码保护同口径）；工作台检索/联系用
  /** 顾客催单待处理（§78）：顾客催过且商家未「已知晓」 */
  urged: boolean;
  /** 顾客最近一次催单时间（null=从未催单） */
  urgedAt: string | null;
  /** 收货详细地址（楼栋内门牌/备注，可为空） */
  deliveryDetail: string | null;
  lines: MerchantBoardLine[];
}

/** 营业时间自动切换（自动开门 / 自动打烊）：服务端按 UTC+8 计算 */
export interface CampusBusinessTransition {
  action: 'open' | 'close'; // open=到点自动开门，close=到点自动打烊
  at: string; // 切换时刻 HH:mm
  inMinutes: number; // 距切换分钟数（>=1）
  today: boolean; // false=明天
}

export interface CampusMerchantBoard {
  paused: boolean;
  /** 营业时段内且未临时休息（自动开关门生效依据） */
  openNow: boolean;
  /** 本店营业时间（空=全天营业） */
  businessHours: string | null;
  /** 下一次自动开门/打烊（null=全天营业） */
  nextTransition: CampusBusinessTransition | null;
  merchantConfirmEnabled: boolean;
  printMode: string; // 'off' | 'onPaid' | 'onAccepted'
  /** 打印通道（P1-4）：local / feie / yilianyun */
  printProvider: string;
  /** 云通道账号/设备/密钥是否已配齐 */
  cloudPrintConfigured: boolean;
  storeName: string;
  storePhone: string | null;
  pending: MerchantBoardOrder[];
  cooking: MerchantBoardOrder[];
  awaitingRider: MerchantBoardOrder[];
  delivering: MerchantBoardOrder[];
  pendingDispatch: MerchantBoardOrder[]; // 待运营推送外部快递（R2 / R3-外部）
  thirdParty: MerchantBoardOrder[]; // 外部快递配送中
  ownedPool: MerchantBoardOrder[]; // 待自营快递接单（R3）
  ownedDispatched: MerchantBoardOrder[]; // 自营快递配送中
  merchantDelivering: MerchantBoardOrder[]; // 商户送校园交接点（R1）
  scheduled: MerchantBoardOrder[]; // 预约单（plan 3.1）：已支付未放量，到点前 30min 自动进入待接单/大厅
  completedToday: number;
  completedTodayAmount: number;
  /** 今日休业（§70 营业日历），true 时 C 端「今日休业」且禁止下单 */
  closedToday: boolean;
  /** 今日休业备注（空=无备注或未休业） */
  closureNote: string | null;
  /** 未出餐订单数（§71）：待接单 + 备餐中 */
  unfinishedOrders: number;
  /** 待处理顾客催单数（§78） */
  urgedCount: number;
  /** 待处理售后单数（§83 今日待办）：Pending + Appealed */
  afterSalesPending: number;
  /** 退款失败售后单数（§83 今日待办）：需商家人工重试 */
  refundFailed: number;
  /** 出餐超时订单数（§83 今日待办）：待接单/备餐中等待 ≥25 分钟 */
  overdueOrders: number;
  /** 日报未推送（§118 今日待办）：已开启推送、已过设定时间且今日尚未推送成功 */
  dailyPushPending: boolean;
}

/** 商家自助经营：门店资料（营业时间/公告/电话/营业状态） */
export interface MerchantStoreProfile {
  storeName: string;
  businessHours: string | null;
  storeNotice: string | null;
  storePhone: string | null;
  paused: boolean;
  openNow: boolean; // 营业时段内、未临时休息且今日不在休业日历（服务端按 UTC+8 判定）
  /** 今日休业（§70 营业日历）：C 端展示「今日休业」并禁止下单 */
  closedToday: boolean;
  /** 今日休业备注（如「国庆假期」），null=无备注或未休业 */
  closureNote: string | null;
  /** 已登记的休业日期（升序，已过期的不返回） */
  closureDates: Array<{ date: string; note: string | null }>;
  /** 下一次自动开门/打烊（null=全天营业），供经营设置页倒计时与打烊前提醒 */
  nextTransition: CampusBusinessTransition | null;
  /** 未出餐订单数（§71）：待接单 + 备餐中 */
  unfinishedOrders: number;
  /** 每日日报推送开关（§86）：营业结束后把昨日日报推到商家群 */
  dailyPushEnabled: boolean;
  /** 日报推送时间 HH:MM（默认 21:30） */
  dailyPushTime: string;
  /** 推送渠道是否可用（§118）：false 时设置页提示「未配置推送渠道，请联系运营」 */
  dailyPushChannelReady: boolean;
  /** 最近一次推送失败时间（epoch ms，§119）：0 = 无可见失败 */
  dailyPushLastFailAt: number;
  /** 最近一次推送失败原因（§119）：空 = 无可见失败 */
  dailyPushLastFailReason: string;
  /** 售后月度摘要推送开关（§105） */
  monthlyPushEnabled: boolean;
  /** 月度推送日（1-28，默认 1） */
  monthlyPushDay: number;
  /** 月度推送时间 HH:MM（默认 21:30） */
  monthlyPushTime: string;
  /** 售后自动分配开关（§105） */
  autoAssignEnabled: boolean;
  /** 自动分配单人未完结上限（0=不限） */
  autoAssignMax: number;
  /** 售后异常预警推送开关（§105） */
  alertEnabled: boolean;
  /** 退款率预警阈值（百分比，0=关闭该项） */
  alertRefundRate: number;
  /** 超时待处理预警阈值（单，0=关闭该项） */
  alertOverdueCount: number;
  /** 信任文案（§113）：质量行开关（关=该行不展示） */
  trustQualityEnabled: boolean;
  /** 质量行自定义文案（null=回落 C 端默认文案） */
  trustQualityText: string | null;
  /** 服务行开关 */
  trustServiceEnabled: boolean;
  /** 服务行自定义文案（null=回落默认） */
  trustServiceText: string | null;
  /** 时间行开关 */
  trustTimeEnabled: boolean;
  /** 时间行自定义文案（null=回落默认） */
  trustTimeText: string | null;
}

/** 经营数据分桶（分）：营业额=已送达订单实付；取消=全额退款口径 */
export interface MerchantRevenueBucket {
  orders: number;
  gross: number;
  avgTicket: number;
  cancelled: number;
  cancelledAmount: number;
}

export interface MerchantRevenueDay {
  date: string; // MM-DD
  /** 完整日期 YYYY-MM-DD（自定义区间导出跨年可区分） */
  dateFull: string;
  orders: number;
  gross: number;
  cancelled: number;
  cancelledAmount: number;
}

export interface MerchantRevenue {
  today: MerchantRevenueBucket;
  last7: MerchantRevenueBucket;
  days: MerchantRevenueDay[];
  /** P3-2 导出用：近 30 日（含今日）逐日明细 */
  days30: MerchantRevenueDay[];
}

const ORDER_FIELDS =
  'id code createdAt total shipping building zone slotText route riderName printedAt provider thirdPartyNo handoverCode deliveryStatus customerPhone urged urgedAt deliveryDetail lines { name quantity price image }';

export async function campusMerchantBoard(): Promise<CampusMerchantBoard> {
  const res = await getAdminClient().request<{ campusMerchantBoard: CampusMerchantBoard }>(
    `query { campusMerchantBoard {
      paused openNow businessHours nextTransition { action at inMinutes today }
      merchantConfirmEnabled printMode printProvider cloudPrintConfigured storeName storePhone completedToday completedTodayAmount
      closedToday closureNote unfinishedOrders
      urgedCount
      afterSalesPending refundFailed overdueOrders
      pending { ${ORDER_FIELDS} } cooking { ${ORDER_FIELDS} }
      awaitingRider { ${ORDER_FIELDS} } delivering { ${ORDER_FIELDS} }
      pendingDispatch { ${ORDER_FIELDS} } thirdParty { ${ORDER_FIELDS} }
      ownedPool { ${ORDER_FIELDS} } ownedDispatched { ${ORDER_FIELDS} }
      merchantDelivering { ${ORDER_FIELDS} }
      scheduled { ${ORDER_FIELDS} }
    } }`,
  );
  return res.campusMerchantBoard;
}

/** 已完成订单明细（§75 对账）：金额单位与工作台一致，退款已单独列示 */
export interface MerchantCompletedOrder {
  id: string;
  code: string;
  /** 送达时间（对账归时点；历史脏数据可能为 null） */
  deliveredAt: string | null;
  createdAt: string;
  total: number;
  refundAmount: number;
  /** 剩余可退金额（分，§76）：已支付 − 已退；0 = 不可退 */
  refundable: number;
  netAmount: number;
  building: string;
  zone: string;
  route: string;
  riderName: string | null;
  /** 顾客手机号（脱敏） */
  customerPhone: string | null;
  /** 商品摘要：宫保鸡丁×1、米饭×2 */
  lineText: string;
  note: string | null;
}

/** 已完成订单列表 + 区间汇总（汇总不受分页影响） */
export interface MerchantCompletedOrders {
  items: MerchantCompletedOrder[];
  total: number;
  totalAmount: number;
  refundAmount: number;
  netAmount: number;
  avgTicket: number;
  start: string;
  end: string;
}

/** 今日/区间已完成订单明细（§75）：from/to 为空=今日 0 点（UTC+8）至当前 */
export async function campusMerchantCompletedOrders(
  params: { from?: string; to?: string; take?: number; skip?: number } = {},
): Promise<MerchantCompletedOrders> {
  const res = await getAdminClient().request<{ campusMerchantCompletedOrders: MerchantCompletedOrders }>(
    `query ($from: String, $to: String, $take: Int, $skip: Int) {
      campusMerchantCompletedOrders(from: $from, to: $to, take: $take, skip: $skip) {
        items { id code deliveredAt createdAt total refundAmount refundable netAmount building zone route riderName customerPhone lineText note }
        total totalAmount refundAmount netAmount avgTicket start end
      }
    }`,
    params,
  );
  return res.campusMerchantCompletedOrders;
}

/** 商家发起退款回执（§76）：金额单位分 */
export interface CampusMerchantRefundResult {
  ok: boolean;
  /** 本次退款金额（分） */
  amount: number;
  /** 该单累计已退（分） */
  refundedTotal: number;
  /** 处理后剩余可退（分） */
  refundable: number;
}

/** 商家发起退款（§76）：已送达订单整单/部分退款，amount 为分，必须填原因 */
export async function campusMerchantRefundOrder(
  orderId: string,
  amount: number,
  reason: string,
): Promise<CampusMerchantRefundResult> {
  const res = await getAdminClient().request<{ campusMerchantRefundOrder: CampusMerchantRefundResult }>(
    `mutation ($orderId: ID!, $amount: Int!, $reason: String!) {
      campusMerchantRefundOrder(orderId: $orderId, amount: $amount, reason: $reason) {
        ok amount refundedTotal refundable
      }
    }`,
    { orderId, amount, reason },
  );
  return res.campusMerchantRefundOrder;
}

/** 退款记录行（§77 台账）：一笔退款单一行，金额单位分 */
export interface MerchantRefundRow {
  id: string;
  orderId: string;
  code: string;
  amount: number;
  /** 退款单状态：Pending/Settled/Failed 等 */
  state: string;
  /** 退款原因（后端已去掉「merchant refund (单号):」留痕前缀） */
  reason: string;
  /** merchant=商家发起 / platform=平台处置 */
  source: string;
  createdAt: string;
  building: string;
  zone: string;
}

/** 退款台账 + 区间汇总（§77，汇总不受分页影响） */
export interface MerchantRefundList {
  items: MerchantRefundRow[];
  /** 区间退款笔数（排除 Failed） */
  count: number;
  /** 区间退款总额（分，排除 Failed） */
  amount: number;
  failedCount: number;
  failedAmount: number;
  /** 区间退款单总数（含失败，用于分页） */
  total: number;
  start: string;
  end: string;
}

/** 退款记录台账（§77）：from/to 为空=今日 0 点（UTC+8）至当前 */
export async function campusMerchantRefunds(
  params: { from?: string; to?: string; take?: number; skip?: number } = {},
): Promise<MerchantRefundList> {
  const res = await getAdminClient().request<{ campusMerchantRefunds: MerchantRefundList }>(
    `query ($from: String, $to: String, $take: Int, $skip: Int) {
      campusMerchantRefunds(from: $from, to: $to, take: $take, skip: $skip) {
        items { id orderId code amount state reason source createdAt building zone }
        count amount failedCount failedAmount total start end
      }
    }`,
    params,
  );
  return res.campusMerchantRefunds;
}

export async function campusMerchantAcceptOrder(orderId: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantAcceptOrder: { ok: boolean } }>(
    `mutation ($orderId: ID!) { campusMerchantAcceptOrder(orderId: $orderId) { ok } }`,
    { orderId },
  );
  return res.campusMerchantAcceptOrder.ok;
}

export async function campusMerchantCookingDone(orderId: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantCookingDone: { ok: boolean } }>(
    `mutation ($orderId: ID!) { campusMerchantCookingDone(orderId: $orderId) { ok } }`,
    { orderId },
  );
  return res.campusMerchantCookingDone.ok;
}

/** 商户无法自送（R1）：第一段转邻达帮骑手，出餐后进入自营池等骑手接单 */
export async function campusMerchantRequestOwned(orderId: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantRequestOwned: { ok: boolean } }>(
    `mutation ($orderId: ID!) { campusMerchantRequestOwned(orderId: $orderId) { ok } }`,
    { orderId },
  );
  return res.campusMerchantRequestOwned.ok;
}

/** 批量操作失败明细（§73）：失败单跳过、不影响已成功单 */
export interface CampusMerchantBatchFailure {
  orderId: string;
  message: string;
}

/** 批量操作结果：ok=成功单数；failed=失败单明细（逐单回报） */
export interface CampusMerchantBatchResult {
  ok: number;
  failed: CampusMerchantBatchFailure[];
}

const BATCH_FIELDS = 'ok failed { orderId message }';

/** 工作台批量接单（§73）：多选待接单一次接单，逐单走既有状态机 */
export async function campusMerchantBatchAcceptOrders(orderIds: string[]): Promise<CampusMerchantBatchResult> {
  const res = await getAdminClient().request<{ campusMerchantBatchAcceptOrders: CampusMerchantBatchResult }>(
    `mutation ($orderIds: [ID!]!) { campusMerchantBatchAcceptOrders(orderIds: $orderIds) { ${BATCH_FIELDS} } }`,
    { orderIds },
  );
  return res.campusMerchantBatchAcceptOrders;
}

/** 工作台批量出餐（§73）：多选备餐中一次出餐，失败单跳过并在结果中回报 */
export async function campusMerchantBatchCookingDoneOrders(orderIds: string[]): Promise<CampusMerchantBatchResult> {
  const res = await getAdminClient().request<{ campusMerchantBatchCookingDoneOrders: CampusMerchantBatchResult }>(
    `mutation ($orderIds: [ID!]!) { campusMerchantBatchCookingDoneOrders(orderIds: $orderIds) { ${BATCH_FIELDS} } }`,
    { orderIds },
  );
  return res.campusMerchantBatchCookingDoneOrders;
}

/** 商家拒单/缺货：全额退款并取消订单（接单前或备餐中可用，必须填原因） */
export async function campusMerchantRejectOrder(orderId: string, reason: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantRejectOrder: { ok: boolean } }>(
    `mutation ($orderId: ID!, $reason: String!) {
      campusMerchantRejectOrder(orderId: $orderId, reason: $reason) { ok }
    }`,
    { orderId, reason },
  );
  return res.campusMerchantRejectOrder.ok;
}

export async function campusMerchantSetPaused(paused: boolean): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantSetPaused: { ok: boolean } }>(
    `mutation ($paused: Boolean!) { campusMerchantSetPaused(paused: $paused) { ok } }`,
    { paused },
  );
  return res.campusMerchantSetPaused.ok;
}

const STORE_PROFILE_FIELDS = 'storeName businessHours storeNotice storePhone paused openNow'
  + ' closedToday closureNote closureDates { date note }'
  + ' nextTransition { action at inMinutes today } unfinishedOrders'
  + ' dailyPushEnabled dailyPushTime'
  + ' monthlyPushEnabled monthlyPushDay monthlyPushTime'
  + ' autoAssignEnabled autoAssignMax alertEnabled alertRefundRate alertOverdueCount'
  + ' trustQualityEnabled trustQualityText trustServiceEnabled trustServiceText trustTimeEnabled trustTimeText';

/** 商家自助经营：门店资料 */
export async function campusMerchantStoreProfile(): Promise<MerchantStoreProfile> {
  const res = await getAdminClient().request<{ campusMerchantStoreProfile: MerchantStoreProfile }>(
    `query { campusMerchantStoreProfile { ${STORE_PROFILE_FIELDS} } }`,
  );
  return res.campusMerchantStoreProfile;
}

/** 商家自助修改门店资料：只改本渠道；营业时间留空=全天营业 */
export async function campusMerchantUpdateStore(input: {
  businessHours?: string | null;
  storeNotice?: string | null;
  storePhone?: string | null;
}): Promise<MerchantStoreProfile> {
  const res = await getAdminClient().request<{ campusMerchantUpdateStore: MerchantStoreProfile }>(
    `mutation ($businessHours: String, $storeNotice: String, $storePhone: String) {
      campusMerchantUpdateStore(businessHours: $businessHours, storeNotice: $storeNotice, storePhone: $storePhone) {
        ${STORE_PROFILE_FIELDS}
      }
    }`,
    {
      businessHours: input.businessHours ?? null,
      storeNotice: input.storeNotice ?? null,
      storePhone: input.storePhone ?? null,
    },
  );
  return res.campusMerchantUpdateStore;
}

/** 信任文案（§113）：评价页信任签名卡三行开关 + 自定义文案，文案留空=回落 C 端默认 */
export async function campusMerchantUpdateTrustCopy(input: {
  qualityEnabled?: boolean | null;
  qualityText?: string | null;
  serviceEnabled?: boolean | null;
  serviceText?: string | null;
  timeEnabled?: boolean | null;
  timeText?: string | null;
}): Promise<MerchantStoreProfile> {
  const res = await getAdminClient().request<{ campusMerchantUpdateTrustCopy: MerchantStoreProfile }>(
    `mutation ($qualityEnabled: Boolean, $qualityText: String, $serviceEnabled: Boolean, $serviceText: String, $timeEnabled: Boolean, $timeText: String) {
      campusMerchantUpdateTrustCopy(
        qualityEnabled: $qualityEnabled, qualityText: $qualityText,
        serviceEnabled: $serviceEnabled, serviceText: $serviceText,
        timeEnabled: $timeEnabled, timeText: $timeText
      ) { ${STORE_PROFILE_FIELDS} }
    }`,
    {
      qualityEnabled: input.qualityEnabled ?? null,
      qualityText: input.qualityText ?? null,
      serviceEnabled: input.serviceEnabled ?? null,
      serviceText: input.serviceText ?? null,
      timeEnabled: input.timeEnabled ?? null,
      timeText: input.timeText ?? null,
    },
  );
  return res.campusMerchantUpdateTrustCopy;
}

/** 每日日报推送设置（§86）：enabled=开关，time=HH:MM（留空沿用 21:30） */
export async function campusMerchantUpdateDailyPush(input: {
  enabled: boolean;
  time?: string | null;
}): Promise<MerchantStoreProfile> {
  const res = await getAdminClient().request<{ campusMerchantUpdateDailyPush: MerchantStoreProfile }>(
    `mutation ($enabled: Boolean!, $time: String) {
      campusMerchantUpdateDailyPush(enabled: $enabled, time: $time) {
        ${STORE_PROFILE_FIELDS}
      }
    }`,
    { enabled: input.enabled, time: input.time ?? null },
  );
  return res.campusMerchantUpdateDailyPush;
}

/** 营业日历（§70）：整表覆盖保存休业日期；date=YYYY-MM-DD，note 可选，传空数组=清空 */
export async function campusMerchantSetClosureDates(
  dates: Array<{ date: string; note?: string | null }>,
): Promise<MerchantStoreProfile> {
  const res = await getAdminClient().request<{ campusMerchantSetClosureDates: MerchantStoreProfile }>(
    `mutation ($dates: String) {
      campusMerchantSetClosureDates(dates: $dates) { ${STORE_PROFILE_FIELDS} }
    }`,
    { dates: JSON.stringify(dates ?? []) },
  );
  return res.campusMerchantSetClosureDates;
}

/** 商家自动接单设置（§69）：acceptedToday=本校园日已自动接单数，openNow=false 时静默暂停 */
export interface CampusMerchantAutoAccept {
  enabled: boolean;
  delaySeconds: number;
  dailyLimit: number; // 0 = 不限
  routes: string[]; // R1/R2/R3
  acceptedToday: number;
  openNow: boolean;
  merchantConfirmEnabled: boolean;
}

const AUTO_ACCEPT_FIELDS = 'enabled delaySeconds dailyLimit routes acceptedToday openNow merchantConfirmEnabled';

export async function campusMerchantAutoAccept(): Promise<CampusMerchantAutoAccept> {
  const res = await getAdminClient().request<{ campusMerchantAutoAccept: CampusMerchantAutoAccept }>(
    `query { campusMerchantAutoAccept { ${AUTO_ACCEPT_FIELDS} } }`,
  );
  return res.campusMerchantAutoAccept;
}

/** 保存自动接单设置：delaySeconds 0-600，dailyLimit 0=不限，routes 仅 R1/R2/R3 */
export async function campusMerchantUpdateAutoAccept(input: {
  enabled: boolean;
  delaySeconds?: number | null;
  dailyLimit?: number | null;
  routes?: string[] | null;
}): Promise<CampusMerchantAutoAccept> {
  const res = await getAdminClient().request<{ campusMerchantUpdateAutoAccept: CampusMerchantAutoAccept }>(
    `mutation ($enabled: Boolean!, $delaySeconds: Int, $dailyLimit: Int, $routes: [String!]) {
      campusMerchantUpdateAutoAccept(enabled: $enabled, delaySeconds: $delaySeconds, dailyLimit: $dailyLimit, routes: $routes) {
        ${AUTO_ACCEPT_FIELDS}
      }
    }`,
    {
      enabled: input.enabled,
      delaySeconds: input.delaySeconds ?? null,
      dailyLimit: input.dailyLimit ?? null,
      routes: input.routes ?? null,
    },
  );
  return res.campusMerchantUpdateAutoAccept;
}

const REVENUE_BUCKET_FIELDS = 'orders gross avgTicket cancelled cancelledAmount';

/** 经营数据：今日 / 近 7 日 / 逐日趋势 */
export async function campusMerchantRevenue(): Promise<MerchantRevenue> {
  const res = await getAdminClient().request<{ campusMerchantRevenue: MerchantRevenue }>(
    `query { campusMerchantRevenue {
      today { ${REVENUE_BUCKET_FIELDS} }
      last7 { ${REVENUE_BUCKET_FIELDS} }
      days { date dateFull orders gross cancelled cancelledAmount }
      days30 { date dateFull orders gross cancelled cancelledAmount }
    } }`,
  );
  return res.campusMerchantRevenue;
}

/** 自定义区间逐日经营数据（§89 导出）：from/to 为 YYYY-MM-DD，含起止两日，最长 366 天 */
export async function campusMerchantRevenueRange(from: string, to: string): Promise<MerchantRevenueDay[]> {
  const res = await getAdminClient().request<{ campusMerchantRevenueRange: MerchantRevenueDay[] }>(
    `query RevenueRange($from: String!, $to: String!) {
      campusMerchantRevenueRange(from: $from, to: $to) {
        date dateFull orders gross cancelled cancelledAmount
      }
    }`,
    { from, to },
  );
  return res.campusMerchantRevenueRange ?? [];
}

/** 小票打印回执：打印成功后回写 waimaiPrintedAt（防重打 + 补打依据） */
export async function campusMerchantMarkPrinted(orderId: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantMarkPrinted: { ok: boolean } }>(
    `mutation ($orderId: ID!) { campusMerchantMarkPrinted(orderId: $orderId) { ok } }`,
    { orderId },
  );
  return res.campusMerchantMarkPrinted.ok;
}

/** 顾客催单「已知晓」（§78）：商家确认后解除工作台/出餐屏催单提醒（顾客再催会重新提醒） */
export async function campusMerchantAckUrge(orderId: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantAckUrge: { ok: boolean } }>(
    `mutation ($orderId: ID!) { campusMerchantAckUrge(orderId: $orderId) { ok } }`,
    { orderId },
  );
  return res.campusMerchantAckUrge.ok;
}

/** ===== P1-4 云打印 / KDS 出餐屏 ===== */

export interface CampusPrintResult {
  ok: boolean;
  provider: string;
  dryRun: boolean;
  jobId: string | null;
  error: string | null;
}

/** 云打印一张小票：后端签名直连服务商，成功后回写打印时间（本地 LODOP 通道会返回 error） */
export async function campusMerchantCloudPrint(orderId: string): Promise<CampusPrintResult> {
  const res = await getAdminClient().request<{ campusMerchantCloudPrint: CampusPrintResult }>(
    `mutation ($orderId: ID!) {
      campusMerchantCloudPrint(orderId: $orderId) { ok provider dryRun jobId error }
    }`,
    { orderId },
  );
  return res.campusMerchantCloudPrint;
}

/** 云打印连通性测试：不绑定订单，仅验证账号/设备/密钥 */
export async function campusMerchantCloudPrintTest(): Promise<CampusPrintResult> {
  const res = await getAdminClient().request<{ campusMerchantCloudPrintTest: CampusPrintResult }>(
    `mutation { campusMerchantCloudPrintTest { ok provider dryRun jobId error } }`,
  );
  return res.campusMerchantCloudPrintTest;
}

export interface CampusPrintJob {
  id: string;
  orderId: string | null;
  orderCode: string | null;
  provider: string;
  deviceSn: string | null;
  status: string; // ok | failed | pending
  triggerType: string; // auto | manual | test
  copies: number;
  dryRun: boolean;
  errorMessage: string | null;
  durationMs: number | null;
  createdAt: string;
}

/** 最近云打印任务：失败原因/耗时排障 */
export async function campusMerchantPrintJobs(limit = 20): Promise<CampusPrintJob[]> {
  const res = await getAdminClient().request<{ campusMerchantPrintJobs: CampusPrintJob[] }>(
    `query ($limit: Int) {
      campusMerchantPrintJobs(limit: $limit) {
        id orderId orderCode provider deviceSn status triggerType copies dryRun errorMessage durationMs createdAt
      }
    }`,
    { limit },
  );
  return res.campusMerchantPrintJobs;
}

export interface CampusKitchenLine {
  name: string;
  quantity: number;
  addons: string[];
  /** 商品缩略图（缺图为 null） */
  image: string | null;
}

export interface CampusKitchenTicket {
  id: string;
  code: string;
  stage: 'pending' | 'cooking' | 'cooking_assigned';
  createdAt: string;
  waitingMinutes: number;
  urgency: 'normal' | 'warn' | 'late';
  zone: string;
  building: string;
  slotText: string;
  note: string | null;
  printedAt: string | null;
  total: number;
  /** 顾客催单待处理（§78）：出餐屏置顶并标红 */
  urged: boolean;
  /** 系统已自动接管（R3-自营直接落池）：备餐中但无需商家接单 */
  autoTaken: boolean;
  lines: CampusKitchenLine[];
}

export interface CampusKitchenQueue {
  tickets: CampusKitchenTicket[];
  pendingCount: number;
  cookingCount: number;
  lateCount: number;
  /** 待处理顾客催单数（§78） */
  urgedCount: number;
  warnMinutes: number;
  lateMinutes: number;
}

/** KDS 出餐屏队列：待接单 + 备餐中，按支付先后排序 */
export async function campusMerchantKitchenQueue(): Promise<CampusKitchenQueue> {
  const res = await getAdminClient().request<{ campusMerchantKitchenQueue: CampusKitchenQueue }>(
    `query { campusMerchantKitchenQueue {
      pendingCount cookingCount lateCount urgedCount warnMinutes lateMinutes
      tickets {
        id code stage createdAt waitingMinutes urgency zone building slotText note printedAt total urged autoTaken
        lines { name quantity addons image }
      }
    } }`,
  );
  return res.campusMerchantKitchenQueue;
}

/** 备餐汇总（§79）：某商品今日份数分布 + 加料份数 */
export interface CampusPrepAddon {
  name: string;
  quantity: number;
}

export interface CampusPrepItem {
  name: string;
  pendingQty: number;
  cookingQty: number;
  doneQty: number;
  todoQty: number;
  totalQty: number;
  addons: CampusPrepAddon[];
}

/** 备餐汇总：今日待接单/备餐中/已送达商品份数，后厨按份备料 */
export async function campusMerchantPrepSummary(): Promise<CampusPrepItem[]> {
  const res = await getAdminClient().request<{ campusMerchantPrepSummary: CampusPrepItem[] }>(
    `query { campusMerchantPrepSummary {
      name pendingQty cookingQty doneQty todoQty totalQty
      addons { name quantity }
    } }`,
  );
  return res.campusMerchantPrepSummary;
}

/** 营业日报（§80）：单日时段分布 */
export interface CampusDailyHourPoint {
  hour: number;
  orders: number;
  gross: number;
}

/** 营业日报（§80）：单日商品销量行 */
export interface CampusDailyProductRow {
  name: string;
  qty: number;
  amount: number;
}

/** 营业日报（§80）：对比口径（昨日 / 近 7 日均值） */
export interface CampusDailyCompare {
  orders: number;
  gross: number;
  avgTicket: number;
}

/** 营业日报（§80）：单日经营快照 */
export interface CampusDailyReport {
  date: string;
  orders: number;
  gross: number;
  avgTicket: number;
  cancelled: number;
  cancelledAmount: number;
  hourly: CampusDailyHourPoint[];
  topProducts: CampusDailyProductRow[];
  prev: CampusDailyCompare;
  last7Avg: CampusDailyCompare;
}

/** 营业日报：单日 KPI + 时段分布 + 商品 Top5 + 对比昨日/近 7 日均值（date 缺省=今天） */
export async function campusMerchantDailyReport(date?: string | null): Promise<CampusDailyReport> {
  const res = await getAdminClient().request<{ campusMerchantDailyReport: CampusDailyReport }>(
    `query ($date: String) { campusMerchantDailyReport(date: $date) {
      date orders gross avgTicket cancelled cancelledAmount
      hourly { hour orders gross }
      topProducts { name qty amount }
      prev { orders gross avgTicket }
      last7Avg { orders gross avgTicket }
    } }`,
    { date: date ?? null },
  );
  return res.campusMerchantDailyReport;
}

/** 售后申请行（§81 商家端处理）：金额单位分 */
export interface MerchantAfterSalesRow {
  id: string;
  orderId: string;
  orderCode: string;
  /** Pending=待处理 / Refunded=已退款 / Rejected=已驳回 / RefundFailed=退款失败 … */
  state: string;
  /** refund_only / return_refund / exchange */
  type: string;
  reason: string;
  description: string | null;
  /** 申请退款金额（分） */
  refundAmount: number;
  rejectReason: string | null;
  evidenceImages: string[];
  /** 协商留言条数 */
  messageCount: number;
  customerName: string | null;
  createdAt: string;
  refundedAt: string | null;
  /** 退款失败原因（§110）：仅 RefundFailed 有值 */
  refundError: string | null;
}

/** 售后申请清单（§81）：pendingCount 不受 state 筛选影响（入口红点用） */
export interface MerchantAfterSalesList {
  items: MerchantAfterSalesRow[];
  pendingCount: number;
  total: number;
}

/** 售后申请清单：state 为空=全部，Pending=待处理 */
export async function campusMerchantAfterSales(state?: string | null): Promise<MerchantAfterSalesList> {
  const res = await getAdminClient().request<{ campusMerchantAfterSales: MerchantAfterSalesList }>(
    `query ($state: String) { campusMerchantAfterSales(state: $state) {
      items { id orderId orderCode state type reason description refundAmount rejectReason
        evidenceImages messageCount customerName createdAt refundedAt refundError }
      pendingCount total
    } }`,
    { state: state ?? null },
  );
  return res.campusMerchantAfterSales;
}

/** 同意售后（§81）：仅退款单直接退款到账 */
export async function campusMerchantAfterSalesApprove(id: string): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesApprove: MerchantAfterSalesRow }>(
    `mutation ($id: ID!) { campusMerchantAfterSalesApprove(id: $id) {
      id orderId orderCode state type reason description refundAmount rejectReason
      evidenceImages messageCount customerName createdAt refundedAt refundError
    } }`,
    { id },
  );
  return res.campusMerchantAfterSalesApprove;
}

/** 协商留言行（§82）：顾客与商家双向可见 */
export interface MerchantAfterSalesMessage {
  id: string;
  /** customer=顾客 / admin=商家 */
  senderType: string;
  senderName: string;
  content: string;
  images: string[];
  createdAt: string;
}

/** 状态流转时间线（§82 售后详情） */
export interface MerchantAfterSalesHistory {
  fromState: string | null;
  toState: string;
  createdAt: string;
}

/** 售后详情（§82）：售后单 + 协商留言 + 状态时间线 + 退款失败留痕 */
export interface MerchantAfterSalesDetail {
  request: MerchantAfterSalesRow;
  messages: MerchantAfterSalesMessage[];
  messageTotal: number;
  stateHistory: MerchantAfterSalesHistory[];
  refundError: string | null;
  actualRefundAmount: number | null;
  timeoutHours: number;
}

/** 售后详情（§82）：点开卡片后加载对话与时间线 */
export async function campusMerchantAfterSalesDetail(id: string): Promise<MerchantAfterSalesDetail> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesDetail: MerchantAfterSalesDetail }>(
    `query ($id: ID!) { campusMerchantAfterSalesDetail(id: $id) {
      request { id orderId orderCode state type reason description refundAmount rejectReason
        evidenceImages messageCount customerName createdAt refundedAt refundError overdue }
      messages { id senderType senderName content images createdAt }
      messageTotal
      stateHistory { fromState toState createdAt }
      refundError actualRefundAmount timeoutHours
    } }`,
    { id },
  );
  return res.campusMerchantAfterSalesDetail;
}

/** 商家协商留言（§82）：与顾客 C 端售后详情双向互通，Closed 后禁言 */
export async function campusMerchantAfterSalesReply(
  id: string,
  content: string,
  images?: string[] | null,
): Promise<MerchantAfterSalesMessage> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesReply: MerchantAfterSalesMessage }>(
    `mutation ($id: ID!, $content: String!, $images: [String!]) {
      campusMerchantAfterSalesReply(id: $id, content: $content, images: $images) {
        id senderType senderName content images createdAt
      }
    }`,
    { id, content, images: images?.length ? images : null },
  );
  return res.campusMerchantAfterSalesReply;
}

/** 驳回售后（§81）：reason 必填，顾客 C 端可见 */
export async function campusMerchantAfterSalesReject(id: string, reason: string): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesReject: MerchantAfterSalesRow }>(
    `mutation ($id: ID!, $reason: String!) { campusMerchantAfterSalesReject(id: $id, reason: $reason) {
      id orderId orderCode state type reason description refundAmount rejectReason
      evidenceImages messageCount customerName createdAt refundedAt refundError
    } }`,
    { id, reason },
  );
  return res.campusMerchantAfterSalesReject;
}


/** 售后退款失败重试（§84）：仅 RefundFailed 可调，后端 30 秒内同单只放行一次 */
export async function campusMerchantAfterSalesRetryRefund(id: string): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesRetryRefund: MerchantAfterSalesRow }>(
    `mutation ($id: ID!) { campusMerchantAfterSalesRetryRefund(id: $id) {
      id orderId orderCode state type reason description refundAmount rejectReason
      evidenceImages messageCount customerName createdAt refundedAt refundError
    } }`,
    { id },
  );
  return res.campusMerchantAfterSalesRetryRefund;
}

/** 售后处理人候选（§100）：本店渠道管理员，值班排班与审计筛选共用一个来源 */
export interface MerchantAfterSalesAssignee {
  id: string;
  name: string;
  identifier: string;
}

/** 处理人候选（§100）：值班排班与审计按处理人筛选用 */
export async function campusMerchantAfterSalesAssignees(): Promise<MerchantAfterSalesAssignee[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesAssignees: MerchantAfterSalesAssignee[] }>(
    `query { campusMerchantAfterSalesAssignees { id name identifier } }`,
  );
  return res.campusMerchantAfterSalesAssignees ?? [];
}

/** 售后操作审计行（§100）：谁在什么时候对哪一单做了什么 */
export interface MerchantAfterSalesAuditRow {
  id: string;
  requestId: string;
  orderCode: string | null;
  action: string;
  actorUserId: string | null;
  actorName: string | null;
  detail: string | null;
  createdAt: string;
}

export interface MerchantAfterSalesAuditFilter {
  from?: string | null;
  to?: string | null;
  action?: string | null;
  actorUserId?: string | null;
}

/** 售后操作审计检索（§100）：from/to 为 YYYY-MM-DD（校园日，to 含当日全天），take 默认后端 100 */
export async function campusMerchantAfterSalesAuditLogs(
  filter: MerchantAfterSalesAuditFilter & { take?: number; skip?: number },
): Promise<MerchantAfterSalesAuditRow[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesAuditLogs: MerchantAfterSalesAuditRow[] }>(
    `query ($from: String, $to: String, $action: String, $actorUserId: ID, $take: Int, $skip: Int) {
      campusMerchantAfterSalesAuditLogs(from: $from, to: $to, action: $action, actorUserId: $actorUserId, take: $take, skip: $skip) {
        id requestId orderCode action actorUserId actorName detail createdAt
      }
    }`,
    {
      from: filter.from ?? null,
      to: filter.to ?? null,
      action: filter.action ?? null,
      actorUserId: filter.actorUserId ?? null,
      take: filter.take ?? null,
      skip: filter.skip ?? null,
    },
  );
  return res.campusMerchantAfterSalesAuditLogs ?? [];
}

/** 售后操作审计导出（§100）：后端直接返回带 BOM 的 CSV 文本 */
export async function campusMerchantAfterSalesAuditExport(
  filter: MerchantAfterSalesAuditFilter,
): Promise<string> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesAuditExport: string }>(
    `query ($from: String, $to: String, $action: String, $actorUserId: ID) {
      campusMerchantAfterSalesAuditExport(from: $from, to: $to, action: $action, actorUserId: $actorUserId)
    }`,
    {
      from: filter.from ?? null,
      to: filter.to ?? null,
      action: filter.action ?? null,
      actorUserId: filter.actorUserId ?? null,
    },
  );
  return res.campusMerchantAfterSalesAuditExport ?? '';
}

/** 售后值班条目（§100）：weekday 0=周日；endMin>1440 表示跨零点到次日 */
export interface MerchantAfterSalesDutyEntry {
  weekday: number;
  startMin: number;
  endMin: number;
  userId: string;
  userName: string | null;
}

/** 售后值班表（§100） */
export async function campusMerchantAfterSalesDutyRoster(): Promise<MerchantAfterSalesDutyEntry[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesDutyRoster: MerchantAfterSalesDutyEntry[] }>(
    `query { campusMerchantAfterSalesDutyRoster { weekday startMin endMin userId userName } }`,
  );
  return res.campusMerchantAfterSalesDutyRoster ?? [];
}

/** 整体替换售后值班表（§100）：entries 为 JSON 字符串，服务端整体覆盖 */
export async function campusMerchantSetAfterSalesDutyRoster(
  entries: Array<{ weekday: number; startMin: number; endMin: number; userId: string }>,
): Promise<MerchantAfterSalesDutyEntry[]> {
  const res = await getAdminClient().request<{ campusMerchantSetAfterSalesDutyRoster: MerchantAfterSalesDutyEntry[] }>(
    `mutation ($entries: String!) {
      campusMerchantSetAfterSalesDutyRoster(entries: $entries) { weekday startMin endMin userId userName }
    }`,
    { entries: JSON.stringify(entries) },
  );
  return res.campusMerchantSetAfterSalesDutyRoster ?? [];
}

/** 补偿挽留方案（§100）：部分退款 + 优惠券，refundAmount 单位分（0=只发券） */
export interface MerchantAfterSalesCompensationPlan {
  id: string;
  name: string;
  refundAmount: number;
  couponTemplateId: string | null;
  note: string | null;
  enabled: boolean;
  createdAt: string;
}

/** 补偿挽留方案列表（§100） */
export async function campusMerchantAfterSalesCompensationPlans(): Promise<MerchantAfterSalesCompensationPlan[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesCompensationPlans: MerchantAfterSalesCompensationPlan[] }>(
    `query { campusMerchantAfterSalesCompensationPlans {
      id name refundAmount couponTemplateId note enabled createdAt
    } }`,
  );
  return res.campusMerchantAfterSalesCompensationPlans ?? [];
}

/** 保存补偿方案（§100）：id 为空=新增；返回全量列表 */
export async function campusMerchantSaveAfterSalesCompensationPlan(input: {
  id?: string | null;
  name: string;
  refundAmount: number;
  couponTemplateId?: string | null;
  note?: string | null;
  enabled?: boolean | null;
}): Promise<MerchantAfterSalesCompensationPlan[]> {
  const res = await getAdminClient().request<{ campusMerchantSaveAfterSalesCompensationPlan: MerchantAfterSalesCompensationPlan[] }>(
    `mutation ($id: ID, $name: String!, $refundAmount: Int!, $couponTemplateId: String, $note: String, $enabled: Boolean) {
      campusMerchantSaveAfterSalesCompensationPlan(id: $id, name: $name, refundAmount: $refundAmount,
        couponTemplateId: $couponTemplateId, note: $note, enabled: $enabled) {
        id name refundAmount couponTemplateId note enabled createdAt
      }
    }`,
    {
      id: input.id ?? null,
      name: input.name,
      refundAmount: input.refundAmount,
      couponTemplateId: input.couponTemplateId ?? null,
      note: input.note ?? null,
      enabled: input.enabled ?? null,
    },
  );
  return res.campusMerchantSaveAfterSalesCompensationPlan ?? [];
}

/** 删除补偿方案（§100）：返回删除后的全量列表 */
export async function campusMerchantDeleteAfterSalesCompensationPlan(
  id: string,
): Promise<MerchantAfterSalesCompensationPlan[]> {
  const res = await getAdminClient().request<{ campusMerchantDeleteAfterSalesCompensationPlan: MerchantAfterSalesCompensationPlan[] }>(
    `mutation ($id: ID!) {
      campusMerchantDeleteAfterSalesCompensationPlan(id: $id) {
        id name refundAmount couponTemplateId note enabled createdAt
      }
    }`,
    { id },
  );
  return res.campusMerchantDeleteAfterSalesCompensationPlan ?? [];
}

/** 售后工作台概览（§101）：各待办计数与最久待处理时长 */
export interface MerchantAfterSalesWorkbench {
  toApprove: number;
  toReceive: number;
  refundFailed: number;
  pendingReply: number;
  overdue: number;
  dueSoon: number;
  slaPaused: number;
  followUpDue: number;
  escalated: number;
  oldestPendingAt: string | null;
  oldestPendingHours: number;
}

/** 售后工作台概览（§101） */
export async function campusMerchantAfterSalesWorkbench(): Promise<MerchantAfterSalesWorkbench> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesWorkbench: MerchantAfterSalesWorkbench }>(
    `query { campusMerchantAfterSalesWorkbench {
      toApprove toReceive refundFailed pendingReply overdue dueSoon slaPaused followUpDue escalated
      oldestPendingAt oldestPendingHours
    } }`,
  );
  return res.campusMerchantAfterSalesWorkbench;
}

/** 售后自动化任务（§101）：type = pending_remind / pending_auto_approve / refund_retry */
export interface MerchantAfterSalesTask {
  id: string;
  type: string;
  requestId: number;
  /** pending / cancelled / executed / failed */
  status: string;
  dueAt: string;
  attempt: number;
  maxAttempt: number;
  retryCount: number;
  lastError: string | null;
  executedAt: string | null;
}

/** 售后任务列表（§101） */
export async function campusMerchantAfterSalesTasks(opts?: {
  status?: string | null;
  skip?: number;
  take?: number;
}): Promise<{ items: MerchantAfterSalesTask[]; total: number }> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesTasks: { items: MerchantAfterSalesTask[]; total: number } }>(
    `query ($status: String, $skip: Int, $take: Int) {
      campusMerchantAfterSalesTasks(status: $status, skip: $skip, take: $take) {
        items { id type requestId status dueAt attempt maxAttempt retryCount lastError executedAt }
        total
      }
    }`,
    { status: opts?.status ?? null, skip: opts?.skip ?? 0, take: opts?.take ?? 20 },
  );
  const data = res.campusMerchantAfterSalesTasks;
  return { items: data?.items ?? [], total: data?.total ?? 0 };
}

/** 立即执行售后任务（§101）：失败任务补跑；已执行/已作废不可重复执行 */
export async function campusMerchantAfterSalesRunTask(id: string): Promise<MerchantAfterSalesTask> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesRunTask: MerchantAfterSalesTask }>(
    `mutation ($id: ID!) { campusMerchantAfterSalesRunTask(id: $id) {
      id type requestId status dueAt attempt maxAttempt retryCount lastError executedAt
    } }`,
    { id },
  );
  return res.campusMerchantAfterSalesRunTask;
}

/** 售后工作台行（§101）：在 §81 基础字段上增加超时/标签/负责人/风险等 */
export interface MerchantAfterSalesWorkItem extends MerchantAfterSalesRow {
  overdue: boolean;
  unread: boolean;
  dueSoon: boolean;
  tags: string[];
  assigneeUserId: string | null;
  assigneeName: string | null;
  riskReason: string | null;
  slaPaused: boolean;
  slaPausedReason: string | null;
  escalated: boolean;
  refundReviewPending: boolean;
  exchangeTrackingNo: string | null;
  exchangeCarrier: string | null;
}

export interface MerchantAfterSalesWorkFilter {
  state?: string | null;
  type?: string | null;
  orderCode?: string | null;
  keyword?: string | null;
  tag?: string | null;
  assignee?: string | null;
  messageKeyword?: string | null;
  /** overdue / dueSoon / unread / followUp */
  attention?: string | null;
  minAmount?: number | null;
  maxAmount?: number | null;
  risk?: string | null;
  from?: string | null;
  to?: string | null;
  skip?: number;
  take?: number;
}

/** 售后工作台清单（§101）：状态 + 关注项 + 关键词筛选，分页 */
export async function campusMerchantAfterSalesWorkItems(
  filter: MerchantAfterSalesWorkFilter = {},
): Promise<{
  items: MerchantAfterSalesWorkItem[];
  pendingCount: number;
  total: number;
  stateCounts: Array<{ state: string; count: number }>;
  skip: number;
  take: number;
}> {
  const res = await getAdminClient().request<{
    campusMerchantAfterSales: {
      items: MerchantAfterSalesWorkItem[];
      pendingCount: number;
      total: number;
      stateCounts: Array<{ state: string; count: number }>;
      skip: number;
      take: number;
    };
  }>(
    `query ($state: String, $type: String, $orderCode: String, $keyword: String, $tag: ID, $assignee: String,
      $messageKeyword: String, $attention: String, $minAmount: Int, $maxAmount: Int, $risk: String, $from: String, $to: String,
      $skip: Int, $take: Int) {
      campusMerchantAfterSales(state: $state, type: $type, orderCode: $orderCode, keyword: $keyword, tag: $tag,
        assignee: $assignee, messageKeyword: $messageKeyword, attention: $attention, minAmount: $minAmount,
        maxAmount: $maxAmount, risk: $risk, from: $from, to: $to, skip: $skip, take: $take) {
        items {
          id orderId orderCode state type reason description refundAmount rejectReason evidenceImages messageCount
          customerName createdAt refundedAt overdue unread dueSoon tags assigneeUserId assigneeName riskReason
          slaPaused slaPausedReason escalated refundReviewPending exchangeTrackingNo exchangeCarrier refundError
        }
        pendingCount total stateCounts { state count } skip take
      }
    }`,
    {
      state: filter.state ?? null,
      type: filter.type ?? null,
      orderCode: filter.orderCode ?? null,
      keyword: filter.keyword ?? null,
      tag: filter.tag ?? null,
      assignee: filter.assignee ?? null,
      messageKeyword: filter.messageKeyword ?? null,
      attention: filter.attention ?? null,
      minAmount: filter.minAmount ?? null,
      maxAmount: filter.maxAmount ?? null,
      risk: filter.risk ?? null,
      from: filter.from ?? null,
      to: filter.to ?? null,
      skip: filter.skip ?? 0,
      take: filter.take ?? 20,
    },
  );
  const data = res.campusMerchantAfterSales;
  return {
    items: data?.items ?? [],
    pendingCount: data?.pendingCount ?? 0,
    total: data?.total ?? 0,
    stateCounts: data?.stateCounts ?? [],
    skip: data?.skip ?? 0,
    take: data?.take ?? 20,
  };
}

/** 批量处置结果（§101）：单条失败不阻断整批 */
export interface MerchantAfterSalesBatchResult {
  id: string;
  success: boolean;
  state: string;
  message: string | null;
}

/** 批量同意（§101）：单批上限 50；大额退款可能转入复核 */
export async function campusMerchantAfterSalesBatchApprove(
  ids: string[],
): Promise<MerchantAfterSalesBatchResult[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesBatchApprove: MerchantAfterSalesBatchResult[] }>(
    `mutation ($ids: [ID!]!) { campusMerchantAfterSalesBatchApprove(ids: $ids) { id success state message } }`,
    { ids },
  );
  return res.campusMerchantAfterSalesBatchApprove ?? [];
}

/** 批量驳回（§101）：整批共用同一原因（≤200 字） */
export async function campusMerchantAfterSalesBatchReject(
  ids: string[],
  reason: string,
): Promise<MerchantAfterSalesBatchResult[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesBatchReject: MerchantAfterSalesBatchResult[] }>(
    `mutation ($ids: [ID!]!, $reason: String!) {
      campusMerchantAfterSalesBatchReject(ids: $ids, reason: $reason) { id success state message }
    }`,
    { ids, reason },
  );
  return res.campusMerchantAfterSalesBatchReject ?? [];
}

/** 批量关闭（§101）：整批共用同一原因 */
export async function campusMerchantAfterSalesBatchClose(
  ids: string[],
  reason: string,
): Promise<MerchantAfterSalesBatchResult[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesBatchClose: MerchantAfterSalesBatchResult[] }>(
    `mutation ($ids: [ID!]!, $reason: String!) {
      campusMerchantAfterSalesBatchClose(ids: $ids, reason: $reason) { id success state message }
    }`,
    { ids, reason },
  );
  return res.campusMerchantAfterSalesBatchClose ?? [];
}

/** 批量指派（§101）：userId 为空=取消指派 */
export async function campusMerchantAfterSalesBatchAssign(
  ids: string[],
  userId: string | null,
): Promise<MerchantAfterSalesBatchResult[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesBatchAssign: MerchantAfterSalesBatchResult[] }>(
    `mutation ($ids: [ID!]!, $userId: ID) {
      campusMerchantAfterSalesBatchAssign(ids: $ids, userId: $userId) { id success state message }
    }`,
    { ids, userId },
  );
  return res.campusMerchantAfterSalesBatchAssign ?? [];
}

/** 一键发放补偿挽留结果（§101）：ok=false 时 message 为失败原因 */
export interface MerchantAfterSalesCompensationResult {
  ok: boolean;
  refundAmount: number;
  couponGranted: boolean;
  message: string | null;
}

/** 一键发放补偿挽留（§101）：部分退款 + 券，随后关闭售后单 */
export async function campusMerchantAfterSalesApplyCompensation(
  id: string,
  planId: string,
): Promise<MerchantAfterSalesCompensationResult> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesApplyCompensation: MerchantAfterSalesCompensationResult }>(
    `mutation ($id: ID!, $planId: ID!) {
      campusMerchantAfterSalesApplyCompensation(id: $id, planId: $planId) { ok refundAmount couponGranted message }
    }`,
    { id, planId },
  );
  return res.campusMerchantAfterSalesApplyCompensation;
}

/* ================= §102 售后处置详情 / 标签 / 回复模板 ================= */

/** 订单商品行（§102 详情页只读展示） */
export interface MerchantAfterSalesOrderLine {
  name: string;
  quantity: number;
  unitPrice: number;
}

/** 收货地址（§102 详情页只读展示） */
export interface MerchantAfterSalesAddress {
  fullName: string;
  phoneNumber: string;
  address: string;
}

/** 指派/转交留痕（§102） */
export interface MerchantAfterSalesAssignLog {
  fromUserId: string | null;
  fromName: string | null;
  toUserId: string | null;
  toName: string | null;
  reason: string | null;
  createdAt: string;
}

/** 回访记录（§102）：method=电话/短信/微信…，result=已解决/未解决/待跟进 */
export interface MerchantAfterSalesFollowUp {
  id: string;
  method: string;
  result: string;
  note: string | null;
  nextAt: string | null;
  operatorName: string | null;
  createdAt: string;
}

/** SLA 暂停记录（§102）：resumedAt 为空=仍在暂停 */
export interface MerchantAfterSalesSlaPause {
  id: string;
  reason: string;
  pausedAt: string;
  resumedAt: string | null;
  pausedMs: number;
}

/** 升级仲裁记录（§102）：status=open/resolved */
export interface MerchantAfterSalesEscalation {
  id: string;
  requestId: string;
  reason: string;
  priority: string;
  status: string;
  createdBy: string | null;
  creatorName: string | null;
  createdAt: string;
  resolvedAt: string | null;
  resolution: string | null;
}

/** 售后处置详情（§102）：在 §82 详情上补齐顾客信息、订单商品、指派/回访/SLA/升级 */
export interface MerchantAfterSalesDisposalDetail extends MerchantAfterSalesDetail {
  customerPhone: string | null;
  shippingAddress: MerchantAfterSalesAddress | null;
  orderItems: MerchantAfterSalesOrderLine[];
  orderTotal: number;
  assignHistory: MerchantAfterSalesAssignLog[];
  followUps: MerchantAfterSalesFollowUp[];
  slaPauses: MerchantAfterSalesSlaPause[];
  escalations: MerchantAfterSalesEscalation[];
}

const AFTER_SALES_ITEM_FIELDS = `id orderId orderCode state type reason description refundAmount rejectReason
  evidenceImages messageCount customerName createdAt refundedAt refundError overdue unread dueSoon tags assigneeUserId
  assigneeName riskReason slaPaused slaPausedReason escalated refundReviewPending exchangeTrackingNo exchangeCarrier`;

/** 售后处置详情（§102）：详情页一次性取全量上下文 */
export async function campusMerchantAfterSalesDisposalDetail(
  id: string,
): Promise<MerchantAfterSalesDisposalDetail> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesDetail: MerchantAfterSalesDisposalDetail }>(
    `query ($id: ID!) { campusMerchantAfterSalesDetail(id: $id) {
      request { ${AFTER_SALES_ITEM_FIELDS} }
      messages { id senderType senderName content images createdAt }
      messageTotal
      stateHistory { fromState toState createdAt operatorUserId operatorName }
      refundError actualRefundAmount timeoutHours
      customerPhone
      shippingAddress { fullName phoneNumber address }
      orderItems { name quantity unitPrice }
      orderTotal
      assignHistory { fromUserId fromName toUserId toName reason createdAt }
      followUps { id method result note nextAt operatorName createdAt }
      slaPauses { id reason pausedAt resumedAt pausedMs }
      escalations { id requestId reason priority status createdBy creatorName createdAt resolvedAt resolution }
    } }`,
    { id },
  );
  return res.campusMerchantAfterSalesDetail;
}

/** 售后标签（§102）：usedCount=被多少单使用，删除前可提示 */
export interface MerchantAfterSalesTag {
  id: string;
  name: string;
  usedCount: number;
}

/** 标签清单（§102） */
export async function campusMerchantAfterSalesTags(): Promise<MerchantAfterSalesTag[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesTags: MerchantAfterSalesTag[] }>(
    'query { campusMerchantAfterSalesTags { id name usedCount } }',
  );
  return res.campusMerchantAfterSalesTags ?? [];
}

/** 新增/改名标签（§102）：id 为空=新建 */
export async function campusMerchantSaveAfterSalesTag(input: {
  id?: string | null;
  name: string;
}): Promise<MerchantAfterSalesTag> {
  const res = await getAdminClient().request<{ campusMerchantSaveAfterSalesTag: MerchantAfterSalesTag }>(
    `mutation ($id: ID, $name: String!) {
      campusMerchantSaveAfterSalesTag(id: $id, name: $name) { id name usedCount }
    }`,
    { id: input.id ?? null, name: input.name },
  );
  return res.campusMerchantSaveAfterSalesTag;
}

/** 删除标签（§102）：已打标的售后单会同时解除该标签 */
export async function campusMerchantDeleteAfterSalesTag(id: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantDeleteAfterSalesTag: boolean }>(
    'mutation ($id: ID!) { campusMerchantDeleteAfterSalesTag(id: $id) }',
    { id },
  );
  return !!res.campusMerchantDeleteAfterSalesTag;
}

/** 给售后单打标（§102）：整组覆盖，返回标签名列表 */
export async function campusMerchantSetAfterSalesTags(id: string, tagIds: string[]): Promise<string[]> {
  const res = await getAdminClient().request<{ campusMerchantSetAfterSalesTags: string[] }>(
    'mutation ($id: ID!, $tagIds: [ID!]!) { campusMerchantSetAfterSalesTags(id: $id, tagIds: $tagIds) }',
    { id, tagIds },
  );
  return res.campusMerchantSetAfterSalesTags ?? [];
}

/** 回复模板（§102）：快捷话术，可按分类/关键词检索 */
export interface MerchantAfterSalesReplyTemplate {
  id: string;
  content: string;
  createdAt: string;
  category: string | null;
  keywords: string | null;
  sortOrder: number;
}

/** 回复模板清单（§102） */
export async function campusMerchantAfterSalesReplyTemplates(opts?: {
  category?: string | null;
  keyword?: string | null;
}): Promise<MerchantAfterSalesReplyTemplate[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesReplyTemplates: MerchantAfterSalesReplyTemplate[] }>(
    `query ($category: String, $keyword: String) {
      campusMerchantAfterSalesReplyTemplates(category: $category, keyword: $keyword) {
        id content createdAt category keywords sortOrder
      }
    }`,
    { category: opts?.category ?? null, keyword: opts?.keyword ?? null },
  );
  return res.campusMerchantAfterSalesReplyTemplates ?? [];
}

/** 新增/编辑回复模板（§102）：id 为空=新建 */
export async function campusMerchantSaveAfterSalesReplyTemplate(input: {
  id?: string | null;
  content: string;
  category?: string | null;
  keywords?: string | null;
  sortOrder?: number | null;
}): Promise<MerchantAfterSalesReplyTemplate> {
  const res = await getAdminClient().request<{ campusMerchantSaveAfterSalesReplyTemplate: MerchantAfterSalesReplyTemplate }>(
    `mutation ($id: ID, $content: String!, $category: String, $keywords: String, $sortOrder: Int) {
      campusMerchantSaveAfterSalesReplyTemplate(id: $id, content: $content, category: $category,
        keywords: $keywords, sortOrder: $sortOrder) { id content createdAt category keywords sortOrder }
    }`,
    {
      id: input.id ?? null,
      content: input.content,
      category: input.category ?? null,
      keywords: input.keywords ?? null,
      sortOrder: input.sortOrder ?? null,
    },
  );
  return res.campusMerchantSaveAfterSalesReplyTemplate;
}

/** 删除回复模板（§102） */
export async function campusMerchantDeleteAfterSalesReplyTemplate(id: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantDeleteAfterSalesReplyTemplate: boolean }>(
    'mutation ($id: ID!) { campusMerchantDeleteAfterSalesReplyTemplate(id: $id) }',
    { id },
  );
  return !!res.campusMerchantDeleteAfterSalesReplyTemplate;
}

/** 内部备注（§102）：仅商家可见，不发给顾客 */
export interface MerchantAfterSalesNote {
  id: string;
  content: string;
  createdBy: string;
  createdAt: string;
}

/** 内部备注清单（§102） */
export async function campusMerchantAfterSalesNotes(id: string): Promise<MerchantAfterSalesNote[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesNotes: MerchantAfterSalesNote[] }>(
    `query ($id: ID!) { campusMerchantAfterSalesNotes(id: $id) { id content createdBy createdAt } }`,
    { id },
  );
  return res.campusMerchantAfterSalesNotes ?? [];
}

/** 新增内部备注（§102） */
export async function campusMerchantAfterSalesAddNote(id: string, content: string): Promise<MerchantAfterSalesNote> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesAddNote: MerchantAfterSalesNote }>(
    `mutation ($id: ID!, $content: String!) {
      campusMerchantAfterSalesAddNote(id: $id, content: $content) { id content createdBy createdAt }
    }`,
    { id, content },
  );
  return res.campusMerchantAfterSalesAddNote;
}

/** 删除内部备注（§102） */
export async function campusMerchantAfterSalesDeleteNote(id: string, noteId: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesDeleteNote: boolean }>(
    'mutation ($id: ID!, $noteId: ID!) { campusMerchantAfterSalesDeleteNote(id: $id, noteId: $noteId) }',
    { id, noteId },
  );
  return !!res.campusMerchantAfterSalesDeleteNote;
}

/** 新增回访（§102）：返回该单全部回访记录 */
export async function campusMerchantAfterSalesAddFollowUp(input: {
  id: string;
  method: string;
  result: string;
  note?: string | null;
  nextAt?: string | null;
}): Promise<MerchantAfterSalesFollowUp[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesAddFollowUp: MerchantAfterSalesFollowUp[] }>(
    `mutation ($id: ID!, $method: String!, $result: String!, $note: String, $nextAt: String) {
      campusMerchantAfterSalesAddFollowUp(id: $id, method: $method, result: $result, note: $note, nextAt: $nextAt) {
        id method result note nextAt operatorName createdAt
      }
    }`,
    {
      id: input.id,
      method: input.method,
      result: input.result,
      note: input.note ?? null,
      nextAt: input.nextAt ?? null,
    },
  );
  return res.campusMerchantAfterSalesAddFollowUp ?? [];
}

/** 完成回访（§102）：把到期的回访标记为已处理 */
export async function campusMerchantAfterSalesReviewFollowUp(id: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesReviewFollowUp: boolean }>(
    'mutation ($id: ID!) { campusMerchantAfterSalesReviewFollowUp(id: $id) }',
    { id },
  );
  return !!res.campusMerchantAfterSalesReviewFollowUp;
}

/** 线下退款结果（§102）：金额单位分 */
export interface MerchantAfterSalesOfflineRefundResult {
  id: string;
  state: string;
  actualRefundAmount: number;
  refundedAt: string;
}

/** 线下退款（§102）：现金/转账等线下渠道退给顾客，amount 单位分 */
export async function campusMerchantAfterSalesOfflineRefund(input: {
  id: string;
  amount: number;
  method: string;
  note?: string | null;
}): Promise<MerchantAfterSalesOfflineRefundResult> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesOfflineRefund: MerchantAfterSalesOfflineRefundResult }>(
    `mutation ($id: ID!, $amount: Int!, $method: String!, $note: String) {
      campusMerchantAfterSalesOfflineRefund(id: $id, amount: $amount, method: $method, note: $note) {
        id state actualRefundAmount refundedAt
      }
    }`,
    { id: input.id, amount: input.amount, method: input.method, note: input.note ?? null },
  );
  return res.campusMerchantAfterSalesOfflineRefund;
}

/** 退货确认收货（§102）：receivedQuantity 缺省=按申请件数全收 */
export async function campusMerchantAfterSalesConfirmReturn(input: {
  id: string;
  receivedQuantity?: number | null;
  note?: string | null;
}): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesConfirmReturn: MerchantAfterSalesRow }>(
    `mutation ($id: ID!, $receivedQuantity: Int, $note: String) {
      campusMerchantAfterSalesConfirmReturn(id: $id, receivedQuantity: $receivedQuantity, note: $note) {
        ${AFTER_SALES_ITEM_FIELDS}
      }
    }`,
    { id: input.id, receivedQuantity: input.receivedQuantity ?? null, note: input.note ?? null },
  );
  return res.campusMerchantAfterSalesConfirmReturn;
}

/** 换货发货（§102）：回填换货单号/承运商，顾客 C 端可查 */
export async function campusMerchantAfterSalesExchangeShip(input: {
  id: string;
  trackingNo: string;
  carrier?: string | null;
}): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesExchangeShip: MerchantAfterSalesRow }>(
    `mutation ($id: ID!, $trackingNo: String!, $carrier: String) {
      campusMerchantAfterSalesExchangeShip(id: $id, trackingNo: $trackingNo, carrier: $carrier) {
        ${AFTER_SALES_ITEM_FIELDS}
      }
    }`,
    { id: input.id, trackingNo: input.trackingNo, carrier: input.carrier ?? null },
  );
  return res.campusMerchantAfterSalesExchangeShip;
}

/** 退货物流事件（§102） */
export interface MerchantAfterSalesReturnLogisticsEvent {
  status: string;
  description: string;
  occurredAt: string;
  source: string;
}

/** 退货物流（§102）：type=return/exchange，events 为轨迹 */
export interface MerchantAfterSalesReturnLogistics {
  requestId: string;
  orderCode: string;
  type: string;
  state: string;
  trackingNo: string | null;
  carrier: string | null;
  events: MerchantAfterSalesReturnLogisticsEvent[];
}

/** 退货物流（§102） */
export async function campusMerchantAfterSalesReturnLogistics(
  id: string,
): Promise<MerchantAfterSalesReturnLogistics | null> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesReturnLogistics: MerchantAfterSalesReturnLogistics | null }>(
    `query ($id: ID!) { campusMerchantAfterSalesReturnLogistics(id: $id) {
      requestId orderCode type state trackingNo carrier
      events { status description occurredAt source }
    } }`,
    { id },
  );
  return res.campusMerchantAfterSalesReturnLogistics ?? null;
}

/** 记录退货物流（§102）：手动补一条轨迹（如「已收到退回商品」） */
export async function campusMerchantAfterSalesRecordReturnLogistics(input: {
  id: string;
  status: string;
  description?: string | null;
}): Promise<MerchantAfterSalesReturnLogistics> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesRecordReturnLogistics: MerchantAfterSalesReturnLogistics }>(
    `mutation ($id: ID!, $status: String!, $description: String) {
      campusMerchantAfterSalesRecordReturnLogistics(id: $id, status: $status, description: $description) {
        requestId orderCode type state trackingNo carrier
        events { status description occurredAt source }
      }
    }`,
    { id: input.id, status: input.status, description: input.description ?? null },
  );
  return res.campusMerchantAfterSalesRecordReturnLogistics;
}

/** 退款复核（§102）：大额退款需二次确认 */
export interface MerchantAfterSalesRefundReview {
  id: string;
  requestId: string;
  orderId: string;
  orderCode: string;
  amount: number;
  /** pending / approved / rejected */
  status: string;
  requestedBy: string;
  requestedByName: string | null;
  requestedAt: string;
  reviewedBy: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  note: string | null;
  selfRequested: boolean;
}

const REFUND_REVIEW_FIELDS = `id requestId orderId orderCode amount status requestedBy requestedByName
  requestedAt reviewedBy reviewedByName reviewedAt note selfRequested`;

/** 退款复核队列（§102）：status 为空=全部 */
export async function campusMerchantAfterSalesRefundReviews(
  status?: string | null,
): Promise<MerchantAfterSalesRefundReview[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesRefundReviews: MerchantAfterSalesRefundReview[] }>(
    `query ($status: String) { campusMerchantAfterSalesRefundReviews(status: $status) { ${REFUND_REVIEW_FIELDS} } }`,
    { status: status ?? null },
  );
  return res.campusMerchantAfterSalesRefundReviews ?? [];
}

/** 复核退款（§102）：approve=true 通过并继续退款，false 驳回 */
export async function campusMerchantAfterSalesResolveRefundReview(input: {
  id: string;
  approve: boolean;
  note?: string | null;
}): Promise<MerchantAfterSalesRefundReview> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesResolveRefundReview: MerchantAfterSalesRefundReview }>(
    `mutation ($id: ID!, $approve: Boolean!, $note: String) {
      campusMerchantAfterSalesResolveRefundReview(id: $id, approve: $approve, note: $note) { ${REFUND_REVIEW_FIELDS} }
    }`,
    { id: input.id, approve: input.approve, note: input.note ?? null },
  );
  return res.campusMerchantAfterSalesResolveRefundReview;
}

/** 升级仲裁（§102）：priority=normal/high/urgent，返回该单全部升级记录 */
export async function campusMerchantAfterSalesEscalate(input: {
  id: string;
  reason: string;
  priority?: string | null;
}): Promise<MerchantAfterSalesEscalation[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesEscalate: MerchantAfterSalesEscalation[] }>(
    `mutation ($id: ID!, $reason: String!, $priority: String) {
      campusMerchantAfterSalesEscalate(id: $id, reason: $reason, priority: $priority) {
        id requestId reason priority status createdBy creatorName createdAt resolvedAt resolution
      }
    }`,
    { id: input.id, reason: input.reason, priority: input.priority ?? null },
  );
  return res.campusMerchantAfterSalesEscalate ?? [];
}

/** 完结升级（§102） */
export async function campusMerchantAfterSalesEscalationResolve(input: {
  id: string;
  resolution?: string | null;
}): Promise<MerchantAfterSalesEscalation[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesEscalationResolve: MerchantAfterSalesEscalation[] }>(
    `mutation ($id: ID!, $resolution: String) {
      campusMerchantAfterSalesEscalationResolve(id: $id, resolution: $resolution) {
        id requestId reason priority status createdBy creatorName createdAt resolvedAt resolution
      }
    }`,
    { id: input.id, resolution: input.resolution ?? null },
  );
  return res.campusMerchantAfterSalesEscalationResolve ?? [];
}

/** 暂停 SLA（§102）：等待顾客/快递等外部原因时暂停计时，避免误判超时 */
export async function campusMerchantAfterSalesPauseSla(id: string, reason: string): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesPauseSla: MerchantAfterSalesRow }>(
    `mutation ($id: ID!, $reason: String!) { campusMerchantAfterSalesPauseSla(id: $id, reason: $reason) {
      ${AFTER_SALES_ITEM_FIELDS}
    } }`,
    { id, reason },
  );
  return res.campusMerchantAfterSalesPauseSla;
}

/** 恢复 SLA（§102） */
export async function campusMerchantAfterSalesResumeSla(id: string): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesResumeSla: MerchantAfterSalesRow }>(
    `mutation ($id: ID!) { campusMerchantAfterSalesResumeSla(id: $id) { ${AFTER_SALES_ITEM_FIELDS} } }`,
    { id },
  );
  return res.campusMerchantAfterSalesResumeSla;
}

/** 催办提醒（§102）：给顾客发一条催办/进度提醒 */
export async function campusMerchantAfterSalesRemind(id: string, note?: string | null): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesRemind: MerchantAfterSalesRow }>(
    `mutation ($id: ID!, $note: String) { campusMerchantAfterSalesRemind(id: $id, note: $note) {
      ${AFTER_SALES_ITEM_FIELDS}
    } }`,
    { id, note: note ?? null },
  );
  return res.campusMerchantAfterSalesRemind;
}

/** 指派处理人（§102）：userId 为空=取消指派 */
export async function campusMerchantAfterSalesAssign(id: string, userId: string | null): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesAssign: MerchantAfterSalesRow }>(
    `mutation ($id: ID!, $userId: ID) { campusMerchantAfterSalesAssign(id: $id, userId: $userId) {
      ${AFTER_SALES_ITEM_FIELDS}
    } }`,
    { id, userId },
  );
  return res.campusMerchantAfterSalesAssign;
}

/** 转交处理人（§102）：必须指定新处理人并填写原因 */
export async function campusMerchantAfterSalesTransfer(
  id: string,
  userId: string,
  reason: string,
): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesTransfer: MerchantAfterSalesRow }>(
    `mutation ($id: ID!, $userId: ID!, $reason: String!) { campusMerchantAfterSalesTransfer(id: $id, userId: $userId, reason: $reason) {
      ${AFTER_SALES_ITEM_FIELDS}
    } }`,
    { id, userId, reason },
  );
  return res.campusMerchantAfterSalesTransfer;
}

/** 关闭售后（§102）：reason 必填 */
export async function campusMerchantAfterSalesCloseOne(id: string, reason: string): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesClose: MerchantAfterSalesRow }>(
    `mutation ($id: ID!, $reason: String!) { campusMerchantAfterSalesClose(id: $id, reason: $reason) {
      ${AFTER_SALES_ITEM_FIELDS}
    } }`,
    { id, reason },
  );
  return res.campusMerchantAfterSalesClose;
}

/** 售后规则（§102）：SLA 阈值等，详情页据此提示超时口径 */
export interface MerchantAfterSalesRules {
  timeoutHours: number;
  autoApproveHours: number;
  refundAutoRetry: number;
  firstResponseTargetHours: number;
  resolveTargetHours: number;
  dueSoonHours: number;
  refundReviewThreshold: number;
}

/** 售后规则（§102） */
export async function campusMerchantAfterSalesRules(): Promise<MerchantAfterSalesRules | null> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesRules: MerchantAfterSalesRules | null }>(
    `query { campusMerchantAfterSalesRules {
      timeoutHours autoApproveHours refundAutoRetry firstResponseTargetHours resolveTargetHours dueSoonHours refundReviewThreshold
    } }`,
  );
  return res.campusMerchantAfterSalesRules ?? null;
}

/** 退货收件地址（§102）：后端为 JSON 字符串，空串表示未配置 */
export async function campusMerchantAfterSalesReturnAddress(): Promise<MerchantAfterSalesAddress | null> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesReturnAddress: string | null }>(
    'query { campusMerchantAfterSalesReturnAddress }',
  );
  const raw = res.campusMerchantAfterSalesReturnAddress;
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Partial<MerchantAfterSalesAddress> & { name?: string; phone?: string };
    return {
      fullName: o.fullName ?? o.name ?? '',
      phoneNumber: o.phoneNumber ?? o.phone ?? '',
      address: o.address ?? '',
    };
  } catch {
    return { fullName: '', phoneNumber: '', address: raw };
  }
}

/* ================= §103 售后运营增强包 ================= */

/** 售后规则阈值保存（§103）：仅传需要修改的项，0=关闭对应自动化 */
export async function campusMerchantUpdateAfterSalesRules(
  input: Partial<MerchantAfterSalesRules>,
): Promise<MerchantAfterSalesRules | null> {
  const res = await getAdminClient().request<{ campusMerchantUpdateAfterSalesRules: MerchantAfterSalesRules | null }>(
    `mutation ($timeoutHours: Int, $autoApproveHours: Int, $refundAutoRetry: Int,
               $firstResponseTargetHours: Int, $resolveTargetHours: Int, $dueSoonHours: Int, $refundReviewThreshold: Int) {
      campusMerchantUpdateAfterSalesRules(
        timeoutHours: $timeoutHours, autoApproveHours: $autoApproveHours, refundAutoRetry: $refundAutoRetry,
        firstResponseTargetHours: $firstResponseTargetHours, resolveTargetHours: $resolveTargetHours,
        dueSoonHours: $dueSoonHours, refundReviewThreshold: $refundReviewThreshold
      ) { timeoutHours autoApproveHours refundAutoRetry firstResponseTargetHours resolveTargetHours dueSoonHours refundReviewThreshold }
    }`,
    {
      timeoutHours: input.timeoutHours ?? null,
      autoApproveHours: input.autoApproveHours ?? null,
      refundAutoRetry: input.refundAutoRetry ?? null,
      firstResponseTargetHours: input.firstResponseTargetHours ?? null,
      resolveTargetHours: input.resolveTargetHours ?? null,
      dueSoonHours: input.dueSoonHours ?? null,
      refundReviewThreshold: input.refundReviewThreshold ?? null,
    },
  );
  return res.campusMerchantUpdateAfterSalesRules ?? null;
}

/** 退货收件地址保存（§103）：address 为 JSON 字符串，空串=清除 */
export async function campusMerchantUpdateAfterSalesReturnAddress(address: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantUpdateAfterSalesReturnAddress: boolean }>(
    'mutation ($address: String!) { campusMerchantUpdateAfterSalesReturnAddress(address: $address) }',
    { address },
  );
  return !!res.campusMerchantUpdateAfterSalesReturnAddress;
}

/** 批量内部备注（§103）：逐单返回结果 */
export async function campusMerchantAfterSalesBatchNote(
  ids: string[],
  content: string,
): Promise<MerchantAfterSalesBatchResult[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesBatchNote: MerchantAfterSalesBatchResult[] }>(
    `mutation ($ids: [ID!]!, $content: String!) {
      campusMerchantAfterSalesBatchNote(ids: $ids, content: $content) { id success state message }
    }`,
    { ids, content },
  );
  return res.campusMerchantAfterSalesBatchNote;
}

/** 批量催办（§103）：给顾客/处理人推催办提醒，逐单返回结果 */
export async function campusMerchantAfterSalesBatchRemind(
  ids: string[],
  note?: string | null,
): Promise<MerchantAfterSalesBatchResult[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesBatchRemind: MerchantAfterSalesBatchResult[] }>(
    `mutation ($ids: [ID!]!, $note: String) {
      campusMerchantAfterSalesBatchRemind(ids: $ids, note: $note) { id success state message }
    }`,
    { ids, note: note ?? null },
  );
  return res.campusMerchantAfterSalesBatchRemind;
}

/** 批量打标签（§103）：整体替换为所选标签 */
export async function campusMerchantAfterSalesBatchTag(
  ids: string[],
  tagIds: string[],
): Promise<MerchantAfterSalesBatchResult[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesBatchTag: MerchantAfterSalesBatchResult[] }>(
    `mutation ($ids: [ID!]!, $tagIds: [ID!]!) {
      campusMerchantAfterSalesBatchTag(ids: $ids, tagIds: $tagIds) { id success state message }
    }`,
    { ids, tagIds },
  );
  return res.campusMerchantAfterSalesBatchTag;
}

/** 单张小票（§103）：返回可打印的纯文本凭证 */
export async function campusMerchantAfterSalesPrintSlip(id: string): Promise<string> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesPrintSlip: string }>(
    'query ($id: ID!) { campusMerchantAfterSalesPrintSlip(id: $id) }',
    { id },
  );
  return res.campusMerchantAfterSalesPrintSlip ?? '';
}

/** 批量小票（§103）：返回按入参顺序的纯文本凭证 */
export async function campusMerchantAfterSalesPrintSlips(ids: string[]): Promise<string[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesPrintSlips: string[] }>(
    'query ($ids: [ID!]!) { campusMerchantAfterSalesPrintSlips(ids: $ids) }',
    { ids },
  );
  return res.campusMerchantAfterSalesPrintSlips ?? [];
}

/** 风险标记（§103）：给售后单打风险原因（空则用默认文案） */
export async function campusMerchantAfterSalesRiskFlag(id: string, reason?: string | null): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesRiskFlag: MerchantAfterSalesRow }>(
    `mutation ($id: ID!, $reason: String) {
      campusMerchantAfterSalesRiskFlag(id: $id, reason: $reason) { ${AFTER_SALES_ITEM_FIELDS} }
    }`,
    { id, reason: reason ?? null },
  );
  return res.campusMerchantAfterSalesRiskFlag;
}

/** 解除风险标记（§103） */
export async function campusMerchantAfterSalesRiskClear(id: string): Promise<MerchantAfterSalesRow> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesRiskClear: MerchantAfterSalesRow }>(
    `mutation ($id: ID!) { campusMerchantAfterSalesRiskClear(id: $id) { ${AFTER_SALES_ITEM_FIELDS} } }`,
    { id },
  );
  return res.campusMerchantAfterSalesRiskClear;
}

/** 本店拉黑顾客（§103）：customerId 取自顾客档案 */
export async function campusMerchantBlacklistAfterSalesCustomer(customerId: string, reason?: string | null): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantBlacklistAfterSalesCustomer: boolean }>(
    `mutation ($customerId: ID!, $reason: String) {
      campusMerchantBlacklistAfterSalesCustomer(customerId: $customerId, reason: $reason)
    }`,
    { customerId, reason: reason ?? null },
  );
  return !!res.campusMerchantBlacklistAfterSalesCustomer;
}

/** 解除拉黑（§103） */
export async function campusMerchantUnblacklistAfterSalesCustomer(customerId: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantUnblacklistAfterSalesCustomer: boolean }>(
    'mutation ($customerId: ID!) { campusMerchantUnblacklistAfterSalesCustomer(customerId: $customerId) }',
    { customerId },
  );
  return !!res.campusMerchantUnblacklistAfterSalesCustomer;
}

/** 本店拉黑名单（§103） */
export interface MerchantAfterSalesBlacklistEntry {
  id: string;
  customerId: string | null;
  customerName: string | null;
  phone: string | null;
  reason: string | null;
  createdBy: string;
  createdAt: string;
}

export async function campusMerchantAfterSalesBlacklist(skip = 0, take = 50): Promise<MerchantAfterSalesBlacklistEntry[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesBlacklist: MerchantAfterSalesBlacklistEntry[] }>(
    `query ($skip: Int, $take: Int) {
      campusMerchantAfterSalesBlacklist(skip: $skip, take: $take) {
        id customerId customerName phone reason createdBy createdAt
      }
    }`,
    { skip, take },
  );
  return res.campusMerchantAfterSalesBlacklist ?? [];
}

/** 顾客售后档案（§103） */
export interface MerchantAfterSalesCustomerProfile {
  customerId: string;
  name: string;
  phone: string | null;
  blacklisted: boolean;
  requestCount: number;
  refundedCount: number;
  refundAmount: number;
  firstAt: string | null;
  lastAt: string | null;
  recent: Array<{ id: string; orderCode: string; type: string; state: string; amount: number; createdAt: string }>;
}

export async function campusMerchantAfterSalesCustomerProfile(customerId: string): Promise<MerchantAfterSalesCustomerProfile> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesCustomerProfile: MerchantAfterSalesCustomerProfile }>(
    `query ($customerId: ID!) {
      campusMerchantAfterSalesCustomerProfile(customerId: $customerId) {
        customerId name phone blacklisted requestCount refundedCount refundAmount firstAt lastAt
        recent { id orderCode type state amount createdAt }
      }
    }`,
    { customerId },
  );
  return res.campusMerchantAfterSalesCustomerProfile;
}

/** 智能话术推荐（§103）：按售后单原因/类型匹配的快捷回复 */
export interface MerchantAfterSalesSuggestedReply {
  id: string;
  content: string;
  score: number;
}

export async function campusMerchantAfterSalesSuggestedReplies(id: string): Promise<MerchantAfterSalesSuggestedReply[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesSuggestedReplies: MerchantAfterSalesSuggestedReply[] }>(
    'query ($id: ID!) { campusMerchantAfterSalesSuggestedReplies(id: $id) { id content score } }',
    { id },
  );
  return res.campusMerchantAfterSalesSuggestedReplies ?? [];
}

/** 处理人负载（§103）：未完结 / 超时 / 临期 单数 */
export interface MerchantAfterSalesAssigneeLoad {
  assigneeUserId: string;
  assigneeName: string;
  openCount: number;
  overdueCount: number;
  dueSoonCount: number;
}

export async function campusMerchantAfterSalesAssigneeLoad(): Promise<MerchantAfterSalesAssigneeLoad[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesAssigneeLoad: MerchantAfterSalesAssigneeLoad[] }>(
    `query { campusMerchantAfterSalesAssigneeLoad {
      assigneeUserId assigneeName openCount overdueCount dueSoonCount
    } }`,
  );
  return res.campusMerchantAfterSalesAssigneeLoad ?? [];
}

/** 退款流水（§103）：按退款时间倒序 */
export interface MerchantAfterSalesRefundRow {
  id: string;
  orderCode: string | null;
  type: string;
  reason: string;
  amount: number;
  refundedAt: string | null;
  refundTransactionId: string | null;
}

export async function campusMerchantAfterSalesRefunds(opts?: {
  from?: string | null;
  to?: string | null;
  skip?: number;
  take?: number;
}): Promise<{ items: MerchantAfterSalesRefundRow[]; total: number }> {
  const res = await getAdminClient().request<{
    campusMerchantAfterSalesRefunds: { items: MerchantAfterSalesRefundRow[]; total: number };
  }>(
    `query ($from: String, $to: String, $skip: Int, $take: Int) {
      campusMerchantAfterSalesRefunds(from: $from, to: $to, skip: $skip, take: $take) {
        items { id orderCode type reason amount refundedAt refundTransactionId }
        total
      }
    }`,
    { from: opts?.from ?? null, to: opts?.to ?? null, skip: opts?.skip ?? 0, take: opts?.take ?? 20 },
  );
  return res.campusMerchantAfterSalesRefunds;
}

/** 退款失败重试排期（§103） */
export async function campusMerchantAfterSalesScheduleRefundRetry(id: string): Promise<MerchantAfterSalesTask> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesScheduleRefundRetry: MerchantAfterSalesTask }>(
    `mutation ($id: ID!) {
      campusMerchantAfterSalesScheduleRefundRetry(id: $id) {
        id type requestId status dueAt attempt maxAttempt retryCount lastError executedAt
      }
    }`,
    { id },
  );
  return res.campusMerchantAfterSalesScheduleRefundRetry;
}

/* ================= §104 售后数据报表与导出 ================= */

export interface MerchantAfterSalesStats {
  pending: number;
  overdue: number;
  timeoutHours: number;
  todayHandled: number;
  todayRefunded: number;
  todayRefundAmount: number;
  pendingReply: number;
  dueSoon: number;
  dueSoonHours: number;
}

export async function campusMerchantAfterSalesStats(): Promise<MerchantAfterSalesStats> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesStats: MerchantAfterSalesStats }>(
    `query { campusMerchantAfterSalesStats {
      pending overdue timeoutHours todayHandled todayRefunded todayRefundAmount pendingReply dueSoon dueSoonHours
    } }`,
  );
  return res.campusMerchantAfterSalesStats;
}

export interface MerchantAfterSalesReport {
  from: string;
  to: string;
  total: number;
  byType: Array<{ type: string; count: number }>;
  byState: Array<{ state: string; count: number }>;
  refunded: number;
  refundAmount: number;
  overdue: number;
  byDay: Array<{ date: string; count: number; refunded: number; refundAmount: number }>;
  reasons: Array<{ reason: string; count: number }>;
  rejectReasons: Array<{ reason: string; count: number }>;
  firstResponseAvgMinutes: number;
  firstResponseMaxMinutes: number;
  resolveAvgMinutes: number;
  resolveMaxMinutes: number;
  firstResponseOnTargetRate: number;
  resolveOnTargetRate: number;
  firstResponseOverdue: number;
  resolveOverdue: number;
  previousTotal: number;
  previousRefunded: number;
  previousRefundAmount: number;
  previousOverdue: number;
}

export async function campusMerchantAfterSalesReport(from: string, to: string): Promise<MerchantAfterSalesReport> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesReport: MerchantAfterSalesReport }>(
    `query ($from: String!, $to: String!) {
      campusMerchantAfterSalesReport(from: $from, to: $to) {
        from to total byType { type count } byState { state count }
        refunded refundAmount overdue
        byDay { date count refunded refundAmount }
        reasons { reason count } rejectReasons { reason count }
        firstResponseAvgMinutes firstResponseMaxMinutes resolveAvgMinutes resolveMaxMinutes
        firstResponseOnTargetRate resolveOnTargetRate firstResponseOverdue resolveOverdue
        previousTotal previousRefunded previousRefundAmount previousOverdue
      }
    }`,
    { from, to },
  );
  return res.campusMerchantAfterSalesReport;
}

export interface MerchantAfterSalesReasonRow {
  reason: string;
  requestCount: number;
  refundCount: number;
  refundAmount: number;
  share: number;
  previousCount: number;
  changeRate: number | null;
}

export async function campusMerchantAfterSalesReasonReport(
  from: string,
  to: string,
  limit = 10,
): Promise<MerchantAfterSalesReasonRow[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesReasonReport: MerchantAfterSalesReasonRow[] }>(
    `query ($from: String!, $to: String!, $limit: Int) {
      campusMerchantAfterSalesReasonReport(from: $from, to: $to, limit: $limit) {
        reason requestCount refundCount refundAmount share previousCount changeRate
      }
    }`,
    { from, to, limit },
  );
  return res.campusMerchantAfterSalesReasonReport ?? [];
}

export interface MerchantAfterSalesProductRow {
  productId: string;
  productName: string;
  requestCount: number;
  refundCount: number;
  refundAmount: number;
  requestRate: number;
}

export async function campusMerchantAfterSalesProductReport(
  from: string,
  to: string,
  limit = 10,
): Promise<MerchantAfterSalesProductRow[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesProductReport: MerchantAfterSalesProductRow[] }>(
    `query ($from: String!, $to: String!, $limit: Int) {
      campusMerchantAfterSalesProductReport(from: $from, to: $to, limit: $limit) {
        productId productName requestCount refundCount refundAmount requestRate
      }
    }`,
    { from, to, limit },
  );
  return res.campusMerchantAfterSalesProductReport ?? [];
}

export interface MerchantAfterSalesProductRateRow {
  productId: string;
  productName: string;
  soldQuantity: number;
  requestCount: number;
  refundCount: number;
  refundAmount: number;
  afterSalesRate: number;
}

export interface MerchantAfterSalesProductAnalysis {
  items: MerchantAfterSalesProductRateRow[];
  totalRequests: number;
  totalRefundAmount: number;
  totalSold: number;
}

export async function campusMerchantAfterSalesProductAnalysis(
  from: string,
  to: string,
): Promise<MerchantAfterSalesProductAnalysis> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesProductAnalysis: MerchantAfterSalesProductAnalysis }>(
    `query ($from: String!, $to: String!) {
      campusMerchantAfterSalesProductAnalysis(from: $from, to: $to) {
        totalRequests totalRefundAmount totalSold
        items { productId productName soldQuantity requestCount refundCount refundAmount afterSalesRate }
      }
    }`,
    { from, to },
  );
  return res.campusMerchantAfterSalesProductAnalysis;
}

export interface MerchantAfterSalesReviewSummary {
  total: number;
  avgScore: number;
  distribution: Array<{ score: number; count: number }>;
  lowScoreCount: number;
  lowScores: Array<{
    id: string;
    requestId: string;
    orderCode: string;
    customerName: string | null;
    score: number;
    comment: string | null;
    followedUp: boolean;
    createdAt: string;
  }>;
  topTags: Array<{ tag: string; count: number }>;
}

export async function campusMerchantAfterSalesReviewSummary(
  from: string,
  to: string,
): Promise<MerchantAfterSalesReviewSummary> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesReviewSummary: MerchantAfterSalesReviewSummary }>(
    `query ($from: String!, $to: String!) {
      campusMerchantAfterSalesReviewSummary(from: $from, to: $to) {
        total avgScore lowScoreCount
        distribution { score count }
        lowScores { id requestId orderCode customerName score comment followedUp createdAt }
        topTags { tag count }
      }
    }`,
    { from, to },
  );
  return res.campusMerchantAfterSalesReviewSummary;
}

export interface MerchantAfterSalesTopCustomer {
  customerId: string;
  name: string;
  phone: string;
  count: number;
  refundAmount: number;
  blacklisted: boolean;
}

export async function campusMerchantAfterSalesTopCustomers(
  from: string,
  to: string,
  limit = 10,
): Promise<MerchantAfterSalesTopCustomer[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesTopCustomers: MerchantAfterSalesTopCustomer[] }>(
    `query ($from: String!, $to: String!, $limit: Int) {
      campusMerchantAfterSalesTopCustomers(from: $from, to: $to, limit: $limit) {
        customerId name phone count refundAmount blacklisted
      }
    }`,
    { from, to, limit },
  );
  return res.campusMerchantAfterSalesTopCustomers ?? [];
}

/** 售后导出（§104）：kind = requests | refunds | escalations | staff，返回 CSV 文本 */
export async function campusMerchantAfterSalesExport(input: {
  from: string;
  to: string;
  kind: 'requests' | 'refunds' | 'escalations' | 'staff';
  state?: string;
  type?: string;
  keyword?: string;
  assigneeUserId?: string;
}): Promise<string> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesExport: string }>(
    `query ($from: String!, $to: String!, $kind: String!, $state: String, $type: String, $keyword: String, $assigneeUserId: String) {
      campusMerchantAfterSalesExport(
        from: $from, to: $to, kind: $kind, state: $state, type: $type, keyword: $keyword, assigneeUserId: $assigneeUserId
      )
    }`,
    {
      from: input.from,
      to: input.to,
      kind: input.kind,
      state: input.state ?? null,
      type: input.type ?? null,
      keyword: input.keyword ?? null,
      assigneeUserId: input.assigneeUserId ?? null,
    },
  );
  return res.campusMerchantAfterSalesExport ?? '';
}

/** 按选中售后单导出（§104）：kind = requests | refunds */
export async function campusMerchantAfterSalesExportByIds(ids: string[], kind: 'requests' | 'refunds'): Promise<string> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesExportByIds: string }>(
    `query ($ids: [ID!]!, $kind: String!) { campusMerchantAfterSalesExportByIds(ids: $ids, kind: $kind) }`,
    { ids, kind },
  );
  return res.campusMerchantAfterSalesExportByIds ?? '';
}

export interface MerchantAfterSalesStaffStat {
  operatorUserId: string;
  operatorName: string;
  handled: number;
  resolved: number;
  firstActionAvgMinutes: number;
  resolveAvgMinutes: number;
  overdueCount: number;
  escalatedCount: number;
  /** 完结率，0~100 整数（后端已按百分比取整） */
  resolveRate: number;
  reviewCount: number;
  reviewAvgScore: number;
}

/** 员工处理绩效（§104）：按操作人统计处理量 / 完结 / 首响与完结耗时 / 超时 / 升级 / 评价 */
export async function campusMerchantAfterSalesStaffStats(
  from: string,
  to: string,
): Promise<MerchantAfterSalesStaffStat[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesStaffStats: MerchantAfterSalesStaffStat[] }>(
    `query ($from: String!, $to: String!) {
      campusMerchantAfterSalesStaffStats(from: $from, to: $to) {
        operatorUserId operatorName handled resolved firstActionAvgMinutes resolveAvgMinutes
        overdueCount escalatedCount resolveRate reviewCount reviewAvgScore
      }
    }`,
    { from, to },
  );
  return res.campusMerchantAfterSalesStaffStats ?? [];
}

/* ================= §105 售后自动化 ================= */

export interface MerchantAfterSalesAutoRule {
  id: string;
  name: string;
  priority: number;
  enabled: boolean;
  matchType: string;
  matchReason: string | null;
  minAmount: number | null;
  maxAmount: number | null;
  action: string;
  rejectReason: string | null;
  createdAt: string;
}

const AUTO_RULE_FIELDS = 'id name priority enabled matchType matchReason minAmount maxAmount action rejectReason createdAt';

export async function campusMerchantAfterSalesAutoRules(): Promise<MerchantAfterSalesAutoRule[]> {
  const res = await getAdminClient().request<{ campusMerchantAfterSalesAutoRules: MerchantAfterSalesAutoRule[] }>(
    `query { campusMerchantAfterSalesAutoRules { ${AUTO_RULE_FIELDS} } }`,
  );
  return res.campusMerchantAfterSalesAutoRules ?? [];
}

/** 保存自动分流规则（§105）：id 为空=新增；action = approve | reject | escalate */
export async function campusMerchantSaveAfterSalesAutoRule(input: {
  id?: string | null;
  name: string;
  action: string;
  priority?: number | null;
  enabled?: boolean | null;
  matchType?: string | null;
  matchReason?: string | null;
  minAmount?: number | null;
  maxAmount?: number | null;
  rejectReason?: string | null;
}): Promise<MerchantAfterSalesAutoRule> {
  const res = await getAdminClient().request<{ campusMerchantSaveAfterSalesAutoRule: MerchantAfterSalesAutoRule }>(
    `mutation ($id: ID, $name: String!, $action: String!, $priority: Int, $enabled: Boolean,
               $matchType: String, $matchReason: String, $minAmount: Int, $maxAmount: Int, $rejectReason: String) {
      campusMerchantSaveAfterSalesAutoRule(
        id: $id, name: $name, action: $action, priority: $priority, enabled: $enabled,
        matchType: $matchType, matchReason: $matchReason, minAmount: $minAmount, maxAmount: $maxAmount,
        rejectReason: $rejectReason
      ) { ${AUTO_RULE_FIELDS} }
    }`,
    {
      id: input.id ?? null,
      name: input.name,
      action: input.action,
      priority: input.priority ?? null,
      enabled: input.enabled ?? null,
      matchType: input.matchType ?? null,
      matchReason: input.matchReason ?? null,
      minAmount: input.minAmount ?? null,
      maxAmount: input.maxAmount ?? null,
      rejectReason: input.rejectReason ?? null,
    },
  );
  return res.campusMerchantSaveAfterSalesAutoRule;
}

export async function campusMerchantDeleteAfterSalesAutoRule(id: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantDeleteAfterSalesAutoRule: boolean }>(
    'mutation ($id: ID!) { campusMerchantDeleteAfterSalesAutoRule(id: $id) }',
    { id },
  );
  return !!res.campusMerchantDeleteAfterSalesAutoRule;
}

/** 售后自动化设置（§105）：仅传需要修改的项，阈值 0=关闭该项 */
export async function campusMerchantUpdateAfterSalesAutomation(input: {
  autoAssignEnabled?: boolean;
  autoAssignMax?: number;
  alertEnabled?: boolean;
  alertRefundRate?: number;
  alertOverdueCount?: number;
}): Promise<MerchantStoreProfile> {
  const res = await getAdminClient().request<{ campusMerchantUpdateAfterSalesAutomation: MerchantStoreProfile }>(
    `mutation ($autoAssignEnabled: Boolean, $autoAssignMax: Int, $alertEnabled: Boolean,
               $alertRefundRate: Int, $alertOverdueCount: Int) {
      campusMerchantUpdateAfterSalesAutomation(
        autoAssignEnabled: $autoAssignEnabled, autoAssignMax: $autoAssignMax, alertEnabled: $alertEnabled,
        alertRefundRate: $alertRefundRate, alertOverdueCount: $alertOverdueCount
      ) { ${STORE_PROFILE_FIELDS} }
    }`,
    {
      autoAssignEnabled: input.autoAssignEnabled ?? null,
      autoAssignMax: input.autoAssignMax ?? null,
      alertEnabled: input.alertEnabled ?? null,
      alertRefundRate: input.alertRefundRate ?? null,
      alertOverdueCount: input.alertOverdueCount ?? null,
    },
  );
  return res.campusMerchantUpdateAfterSalesAutomation;
}

/** 售后月度摘要推送（§105）：day = 1-28，time = HH:MM */
export async function campusMerchantUpdateAfterSalesMonthlyPush(input: {
  enabled: boolean;
  day?: number;
  time?: string;
}): Promise<MerchantStoreProfile> {
  const res = await getAdminClient().request<{ campusMerchantUpdateAfterSalesMonthlyPush: MerchantStoreProfile }>(
    `mutation ($enabled: Boolean!, $day: Int, $time: String) {
      campusMerchantUpdateAfterSalesMonthlyPush(enabled: $enabled, day: $day, time: $time) { ${STORE_PROFILE_FIELDS} }
    }`,
    { enabled: input.enabled, day: input.day ?? null, time: input.time ?? null },
  );
  return res.campusMerchantUpdateAfterSalesMonthlyPush;
}

/** 推送外部快递：provider = dada | meituan（运营中心/商家在派单时选择） */
export async function campusMerchantDispatchExternal(
  provider: 'dada' | 'meituan',
): Promise<{ ok: boolean; provider: string | null; thirdPartyNo: string | null; already: boolean | null }> {
  const res = await getAdminClient().request<{ campusMerchantDispatchExternal: any }>(
    `mutation ($orderId: ID!, $provider: String!) {
      campusMerchantDispatchExternal(orderId: $orderId, provider: $provider) { ok provider thirdPartyNo already }
    }`,
    { orderId, provider },
  );
  return res.campusMerchantDispatchExternal;
}

/** 取消外部快递（改推另一家前先取消） */
export async function campusMerchantCancelExternal(orderId: string, reason?: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantCancelExternal: { ok: boolean } }>(
    `mutation ($orderId: ID!, $reason: String) {
      campusMerchantCancelExternal(orderId: $orderId, reason: $reason) { ok }
    }`,
    { orderId, reason: reason ?? null },
  );
  return res.campusMerchantCancelExternal.ok;
}

/** 自营快递接单（R1 商户超时转自营 / R3 自营池） */
export async function campusMerchantAcceptOwned(orderId: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantAcceptOwned: { ok: boolean } }>(
    `mutation ($orderId: ID!) { campusMerchantAcceptOwned(orderId: $orderId) { ok } }`,
    { orderId },
  );
  return res.campusMerchantAcceptOwned.ok;
}

/** 自营快递确认取餐（assigned → in_progress，写 pickedUpAt：此后不再被自动回收） */
export async function campusMerchantPickupOwned(orderId: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantPickupOwned: { ok: boolean } }>(
    `mutation ($orderId: ID!) { campusMerchantPickupOwned(orderId: $orderId) { ok } }`,
    { orderId },
  );
  return res.campusMerchantPickupOwned.ok;
}

/** R1：商户把餐送到校园交接点（之后传信者接力）；photos 为送达证据（必填） */
export async function campusMerchantMarkHandoverArrived(orderId: string, photos: string[]): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantMarkHandoverArrived: { ok: boolean } }>(
    `mutation ($orderId: ID!, $photos: [String!]) {
      campusMerchantMarkHandoverArrived(orderId: $orderId, photos: $photos) { ok }
    }`,
    { orderId, photos },
  );
  return res.campusMerchantMarkHandoverArrived.ok;
}

/** 自营快递送达：R1/R2 到交接点，R3 到学生；photos 为送达证据（必填） */
export async function campusMerchantMarkOwnedArrived(orderId: string, photos: string[]): Promise<boolean> {
  const res = await getAdminClient().request<{ campusMerchantMarkOwnedArrived: { ok: boolean } }>(
    `mutation ($orderId: ID!, $photos: [String!]) {
      campusMerchantMarkOwnedArrived(orderId: $orderId, photos: $photos) { ok }
    }`,
    { orderId, photos },
  );
  return res.campusMerchantMarkOwnedArrived.ok;
}

// ===== 调度操作台（CampusViewDispatch 权限，复用 dispatch-admin 既有 API）=====
export interface DispatchAlert {
  orderId: string;
  orderCode: string;
  type: string;
  detail: string;
}

export interface DispatchRider {
  customerId: string;
  realName: string;
  credit: number;
}

export interface DispatchOrder {
  id: string;
  code: string;
  createdAt: string;
  total: number;
  customFields: {
    hallStatus: string | null;
    hallEnteredAt: string | null;
    deliveryStatus: string | null;
    assignedAt: string | null;
    campusZone: string | null;
    buildingId: string | null;
    campusCause: string | null;
    exceptionType: string | null;
    exceptionNote: string | null;
    exceptionPhotos: string[] | null;
    /** R1..R5 履约路线（R2/R3 可走外部快递） */
    fulfillmentRoute: string | null;
    /** 外部快递平台单号；有值且 thirdPartyState 非 cancelled/exception 表示在途 */
    thirdPartyNo: string | null;
    thirdPartyState: string | null;
    deliveryPlan: string | null;
    thirdPartyProvider: string | null;
  };
}

/** 已处置完结的异常单留痕（plan 3.4） */
export interface HandedException {
  orderId: string;
  orderCode: string;
  exceptionType: string | null;
  action: string;
  compensation: number | null;
  couponTemplateId: string | null;
  note: string | null;
  handledAt: string | null;
  handledBy: string;
}

export interface CampusDispatchBoardData {
  paused: boolean;
  alerts: DispatchAlert[];
  hallOrders: DispatchOrder[];
  activeOrders: DispatchOrder[];
  ridersOnline: DispatchRider[];
  handledOrders: HandedException[];
}

const DISPATCH_ORDER_FIELDS = `id code createdAt total
  customFields { hallStatus hallEnteredAt deliveryStatus assignedAt campusZone buildingId campusCause exceptionType exceptionNote exceptionPhotos routeGroupId
    fulfillmentRoute thirdPartyNo thirdPartyState deliveryPlan thirdPartyProvider }`;

export async function campusDispatchBoard(): Promise<CampusDispatchBoardData> {
  const res = await getAdminClient().request<{ campusDispatchBoard: CampusDispatchBoardData }>(
    `query { campusDispatchBoard {
      paused alerts { orderId orderCode type detail }
      hallOrders { ${DISPATCH_ORDER_FIELDS} }
      activeOrders { ${DISPATCH_ORDER_FIELDS} }
      ridersOnline { customerId realName credit }
      handledOrders { orderId orderCode exceptionType action compensation couponTemplateId note handledAt handledBy }
    } }`,
  );
  return res.campusDispatchBoard;
}

// ===== 配送数据看板（CampusViewDispatch 权限，跨店铺聚合）=====

export interface CampusDeliveryStats {
  range: string;
  windowStart: string;
  kpis: {
    totalOrders: number;
    onTimeRate: number;
    avgDeliveryMinutes: number;
    timeoutCompensated: number;
  };
  dailyTrend: Array<{ date: string; orders: number; onTimeRate: number }>;
  stages: Array<{ key: string; label: string; avgMinutes: number }>;
  attribution: { merchant: number; rider: number; platform: number };
  storeComparison: Array<{ channelId: string; channelName: string; orders: number; onTimeRate: number }>;
}

export async function campusDeliveryStats(range: string): Promise<CampusDeliveryStats> {
  const res = await getAdminClient().request<{ campusDeliveryStats: CampusDeliveryStats }>(
    `query ($range: String) { campusDeliveryStats(range: $range) {
      range windowStart
      kpis { totalOrders onTimeRate avgDeliveryMinutes timeoutCompensated }
      dailyTrend { date orders onTimeRate }
      stages { key label avgMinutes }
      attribution { merchant rider platform }
      storeComparison { channelId channelName orders onTimeRate }
    } }`,
    { range },
  );
  return res.campusDeliveryStats;
}

// ===== R1 接力专项看板 + 驻点排班（P2-3 / P2-4，CampusViewDispatch 权限）=====

export interface CampusRelayStats {
  range: string;
  windowStart: string;
  kpis: {
    relayOrders: number;
    leg1OnTimeRate: number;
    handoverWaitP50: number;
    handoverWaitP95: number;
    leg2OnTimeRate: number;
    reserveCoverage: number;
    reserveFulfillRate: number;
    lostRate: number;
    avgRelayCostFen: number;
  };
  lateBreakdown: { leg1Late: number; handoverWait: number; leg2Late: number; none: number };
  byPoint: Array<{
    handoverPoint: string;
    orders: number;
    leg1OnTimeRate: number;
    handoverWaitP50: number;
    handoverWaitP95: number;
    leg2OnTimeRate: number;
    lostRate: number;
  }>;
  byHour: Array<{ hour: number; orders: number; handoverWaitP50: number }>;
}

export async function campusRelayStats(range: string): Promise<CampusRelayStats> {
  const res = await getAdminClient().request<{ campusRelayStats: CampusRelayStats }>(
    `query ($range: String) { campusRelayStats(range: $range) {
      range windowStart
      kpis { relayOrders leg1OnTimeRate handoverWaitP50 handoverWaitP95 leg2OnTimeRate
        reserveCoverage reserveFulfillRate lostRate avgRelayCostFen }
      lateBreakdown { leg1Late handoverWait leg2Late none }
      byPoint { handoverPoint orders leg1OnTimeRate handoverWaitP50 handoverWaitP95 leg2OnTimeRate lostRate }
      byHour { hour orders handoverWaitP50 }
    } }`,
    { range },
  );
  return res.campusRelayStats;
}

export interface CampusRelayStaffingPlan {
  targetDate: string;
  weekday: number;
  weeks: number;
  capacityPerRiderHour: number;
  totalGap: number;
  rows: Array<{
    handoverPoint: string;
    hour: number;
    avgOrders: number;
    suggestedRiders: number;
    taggedRiders: number;
    gap: number;
  }>;
  gaps: Array<{
    handoverPoint: string;
    peakHour: number;
    suggestedRiders: number;
    taggedRiders: number;
    maxGap: number;
  }>;
}

/** 驻点排班建议：date 缺省=明天（YYYY-MM-DD） */
export async function campusRelayStaffingPlan(date?: string): Promise<CampusRelayStaffingPlan> {
  const res = await getAdminClient().request<{ campusRelayStaffingPlan: CampusRelayStaffingPlan }>(
    `query ($date: String) { campusRelayStaffingPlan(date: $date) {
      targetDate weekday weeks capacityPerRiderHour totalGap
      rows { handoverPoint hour avgOrders suggestedRiders taggedRiders gap }
      gaps { handoverPoint peakHour suggestedRiders taggedRiders maxGap }
    } }`,
    { date },
  );
  return res.campusRelayStaffingPlan;
}

// ===== 经营分析（CampusViewDispatch 权限，跨店铺聚合）=====

export interface CampusSalesKpi {
  orders: number;
  /** 分 */
  gmvFen: number;
  /** 分 */
  aovFen: number;
  customers: number;
  newCustomers: number;
  /** 百分比数值（0-100） */
  repurchaseRate: number;
}

export interface CampusSalesStats {
  range: string;
  windowStart: string;
  kpis: CampusSalesKpi;
  /** 上一窗口同口径 */
  prev: CampusSalesKpi;
  /** 环比百分比数值，可为负；上期为 0 时后端返回 0（前端按 prev 判空显示 —） */
  compare: { ordersPct: number; gmvPct: number; aovPct: number; repurchaseRatePct: number };
  hourlyHeat: Array<{ hour: number; orders: number; gmvFen: number }>;
  dailyTrend: Array<{ date: string; orders: number; gmvFen: number }>;
  products: Array<{
    productId: string;
    name: string;
    quantity: number;
    gmvFen: number;
    quadrant: string;
    categories: Array<{ id: string; name: string }>;
  }>;
  cohorts: { once: number; twiceToFour: number; loyal: number };
  /** 四象限分隔线：销量中位数 */
  medianQuantity: number;
  /** 四象限分隔线：销售额中位数（分） */
  medianGmvFen: number;
}

/** range=today|7d|30d；传 from/to（YYYY-MM-DD）则按自定义自然日区间统计（含首尾两天） */
export async function campusSalesStats(
  range?: string | null,
  from?: string | null,
  to?: string | null,
): Promise<CampusSalesStats> {
  const res = await getAdminClient().request<{ campusSalesStats: CampusSalesStats }>(
    `query ($range: String, $from: String, $to: String) { campusSalesStats(range: $range, from: $from, to: $to) {
      range windowStart
      kpis { orders gmvFen aovFen customers newCustomers repurchaseRate }
      prev { orders gmvFen aovFen customers newCustomers repurchaseRate }
      compare { ordersPct gmvPct aovPct repurchaseRatePct }
      hourlyHeat { hour orders gmvFen }
      dailyTrend { date orders gmvFen }
      products { productId name quantity gmvFen quadrant categories { id name } }
      cohorts { once twiceToFour loyal }
      medianQuantity medianGmvFen
    } }`,
    { range: range ?? null, from: from ?? null, to: to ?? null },
  );
  return res.campusSalesStats;
}

export async function campusDispatchAssign(orderId: string, riderCustomerId: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusAssignOrder: { assigned: boolean } }>(
    `mutation ($orderId: ID!, $riderCustomerId: ID!) {
      campusAssignOrder(orderId: $orderId, riderCustomerId: $riderCustomerId) { assigned backToHall }
    }`,
    { orderId, riderCustomerId },
  );
  return res.campusAssignOrder.assigned;
}

export async function campusDispatchBackToHall(orderId: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusBackToHall: { backToHall: boolean } }>(
    `mutation ($orderId: ID!) { campusBackToHall(orderId: $orderId) { assigned backToHall } }`,
    { orderId },
  );
  return res.campusBackToHall.backToHall;
}

/** 异常处置（plan 3.4）：reassign 回大厅 / refund_diff 退差价（amount 分）/ coupon 发补偿券 / refund_all 全额退单 */
export async function campusHandleException(
  orderId: string,
  action: string,
  opts?: { amount?: number; couponTemplateId?: string; note?: string },
): Promise<{ ok: boolean; action: string }> {
  const res = await getAdminClient().request<{ campusHandleException: { ok: boolean; action: string } }>(
    `mutation ($orderId: ID!, $action: String!, $amount: Int, $couponTemplateId: ID, $note: String) {
      campusHandleException(orderId: $orderId, action: $action, amount: $amount, couponTemplateId: $couponTemplateId, note: $note) { ok action }
    }`,
    {
      orderId,
      action,
      amount: opts?.amount ?? null,
      couponTemplateId: opts?.couponTemplateId ?? null,
      note: opts?.note ?? null,
    },
  );
  return res.campusHandleException;
}

// ===== 楼栋坐标维护（CampusConfig 权限，渠道隔离）=====

export interface CampusZone {
  id: string;
  name: string;
  fee: number;
}

export interface CampusBuilding {
  id: string;
  name: string;
  detail: string | null;
  lat: number | null;
  lng: number | null;
  zoneId: string;
}

export interface CampusBuildingPatch {
  name?: string;
  detail?: string | null;
  lat?: number | null;
  lng?: number | null;
}

const BUILDING_FIELDS = 'id name detail lat lng zoneId';

export async function campusZones(): Promise<CampusZone[]> {
  const res = await getAdminClient().request<{ campusZones: CampusZone[] }>(
    `query { campusZones { id name fee } }`,
  );
  return res.campusZones;
}

export async function campusBuildings(zoneId?: string): Promise<CampusBuilding[]> {
  const res = await getAdminClient().request<{ campusBuildings: CampusBuilding[] }>(
    `query ($zoneId: ID) { campusBuildings(zoneId: $zoneId) { ${BUILDING_FIELDS} } }`,
    { zoneId: zoneId ?? null },
  );
  return res.campusBuildings;
}

export async function campusUpdateBuilding(id: string, input: CampusBuildingPatch): Promise<CampusBuilding> {
  const res = await getAdminClient().request<{ campusUpdateBuilding: CampusBuilding }>(
    `mutation ($id: ID!, $input: CampusBuildingPatchInput!) {
      campusUpdateBuilding(id: $id, input: $input) { ${BUILDING_FIELDS} }
    }`,
    { id, input },
  );
  return res.campusUpdateBuilding;
}

export async function campusCreateBuilding(
  name: string,
  zoneId: string,
  detail?: string | null,
  lat?: number | null,
  lng?: number | null,
): Promise<CampusBuilding> {
  const res = await getAdminClient().request<{ campusCreateBuilding: CampusBuilding }>(
    `mutation ($name: String!, $zoneId: ID!, $detail: String, $lat: Float, $lng: Float) {
      campusCreateBuilding(name: $name, zoneId: $zoneId, detail: $detail, lat: $lat, lng: $lng) { ${BUILDING_FIELDS} }
    }`,
    { name, zoneId, detail: detail ?? null, lat: lat ?? null, lng: lng ?? null },
  );
  return res.campusCreateBuilding;
}

// ===== 履约参数 + 时段容量（CampusConfig 权限，渠道隔离）=====

/** 渠道履约参数（campusConfig）：派单/退款/SLA/商家确认/超时赔付等 */
export interface CampusFulfillmentConfigData {
  id: string;
  channelId: string;
  routesEnabled: string[];
  /** 骑手分成百分比 */
  riderCommissionRate: number;
  autoAssignMinutes: number;
  paused: boolean;
  autoRefundMinutes: number;
  inProgressSlaMinutes: number;
  compensationCouponTemplateId: string | null;
  merchantConfirmEnabled: boolean;
  merchantAutoOpenMinutes: number;
  freeShippingThreshold: number | null;
  timeoutCompensationEnabled: boolean;
  timeoutGraceMinutes: number;
  timeoutCompensationWindowHours: number;
  timeoutCompensationCouponTemplateId: string | null;
  /** 接单班次校验：开启后骑手仅能在后台登记的排班时段内抢单 */
  shiftCheckEnabled: boolean;
  /** 自动拉黑阈值：近 30 天顾客主动取消达到该次数自动拉黑（0=关闭） */
  blacklistAutoCancelCount: number;
  /** 骑手动态激励（P3-1）JSON 字符串，null=关闭 */
  riderIncentive: string | null;
  /** 商户是否自行配送到交接点/客户地址：false=不自送，下单后直接进自营快递池 */
  selfDeliverEnabled: boolean;
  /** 自行配送时限（分钟）：超时自动放给邻达帮/外卖平台骑手接单 */
  selfDeliverTimeoutMinutes: number;
  /** 取消补偿开关（P61）：订单取消时按骑手进度分档补偿 */
  cancelCompensationEnabled: boolean;
  /** 每位骑手每日补偿单量上限（0=不限） */
  cancelCompensationDailyCap: number;
}

export interface CampusFulfillmentConfigPatch {
  routesEnabled?: string[];
  riderCommissionRate?: number;
  autoAssignMinutes?: number;
  paused?: boolean;
  autoRefundMinutes?: number;
  inProgressSlaMinutes?: number;
  compensationCouponTemplateId?: string | null;
  merchantConfirmEnabled?: boolean;
  merchantAutoOpenMinutes?: number;
  timeoutCompensationEnabled?: boolean;
  timeoutGraceMinutes?: number;
  timeoutCompensationWindowHours?: number;
  timeoutCompensationCouponTemplateId?: string | null;
  shiftCheckEnabled?: boolean;
  blacklistAutoCancelCount?: number;
  /** 骑手动态激励（P3-1）JSON 字符串，null=关闭 */
  riderIncentive?: string | null;
  /** 商户是否自行配送（false=下单后直接上接单大厅） */
  selfDeliverEnabled?: boolean;
  /** 自行配送时限（1-240 分钟） */
  selfDeliverTimeoutMinutes?: number;
  /** 取消补偿开关（P61） */
  cancelCompensationEnabled?: boolean;
  /** 每位骑手每日补偿上限（0-50，0=不限） */
  cancelCompensationDailyCap?: number;
}

const CONFIG_FIELDS =
  'id channelId routesEnabled riderCommissionRate autoAssignMinutes paused autoRefundMinutes inProgressSlaMinutes compensationCouponTemplateId merchantConfirmEnabled merchantAutoOpenMinutes freeShippingThreshold timeoutCompensationEnabled timeoutGraceMinutes timeoutCompensationWindowHours timeoutCompensationCouponTemplateId cancelCompensationEnabled cancelCompensationDailyCap shiftCheckEnabled blacklistAutoCancelCount riderIncentive selfDeliverEnabled selfDeliverTimeoutMinutes';

export async function campusConfig(): Promise<CampusFulfillmentConfigData> {
  const res = await getAdminClient().request<{ campusConfig: CampusFulfillmentConfigData }>(
    `query { campusConfig { ${CONFIG_FIELDS} } }`,
  );
  return res.campusConfig;
}

export async function campusUpdateConfig(
  input: CampusFulfillmentConfigPatch,
): Promise<CampusFulfillmentConfigData> {
  const res = await getAdminClient().request<{ campusUpdateConfig: CampusFulfillmentConfigData }>(
    `mutation ($input: CampusFulfillmentConfigInput!) {
      campusUpdateConfig(input: $input) { ${CONFIG_FIELDS} }
    }`,
    { input },
  );
  return res.campusUpdateConfig;
}

export interface CampusDeliverySlot {
  id: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  zoneId: string | null;
  capacity: number;
  lockedCount: number;
  active: boolean;
}

const SLOT_FIELDS = 'id slotDate startTime endTime zoneId capacity lockedCount active';

export async function campusSlots(): Promise<CampusDeliverySlot[]> {
  const res = await getAdminClient().request<{ campusSlots: CampusDeliverySlot[] }>(
    `query { campusSlots { ${SLOT_FIELDS} } }`,
  );
  return res.campusSlots;
}

export async function campusCreateSlot(input: {
  slotDate: string;
  startTime: string;
  endTime: string;
  zoneId?: string | null;
  capacity?: number | null;
}): Promise<CampusDeliverySlot> {
  const res = await getAdminClient().request<{ campusCreateSlot: CampusDeliverySlot }>(
    `mutation ($input: DeliverySlotInput!) { campusCreateSlot(input: $input) { ${SLOT_FIELDS} } }`,
    { input: { ...input, zoneId: input.zoneId ?? null, capacity: input.capacity ?? null } },
  );
  return res.campusCreateSlot;
}

export async function campusUpdateSlot(
  id: string,
  input: { startTime?: string; endTime?: string; capacity?: number; active?: boolean },
): Promise<CampusDeliverySlot> {
  const res = await getAdminClient().request<{ campusUpdateSlot: CampusDeliverySlot }>(
    `mutation ($id: ID!, $input: DeliverySlotUpdateInput!) {
      campusUpdateSlot(id: $id, input: $input) { ${SLOT_FIELDS} }
    }`,
    { id, input },
  );
  return res.campusUpdateSlot;
}

/** 新增配送分区（此前只能手工 GraphQL/SQL 建，后台缺入口） */
export async function campusCreateZone(name: string, fee: number): Promise<CampusZone> {
  const res = await getAdminClient().request<{ campusCreateZone: CampusZone }>(
    `mutation ($name: String!, $fee: Int!) {
      campusCreateZone(name: $name, fee: $fee) { id name fee }
    }`,
    { name, fee },
  );
  return res.campusCreateZone;
}

/** 分区改名/改运费（名称被历史订单快照引用，仅影响后续下单） */
export async function campusUpdateZone(
  id: string,
  patch: { name?: string; fee?: number },
): Promise<CampusZone> {
  const res = await getAdminClient().request<{ campusUpdateZone: CampusZone }>(
    `mutation ($id: ID!, $name: String, $fee: Int) {
      campusUpdateZone(id: $id, name: $name, fee: $fee) { id name fee }
    }`,
    { id, name: patch.name ?? null, fee: patch.fee ?? null },
  );
  return res.campusUpdateZone;
}

/** 删除宿舍楼：有订单引用时后端拒绝 */
export async function campusDeleteBuilding(id: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusDeleteBuilding: boolean }>(
    `mutation ($id: ID!) { campusDeleteBuilding(id: $id) }`,
    { id },
  );
  return res.campusDeleteBuilding;
}

// ===== 运营中心外部快递推送（CampusViewDispatch 权限）=====

export async function campusAdminDispatchExternal(
  orderId: string,
  provider: 'dada' | 'meituan',
): Promise<{ ok: boolean; provider: string | null; thirdPartyNo: string | null; already: boolean | null }> {
  const res = await getAdminClient().request<{ campusAdminDispatchExternal: any }>(
    `mutation ($orderId: ID!, $provider: String!) {
      campusAdminDispatchExternal(orderId: $orderId, provider: $provider) { ok provider thirdPartyNo already }
    }`,
    { orderId, provider },
  );
  return res.campusAdminDispatchExternal;
}

export async function campusAdminCancelExternal(orderId: string, reason?: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusAdminCancelExternal: { ok: boolean } }>(
    `mutation ($orderId: ID!, $reason: String) {
      campusAdminCancelExternal(orderId: $orderId, reason: $reason) { ok }
    }`,
    { orderId, reason: reason ?? null },
  );
  return res.campusAdminCancelExternal.ok;
}

// ===== 改址台账（CampusConfig 权限，渠道隔离）=====

export interface CampusAddressChangeRow {
  id: string;
  orderId: string;
  orderCode: string;
  customerId: string | null;
  fromZone: string;
  fromBuilding: string;
  fromDetail: string | null;
  toZone: string;
  toBuilding: string;
  toDetail: string | null;
  /** 分 */
  oldFee: number;
  /** 分 */
  newFee: number;
  /** 分：正=待收，负=待退 */
  diff: number;
  /** pending | settled */
  status: string;
  settledAt: string | null;
  /** refund | collect | waive */
  settleAction: string | null;
  /** customer=顾客自助 | admin=运营代改 */
  source: string | null;
  /** 代改原因（运营代改必填） */
  reason: string | null;
  /** 发起人 userId */
  changedBy: string | null;
  /** 结清凭证：补收的收款方式/流水号，退款/免收的说明 */
  settleNote: string | null;
  /** 实际退款单 id（action=refund 且差额>0 时写入） */
  refundId: string | null;
  createdAt: string;
}

export interface CampusAddressChangeStats {
  total: number;
  pendingCount: number;
  /** 待收差额合计（分，正数） */
  pendingCollect: number;
  /** 待退差额合计（分，正数） */
  pendingRefund: number;
}

const ADDRESS_CHANGE_FIELDS =
  'id orderId orderCode customerId fromZone fromBuilding fromDetail toZone toBuilding toDetail oldFee newFee diff status settledAt settleAction settleNote refundId source reason changedBy createdAt';

export async function campusAddressChanges(
  status?: string | null,
  skip?: number,
  take?: number,
  orderId?: string | null,
): Promise<CampusAddressChangeRow[]> {
  const res = await getAdminClient().request<{ campusAddressChanges: CampusAddressChangeRow[] }>(
    `query ($status: String, $skip: Int, $take: Int, $orderId: ID) {
      campusAddressChanges(status: $status, skip: $skip, take: $take, orderId: $orderId) { ${ADDRESS_CHANGE_FIELDS} }
    }`,
    { status: status ?? null, skip: skip ?? null, take: take ?? null, orderId: orderId ?? null },
  );
  return res.campusAddressChanges;
}

export async function campusAddressChangeStats(): Promise<CampusAddressChangeStats> {
  const res = await getAdminClient().request<{ campusAddressChangeStats: CampusAddressChangeStats }>(
    `query { campusAddressChangeStats { total pendingCount pendingCollect pendingRefund } }`,
  );
  return res.campusAddressChangeStats;
}

/** action: refund（已退款，差额为负时走真实退款）| collect（已补收，需填凭证）| waive（免收）| pending（撤销结清） */
export async function campusSettleAddressChange(
  id: string,
  action: string,
  note?: string | null,
): Promise<CampusAddressChangeRow> {
  const res = await getAdminClient().request<{ campusSettleAddressChange: CampusAddressChangeRow }>(
    `mutation ($id: ID!, $action: String!, $note: String) {
      campusSettleAddressChange(id: $id, action: $action, note: $note) { ${ADDRESS_CHANGE_FIELDS} }
    }`,
    { id, action, note: note ?? null },
  );
  return res.campusSettleAddressChange;
}

// ===== 运营代客改址 + 改址试算（CampusConfig 权限）=====

export interface CampusAddressChangeQuote {
  /** 分：订单当前运费 */
  oldFee: number;
  /** 分：改址后运费 */
  newFee: number;
  /** 分：正=需补收，负=需退款 */
  diff: number;
  zoneId: string;
  zoneName: string;
  buildings: Array<{ id: string; name: string }>;
}

/** 改址差额试算（不落台账、不改订单） */
export async function campusAdminQuoteAddressChange(
  orderId: string,
  zoneId: string,
): Promise<CampusAddressChangeQuote> {
  const res = await getAdminClient().request<{ campusAdminQuoteAddressChange: CampusAddressChangeQuote }>(
    `query ($orderId: ID!, $zoneId: ID!) {
      campusAdminQuoteAddressChange(orderId: $orderId, zoneId: $zoneId) {
        oldFee newFee diff zoneId zoneName buildings { id name }
      }
    }`,
    { orderId, zoneId },
  );
  return res.campusAdminQuoteAddressChange;
}

export interface CampusAddressChangeResult {
  diff: number;
  oldFee: number;
  newFee: number;
  fromZone: string;
  toZone: string;
  recordId: string;
}

/** 运营代客改址：取货后也可代改，必须填写原因 */
export async function campusAdminChangeDeliveryAddress(
  orderId: string,
  zoneId: string,
  buildingId: string,
  detail: string | null,
  reason: string,
): Promise<CampusAddressChangeResult> {
  const res = await getAdminClient().request<{ campusAdminChangeDeliveryAddress: CampusAddressChangeResult }>(
    `mutation ($orderId: ID!, $zoneId: ID!, $buildingId: ID!, $detail: String, $reason: String!) {
      campusAdminChangeDeliveryAddress(orderId: $orderId, zoneId: $zoneId, buildingId: $buildingId, detail: $detail, reason: $reason) {
        diff oldFee newFee fromZone toZone recordId
      }
    }`,
    { orderId, zoneId, buildingId, detail: detail || null, reason },
  );
  return res.campusAdminChangeDeliveryAddress;
}

// ===== 动态计价试算预览（CampusConfig 权限）=====

export interface CampusPricingBreakdownItem {
  key: string; // peak | supply | multiplier
  label: string;
  /** 分 */
  fee: number;
}

export interface CampusDynamicPricingZoneQuote {
  zoneId: string;
  zoneName: string;
  /** 分 */
  baseFee: number;
  /** 分 */
  price: number;
  /** 分 */
  addFee: number;
  breakdown: CampusPricingBreakdownItem[];
}

/** R5 跑腿起步价 / R2 第三方到校基价 的动态报价口径 */
export interface CampusDynamicPricingBaseQuote {
  /** errand | third-party */
  key: string;
  /** 是否显式配置了基价（跑腿未配置按默认 2 元；第三方未配置为 false） */
  configured: boolean;
  /** 分 */
  baseFee: number;
  /** 分 */
  price: number;
  /** 分 */
  addFee: number;
  breakdown: CampusPricingBreakdownItem[];
}

export interface CampusDynamicPricingPreview {
  at: string;
  enabled: boolean;
  /** 大厅待抢单量 */
  backlog: number;
  onlineRiders: number;
  manualMultiplier: number;
  /** 分 */
  maxAddFee: number;
  supply: { backlogThreshold: number; riderThreshold: number | null; addFee: number } | null;
  peakWindows: Array<{ label: string | null; start: string; end: string; addFee: number }>;
  /** R5 跑腿起步价口径（未配置按默认 2 元） */
  errand: CampusDynamicPricingBaseQuote;
  /** R2 第三方到校基价口径（null = 不接管，沿用店铺普通快递运费） */
  thirdParty: CampusDynamicPricingBaseQuote | null;
  zones: CampusDynamicPricingZoneQuote[];
}

export async function campusDynamicPricingPreview(): Promise<CampusDynamicPricingPreview> {
  const res = await getAdminClient().request<{ campusDynamicPricingPreview: CampusDynamicPricingPreview }>(
    `query { campusDynamicPricingPreview {
      at enabled backlog onlineRiders manualMultiplier maxAddFee
      supply { backlogThreshold riderThreshold addFee }
      peakWindows { label start end addFee }
      errand { key configured baseFee price addFee breakdown { key label fee } }
      thirdParty { key configured baseFee price addFee breakdown { key label fee } }
      zones { zoneId zoneName baseFee price addFee breakdown { key label fee } }
    } }`,
  );
  return res.campusDynamicPricingPreview;
}

// ===== 在线客服 IM（CampusDispatch 权限，渠道隔离）=====

export interface CampusChatConversationRow {
  id: string;
  customerId: string;
  customerName: string | null;
  customerPhone: string | null;
  orderCode: string | null;
  subject: string | null;
  /** open | closed */
  status: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  /** customer | admin */
  lastSenderType: string | null;
  unreadForCustomer: number;
  unreadForAdmin: number;
  closedAt: string | null;
  createdAt: string;
}

export interface CampusChatMessageRow {
  id: string;
  conversationId: string;
  /** customer | admin */
  senderType: string;
  senderId: string | null;
  content: string | null;
  images: string[] | null;
  readAt: string | null;
  createdAt: string;
}

const CHAT_CONV_FIELDS =
  'id customerId customerName customerPhone orderCode subject status lastMessage lastMessageAt lastSenderType unreadForCustomer unreadForAdmin closedAt createdAt';
const CHAT_MSG_FIELDS = 'id conversationId senderType senderId content images readAt createdAt';

/** 会话列表：status=open|closed，unreadOnly=仅待回复（unreadForAdmin>0） */
export async function campusChatConversations(opts?: {
  status?: string | null;
  unreadOnly?: boolean;
  skip?: number;
  take?: number;
}): Promise<{ items: CampusChatConversationRow[]; total: number }> {
  const res = await getAdminClient().request<{
    campusChatConversations: { items: CampusChatConversationRow[]; total: number };
  }>(
    `query ($status: String, $unreadOnly: Boolean, $skip: Int, $take: Int) {
      campusChatConversations(status: $status, unreadOnly: $unreadOnly, skip: $skip, take: $take) {
        total items { ${CHAT_CONV_FIELDS} }
      }
    }`,
    {
      status: opts?.status ?? null,
      unreadOnly: opts?.unreadOnly ?? null,
      skip: opts?.skip ?? null,
      take: opts?.take ?? null,
    },
  );
  return res.campusChatConversations;
}

/** 待回复角标 */
export async function campusChatUnread(): Promise<{ conversationCount: number; messageCount: number }> {
  const res = await getAdminClient().request<{
    campusChatUnread: { conversationCount: number; messageCount: number };
  }>(`query { campusChatUnread { conversationCount messageCount } }`);
  return res.campusChatUnread;
}

/** 会话消息：afterId 增量拉取（轮询用） */
export async function campusAdminChatMessages(
  conversationId: string,
  afterId?: string | null,
  take?: number,
): Promise<CampusChatMessageRow[]> {
  const res = await getAdminClient().request<{ campusAdminChatMessages: CampusChatMessageRow[] }>(
    `query ($conversationId: ID!, $afterId: ID, $take: Int) {
      campusAdminChatMessages(conversationId: $conversationId, afterId: $afterId, take: $take) { ${CHAT_MSG_FIELDS} }
    }`,
    { conversationId, afterId: afterId ?? null, take: take ?? null },
  );
  return res.campusAdminChatMessages;
}

/** 后台回复（同时把该会话运营侧待回复计数清零、会话恢复 open） */
export async function campusReplyChat(
  conversationId: string,
  content: string,
): Promise<CampusChatMessageRow> {
  const res = await getAdminClient().request<{ campusReplyChat: CampusChatMessageRow }>(
    `mutation ($conversationId: ID!, $content: String) {
      campusReplyChat(conversationId: $conversationId, content: $content) { ${CHAT_MSG_FIELDS} }
    }`,
    { conversationId, content },
  );
  return res.campusReplyChat;
}

/** 结束会话（顾客端将显示已结束，可重新发起） */
export async function campusCloseChatConversation(
  conversationId: string,
): Promise<CampusChatConversationRow> {
  const res = await getAdminClient().request<{ campusCloseChatConversation: CampusChatConversationRow }>(
    `mutation ($conversationId: ID!) {
      campusCloseChatConversation(conversationId: $conversationId) { ${CHAT_CONV_FIELDS} }
    }`,
    { conversationId },
  );
  return res.campusCloseChatConversation;
}

// ── 站内信（商家/平台侧消息中心，§128）──────────────────────
// 后端：notification-plugin admin-api（adminInbox / adminInboxUnreadCount / markAdminInboxRead，
// 权限 Authenticated）。服务端按「当前渠道 + 当前登录管理员」过滤，见 notification.service.listAdminInbox。
export interface AdminInboxRow {
  id: string;
  scene: string;
  title: string;
  content: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

const ADMIN_INBOX_FIELDS = 'id scene title content link isRead createdAt';

/** 当前登录管理员的站内信（最近 50 条，id 倒序） */
export async function adminInbox(): Promise<{ items: AdminInboxRow[]; totalItems: number }> {
  const res = await getAdminClient().request<{
    adminInbox: { items: AdminInboxRow[]; totalItems: number };
  }>(`query { adminInbox { totalItems items { ${ADMIN_INBOX_FIELDS} } } }`);
  return res.adminInbox;
}

/** 未读数（当前渠道） */
export async function adminInboxUnreadCount(): Promise<number> {
  const res = await getAdminClient().request<{ adminInboxUnreadCount: number }>(
    `query { adminInboxUnreadCount }`,
  );
  return res.adminInboxUnreadCount;
}

/** 置已读（仅限本人的消息） */
export async function markAdminInboxRead(id: string): Promise<AdminInboxRow> {
  const res = await getAdminClient().request<{ markAdminInboxRead: AdminInboxRow }>(
    `mutation ($id: ID!) { markAdminInboxRead(id: $id) { ${ADMIN_INBOX_FIELDS} } }`,
    { id },
  );
  return res.markAdminInboxRead;
}

// ── P2-3 广告位与商家自助投放计费 ─────────────────────────────
// 商家侧：报价 / 本渠道投放单 / 下单 / 模拟支付 / 取消
// 平台侧：按渠道查投放单 / 审核
export interface CampusAdSlot {
  code: string;
  name: string;
  unitPriceFen: number;
}

export interface CampusAdCampaignRow {
  id: string;
  channelId: string;
  slot: string;
  title: string;
  imageUrl: string | null;
  linkUrl: string | null;
  startDate: string;
  endDate: string;
  days: number;
  unitPriceFen: number;
  totalFen: number;
  status: string;
  live: boolean;
  payRef: string | null;
  paidAt: string | null;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string | null;
}

const AD_FIELDS =
  'id channelId slot title imageUrl linkUrl startDate endDate days unitPriceFen totalFen status live payRef paidAt reviewNote reviewedBy reviewedAt createdAt';

/** 广告位报价（分/天） */
export async function campusAdSlots(): Promise<CampusAdSlot[]> {
  const res = await getAdminClient().request<{ campusAdSlots: CampusAdSlot[] }>(
    `query { campusAdSlots { code name unitPriceFen } }`,
  );
  return res.campusAdSlots;
}

/** 商家侧：本渠道投放单 */
export async function campusMerchantAds(): Promise<CampusAdCampaignRow[]> {
  const res = await getAdminClient().request<{ campusMerchantAds: CampusAdCampaignRow[] }>(
    `query { campusMerchantAds { ${AD_FIELDS} } }`,
  );
  return res.campusMerchantAds;
}

/** 商家下单（按天计费，下单即固化单价与总价） */
export async function campusMerchantCreateAd(input: {
  slot: string;
  title: string;
  startDate: string;
  endDate: string;
  imageUrl?: string | null;
  linkUrl?: string | null;
}): Promise<CampusAdCampaignRow> {
  const res = await getAdminClient().request<{ campusMerchantCreateAd: CampusAdCampaignRow }>(
    `mutation ($slot: String!, $title: String!, $startDate: String!, $endDate: String!, $imageUrl: String, $linkUrl: String) {
      campusMerchantCreateAd(slot: $slot, title: $title, startDate: $startDate, endDate: $endDate, imageUrl: $imageUrl, linkUrl: $linkUrl) { ${AD_FIELDS} }
    }`,
    {
      slot: input.slot,
      title: input.title,
      startDate: input.startDate,
      endDate: input.endDate,
      imageUrl: input.imageUrl ?? null,
      linkUrl: input.linkUrl ?? null,
    },
  );
  return res.campusMerchantCreateAd;
}

/** 商家支付广告费（模拟支付，转待审核；重复调用幂等） */
export async function campusMerchantPayAd(id: string): Promise<CampusAdCampaignRow> {
  const res = await getAdminClient().request<{ campusMerchantPayAd: CampusAdCampaignRow }>(
    `mutation ($id: ID!) { campusMerchantPayAd(id: $id) { ${AD_FIELDS} } }`,
    { id },
  );
  return res.campusMerchantPayAd;
}

/** 商家取消投放（仅未支付/待审核） */
export async function campusMerchantCancelAd(id: string): Promise<CampusAdCampaignRow> {
  const res = await getAdminClient().request<{ campusMerchantCancelAd: CampusAdCampaignRow }>(
    `mutation ($id: ID!) { campusMerchantCancelAd(id: $id) { ${AD_FIELDS} } }`,
    { id },
  );
  return res.campusMerchantCancelAd;
}

/** 广告投放单分页（§122） */
export interface CampusAdCampaignPage {
  total: number;
  items: CampusAdCampaignRow[];
}

/** 后端分页能力缓存：unknown=未探测，server=新分页结构，legacy=旧数组结构 */
let adCampaignsMode: 'unknown' | 'server' | 'legacy' = 'unknown';

/** 旧后端会因未知参数/字段报 schema 校验错误；仅此情况才降级，网络/权限错误照常抛出 */
function isLegacySchemaError(err: any): boolean {
  const messages: string[] = (err?.response?.errors || []).map((e: any) => String(e?.message || ''));
  const text = messages.length ? messages.join(' ') : String(err?.message || '');
  return /Unknown argument/i.test(text) || /Cannot query field/i.test(text) || /is not defined by type/i.test(text);
}

/** 兼容两种返回：旧数组 / 新 { total, items }；total 缺失时退回当前页条数或数组长度 */
function normalizeAdCampaignPage(
  data: CampusAdCampaignPage | CampusAdCampaignRow[] | null | undefined,
  skip: number,
  take: number,
): CampusAdCampaignPage {
  if (Array.isArray(data)) {
    return { total: data.length, items: data.slice(skip, skip + take) };
  }
  const items = Array.isArray(data?.items) ? data.items : [];
  const total = typeof data?.total === 'number' && Number.isFinite(data.total) ? data.total : items.length;
  return { total, items };
}

/** 平台侧：按渠道/状态查投放单；新版后端走服务端分页，旧版后端自动降级为前端切片 */
export async function campusAdCampaigns(
  status?: string | null,
  channelId?: string | null,
  skip = 0,
  take = 20,
): Promise<CampusAdCampaignPage> {
  const variables = { status: status ?? null, channelId: channelId ?? null, skip, take };
  if (adCampaignsMode !== 'legacy') {
    try {
      const res = await getAdminClient().request<{
        campusAdCampaigns: CampusAdCampaignPage | CampusAdCampaignRow[];
      }>(
        `query ($status: String, $channelId: ID, $skip: Int, $take: Int) {
          campusAdCampaigns(status: $status, channelId: $channelId, skip: $skip, take: $take) {
            total
            items { ${AD_FIELDS} }
          }
        }`,
        variables,
      );
      const page = normalizeAdCampaignPage(res.campusAdCampaigns, skip, take);
      // 仅对象结构确认服务端分页；返回数组说明仍是旧结构
      adCampaignsMode = Array.isArray(res.campusAdCampaigns) ? 'legacy' : 'server';
      return page;
    } catch (err) {
      if (!isLegacySchemaError(err)) throw err;
      adCampaignsMode = 'legacy';
    }
  }

  const res = await getAdminClient().request<{ campusAdCampaigns: CampusAdCampaignRow[] }>(
    `query ($status: String, $channelId: ID) {
      campusAdCampaigns(status: $status, channelId: $channelId) { ${AD_FIELDS} }
    }`,
    { status: status ?? null, channelId: channelId ?? null },
  );
  return normalizeAdCampaignPage(res.campusAdCampaigns, skip, take);
}

/** 平台审核：通过转投放中，驳回须填原因 */
export async function campusReviewAd(
  id: string,
  approve: boolean,
  note?: string | null,
): Promise<CampusAdCampaignRow> {
  const res = await getAdminClient().request<{ campusReviewAd: CampusAdCampaignRow }>(
    `mutation ($id: ID!, $approve: Boolean!, $note: String) {
      campusReviewAd(id: $id, approve: $approve, note: $note) { ${AD_FIELDS} }
    }`,
    { id, approve, note: note ?? null },
  );
  return res.campusReviewAd;
}

// ── P2-4 智能取餐柜 / 无人配送接口占位 ───────────────────────
// 取餐柜：本渠道站点 CRUD（平台写、商家读）
// 无人配送：通道配置（服务商 / 接口地址 / 密钥）+ 调用占位
export interface CampusLockerStationRow {
  id: string;
  channelId: string;
  name: string;
  location: string;
  provider: string;
  providerName: string;
  totalCells: number;
  availableCells: number;
  openHours: string | null;
  pickupGuide: string | null;
  enabled: boolean;
  sort: number;
  createdBy: string | null;
  createdAt: string | null;
}

export interface CampusLockerStationInput {
  name?: string;
  location?: string;
  provider?: string;
  totalCells?: number;
  availableCells?: number;
  openHours?: string | null;
  pickupGuide?: string | null;
  enabled?: boolean;
  sort?: number;
}

export interface CampusUnmannedProviderOption {
  code: string;
  name: string;
  needsEndpoint: boolean;
  needsKey: boolean;
  /** 服务端是否已实现下发（mock=模拟实现，真实厂商暂未接入） */
  integrated: boolean;
}

export interface CampusUnmannedChannel {
  enabled: boolean;
  provider: string;
  providerName: string;
  providers: CampusUnmannedProviderOption[];
  endpoint: string | null;
  keyConfigured: boolean;
  needsEndpoint: boolean;
  needsKey: boolean;
  /** 当前所选服务商是否已实现下发（false=调用返回 unsupported） */
  integrated: boolean;
}

export interface CampusUnmannedDeliveryResult {
  ok: boolean;
  provider: string;
  providerName: string;
  /** disabled / unconfigured / unsupported / rejected / accepted（accepted 仅 mock 模拟通道） */
  status: string;
  requestNo: string | null;
  message: string;
}

const LOCKER_FIELDS =
  'id channelId name location provider providerName totalCells availableCells openHours pickupGuide enabled sort createdBy createdAt';

const UNMANNED_CHANNEL_FIELDS =
  'enabled provider providerName providers { code name needsEndpoint needsKey } endpoint keyConfigured needsEndpoint needsKey';

/** 取餐柜站点（含停用） */
export async function campusLockerStations(): Promise<CampusLockerStationRow[]> {
  const res = await getAdminClient().request<{ campusLockerStations: CampusLockerStationRow[] }>(
    `query { campusLockerStations { ${LOCKER_FIELDS} } }`,
  );
  return res.campusLockerStations;
}

/** 新增取餐柜站点 */
export async function campusCreateLockerStation(
  input: CampusLockerStationInput,
): Promise<CampusLockerStationRow> {
  const res = await getAdminClient().request<{ campusCreateLockerStation: CampusLockerStationRow }>(
    `mutation ($input: CampusLockerStationInput!) {
      campusCreateLockerStation(input: $input) { ${LOCKER_FIELDS} }
    }`,
    { input },
  );
  return res.campusCreateLockerStation;
}

/** 编辑取餐柜站点（只改传入字段） */
export async function campusUpdateLockerStation(
  id: string,
  input: CampusLockerStationInput,
): Promise<CampusLockerStationRow> {
  const res = await getAdminClient().request<{ campusUpdateLockerStation: CampusLockerStationRow }>(
    `mutation ($id: ID!, $input: CampusLockerStationInput!) {
      campusUpdateLockerStation(id: $id, input: $input) { ${LOCKER_FIELDS} }
    }`,
    { id, input },
  );
  return res.campusUpdateLockerStation;
}

/** 删除取餐柜站点 */
export async function campusDeleteLockerStation(id: string): Promise<boolean> {
  const res = await getAdminClient().request<{ campusDeleteLockerStation: boolean }>(
    `mutation ($id: ID!) { campusDeleteLockerStation(id: $id) }`,
    { id },
  );
  return res.campusDeleteLockerStation;
}

/** 无人配送通道配置 */
export async function campusUnmannedChannel(): Promise<CampusUnmannedChannel> {
  const res = await getAdminClient().request<{ campusUnmannedChannel: CampusUnmannedChannel }>(
    `query { campusUnmannedChannel { ${UNMANNED_CHANNEL_FIELDS} } }`,
  );
  return res.campusUnmannedChannel;
}

/** 保存无人配送通道配置（endpoint / key 传空串 = 清空） */
export async function campusUpdateUnmannedChannel(input: {
  enabled?: boolean;
  provider?: string;
  endpoint?: string | null;
  key?: string | null;
}): Promise<CampusUnmannedChannel> {
  const res = await getAdminClient().request<{ campusUpdateUnmannedChannel: CampusUnmannedChannel }>(
    `mutation ($input: CampusUnmannedChannelInput!) {
      campusUpdateUnmannedChannel(input: $input) { ${UNMANNED_CHANNEL_FIELDS} }
    }`,
    { input },
  );
  return res.campusUpdateUnmannedChannel;
}
