<template>
  <view class="page" v-if="order">
    <view class="hero">
      <text class="code">{{ order.code }}</text>
      <text class="st" :style="{ color: stateLabel(ORDER_STATES, order.state).color }">{{ stateLabel(ORDER_STATES, order.state).label }}</text>
      <view class="ops">
        <button v-if="canShip" class="op main" @tap="goShip">{{ $t('orderAdmin.orderDetail.goShip') }}</button>
        <button v-if="canCancel" class="op" @tap="onCancel">{{ $t('orderAdmin.orderDetail.cancel') }}</button>
        <button v-if="canRedeem" class="op main" @tap="goRedeem">{{ $t('orderAdmin.orderDetail.goRedeem') }}</button>
        <button class="op" @tap="noteVisible = true">{{ $t('orderAdmin.orderDetail.note') }}</button>
        <button v-if="canAdjustPrice" class="op" @tap="openAdjust">{{ $t('orderAdmin.orderDetail.adjust') }}</button>
      </view>
    </view>

    <text class="tz-tip">{{ BEIJING_TZ_LABEL }}</text>

    <!-- 收货 / 自提信息 -->
    <view class="card" v-if="isPickup">
      <text class="sec-title">{{ $t('orderAdmin.orderDetail.pickupInfo') }}</text>
      <text class="line">{{ isPickupClaimed ? $t('orderAdmin.orderDetail.claimed') : $t('orderAdmin.orderDetail.notClaimed') }}</text>
      <text class="line" v-if="order.customer">
        {{ $t('orderAdmin.orderDetail.pickupPerson') }}：{{ order.customer.firstName }} {{ order.customer.lastName }} {{ order.customer.phoneNumber || '' }}
      </text>
    </view>
    <view class="card" v-else-if="order.shippingAddress">
      <text class="sec-title">{{ $t('orderAdmin.orderDetail.shipInfo') }}</text>
      <text class="line">{{ order.shippingAddress.province }} {{ order.shippingAddress.city }} {{ order.shippingAddress.streetLine1 }}</text>
      <text class="line">{{ order.shippingAddress.fullName }} {{ order.shippingAddress.phoneNumber }}</text>
    </view>

    <!-- 配送地址（校内配送，运营可代顾客改址） -->
    <view class="card" v-if="deliveryAddressText">
      <text class="sec-title">{{ $t('orderAdmin.orderDetail.addr.sectionTitle') }}</text>
      <text class="line">{{ deliveryAddressText }}</text>
      <text class="line muted" v-if="addrLockedHint">{{ $t('orderAdmin.orderDetail.addr.pickedHint') }}</text>
      <button v-if="canChangeAddr" class="addr-btn" @tap="openAddrChange">{{ $t('orderAdmin.orderDetail.addr.changeBtn') }}</button>

      <!-- 改址记录：含运营代改与顾客自助（差额是否已结清） -->
      <template v-if="addrHistory.length">
        <text class="line muted hist-title">{{ $t('orderAdmin.orderDetail.addr.historyTitle') }}</text>
        <view v-for="h in addrHistory" :key="h.id" class="hist">
          <text class="hist-line">{{ addrHistText(h) }}</text>
          <view class="hist-meta">
            <text>{{ histDiffText(h) }}</text>
            <text class="hist-state" :class="{ done: h.status === 'settled' }">
              {{ h.status === 'settled' ? $t('orderAdmin.orderDetail.addr.histSettled') : $t('orderAdmin.orderDetail.addr.histPending') }}
            </text>
            <text class="hist-time">{{ fmtTime(h.createdAt) }}</text>
          </view>
        </view>
      </template>
    </view>

    <!-- 校园配送信息（路线 / 骑手 / 外部快递 / 交接码） -->
    <view class="card" v-if="hasDeliveryInfo">
      <text class="sec-title">{{ $t('orderAdmin.orderDetail.deliverySection') }}</text>
      <view class="cell" v-if="cf.fulfillmentRoute">
        <text>{{ $t('orderAdmin.orderDetail.route') }}</text>
        <text class="val">{{ routeLabel(cf.fulfillmentRoute) }}</text>
      </view>
      <view class="cell" v-if="cf.deliveryStatus">
        <text>{{ $t('orderAdmin.orderDetail.deliveryState') }}</text>
        <text class="val">{{ deliveryStatusLabel(cf.deliveryStatus) }}</text>
      </view>
      <view class="cell" v-if="cf.deliverySlotText">
        <text>{{ $t('orderAdmin.orderDetail.slot') }}</text>
        <text class="val">{{ cf.deliverySlotText }}</text>
      </view>
      <view class="cell" v-if="cf.deliveryStaffId">
        <text>{{ $t('orderAdmin.orderDetail.rider') }}</text>
        <text class="val">#{{ cf.deliveryStaffId }}</text>
      </view>
      <view class="cell" v-if="cf.handoverCode">
        <text>{{ $t('orderAdmin.orderDetail.handoverCode') }}</text>
        <text class="val">{{ cf.handoverCode }}</text>
      </view>
      <view class="cell" v-if="cf.thirdPartyNo">
        <text>{{ $t('orderAdmin.orderDetail.thirdParty') }}</text>
        <text class="val">{{ thirdPartyText }}</text>
      </view>
      <text class="line muted" v-if="cf.thirdPartyCourierName || cf.thirdPartyCourierPhone">
        {{ $t('orderAdmin.orderDetail.courier') }}：{{ [cf.thirdPartyCourierName, cf.thirdPartyCourierPhone].filter(Boolean).join(' · ') }}
      </text>
    </view>

    <!-- 金额明细 -->
    <view class="card">
      <text class="sec-title">{{ $t('orderAdmin.orderDetail.amountSection') }}</text>
      <view class="cell"><text>{{ $t('orderAdmin.orderDetail.subTotal') }}</text><text class="val">¥ {{ money(order.subTotalWithTax) }}</text></view>
      <view class="cell"><text>{{ $t('orderAdmin.orderDetail.shipping') }}</text><text class="val">¥ {{ money(order.shippingWithTax) }}</text></view>
      <view class="cell total"><text>{{ $t('orderAdmin.orderDetail.paid') }}</text><text class="val danger">¥ {{ money(order.totalWithTax) }}</text></view>
    </view>

    <!-- 商品明细 -->
    <view class="card" v-if="order.lines && order.lines.length">
      <text class="sec-title">{{ $t('orderAdmin.orderDetail.itemsSection') }}</text>
      <view class="item" v-for="l in order.lines" :key="l.id">
        <view class="left">
          <text class="name">{{ l.productVariant?.name }}</text>
          <text class="sku">{{ l.productVariant?.sku }} × {{ l.quantity }}</text>
        </view>
        <text class="price">¥ {{ money(l.linePriceWithTax) }}</text>
      </view>
    </view>

    <!-- 支付 -->
    <view class="card">
      <text class="sec-title">{{ $t('orderAdmin.orderDetail.paymentSection') }}</text>
      <template v-if="order.payments && order.payments.length">
        <view class="cell" v-for="p in order.payments" :key="p.id">
          <text>{{ p.method }} · {{ p.state }}</text>
          <text class="val">¥ {{ money(p.amount) }}</text>
        </view>
      </template>
      <text class="line muted" v-else>{{ $t('orderAdmin.orderDetail.notPaid') }}</text>
    </view>

    <!-- 物流 -->
    <view class="card">
      <text class="sec-title">{{ $t('orderAdmin.orderDetail.fulfillmentSection') }}</text>
      <template v-if="order.fulfillments && order.fulfillments.length">
        <view class="cell" v-for="f in order.fulfillments" :key="f.id">
          <text>{{ f.method }} · {{ f.state }}</text>
          <text class="val">{{ f.trackingCode || '—' }}</text>
        </view>
      </template>
      <text class="line muted" v-else>
        {{ (order.shippingLines && order.shippingLines[0] && order.shippingLines[0].shippingMethod && order.shippingLines[0].shippingMethod.name) || $t('orderAdmin.orderDetail.noShipping') }}
      </text>
    </view>

    <!-- 备注弹层 -->
    <view v-if="noteVisible" class="mask" @tap.self="noteVisible = false">
      <view class="sheet">
        <view class="st">{{ $t('orderAdmin.orderDetail.noteTitle') }}</view>
        <textarea v-model="noteText" class="ta" :placeholder="$t('orderAdmin.orderDetail.notePlaceholder')" />
        <view class="btns">
          <button class="bn" @tap="noteVisible = false">{{ $t('orderAdmin.orderDetail.cancelBtn') }}</button>
          <button class="bn main" @tap="onSubmitNote">{{ $t('orderAdmin.orderDetail.saveBtn') }}</button>
        </view>
      </view>
    </view>

    <!-- 改价弹层 -->
    <view v-if="adjustVisible" class="mask" @tap.self="adjustVisible = false">
      <view class="sheet">
        <view class="st">{{ $t('orderAdmin.orderDetail.adjustTitle') }} <text class="cur">{{ $t('orderAdmin.orderDetail.currentPaid').replace('{amount}', money(order.totalWithTax)) }}</text></view>
        <view class="amt-row">
          <text class="pre">¥</text>
          <input v-model="adjustInput" class="amt" type="digit" placeholder="0.00" />
        </view>
        <text class="tip">{{ $t('orderAdmin.orderDetail.adjustTip') }}</text>
        <view class="btns">
          <button class="bn" @tap="adjustVisible = false">{{ $t('orderAdmin.orderDetail.cancelBtn') }}</button>
          <button class="bn main" :disabled="adjusting" @tap="onSubmitAdjust">{{ adjusting ? $t('orderAdmin.orderDetail.submitting') : $t('orderAdmin.orderDetail.confirmAdjust') }}</button>
        </view>
      </view>
    </view>

    <!-- 已送达单强制取消弹层：必须填写理由，成功后后端写审计 -->
    <view v-if="forceVisible" class="mask" @tap.self="forceVisible = false">
      <view class="sheet">
        <view class="st">{{ $t('orderAdmin.orderDetail.forceCancelTitle') }}</view>
        <text class="tip">{{ $t('orderAdmin.orderDetail.forceCancelTip') }}</text>
        <textarea
          v-model="forceReason"
          class="ta"
          :maxlength="500"
          :placeholder="$t('orderAdmin.orderDetail.forceCancelPlaceholder')"
        />
        <text class="tip muted">{{ forceReason.length }}/500</text>
        <view class="btns">
          <button class="bn" @tap="forceVisible = false">{{ $t('orderAdmin.orderDetail.cancelBtn') }}</button>
          <button class="bn main" :disabled="forcing" @tap="onSubmitForceCancel">
            {{ forcing ? $t('orderAdmin.orderDetail.submitting') : $t('orderAdmin.orderDetail.forceCancelConfirm') }}
          </button>
        </view>
      </view>
    </view>

    <!-- 代顾客改址弹层 -->
    <view v-if="addrSheet" class="mask" @tap.self="addrSheet = false">
      <view class="sheet">
        <view class="st">{{ $t('orderAdmin.orderDetail.addr.sheetTitle') }}</view>
        <text class="lbl">{{ $t('orderAdmin.orderDetail.addr.zone') }}</text>
        <view class="chips">
          <text
            v-for="z in zones"
            :key="z.id"
            class="chip"
            :class="{ on: addrZoneId === z.id }"
            @tap="pickZone(z)"
          >{{ z.name }} · ¥{{ money(z.fee) }}</text>
        </view>
        <text class="lbl">{{ $t('orderAdmin.orderDetail.addr.building') }}</text>
        <view class="chips">
          <text
            v-for="b in addrBuildings"
            :key="b.id"
            class="chip"
            :class="{ on: addrBuildingId === b.id }"
            @tap="addrBuildingId = b.id"
          >{{ b.name }}</text>
          <text class="chip muted" v-if="!addrBuildings.length">{{ $t('orderAdmin.orderDetail.addr.noZone') }}</text>
        </view>
        <text class="lbl">{{ $t('orderAdmin.orderDetail.addr.detail') }}</text>
        <input v-model="addrDetail" class="ipt" :placeholder="$t('orderAdmin.orderDetail.addr.detailPlaceholder')" />
        <text class="lbl">{{ $t('orderAdmin.orderDetail.addr.reason') }}</text>
        <textarea v-model="addrReason" class="ta" :placeholder="$t('orderAdmin.orderDetail.addr.reasonPlaceholder')" />
        <view class="quote" v-if="addrQuote">
          <text class="q-line">{{ $t('orderAdmin.orderDetail.addr.quoteOld') }} ¥{{ money(addrQuote.oldFee) }} → {{ $t('orderAdmin.orderDetail.addr.quoteNew') }} ¥{{ money(addrQuote.newFee) }}</text>
          <text class="q-diff" :class="{ up: addrQuote.diff > 0, down: addrQuote.diff < 0 }">{{ diffText }}</text>
        </view>
        <text class="tip">{{ $t('orderAdmin.orderDetail.addr.quoteHint') }}</text>
        <view class="btns">
          <button class="bn" @tap="addrSheet = false">{{ $t('orderAdmin.orderDetail.cancelBtn') }}</button>
          <button class="bn main" :disabled="addrSubmitting" @tap="submitAddrChange">{{ addrSubmitting ? $t('orderAdmin.orderDetail.submitting') : $t('orderAdmin.orderDetail.addr.confirm') }}</button>
        </view>
      </view>
    </view>
  </view>
</template>
<script lang="ts" setup>
import { ref, computed, watch } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { fetchOrderDetail, cancelOrder, forceCancelOrder, addOrderNote, modifyOrderPrice, OrderDetail } from '../../../apis/order';
import { graphQlErrorMsg } from '../../../apis/client';
import {
  campusZones,
  campusBuildings,
  campusAddressChanges,
  campusAdminQuoteAddressChange,
  campusAdminChangeDeliveryAddress,
  CampusZone,
  CampusBuilding,
  CampusAddressChangeQuote,
  CampusAddressChangeRow,
} from '../../../apis/campus';
import { ORDER_STATES, AFTER_SALE_TYPES, stateLabel } from '../../../constants/orderState';
import { useLocaleStore } from '../../../stores/localeStore';
import { useAuthStore } from '../../../stores/authStore';
import { fenToYuanFixed } from '../../../utils/money';
import { fmtBeijing, BEIJING_TZ_LABEL } from '../../../utils/datetime'

const locale = useLocaleStore();
const auth = useAuthStore();

const order = ref<OrderDetail | null>(null);

const noteVisible = ref(false);
const noteText = ref('');
const adjustVisible = ref(false);
const adjustInput = ref('');
const adjusting = ref(false);
// A11 已送达单强制取消：理由必填、上限 500 字（与后端一致）
const forceVisible = ref(false);
const forceReason = ref('');
const forcing = ref(false);

const canAdjustPrice = computed(() => ['AddingItems', 'ArrangingPayment'].includes(order.value?.state || ''));

// ===== 代顾客改址 =====
const zones = ref<CampusZone[]>([]);
const allBuildings = ref<CampusBuilding[]>([]);
const addrSheet = ref(false);
const addrZoneId = ref('');
const addrBuildingId = ref('');
const addrDetail = ref('');
const addrReason = ref('');
const addrQuote = ref<CampusAddressChangeQuote | null>(null);
const addrSubmitting = ref(false);
let quoteTimer: ReturnType<typeof setTimeout> | null = null;

const cf = computed(() => order.value?.customFields ?? {});
const zoneName = computed(() => cf.value.campusZone || '');
const buildingName = computed(() => {
  const id = cf.value.buildingId;
  return (allBuildings.value.find(b => String(b.id) === String(id)) || {}).name || '';
});
const deliveryAddressText = computed(() => {
  if (!zoneName.value) return '';
  const parts = [zoneName.value, buildingName.value || `#${cf.value.buildingId || ''}`];
  if (cf.value.deliveryDetail) parts.push(cf.value.deliveryDetail);
  return parts.filter(Boolean).join(' · ');
});
const addrLockedHint = computed(() => cf.value.deliveryStatus === 'in_progress' || ['accepted', 'pickup'].includes(cf.value.thirdPartyState || ''));
const addrBuildings = computed(() => allBuildings.value.filter(b => String(b.zoneId) === String(addrZoneId.value)));
const diffText = computed(() => {
  const d = addrQuote.value?.diff ?? 0;
  if (d > 0) return locale.t('orderAdmin.orderDetail.addr.diffCollect').replace('{amount}', money(d));
  if (d < 0) return locale.t('orderAdmin.orderDetail.addr.diffRefund').replace('{amount}', money(-d));
  return locale.t('orderAdmin.orderDetail.addr.diffNone');
});

// ===== 配送信息 / 改址记录（只读展示）=====
const addrHistory = ref<CampusAddressChangeRow[]>([]);
const canChangeAddr = computed(() => auth.hasPermission('CampusConfig'));
const hasDeliveryInfo = computed(() => {
  const c = cf.value;
  return !!(c.fulfillmentRoute || c.deliveryStatus || c.deliverySlotText
    || c.deliveryStaffId || c.handoverCode || c.thirdPartyNo);
});
const thirdPartyText = computed(() => {
  const c = cf.value;
  const provider = c.thirdPartyProvider === 'dada'
    ? locale.t('campusDispatch.providerDada')
    : c.thirdPartyProvider === 'meituan'
      ? locale.t('campusDispatch.providerMeituan')
      : (c.thirdPartyProvider || '-');
  return locale.t('orderAdmin.orderDetail.thirdPartyLine')
    .replace('{p}', provider)
    .replace('{no}', c.thirdPartyNo || '-');
});

function routeLabel(route: string): string {
  const map: Record<string, string> = {
    R1: locale.t('orderAdmin.orderDetail.routeR1'),
    R2: locale.t('orderAdmin.orderDetail.routeR2'),
    R3: locale.t('orderAdmin.orderDetail.routeR3'),
    R4: locale.t('orderAdmin.orderDetail.routeR4'),
    R5: locale.t('orderAdmin.orderDetail.routeR5'),
  };
  return map[route] ?? route;
}

function deliveryStatusLabel(s: string): string {
  const map: Record<string, string> = {
    assigned: locale.t('orderAdmin.orderDetail.dsAssigned'),
    in_progress: locale.t('orderAdmin.orderDetail.dsInProgress'),
    delivered: locale.t('orderAdmin.orderDetail.dsDelivered'),
    exception: locale.t('orderAdmin.orderDetail.dsException'),
  };
  return map[s] ?? s;
}

function fmtTime(iso: string | null): string {
  if (!iso) return '-';
  return fmtBeijing(iso, 'mdhm') || '-';
}

function addrHistText(h: CampusAddressChangeRow): string {
  const from = [h.fromZone, h.fromBuilding, h.fromDetail].filter(Boolean).join(' · ');
  const to = [h.toZone, h.toBuilding, h.toDetail].filter(Boolean).join(' · ');
  return `${from} → ${to}`;
}

function histDiffText(h: CampusAddressChangeRow): string {
  if (!h.diff) return locale.t('orderAdmin.orderDetail.addr.histZero');
  const amount = money(Math.abs(h.diff));
  return h.diff > 0
    ? locale.t('orderAdmin.orderDetail.addr.histCollect').replace('{amount}', amount)
    : locale.t('orderAdmin.orderDetail.addr.histRefund').replace('{amount}', amount);
}

async function loadAddrHistory(orderId: string) {
  try {
    addrHistory.value = await campusAddressChanges(null, 0, 5, orderId);
  } catch {
    addrHistory.value = [];
  }
}

async function ensureAddrData() {
  if (!zones.value.length) zones.value = await campusZones();
  if (!allBuildings.value.length) allBuildings.value = await campusBuildings();
}

async function openAddrChange() {
  try {
    await ensureAddrData();
  } catch (e: any) {
    uni.showToast({ title: e?.message || locale.t('orderAdmin.orderDetail.addr.loadFailed'), icon: 'none' });
    return;
  }
  const curZone = zones.value.find(z => z.name === zoneName.value);
  addrZoneId.value = curZone?.id || zones.value[0]?.id || '';
  addrBuildingId.value = String(cf.value.buildingId || '');
  addrDetail.value = cf.value.deliveryDetail || '';
  addrReason.value = '';
  addrQuote.value = null;
  addrSheet.value = true;
  refreshQuote();
}

function pickZone(z: CampusZone) {
  if (addrZoneId.value === z.id) return;
  addrZoneId.value = z.id;
  addrBuildingId.value = '';
  addrQuote.value = null;
}

function refreshQuote() {
  if (quoteTimer) clearTimeout(quoteTimer);
  if (!order.value?.id || !addrZoneId.value) return;
  quoteTimer = setTimeout(async () => {
    try {
      addrQuote.value = await campusAdminQuoteAddressChange(order.value!.id, addrZoneId.value);
    } catch {
      addrQuote.value = null;
    }
  }, 250);
}

watch([addrZoneId], () => refreshQuote());

async function submitAddrChange() {
  if (!order.value || addrSubmitting.value) return;
  if (!addrZoneId.value) { uni.showToast({ title: locale.t('orderAdmin.orderDetail.addr.noZone'), icon: 'none' }); return; }
  if (!addrBuildingId.value) { uni.showToast({ title: locale.t('orderAdmin.orderDetail.addr.noBuilding'), icon: 'none' }); return; }
  if (!addrReason.value.trim()) { uni.showToast({ title: locale.t('orderAdmin.orderDetail.addr.noReason'), icon: 'none' }); return; }
  addrSubmitting.value = true;
  try {
    const r = await campusAdminChangeDeliveryAddress(
      order.value.id,
      addrZoneId.value,
      addrBuildingId.value,
      addrDetail.value.trim() || null,
      addrReason.value.trim(),
    );
    addrSheet.value = false;
    uni.showToast({
      title: locale.t('orderAdmin.orderDetail.addr.success').replace('{amount}', money(r.diff)),
      icon: 'success',
    });
    order.value = await fetchOrderDetail(order.value.id);
  } catch (e: any) {
    uni.showToast({ title: e?.message || locale.t('orderAdmin.orderDetail.addr.failed'), icon: 'none' });
  } finally {
    addrSubmitting.value = false;
  }
}

const money = fenToYuanFixed;

const canShip = computed(() => ['PaymentAuthorized', 'WaitingForShipping'].includes(order.value?.state || ''));
const isCancelled = computed(() => order.value?.state === 'Cancelled');
// 已送达判定与后端 cancel-guard 完全一致：hallStatus/deliveryStatus=delivered 或已写 deliveredAt
const isDelivered = computed(() => {
  const cf = (order.value?.customFields ?? {}) as any;
  return !!cf.deliveredAt || cf.hallStatus === 'delivered' || cf.deliveryStatus === 'delivered';
});
/** 强制取消入口仅对调度权限开放；无权限用户仍走普通取消，由后端返回拦截提示 */
const canForceCancel = computed(() => !isCancelled.value && isDelivered.value && auth.hasPermission('CampusDispatch'));
const canCancel = computed(
  () =>
    !isCancelled.value &&
    (['PaymentAuthorized', 'WaitingForShipping'].includes(order.value?.state || '') || isDelivered.value),
);
const isPickup = computed(() => order.value?.customFields?.deliveryType === 'pickup');
const isPickupClaimed = computed(() => !!order.value?.customFields?.pickupClaimed);
const canRedeem = computed(() => isPickup.value && !isPickupClaimed.value);

onLoad(async (q) => {
  const id: string = (q && (q.id as string)) || '';
  if (id) order.value = await fetchOrderDetail(id);
  // 改址记录与分区/楼栋名称（失败不影响详情页）
  if (id) loadAddrHistory(id);
  ensureAddrData().catch(() => undefined);
});

function goShip() {
  // ship 页已存在：src/pages/order/ship/index.vue
  uni.navigateTo({ url: `/pages/order/ship/index?id=${order.value?.id}` });
}

function goRedeem() {
  // 核销码不在 Order 上（存于 pickup 核销凭据），故只传 orderId，核销页 onLoad 从核销记录匹配预填
  uni.navigateTo({ url: `/pages/pickup/redeem/index?orderId=${order.value?.id}` });
}

async function onCancel() {
  // 已送达 + 有调度权限：走受控强制取消（必填理由，后端写审计），不再只弹错误
  if (canForceCancel.value) {
    forceReason.value = '';
    forceVisible.value = true;
    return;
  }
  uni.showModal({
    title: locale.t('orderAdmin.orderDetail.confirmCancelTitle'),
    content: locale.t('orderAdmin.orderDetail.confirmCancelContent').replace('{code}', order.value?.code || ''),
    success: async (res) => {
      if (!res.confirm) return;
      try {
        await cancelOrder(order.value?.id || '');
        uni.showToast({ title: locale.t('orderAdmin.orderDetail.cancelled'), icon: 'success' });
        if (order.value?.id) order.value = await fetchOrderDetail(order.value.id);
      } catch (e: any) {
        // 透传后端原始拦截信息（已送达单无权限时即在此提示）
        uni.showToast({ title: graphQlErrorMsg(e, locale.t('orderAdmin.orderDetail.cancelFailed')), icon: 'none' });
      }
    },
  });
}

async function onSubmitForceCancel() {
  const reason = forceReason.value.trim();
  if (!reason) {
    uni.showToast({ title: locale.t('orderAdmin.orderDetail.forceCancelRequireReason'), icon: 'none' });
    return;
  }
  if (reason.length > 500) {
    uni.showToast({ title: locale.t('orderAdmin.orderDetail.forceCancelTooLong'), icon: 'none' });
    return;
  }
  if (!order.value?.id || forcing.value) return;
  forcing.value = true;
  try {
    await forceCancelOrder(order.value.id, reason);
    forceVisible.value = false;
    order.value = await fetchOrderDetail(order.value.id);
    uni.showToast({ title: locale.t('orderAdmin.orderDetail.forceCancelSuccess'), icon: 'success' });
  } catch (e: any) {
    uni.showToast({ title: graphQlErrorMsg(e, locale.t('orderAdmin.orderDetail.cancelFailed')), icon: 'none' });
  } finally {
    forcing.value = false;
  }
}

async function onSubmitNote() {
  const t = noteText.value.trim();
  if (!t) { uni.showToast({ title: locale.t('orderAdmin.orderDetail.requireNote'), icon: 'none' }); return; }
  try {
    await addOrderNote(order.value?.id || '', t);
    noteVisible.value = false;
    noteText.value = '';
    uni.showToast({ title: locale.t('orderAdmin.orderDetail.noteWritten'), icon: 'success' });
  } catch (e: any) {
    uni.showToast({ title: e?.message || locale.t('orderAdmin.orderDetail.noteFailed'), icon: 'none' });
  }
}

function openAdjust() {
  adjustInput.value = order.value ? fenToYuanFixed(order.value.totalWithTax) : '';
  adjustVisible.value = true;
}

async function onSubmitAdjust() {
  if (!order.value || adjusting.value) return;
  const v = Number(adjustInput.value);
  if (Number.isNaN(v) || v < 0) { uni.showToast({ title: locale.t('orderAdmin.orderDetail.invalidAmount'), icon: 'none' }); return; }
  const delta = Math.round(v * 100) - order.value.totalWithTax;
  if (delta === 0) { uni.showToast({ title: locale.t('orderAdmin.orderDetail.noChange'), icon: 'none' }); return; }
  adjusting.value = true;
  try {
    await modifyOrderPrice(order.value.id, delta);
    adjustVisible.value = false;
    uni.showToast({ title: locale.t('orderAdmin.orderDetail.adjustSuccess'), icon: 'success' });
    order.value = await fetchOrderDetail(order.value.id);
  } catch (e: any) {
    uni.showToast({ title: e?.message || locale.t('orderAdmin.orderDetail.adjustFailed'), icon: 'none' });
  } finally {
    adjusting.value = false;
  }
}
</script>
<style lang="scss" scoped>
.page {
  min-height: 100vh; background: $wa-bg; padding: 24rpx 32rpx 60rpx;
  .hero {
    background: $wa-card; border-radius: $wa-radius; padding: 32rpx;
    margin-bottom: 20rpx;
    .code { display: block; font-size: 34rpx; font-weight: 600; color: $wa-ink; }
    .st { display: inline-block; margin-top: 12rpx; font-size: 24rpx; }
    .ops { margin-top: 20rpx; display: flex; gap: 16rpx; flex-wrap: wrap;
      .op {
        min-width: 168rpx; margin: 0; padding: 0 24rpx; height: 64rpx; line-height: 64rpx;
        font-size: 28rpx; border-radius: $wa-radius; background: $wa-bg; color: $wa-ink;
        &.main { background: $wa-accent; color: #fff; }
      }
    }
  }
  .tz-tip { display: block; font-size: 22rpx; color: $wa-muted; margin: 4rpx 4rpx 16rpx; }
  .card {
    background: $wa-card; border-radius: $wa-radius; padding: 28rpx 32rpx; margin-bottom: 20rpx;
    .sec-title { display: block; font-size: 26rpx; color: $wa-muted; margin-bottom: 16rpx; }
    .line { display: block; font-size: 28rpx; color: $wa-ink; line-height: 1.6; word-break: break-all;
      &.muted { color: $wa-muted; }
    }
    .cell {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 28rpx; color: $wa-ink; padding: 10rpx 0;
      .val { color: $wa-ink;
        &.danger { color: $wa-danger; font-weight: 600; font-size: 30rpx; }
      }
      &.total .val { color: $wa-danger; font-weight: 600; font-size: 30rpx; }
    }
    .addr-btn {
      margin: 16rpx 0 0; height: 64rpx; line-height: 64rpx; font-size: 26rpx;
      border-radius: $wa-radius; background: $wa-bg; color: $wa-accent;
    }
    .hist-title { margin-top: 22rpx; }
    .hist {
      padding: 14rpx 0; border-top: 1rpx solid $wa-rule;
      .hist-line { display: block; font-size: 26rpx; color: $wa-ink; line-height: 1.5; word-break: break-all; }
      .hist-meta { display: flex; align-items: center; gap: 16rpx; margin-top: 6rpx;
        font-size: 22rpx; color: $wa-muted;
        .hist-state { color: $wa-danger; &.done { color: $wa-muted; } }
        .hist-time { margin-left: auto; } }
    }
    .item {
      display: flex; align-items: center; justify-content: space-between; padding: 14rpx 0;
      border-bottom: 1rpx solid $wa-rule;
      &:last-child { border-bottom: none; }
      .left { display: flex; flex-direction: column; flex: 1; margin-right: 16rpx;
        .name { font-size: 28rpx; color: $wa-ink; }
        .sku { font-size: 24rpx; color: $wa-muted; margin-top: 4rpx; }
      }
      .price { font-size: 28rpx; color: $wa-ink; }
    }
  }
  .mask { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.5); z-index: 999; display: flex; align-items: flex-end; }
  .sheet { width: 100%; background: $wa-card; border-radius: 24rpx 24rpx 0 0; padding: 32rpx;
    .st { font-size: 30rpx; color: $wa-ink; font-weight: 600; margin-bottom: 20rpx;
      .cur { font-size: 24rpx; color: $wa-muted; font-weight: 400; margin-left: 12rpx; } }
    .ta { width: 100%; height: 160rpx; background: $wa-bg; border-radius: 12rpx; padding: 16rpx; font-size: 28rpx; box-sizing: border-box; }
    .amt-row { display: flex; align-items: center; background: $wa-bg; border-radius: 12rpx; padding: 16rpx 20rpx;
      .pre { font-size: 36rpx; color: $wa-ink; margin-right: 12rpx; }
      .amt { flex: 1; font-size: 40rpx; font-weight: 700; color: $wa-danger; } }
    .tip { display: block; font-size: 22rpx; color: $wa-muted; margin: 16rpx 0; line-height: 1.6; }
    .lbl { display: block; font-size: 24rpx; color: $wa-muted; margin: 20rpx 0 12rpx; }
    .chips { display: flex; flex-wrap: wrap; gap: 12rpx;
      .chip {
        padding: 10rpx 22rpx; font-size: 26rpx; border-radius: 999rpx;
        background: $wa-bg; color: $wa-ink; border: 1rpx solid transparent;
        &.on { background: transparent; border-color: $wa-accent; color: $wa-accent; }
        &.muted { color: $wa-muted; }
      }
    }
    .ipt { width: 100%; height: 72rpx; line-height: 72rpx; background: $wa-bg; border-radius: 12rpx; padding: 0 20rpx; font-size: 28rpx; box-sizing: border-box; }
    .quote { display: flex; align-items: center; justify-content: space-between; background: $wa-bg; border-radius: 12rpx; padding: 18rpx 20rpx; margin-top: 16rpx;
      .q-line { font-size: 24rpx; color: $wa-muted; }
      .q-diff { font-size: 30rpx; font-weight: 600; color: $wa-ink;
        &.up { color: $wa-danger; }
        &.down { color: $wa-accent; }
      }
    }
    .btns { display: flex; gap: 20rpx; margin-top: 24rpx;
      .bn { flex: 1; margin: 0; height: 76rpx; line-height: 76rpx; font-size: 30rpx; border-radius: $wa-radius; background: $wa-bg; color: $wa-ink;
        &.main { background: $wa-accent; color: #fff; } } } }
}
</style>