<template>
  <view class="checkout-page">
    <view v-if="batchMode && batchItem" class="batch-bar">
      <view class="batch-bar__left">
        <text class="batch-bar__title">{{ t('checkout.batchTitle', { current: batchIndex + 1, total: batchTotal }) }}</text>
        <text class="batch-bar__shop">{{ batchItem.tenantName || batchItem.tenantCode }}</text>
      </view>
      <button class="batch-bar__skip" @click="skipBatchItem">{{ t('checkout.batchSkip') }}</button>
    </view>
    <!-- 配送方式（始终显示，置顶） -->
    <view class="section">
      <text class="section__title">{{ t('checkout.shipping') }}</text>
      <view class="seg-control">
        <view
          v-for="tab in shippingTabs"
          :key="tab.category"
          class="seg-control__item"
          :class="{ active: activeTab === tab.category }"
          @click="switchTab(tab.category)"
        >
          <text>{{ tab.label }}</text>
        </view>
      </view>
    </view>

    <!-- 预约到店时间（服务类店铺：休闲娱乐/丽人/酒店/生活服务/教育） -->
    <view v-if="isServiceTenant" class="section">
      <text class="section__title">预约到店时间</text>
      <view class="appointment">
        <picker mode="date" :value="appointmentDate" :start="todayStr" @change="onAppointmentDate">
          <view class="appointment__field">
            <text class="appointment__label">日期</text>
            <text class="appointment__value" :class="{ 'is-empty': !appointmentDate }">{{ appointmentDate || '请选择日期' }}</text>
          </view>
        </picker>
        <picker mode="selector" :range="timeSlots" :value="appointmentTimeIndex" @change="onAppointmentTime">
          <view class="appointment__field">
            <text class="appointment__label">时间</text>
            <text class="appointment__value" :class="{ 'is-empty': !appointmentTime }">{{ appointmentTime || '请选择时间' }}</text>
          </view>
        </picker>
      </view>
      <text class="appointment__hint">请按预约时间到店，凭订单核销；如需改约请联系商家</text>
    </view>

    <!-- 收货地址（仅邮寄方式显示） -->
    <view class="section" v-if="shippingCategory === 'shipping'">
      <text class="section__title">{{ t('checkout.address') }}</text>
      <!-- 已有地址：显示当前选中地址 + 更换入口 -->
      <view v-if="selectedAddress" class="address-block" @click="showAddressPicker = true">
        <view class="address-block__top">
          <text class="address-block__name">{{ selectedAddress.fullName }}</text>
          <text class="address-block__phone">{{ selectedAddress.phoneNumber }}</text>
          <text v-if="selectedAddress.defaultShippingAddress" class="address-block__tag">{{ t('addresses.defaultTag') }}</text>
        </view>
        <text class="address-block__detail">{{ selectedAddress.province }} {{ selectedAddress.city }} {{ selectedAddress.streetLine1 }}{{ selectedAddress.streetLine2 ? ' ' + selectedAddress.streetLine2 : '' }}</text>
        <text class="address-block__change">{{ t('checkout.change') }}</text>
      </view>
      <!-- 无地址：显示新增表单 -->
      <view v-else class="address-form">
        <view class="address-form__tip">{{ t('checkout.noAddressTip') }}</view>
        <input v-model="address.fullName" :placeholder="t('addresses.namePlaceholder')" class="input" />
        <input v-model="address.phoneNumber" :placeholder="t('addresses.phonePlaceholder')" type="number" class="input" />
        <view class="region-row" @click="openRegionPicker('inline')">
          <text :class="{ 'region-row__placeholder': !regionText(address) }">{{ regionText(address) || t('addresses.regionPlaceholder') }}</text>
          <text class="region-row__arrow">▸</text>
        </view>
        <input v-model="address.streetLine1" :placeholder="t('addresses.detailPlaceholder')" class="input" />
        <input v-model="address.streetLine2" :placeholder="t('addresses.detail2Placeholder')" class="input" />
        <view class="address-form__check">
          <text>{{ t('addresses.defaultAddress') }}</text>
          <switch :checked="address.defaultShippingAddress" @change="address.defaultShippingAddress = $event.detail.value" />
        </view>
        <button class="address-form__save" @click="saveNewAddress">{{ t('checkout.saveAndUse') }}</button>
      </view>
    </view>

    <!-- 地址选择/管理弹窗 -->
    <view v-if="showAddressPicker" class="addr-modal-mask" @click.self="showAddressPicker = false">
      <view class="addr-modal">
        <view class="addr-modal__head">
          <text class="addr-modal__title">{{ t('pointsGoods.chooseAddress') }}</text>
          <text class="addr-modal__close" @click="showAddressPicker = false">✕</text>
        </view>
        <scroll-view class="addr-modal__list" scroll-y>
          <view
            v-for="addr in customerAddresses"
            :key="addr.id"
            class="addr-option"
            :class="{ selected: selectedAddress?.id === addr.id }"
            @click="chooseAddress(addr)"
          >
            <view class="addr-option__top">
              <text class="addr-option__name">{{ addr.fullName }}</text>
              <text class="addr-option__phone">{{ addr.phoneNumber }}</text>
              <text v-if="addr.defaultShippingAddress" class="addr-option__tag">{{ t('addresses.defaultTag') }}</text>
            </view>
            <text class="addr-option__detail">{{ addr.province }} {{ addr.city }} {{ addr.streetLine1 }}{{ addr.streetLine2 ? ' ' + addr.streetLine2 : '' }}</text>
            <view class="addr-option__actions">
              <text class="addr-option__edit" @click.stop="openEditForm(addr)">{{ t('common.edit') }}</text>
              <text class="addr-option__del" @click.stop="deleteAddress(addr.id)">{{ t('common.delete') }}</text>
              <text v-if="!addr.defaultShippingAddress" class="addr-option__default" @click.stop="setDefaultAddress(addr)">{{ t('addresses.setDefault') }}</text>
            </view>
          </view>
          <view v-if="customerAddresses.length === 0" class="addr-modal__empty">
            <text>{{ t('addresses.empty') }}</text>
          </view>
        </scroll-view>
        <view class="addr-modal__fab" @click="openAddForm">
          <text>+ {{ t('addresses.addNew') }}</text>
        </view>
      </view>
    </view>

    <!-- 地址新增/编辑表单弹窗 -->
    <view v-if="showAddressForm" class="addr-modal-mask" @click.self="showAddressForm = false">
      <view class="addr-modal">
        <view class="addr-modal__head">
          <text class="addr-modal__title">{{ editingAddressId ? t('addresses.editTitle') : t('addresses.addTitle') }}</text>
          <text class="addr-modal__close" @click="showAddressForm = false">✕</text>
        </view>
        <scroll-view class="addr-modal__list" scroll-y>
          <input v-model="addressForm.fullName" :placeholder="t('addresses.namePlaceholder')" class="input" />
          <input v-model="addressForm.phoneNumber" :placeholder="t('addresses.phonePlaceholder')" type="number" class="input" />
          <view class="region-row" @click="openRegionPicker('modal')">
            <text :class="{ 'region-row__placeholder': !regionText(addressForm) }">{{ regionText(addressForm) || t('addresses.regionPlaceholder') }}</text>
            <text class="region-row__arrow">▸</text>
          </view>
          <input v-model="addressForm.streetLine1" :placeholder="t('addresses.detailPlaceholder')" class="input" />
          <input v-model="addressForm.streetLine2" :placeholder="t('addresses.detail2Placeholder')" class="input" />
          <input v-model="addressForm.postalCode" :placeholder="t('addresses.postalPlaceholder')" class="input" />
          <view class="address-form__check">
            <text>{{ t('addresses.defaultAddress') }}</text>
            <switch :checked="addressForm.defaultShippingAddress" @change="addressForm.defaultShippingAddress = $event.detail.value" />
          </view>
        </scroll-view>
        <view class="addr-modal__fab addr-modal__fab--save" @click="saveAddressForm">
          <text>{{ t('common.save') }}</text>
        </view>
      </view>
    </view>

    <!-- 优惠券选择弹窗 -->
    <view v-if="showCouponPicker" class="addr-modal-mask" @click.self="showCouponPicker = false">
      <view class="addr-modal coupon-modal">
        <view class="addr-modal__head">
          <text class="addr-modal__title">{{ t('checkout.selectCoupon') }}</text>
          <text class="addr-modal__close" @click="showCouponPicker = false">✕</text>
        </view>
        <scroll-view class="addr-modal__list" scroll-y>
          <view
            v-for="mc in unusedCoupons"
            :key="mc.id"
            class="coupon-pick"
            :class="{ selected: selectedCouponCode === mc.code }"
            @click="selectCoupon(mc)"
          >
            <view class="coupon-pick__left">
              <view class="coupon-pick__amount-row">
                <text class="coupon-pick__symbol" v-if="mc.template?.type === 'FIXED' || mc.template?.type === 'FULL'">¥</text>
                <text class="coupon-pick__amount">{{ formatCouponAmount(mc) }}</text>
                <text class="coupon-pick__unit">{{ mc.template?.type === 'FREE_SHIPPING' ? '' : (mc.template?.type === 'PERCENT' ? '' : t('checkout.unitYuan')) }}</text>
              </view>
            </view>
            <view class="coupon-pick__right">
              <text class="coupon-pick__name">{{ mc.template?.name || t('checkout.coupon') }}</text>
              <text class="coupon-pick__cond">{{ formatCouponCondition(mc) }}</text>
              <text class="coupon-pick__code">{{ t('checkout.couponCodeLabel', { code: mc.code }) }}</text>
            </view>
            <text class="coupon-pick__check" v-if="selectedCouponCode === mc.code">✓</text>
          </view>
          <view v-if="unusedCoupons.length === 0" class="addr-modal__empty">
            <text>{{ t('checkout.noCoupons') }}</text>
          </view>
        </scroll-view>
        <view class="coupon-modal__actions">
          <text v-if="appliedCouponCode" class="coupon-modal__btn coupon-modal__btn--remove" @click="removeAppliedCoupon">{{ t('checkout.notUseCoupon') }}</text>
          <text class="coupon-modal__btn coupon-modal__btn--confirm" @click="confirmCoupon">{{ t('checkout.confirmUse') }}</text>
        </view>
      </view>
    </view>

    <!-- 自提点选择（非邮寄方式显示） -->
    <view class="section" v-if="shippingCategory !== 'shipping'">
      <text class="section__title">
        {{ shippingCategory === 'employee-pickup' ? t('checkout.pickupLocation.employeeTitle') : t('checkout.pickupLocation.chooseTitle') }}
      </text>
      <!-- 已选自提点卡片 -->
      <view v-if="selectedPickupLocation" class="pickup-card" @click="showPickupSheet = true">
        <text class="pickup-card__name">{{ selectedPickupLocation.name }}</text>
        <text class="pickup-card__addr">{{ selectedPickupLocation.address }}</text>
        <view class="pickup-card__meta">
          <text v-if="selectedPickupLocation.businessHours" class="pickup-card__hours">{{ t('checkout.pickupLocation.hoursPrefix', { hours: selectedPickupLocation.businessHours }) }}</text>
          <text v-if="pickupDistance" class="pickup-card__dist">{{ pickupDistance }}</text>
        </view>
        <text class="pickup-card__change">{{ t('checkout.pickupLocation.change') }}</text>
      </view>
      <!-- 加载中状态 -->
      <view v-else-if="pickupLoading" class="pickup-empty">
        <text class="pickup-empty__loading">{{ t('checkout.pickupLocation.loading') }}</text>
      </view>
      <!-- 加载完成但无数据 -->
      <view v-else class="pickup-empty">
        <!-- 所有自提方式均无数据：联系客服 -->
        <template v-if="allPickupTabsEmpty">
          <text class="pickup-empty__title">{{ t('checkout.pickupLocation.allEmpty') }}</text>
          <text class="pickup-empty__hint">{{ t('checkout.pickupLocation.allEmptyHint') }}</text>
          <view class="pickup-empty__actions">
            <button class="pickup-empty__btn" @click="switchTab('shipping')">{{ t('checkout.pickupLocation.switchShipping') }}</button>
            <!-- #ifdef MP-WEIXIN -->
            <button class="pickup-empty__btn pickup-empty__btn--primary" open-type="contact">{{ t('checkout.pickupLocation.contactSupport') }}</button>
            <!-- #endif -->
            <!-- #ifndef MP-WEIXIN -->
            <button class="pickup-empty__btn pickup-empty__btn--primary" @click="contactSupport">{{ t('checkout.pickupLocation.contactSupport') }}</button>
            <!-- #endif -->
          </view>
        </template>
        <!-- 还有其他自提方式可选 -->
        <template v-else-if="shippingCategory === 'employee-pickup' && employeePickupLocations.length === 0">
          <text>{{ t('checkout.pickupLocation.employeeEmpty') }}</text>
          <text class="pickup-empty__hint">{{ t('checkout.pickupLocation.employeeEmptyHint') }}</text>
        </template>
        <template v-else>
          <text>{{ t('checkout.pickupLocation.empty') }}</text>
          <text class="pickup-empty__hint">{{ t('checkout.pickupLocation.tryOther') }}</text>
        </template>
      </view>
    </view>

    <!-- 自提点选择弹窗 -->
    <PickupLocationSheet
      v-model:visible="showPickupSheet"
      :locations="currentPickupLocations"
      :selected-id="selectedPickupLocation?.id"
      :user-location="userLocation"
      :title="shippingCategory === 'employee-pickup' ? t('checkout.pickupLocation.sheetEmployeeTitle') : t('checkout.pickupLocation.sheetTitle')"
      @select="onPickupSelect"
    />

    <!-- 省市区联动选择器 -->
    <RegionPicker
      v-model:visible="showRegionPicker"
      :init-province="regionTarget === 'inline' ? address.province : addressForm.province"
      :init-city="regionTarget === 'inline' ? address.city : addressForm.city"
      :init-district="regionTarget === 'inline' ? address.district : addressForm.district"
      @confirm="onRegionConfirm"
    />

    <view class="section">
      <text class="section__title">{{ t('checkout.payment') }}</text>
      <view v-for="pm in paymentMethods" :key="pm.id"
        class="radio-item" :class="{ active: selectedPayment === pm.code }"
        @click="selectedPayment = pm.code">
        <view class="radio-item__left">
          <text class="radio-item__icon">{{ getPaymentIcon(pm.code) }}</text>
          <text>{{ pm.name }}</text>
        </view>
        <text v-if="pm.code === 'balance-pay'" class="radio-item__balance">{{ t('payment.balance') }}: ¥{{ balanceYuan }}</text>
      </view>
    </view>

    <!-- 会员等级权益（阶段39） -->
    <view class="section" v-if="hasMemberInfo">
      <view class="member-benefit">
        <view class="member-benefit__head">
          <text class="section__title">{{ t('memberCenter.benefits') }}</text>
          <text class="member-benefit__level">{{ memberInfo.levelName }}</text>
        </view>
        <view class="member-benefit__chips" v-if="memberBenefits.length > 0">
          <text v-for="b in memberBenefits" :key="b" class="member-benefit__chip">{{ b }}</text>
        </view>
        <text v-else class="member-benefit__hint">{{ t('checkout.memberNoBenefit') }}</text>
      </view>
    </view>

    <!-- 优惠券 -->
    <view class="section coupon-entry" @click="openCouponPicker">
      <text class="coupon-entry__label">{{ t('checkout.coupon') }}</text>
      <view class="coupon-entry__right">
        <text v-if="appliedCouponCode" class="coupon-entry__discount">{{ appliedCouponCode }}</text>
        <text v-else-if="unusedCoupons.length > 0" class="coupon-entry__count">{{ t('checkout.couponsAvailable', { n: unusedCoupons.length }) }}</text>
        <text v-else class="coupon-entry__none">{{ t('checkout.noneAvailable') }}</text>
        <text class="coupon-entry__arrow">▸</text>
      </view>
    </view>

    <!-- 发票 -->
    <view class="section coupon-entry" @click="goInvoice">
      <text class="coupon-entry__label">{{ t('checkout.invoice') }}</text>
      <view class="coupon-entry__right">
        <text class="coupon-entry__none">{{ invoiceHint }}</text>
        <text class="coupon-entry__arrow">▸</text>
      </view>
    </view>

    <view v-if="paymentGroupCount > 1" class="split-notice">
      <text>{{ t('checkout.splitNotice', { n: paymentGroupCount }) }}</text>
    </view>

    <!-- 拆单中途失败：不再只弹 toast 把用户卡在结算页 -->
    <view v-if="splitFailureCodes !== null" class="split-failure">
      <text class="split-failure__title">{{ t('checkout.splitFailedTitle') }}</text>
      <text class="split-failure__hint">{{ t('checkout.splitFailedHint') }}</text>
      <text v-if="splitFailureCodes.length" class="split-failure__codes">
        {{ t('checkout.splitCreatedCodes', { codes: splitFailureCodes.join('、') }) }}
      </text>
      <button class="split-failure__btn" :disabled="cancellingSplit" @click="cancelUnpaidAndReturn">
        {{ cancellingSplit ? t('checkout.cancelling') : t('checkout.cancelUnpaidReturn') }}
      </button>
      <text class="split-failure__skip" @click="goMyOrders">{{ t('checkout.viewOrders') }}</text>
    </view>

    <!-- 余额不足警示（仅选余额支付时） -->
    <view v-if="selectedPayment === 'balance-pay' && balanceInsufficient" class="balance-warn">
      <text class="balance-warn__text">{{ t('checkout.balanceInsufficient', { deficit: deficitYuan }) }}</text>
      <text class="balance-warn__btn" @click="goRecharge">{{ t('checkout.goRecharge') }} ▸</text>
    </view>

    <!-- 积分抵扣（可与余额混合） -->
    <view class="section" v-if="pointsEnabled">
      <view class="points-redeem">
        <view class="points-redeem__info">
          <text class="section__title">{{ t('checkout.pointsDeduct') }}</text>
          <text class="points-redeem__hint">{{ t('checkout.pointsAvailable', { n: myPoints }) }}<text v-if="pointsDiscountYuan > 0">{{ t('checkout.pointsDeducted', { amount: (pointsDiscountYuan / 100).toFixed(2) }) }}</text></text>
        </view>
        <view class="points-redeem__row">
          <input v-model="redeemPointsInput" type="digit" :placeholder="t('checkout.pointsInputPlaceholder')" class="points-redeem__input" />
          <text class="points-redeem__go" @click="applyPointsRedeem">{{ applyingPoints ? t('checkout.deducting') : t('checkout.deduct') }}</text>
        </view>
      </view>
    </view>

    <view class="checkout-page__summary" v-if="cart.order">
      <view class="summary-row"><text>{{ t('checkout.goodsTotal') }}</text><text>¥{{ originalSubTotalYuan }}</text></view>
      <!-- 会员/促销/优惠券折扣逐行动态渲染（含播种的「金卡及以上专属95折」演示行，不再按 name 过滤） -->
      <template v-if="Number(memberDiscountYuan) > 0">
        <view v-for="(d, index) in cart.order.discounts" :key="index" class="summary-row">
          <text>{{ d.description }}</text>
          <text class="coupon-entry__discount">-¥{{ (Math.abs(d.amountWithTax) / 100).toFixed(2) }}</text>
        </view>
      </template>
      <view v-if="pointsDiscountYuan > 0" class="summary-row"><text>{{ t('checkout.pointsDeduct') }}</text><text class="coupon-entry__discount">-¥{{ (pointsDiscountYuan / 100).toFixed(2) }}</text></view>
      <view class="summary-row"><text>{{ t('checkout.shippingFee') }}</text><text>¥{{ shippingFee }}</text></view>
      <view class="summary-row summary-row--total"><text>{{ t('checkout.totalPayable') }}</text><text class="checkout-page__total">¥{{ cart.formatPrice(cart.order.totalWithTax) }}</text></view>
    </view>

    <view v-if="batchMode && batchItem" class="batch-bar batch-bar--bottom">
      <text class="batch-bar__title">{{ t('checkout.batchTitle', { current: batchIndex + 1, total: batchTotal }) }} · {{ batchItem.tenantName || batchItem.tenantCode }}</text>
    </view>
    <button class="checkout-page__submit" :disabled="submitting || (selectedPayment === 'balance-pay' && balanceInsufficient)" @click="submitOrder">
      {{ submitting ? t('checkout.processing') : t('checkout.submitOrder') }}
    </button>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { useI18n } from 'vue-i18n';
import {
    getBatchState, saveBatchState, clearBatchState, openTenantCheckout,
    markBatchItemFailed, batchDoneCodes,
    type BatchItem,
} from '../../utils/platform-batch';
import { isActiveOrderConsistent } from '../../utils/order-channel-guard';
import PickupLocationSheet from '../../components/PickupLocationSheet.vue';
import RegionPicker from '../../components/RegionPicker.vue';
import type { PickupLocation } from '../../types/pickup';
import { useCartStore } from '../../stores/cart';
import { useTenantStore } from '../../stores/tenant';
import { useUIStore } from '../../stores/ui';
import { getActiveOrder, getActiveOrderInChannel, getOrderByCode, getEligibleShippingMethods, getEligibleShippingMethodsByProfile, getEligiblePaymentMethodsByProfile, getPaymentMethodsForChannel, getEligiblePickupLocationsByProfile, checkPickupLocationConstraint } from '../../api/queries/order';
import { getMyMarketplaceSellerOrders, payMarketplaceSellerOrder } from '../../api/queries/marketplace';
import { getEligiblePaymentMethods, getActiveCustomer } from '../../api/queries/user';
import { getPickupLocations, getEmployeePickupLocations } from '../../api/queries/pickup';
import { setOrderShippingAddress, setOrderShippingMethod, transitionOrderToState, addPaymentToOrder, setOrderPickupLocation, setOrderCustomFields } from '../../api/mutations/checkout';
import { track } from '../../utils/telemetry';
import { addItemToOrder, removeAllOrderLines } from '../../api/mutations/cart';
import { cancelMyOrder } from '../../api/mutations/order';
import { createCustomerAddress, updateCustomerAddress, deleteCustomerAddress } from '../../api/mutations/address';
import { getMyBalance } from '../../api/mutations/recharge';
import { getMyMemberInfo, redeemPoints } from '../../api/queries/member';
import { getMyCoupons } from '../../api/queries/coupon';
import { applyCouponToOrder, clearCouponFromOrder } from '../../api/mutations/coupon';
import { handlePayment, isWechatpayMethod, isCodPaymentMethod, filterWechatMethodsForRuntime, filterWechatCodesForRuntime, type PaymentMethod } from '../../composables/usePayment';

type ShippingCategory = 'shipping' | 'store-pickup' | 'point-pickup' | 'employee-pickup';

const cart = useCartStore();
const tenant = useTenantStore();
const ui = useUIStore();
const { t } = useI18n();
const shippingMethods = ref<any[]>([]);
const paymentMethods = ref<any[]>([]);
const selectedShipping = ref('');
const selectedPayment = ref('');
const submitting = ref(false);
// 平台购物车跨租户批量结算：当前结算页所属批次/店铺
const batchMode = ref(false);
const batchItem = ref<BatchItem | null>(null);
const batchIndex = ref(0);
const batchTotal = ref(0);
// 拆单中途失败：已生成订单号 + 未购买商品行（取消未支付订单后回填购物车）
const splitFailureCodes = ref<string[] | null>(null);
const splitRestoreLines = ref<any[]>([]);
const cancellingSplit = ref(false);
const showAddressPicker = ref(false);
const customerAddresses = ref<any[]>([]);
const selectedAddress = ref<any>(null);
const balance = ref(0);
// 内嵌新增表单（无地址时显示）
const address = ref({ fullName: '', phoneNumber: '', streetLine1: '', streetLine2: '', city: '', province: '', district: '', postalCode: '', countryCode: 'CN', defaultShippingAddress: true });
// 弹窗新增/编辑表单
const showAddressForm = ref(false);
const editingAddressId = ref('');
const addressForm = ref({ fullName: '', phoneNumber: '', streetLine1: '', streetLine2: '', city: '', province: '', district: '', postalCode: '', countryCode: 'CN', defaultShippingAddress: false });
// 省市区联动选择器
const showRegionPicker = ref(false);
const regionTarget = ref<'inline' | 'modal'>('inline');

// 发票入口提示（发票申请成功后由 storage 覆盖，覆盖值优先于 i18n 文案）
const invoiceHintOverride = ref('');
const invoiceHint = computed(() => invoiceHintOverride.value || t('checkout.invoiceHint'));
function goInvoice() {
    uni.navigateTo({ url: '/pkg-order/pages/invoice-apply' });
}

// 自提点相关 state
const shippingCategory = ref<ShippingCategory>('shipping');
const activeTab = ref<ShippingCategory>('shipping');
const selectedPickupLocation = ref<PickupLocation | null>(null);
const pickupLocations = ref<PickupLocation[]>([]);
const employeePickupLocations = ref<PickupLocation[]>([]);
const userLocation = ref<{ lat: number; lng: number } | null>(null);
const showPickupSheet = ref(false);
const pickupLoading = ref(false);
// 记录已尝试且无数据的自提类别
const triedEmptyCategories = ref<Set<ShippingCategory>>(new Set());

// 服务类店铺预约到店时间：仅这些行业需要选时间（零售/生鲜走快递或自提，不强制预约）
const SERVICE_INDUSTRIES = ['entertainment', 'beauty', 'hotel', 'service', 'education'];
const currentIndustryType = computed(() => {
    const hit = (tenant.shopChannels || []).find((x: any) => x.code === tenant.tenantCode);
    return hit?.industryType || '';
});
const isServiceTenant = computed(() => SERVICE_INDUSTRIES.includes(currentIndustryType.value));
/** 可选时段：10:00 - 21:30，每 30 分钟一档 */
const timeSlots = (() => {
    const out: string[] = [];
    for (let m = 10 * 60; m <= 21 * 60 + 30; m += 30) {
        out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    }
    return out;
})();
const appointmentDate = ref('');
const appointmentTime = ref('');
const appointmentTimeIndex = computed(() => Math.max(0, timeSlots.indexOf(appointmentTime.value)));
const todayStr = computed(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
});
function onAppointmentDate(e: any) {
    appointmentDate.value = e.detail.value || '';
}
function onAppointmentTime(e: any) {
    appointmentTime.value = timeSlots[Number(e.detail.value)] || '';
}
/** 提交前把预约时间写入订单自定义字段；未选择时提示并中断 */
async function persistAppointment(): Promise<boolean> {
    if (!isServiceTenant.value) return true;
    if (!appointmentDate.value || !appointmentTime.value) {
        ui.showToast('请选择预约到店日期和时间');
        return false;
    }
    await setOrderCustomFields({ appointmentDate: appointmentDate.value, appointmentTime: appointmentTime.value });
    return true;
}

// 当前订单商品的 Profile 约束（从 cart.order.lines.productVariant.customFields 提取）
const orderShippingProfileIds = ref<string[]>([]);
const orderPaymentProfileIds = ref<string[]>([]);

// 从购物车商品提取 Profile IDs（去重）
function extractProfileIds() {
    const lines = cart.order?.lines || [];
    const spSet = new Set<string>();
    const ppSet = new Set<string>();
    for (const line of lines) {
        const cf = (line.productVariant as any)?.customFields;
        if (cf?.shippingProfileId) spSet.add(cf.shippingProfileId);
        if (cf?.paymentProfileId) ppSet.add(cf.paymentProfileId);
    }
    orderShippingProfileIds.value = [...spSet];
    orderPaymentProfileIds.value = [...ppSet];
}

// 拆单：按支付档案分组购物车商品
// 返回 { profileId -> lines[] }，保留插入顺序
interface PayGroup {
    profileId: string;      // 无支付档案时为空字符串
    lines: any[];
    paymentMethod: string;  // 该组使用的支付方式
}

/**
 * 将购物车商品按支付档案分组。同一档案下的商品属于同一支付方式组。
 * 无支付档案的商品归入 '' 组（使用当前选中的支付方式）。
 */
function groupLinesByPaymentProfile(): PayGroup[] {
    const lines = cart.order?.lines || [];
    const map = new Map<string, any[]>();
    for (const line of lines) {
        const cf = (line.productVariant as any)?.customFields;
        const key = cf?.paymentProfileId || '';
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(line);
    }
    const groups: PayGroup[] = [];
    for (const [profileId, profileLines] of map) {
        groups.push({ profileId, lines: profileLines, paymentMethod: '' });
    }
    return groups;
}

// 需要拆分的组数（支付档案数 > 1 时拆分）
const paymentGroupCount = computed(() => {
    const lines = cart.order?.lines || [];
    const ppSet = new Set<string>();
    for (const line of lines) {
        const cf = (line.productVariant as any)?.customFields;
        ppSet.add(cf?.paymentProfileId || '');
    }
    return ppSet.size;
});

// 优惠券相关
const showCouponPicker = ref(false);
const myCouponsList = ref<any[]>([]);
const selectedCouponCode = ref('');
const applyingCoupon = ref(false);

const balanceYuan = computed(() => (balance.value / 100).toFixed(2));
// ===== 余额不足预检 =====
const payTotal = computed(() => cart.order?.totalWithTax || 0);
const balanceInsufficient = computed(
    () => selectedPayment.value === 'balance-pay' && payTotal.value > balance.value,
);
const deficitYuan = computed(() =>
    balanceInsufficient.value ? ((payTotal.value - balance.value) / 100).toFixed(2) : '0',
);
function goRecharge() {
    uni.navigateTo({ url: '/pkg-user/pages/recharge' });
}
// ===== 会员等级权益展示（阶段39） =====
// 注：播种数据 Promotion name（'金卡及以上专属95折'，dev-server/china-data）仅影响演示文案，展示已按 order.discounts 逐行动态渲染，不再依赖特定 name。
const memberInfo = ref<any>(null);
const hasMemberInfo = computed(() => !!memberInfo.value);
// 专属折扣展示（specialDiscountRate 千分比：50=5%优惠→95折；0=无）
const memberDiscountLabel = computed(() => {
    const rate = memberInfo.value?.specialDiscountRate ?? 0;
    if (!rate) return t('checkout.none');
    return t('memberCenter.discountValue', { zhe: (1000 - rate) / 10, off: rate / 10 });
});
// 会员可享权益摘要（仅展示有值/有意义的项）
const memberBenefits = computed(() => {
    const mi = memberInfo.value;
    if (!mi) return [];
    const list: string[] = [];
    if ((mi.specialDiscountRate ?? 0) > 0) list.push(t('checkout.memberExclusive', { label: memberDiscountLabel.value }));
    if ((mi.pointsMultiplier ?? 1000) > 1000) list.push(t('checkout.pointsMultiplier', { n: (mi.pointsMultiplier / 1000).toFixed(1) }));
    if ((mi.redeemDiscountRate ?? 1000) > 1000) list.push(t('checkout.redeemEnhanced'));
    return list;
});
// 订单折扣合计（元）：order.discounts 全部行求和（含会员等级折扣、优惠券等），仅用于判断是否渲染折扣行，各项明细由汇总区逐行动态展示
const memberDiscountYuan = computed(() => {
    const discounts = cart.order?.discounts || [];
    const total = discounts.reduce((sum: number, d: any) => sum + Math.abs(d.amountWithTax || 0), 0);
    return (total / 100).toFixed(2);
});

// ===== 积分抵扣（与余额可混合） =====
const myPoints = ref(0);
const redeemPointsInput = ref('');
const applyingPoints = ref(false);
// 积分抵现累计额（分）：每次 redeemPoints 后订单价下降的差额累加
const pointsDiscountAccum = ref(0);
const pointsEnabled = computed(() => myPoints.value > 0 && !!cart.order?.id);
const pointsDiscountYuan = computed(() => pointsDiscountAccum.value);
async function applyPointsRedeem() {
    const pts = Math.floor(Number(redeemPointsInput.value));
    if (!pts || pts > myPoints.value) { ui.showToast(t('pointsMall.insufficientPoints')); return; }
    if (applyingPoints.value) return;
    applyingPoints.value = true;
    if (!cart.order?.id) { ui.showToast(t('checkout.orderNotCreated')); applyingPoints.value = false; return; }
    const prevTotal = cart.order?.totalWithTax || 0;
    try {
        ui.showLoading();
        await redeemPoints(pts);
        // 重算价后刷新订单，同步余额预检
        const orderRes: any = await getActiveOrder();
        if (orderRes.activeOrder) {
            cart.setOrder(orderRes.activeOrder);
            const newTotal = orderRes.activeOrder.totalWithTax || 0;
            pointsDiscountAccum.value += Math.max(0, prevTotal - newTotal);
        }
        ui.hideLoading();
        ui.showToast(t('checkout.deducted'), 'success');
        redeemPointsInput.value = '';
    } catch (e: any) { ui.hideLoading(); ui.showToast(e.message || t('checkout.deductFailed'), 'error'); }
    applyingPoints.value = false;
}
// 商品总额：使用 linePriceWithTax（原始行价，未扣折扣）求和，
// 因为 subTotalWithTax 已包含分摊折扣，直接用会导致折扣被重复计算。
const originalSubTotalYuan = computed(() => {
    const lines = cart.order?.lines || [];
    const total = lines.reduce((sum: number, l: any) => sum + (l.linePriceWithTax || 0), 0);
    return (total / 100).toFixed(2);
});
const shippingFee = computed(() => {
    return cart.formatPrice(cart.order?.shippingWithTax || 0);
});

// 优惠券：未使用的券
const unusedCoupons = computed(() => myCouponsList.value.filter((c: any) => (c.status || '').toUpperCase() === 'UNUSED'));
// 当前订单已应用的优惠码（coupon-plugin 写入 order.customFields.couponCode）
const appliedCouponCode = computed(() => {
    return (cart.order as any)?.customFields?.couponCode || '';
});
// 当前 tab 对应的自提点列表
const currentPickupLocations = computed(() =>
    shippingCategory.value === 'employee-pickup' ? employeePickupLocations.value : pickupLocations.value
);

// 判断所有自提方式是否都无数据（用于决定是否显示联系客服）
const allPickupTabsEmpty = computed(() => {
    const pickupCats = shippingTabs.value
        .filter(t => t.category !== 'shipping')
        .map(t => t.category);
    if (pickupCats.length === 0) return false;
    return pickupCats.every(cat => triedEmptyCategories.value.has(cat));
});

// 已选自提点距离显示
const pickupDistance = computed(() => {
    if (!userLocation.value || !selectedPickupLocation.value?.coordinates) return null;
    const dist = haversineDistance(
        userLocation.value.lat,
        userLocation.value.lng,
        selectedPickupLocation.value.coordinates.lat,
        selectedPickupLocation.value.coordinates.lng
    );
    return dist < 1 ? `${Math.round(dist * 1000)}m` : `${dist.toFixed(1)}km`;
});

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getPaymentIcon(code: string): string {
    if (isWechatpayMethod(code)) return '💳';
    if (isCodPaymentMethod(code)) return '📦';
    const icons: Record<string, string> = { 'alipay': '💰', 'balance-pay': '💵', 'aggregate-pay': '🧾' };
    return icons[code] || '💳';
}

function categorizeShipping(sm: any): ShippingCategory {
    if (sm.code === 'store-pickup') return 'store-pickup';
    if (sm.code === 'pickup-point') return 'point-pickup';
    if (sm.code === 'employee-pickup') return 'employee-pickup';
    return 'shipping';
}

function tabLabel(cat: ShippingCategory): string {
    const keyMap: Record<ShippingCategory, string> = {
        shipping: 'checkout.shippingMethod.shipping',
        'store-pickup': 'checkout.shippingMethod.store',
        'point-pickup': 'checkout.shippingMethod.point',
        'employee-pickup': 'checkout.shippingMethod.employee',
    };
    return keyMap[cat] ? t(keyMap[cat]) : t('checkout.shipping');
}

// 按租户启用的配送方式分组为 Tab
const shippingTabs = computed(() => {
    const tabs: { category: ShippingCategory; label: string; method: any }[] = [];
    for (const sm of shippingMethods.value) {
        const cat = categorizeShipping(sm);
        if (!tabs.find(t => t.category === cat)) {
            tabs.push({ category: cat, label: tabLabel(cat), method: sm });
        }
    }
    return tabs;
});

function getLocationWithTimeout(ms: number): Promise<{ lat: number; lng: number } | null> {
    return new Promise(resolve => {
        const timer = setTimeout(() => resolve(null), ms);
        uni.getLocation({
            type: 'gcj02',
            success: (res: any) => { clearTimeout(timer); resolve({ lat: res.latitude, lng: res.longitude }); },
            fail: () => { clearTimeout(timer); resolve(null); },
        });
    });
}

async function resolveLocation(): Promise<{ lat: number; lng: number } | null> {
    const pos = await getLocationWithTimeout(3000);
    if (pos) { userLocation.value = pos; return pos; }
    const tenantStore = useTenantStore();
    if (tenantStore.defaultLocation) return tenantStore.defaultLocation;
    return null;
}

// 切换 Tab
async function switchTab(category: ShippingCategory) {
    activeTab.value = category;
    shippingCategory.value = category;
    selectedPickupLocation.value = null;

    const tab = shippingTabs.value.find(t => t.category === category);
    if (!tab) return;
    selectedShipping.value = tab.method.id;

    if (category === 'shipping') {
        // 快递方式：同步 shipping method 到后端，并用返回值更新订单（含运费）
        try {
            const res: any = await setOrderShippingMethod([tab.method.id]);
            if (res?.setOrderShippingMethod?.id) cart.setOrder(res.setOrderShippingMethod);
        } catch (e) { console.warn('[checkout] setOrderShippingMethod failed', e); }
        return;
    }

    // 清空旧数据 + 进入加载态
    pickupLoading.value = true;
    if (category === 'employee-pickup') {
        employeePickupLocations.value = [];
    } else {
        pickupLocations.value = [];
    }

    const location = await resolveLocation();
    if (category === 'employee-pickup') {
        try {
            const res: any = await getEmployeePickupLocations(location);
            employeePickupLocations.value = res.employeePickupLocations || [];
            if (employeePickupLocations.value.length > 0) {
                selectedPickupLocation.value = employeePickupLocations.value[0];
                triedEmptyCategories.value.delete(category);
            } else {
                triedEmptyCategories.value.add(category);
            }
        } catch (e) { console.warn('[checkout] load employeePickupLocations failed', e); triedEmptyCategories.value.add(category); }
    } else {
        const type = category === 'store-pickup' ? 'store' : 'point';
        // Profile 级自提点过滤：优先按商品 Profile 关联的自提点交集过滤
        const profileIds = orderShippingProfileIds.value;
        let usedProfileFilter = false;
        if (profileIds.length > 0) {
            try {
                const [locRes, constrainedRes]: any = await Promise.all([
                    getEligiblePickupLocationsByProfile(profileIds),
                    checkPickupLocationConstraint(profileIds),
                ]);
                const constrained = constrainedRes?.checkPickupLocationConstraint === true;
                const profileLocs = (locRes?.eligiblePickupLocationsByProfile || [])
                    .filter((l: any) => !type || l.type === type);
                if (constrained) {
                    // Profile 约束了自提点：直接用交集结果（即使为空也展示"无可用"）
                    pickupLocations.value = profileLocs as PickupLocation[];
                    usedProfileFilter = true;
                    if (pickupLocations.value.length > 0) {
                        selectedPickupLocation.value = pickupLocations.value[0];
                        triedEmptyCategories.value.delete(category);
                    } else {
                        triedEmptyCategories.value.add(category);
                    }
                }
                // constrained=false → 未约束，回退到全量查询
            } catch (e) { console.warn('[checkout] Profile 级自提点过滤失败，回退到全量', e); }
        }
        if (!usedProfileFilter) {
            try {
                const res: any = await getPickupLocations(type, location);
                pickupLocations.value = res.pickupLocations || [];
                if (pickupLocations.value.length > 0) {
                    selectedPickupLocation.value = pickupLocations.value[0];
                    triedEmptyCategories.value.delete(category);
                } else {
                    triedEmptyCategories.value.add(category);
                }
            } catch (e) { console.warn('[checkout] load pickupLocations failed', e); triedEmptyCategories.value.add(category); }
        }
    }
    pickupLoading.value = false;
    // 同步 shipping method 到后端，并用返回值更新订单（含运费）
    try {
        const res: any = await setOrderShippingMethod([tab.method.id]);
        if (res?.setOrderShippingMethod?.id) cart.setOrder(res.setOrderShippingMethod);
    } catch (e) { console.warn('[checkout] setOrderShippingMethod failed', e); }
}

// 弹窗选中回调
function onPickupSelect(loc: PickupLocation) {
    selectedPickupLocation.value = loc;
}

// 非微信平台联系客服（回退提示）
function contactSupport() {
    uni.showModal({
        title: t('checkout.contactSupportTitle'),
        content: t('checkout.contactSupportContent'),
        showCancel: false,
        confirmText: t('productDetail.gotIt'),
    });
}

// ===== 收货地址管理 =====
function emptyAddressForm() {
    return { fullName: '', phoneNumber: '', streetLine1: '', streetLine2: '', city: '', province: '', district: '', postalCode: '', countryCode: 'CN', defaultShippingAddress: false };
}

// 省市区显示文本
function regionText(form: any): string {
    if (form.province) {
        return [form.province, form.city, form.district].filter(Boolean).join(' ');
    }
    return '';
}

// 打开省市区选择器
function openRegionPicker(target: 'inline' | 'modal') {
    regionTarget.value = target;
    showRegionPicker.value = true;
}

// 省市区选择确认
function onRegionConfirm(region: { province: string; city: string; district: string }) {
    const form = regionTarget.value === 'inline' ? address.value : addressForm.value;
    form.province = region.province;
    form.city = region.city;
    form.district = region.district;
}

// 合并区+详细地址为 streetLine1（发送给后端时使用）
function buildStreetLine1(form: any): string {
    if (form.district) {
        return `${form.district} ${form.streetLine1}`.trim();
    }
    return form.streetLine1;
}

// 重新加载客户地址列表
async function reloadCustomerAddresses() {
    try {
        const custRes: any = await getActiveCustomer();
        customerAddresses.value = custRes.activeCustomer?.addresses || [];
    } catch (e) { console.warn('[checkout] reloadCustomerAddresses failed', e); }
}

// 选择地址（点击列表项）
function chooseAddress(addr: any) {
    selectedAddress.value = addr;
    showAddressPicker.value = false;
}

// 打开新增地址表单
function openAddForm() {
    editingAddressId.value = '';
    addressForm.value = emptyAddressForm();
    showAddressForm.value = true;
}

// 打开编辑地址表单
function openEditForm(addr: any) {
    editingAddressId.value = addr.id;
    // 尝试从 streetLine1 中提取区名（格式："区名 详细地址"）
    let district = '';
    let detailLine = addr.streetLine1 || '';
    const streetParts = detailLine.split(' ');
    if (streetParts.length > 1 && streetParts[0].endsWith('区')) {
        district = streetParts[0];
        detailLine = streetParts.slice(1).join(' ');
    }
    addressForm.value = {
        fullName: addr.fullName || '',
        phoneNumber: addr.phoneNumber || '',
        province: addr.province || '',
        city: addr.city || '',
        district,
        streetLine1: detailLine,
        streetLine2: addr.streetLine2 || '',
        postalCode: addr.postalCode || '',
        countryCode: addr.country?.code || 'CN',
        defaultShippingAddress: addr.defaultShippingAddress || false,
    };
    showAddressForm.value = true;
}

// 保存地址表单（新增或编辑）
async function saveAddressForm() {
    if (!addressForm.value.fullName || !addressForm.value.phoneNumber || !addressForm.value.streetLine1) {
        ui.showToast(t('addresses.requiredMissing'));
        return;
    }
    try {
        ui.showLoading();
        const payload = { ...addressForm.value, streetLine1: buildStreetLine1(addressForm.value) };
        delete (payload as any).district;
        if (editingAddressId.value) {
            await updateCustomerAddress({ id: editingAddressId.value, ...payload });
        } else {
            await createCustomerAddress(payload);
        }
        ui.showToast(t('addresses.saveSuccess'), 'success');
        showAddressForm.value = false;
        await reloadCustomerAddresses();
        // 如果当前没有选中地址，选第一个
        if (!selectedAddress.value && customerAddresses.value.length > 0) {
            selectedAddress.value = customerAddresses.value.find((a: any) => a.defaultShippingAddress) || customerAddresses.value[0];
        } else if (selectedAddress.value && editingAddressId.value === selectedAddress.value.id) {
            // 编辑了当前选中地址，同步更新
            const updated = customerAddresses.value.find((a: any) => a.id === editingAddressId.value);
            if (updated) selectedAddress.value = updated;
        }
    } catch (e: any) { ui.showToast(e.message); }
    ui.hideLoading();
}

// 内嵌新增表单保存（无地址时）
async function saveNewAddress() {
    if (!address.value.fullName || !address.value.phoneNumber || !address.value.streetLine1) {
        ui.showToast(t('addresses.requiredMissing'));
        return;
    }
    try {
        ui.showLoading();
        const payload = { ...address.value, streetLine1: buildStreetLine1(address.value) };
        delete (payload as any).district;
        const res: any = await createCustomerAddress(payload);
        ui.showToast(t('addresses.saveSuccess'), 'success');
        await reloadCustomerAddresses();
        // 选中刚创建的地址
        if (res?.createCustomerAddress) {
            selectedAddress.value = res.createCustomerAddress;
        } else if (customerAddresses.value.length > 0) {
            selectedAddress.value = customerAddresses.value[customerAddresses.value.length - 1];
        }
        // 清空内嵌表单
        address.value = { fullName: '', phoneNumber: '', streetLine1: '', streetLine2: '', city: '', province: '', district: '', postalCode: '', countryCode: 'CN', defaultShippingAddress: true };
    } catch (e: any) { ui.showToast(e.message); }
    ui.hideLoading();
}

// 删除地址
function deleteAddress(id: string) {
    uni.showModal({
        title: t('common.confirm'),
        content: t('addresses.deleteConfirm'),
        success: async (res: any) => {
            if (res.confirm) {
                try {
                    ui.showLoading();
                    await deleteCustomerAddress(id);
                    ui.showToast(t('addresses.deleted'), 'success');
                    await reloadCustomerAddresses();
                    // 如果删除的是当前选中地址，切换到默认或第一个
                    if (selectedAddress.value?.id === id) {
                        selectedAddress.value = customerAddresses.value.find((a: any) => a.defaultShippingAddress) || customerAddresses.value[0] || null;
                    }
                } catch (e: any) { ui.showToast(e.message); }
                ui.hideLoading();
            }
        }
    });
}

// 设为默认地址
async function setDefaultAddress(addr: any) {
    try {
        ui.showLoading();
        await updateCustomerAddress({ id: addr.id, defaultShippingAddress: true });
        ui.showToast(t('addresses.defaultSet'), 'success');
        await reloadCustomerAddresses();
        // 同步当前选中地址
        if (selectedAddress.value?.id === addr.id) {
            selectedAddress.value = customerAddresses.value.find((a: any) => a.id === addr.id) || selectedAddress.value;
        }
    } catch (e: any) { ui.showToast(e.message); }
    ui.hideLoading();
}

onMounted(() => {
    const applied = uni.getStorageSync('invoice_applied_hint');
    if (applied) invoiceHintOverride.value = String(applied);
});

function syncBatchItemForTenant() {
    if (!batchMode.value) return;
    const state = getBatchState();
    if (!state) {
        batchMode.value = false;
        batchItem.value = null;
        return;
    }
    // 优先按当前租户匹配 pending 项；租户尚未初始化时沿用批次 currentIndex
    let idx = -1;
    if (tenant.tenantCode) {
        idx = state.items.findIndex((it) => it.tenantCode === tenant.tenantCode && it.status === 'pending');
        if (idx < 0) idx = state.items.findIndex((it) => it.tenantCode === tenant.tenantCode);
    }
    if (idx < 0) idx = Math.min(Math.max(state.currentIndex, 0), state.items.length - 1);
    const item = state.items[idx];
    if (tenant.tenantCode && item.tenantCode !== tenant.tenantCode) {
        // 当前租户不在批次中：视为普通结算
        batchMode.value = false;
        batchItem.value = null;
        return;
    }
    state.currentIndex = idx;
    saveBatchState(state);
    batchItem.value = item;
    batchIndex.value = idx;
    batchTotal.value = state.items.length;
}

onLoad((query: any) => {
    batchMode.value = String(query?.batch || '') === '1';
    if (!batchMode.value) return;
    if (!getBatchState()) {
        batchMode.value = false;
        return;
    }
    syncBatchItemForTenant();
});

// App.onLaunch 的 initTenant 是异步的：onLoad 时 tenantCode 可能还没就绪，就绪后再校准批次项
watch(() => tenant.tenantCode, () => {
    if (batchMode.value) syncBatchItemForTenant();
});

onMounted(async () => {
    // 加载租户 channel 配置（employeePickupMode、defaultLocation）
    await tenant.loadChannelConfig();
    // 加载我的优惠券（用于结算页选择）
    loadMyCoupons();
    // 加载会员等级权益（独立于下单初始化，用户已登录即展示，不与结算流程耦合）
    loadMemberInfo();
    // Load saved addresses
    try { const custRes: any = await getActiveCustomer(); customerAddresses.value = custRes.activeCustomer?.addresses || []; if (customerAddresses.value.length > 0) { selectedAddress.value = customerAddresses.value.find((a: any) => a.defaultShippingAddress) || customerAddresses.value[0]; } } catch (e) { uni.showToast({ title: t('checkout.addressLoadFailed'), icon: 'none' }); }
    try {
        // 先加载 active order，提取商品的 Profile 约束
        const orderRes: any = await getActiveOrder();
        if (orderRes.activeOrder) cart.setOrder(orderRes.activeOrder);
        // 回填已保存的预约到店时间（订单自定义字段）
        const savedCf = orderRes.activeOrder?.customFields || {};
        if (savedCf.appointmentDate) appointmentDate.value = savedCf.appointmentDate;
        if (savedCf.appointmentTime) appointmentTime.value = savedCf.appointmentTime;
        extractProfileIds();

        const [shipRes, payRes]: any = await Promise.all([getEligibleShippingMethods(), getEligiblePaymentMethods()]);
        let shipList = shipRes.eligibleShippingMethods || [];

        // Profile 级配送方式过滤：仅保留商品 Profile 交集允许的配送方式
        if (orderShippingProfileIds.value.length > 0) {
            try {
                const profileShipRes: any = await getEligibleShippingMethodsByProfile(orderShippingProfileIds.value);
                const allowedCodes = new Set((profileShipRes?.eligibleShippingMethodsByProfile || []).map((m: any) => m.code));
                shipList = shipList.filter((sm: any) => allowedCodes.has(sm.code));
            } catch (e) { console.warn('[checkout] Profile 级配送方式过滤失败，回退到全量', e); }
        }
        shippingMethods.value = shipList;

        // 支付方式
        let payList = (payRes.eligiblePaymentMethods || []).filter((p: any) => p.isEligible);

        // Profile 级支付方式过滤
        if (orderPaymentProfileIds.value.length > 0) {
            try {
                const profilePayRes: any = await getEligiblePaymentMethodsByProfile(orderPaymentProfileIds.value);
                const allowedPayCodes = new Set((profilePayRes?.eligiblePaymentMethodsByProfile || []).map((m: any) => m.code));
                if (allowedPayCodes.size > 0) {
                    payList = payList.filter((p: any) => allowedPayCodes.has(p.code));
                }
            } catch (e) { console.warn('[checkout] Profile 级支付方式过滤失败，回退到全量', e); }
        } else {
            // 无商品级支付档案 → 租户启用中的支付档案并集（见 docs/projects/vendure/12-payment-rules.md）；
            // 接口返回空数组 = 租户停用了全部档案，不再回退全量；仅接口失败时回退全量
            try {
                const channelPayRes: any = await getPaymentMethodsForChannel();
                const allowedPayCodes = new Set((channelPayRes?.resolvePaymentMethodsForChannel || []).map((m: any) => m.code));
                payList = payList.filter((p: any) => allowedPayCodes.has(p.code));
            } catch (e) { console.warn('[checkout] 渠道支付方式过滤失败，回退到全量', e); }
        }

        // 分端支付方案：微信支付系按端兜底链（小程序 wechatpay-mp → 公众号 wechatpay-jsapi → H5 wechatpay-h5），
        // 只保留当前运行环境首个可用的微信支付方式
        payList = filterWechatMethodsForRuntime(payList);

        const seen = new Set<string>();
        paymentMethods.value = payList.filter((p: any) => {
            if (seen.has(p.code)) return false;
            seen.add(p.code);
            return true;
        });
        if (paymentMethods.value.length > 0) selectedPayment.value = paymentMethods.value[0].code;
        // 默认选中第一个 Tab
        if (shippingTabs.value.length > 0) {
            await switchTab(shippingTabs.value[0].category);
        }
    } catch (e) { console.error(e); }
});

// ===== 优惠券 =====
async function loadMyCoupons() {
    try {
        const res: any = await getMyCoupons();
        myCouponsList.value = res.myCoupons || [];
    } catch (e) { console.warn('[checkout] loadMyCoupons failed', e); }
}

// 会员等级权益 + 余额（独立加载，任一失败不影响结算主流程）
async function loadMemberInfo() {
    try {
        const balRes: any = await getMyBalance();
        balance.value = balRes.myRechargeBalance || 0;
    } catch (e) {}
    try {
        const miRes: any = await getMyMemberInfo();
        myPoints.value = miRes?.myMemberInfo?.points || 0;
        memberInfo.value = miRes?.myMemberInfo || null;
    } catch (e) {}
}

function openCouponPicker() {
    selectedCouponCode.value = appliedCouponCode.value || '';
    showCouponPicker.value = true;
    if (myCouponsList.value.length === 0) loadMyCoupons();
}

function selectCoupon(mc: any) {
    selectedCouponCode.value = mc.code;
}

async function confirmCoupon() {
    if (!selectedCouponCode.value) { ui.showToast(t('checkout.couponRequired')); return; }
    if (!cart.order?.id) { ui.showToast(t('checkout.orderNotCreated')); return; }
    if (applyingCoupon.value) return;
    applyingCoupon.value = true;
    try {
        ui.showLoading();
        // applyCouponToOrder 直接作用于当前活动订单；成功返回 Order，失败抛错（含 COUPON_SCOPE_MISMATCH等）
        await applyCouponToOrder(selectedCouponCode.value);
        // 刷新 activeOrder 获取更新后的 customFields.couponCode 与最新折扣
        const orderRes: any = await getActiveOrder();
        if (orderRes.activeOrder) {
            cart.setOrder(orderRes.activeOrder);
        }
        ui.showToast(t('checkout.couponApplied'), 'success');
        showCouponPicker.value = false;
    } catch (e: any) {
        ui.showToast(couponErrorMessage(e));
    }
    ui.hideLoading();
    applyingCoupon.value = false;
}

async function removeAppliedCoupon() {
    if (!appliedCouponCode.value) return;
    if (!cart.order?.id) return;
    try {
        ui.showLoading();
        await clearCouponFromOrder();
        // 刷新订单获取最新折扣信息
        const orderRes: any = await getActiveOrder();
        if (orderRes.activeOrder) cart.setOrder(orderRes.activeOrder);
        ui.showToast(t('checkout.removed'), 'success');
        showCouponPicker.value = false;
    } catch (e: any) { ui.showToast(e.message); }
    ui.hideLoading();
}

function formatCouponAmount(mc: any): string {
    const tpl = mc.template || {};
    if (tpl.type === 'FREE_SHIPPING') return t('promotion.freeShipping');
    if (tpl.type === 'PERCENT') {
        const zhe = tpl.discountValue / 10;
        return t('promotion.percentOff', { zhe, off: 100 - tpl.discountValue });
    }
    return (tpl.discountValue / 100).toString();
}

function formatCouponCondition(mc: any): string {
    const tpl = mc.template || {};
    const minSpend = tpl.minSpend ? tpl.minSpend / 100 : 0;
    if (tpl.type === 'FREE_SHIPPING') return t('promotion.freeShipping');
    if (tpl.type === 'FULL') return t('checkout.noThresholdDirect');
    if (!minSpend) return t('productDetail.noThreshold');
    return t('productDetail.spendThreshold', { amount: minSpend });
}

/** 后端优惠券应用失败的友好提示映射（key 为 GraphQL 错误码，value 为 i18n key，避免透出英文错误串） */
const COUPON_ERROR_MAP: Record<string, string> = {
    COUPON_SCOPE_MISMATCH: 'promotion.couponScopeMismatch',
};

/** 从 GraphQL 抛错对象中提取错误码 */
function extractCouponErrorCode(e: any): string {
    const errors = e?.response?.errors || e?.errors || [];
    for (const er of errors) {
        const code = er?.extensions?.code;
        if (code) return code;
    }
    const msg = String(e?.message || '');
    for (const key of Object.keys(COUPON_ERROR_MAP)) {
        if (msg.includes(key)) return key;
    }
    return '';
}

/** 将后端 coupon 应用错误（抛错对象或 result.error 字符串）映射为友好提示 */
function couponErrorMessage(e: any): string {
    if (typeof e === 'string') {
        return COUPON_ERROR_MAP[e] ? t(COUPON_ERROR_MAP[e]) : (e || t('checkout.couponUnavailable'));
    }
    const code = extractCouponErrorCode(e);
    if (code && COUPON_ERROR_MAP[code]) return t(COUPON_ERROR_MAP[code]);
    return e?.message || t('checkout.couponUnavailable');
}

/**
 * 为当前 active order 设置地址/自提点 + 配送方式（供单订单与拆单复用）
 * 返回是否成功（校验失败时为 false）
 */
async function prepareOrderAddressAndShipping(): Promise<boolean> {
    if (shippingCategory.value === 'shipping') {
        // 邮寄方式：设置收货地址
        if (!selectedAddress.value) {
            // 没有已选地址，尝试用内嵌表单数据
            if (!address.value.fullName || !address.value.phoneNumber || !address.value.streetLine1) {
                ui.showToast(t('checkout.addressRequired'));
                return false;
            }
            await setOrderShippingAddress({ ...address.value, streetLine1: buildStreetLine1(address.value) });
        } else {
            // 已有地址，传 id 让后端关联
            await setOrderShippingAddress({
                id: selectedAddress.value.id,
                fullName: selectedAddress.value.fullName,
                phoneNumber: selectedAddress.value.phoneNumber,
                streetLine1: selectedAddress.value.streetLine1,
                streetLine2: selectedAddress.value.streetLine2 || '',
                city: selectedAddress.value.city,
                province: selectedAddress.value.province,
                postalCode: selectedAddress.value.postalCode || '',
                countryCode: selectedAddress.value.country?.code || 'CN',
            });
        }
    } else {
        // 自提方式：设置自提点
        if (!selectedPickupLocation.value) {
            ui.showToast(t('checkout.pickupLocation.select'));
            return false;
        }
        await setOrderPickupLocation(selectedPickupLocation.value.id, shippingCategory.value);
    }
    // Set shipping method
    if (selectedShipping.value) await setOrderShippingMethod([selectedShipping.value]);
    return true;
}

/**
 * 对当前 active order 提交支付（单笔订单的支付落单逻辑）
 * 返回跳转用的订单号（在线支付前最后一笔订单号）
 */
async function payCurrentOrder(method: string): Promise<string> {
    // P4-4 下单埋点
    track('submit_order', { method });
    // payment metadata：openid 由服务端客户档案推导，前端不再传
    const paymentMetadata: Record<string, any> = {};
    // Add payment
    const payRes: any = await addPaymentToOrder(method, paymentMetadata);
    const order = payRes.addPaymentToOrder;
    // 从最新一笔 payment 取 metadata（后端在 payment.metadata 中返回支付参数）
    const lastPayment = order?.payments?.[order.payments.length - 1];
    // balance-pay 无第三方回调：必须真正 Settled 才算成功，否则按失败处理，不得误判成功
    if (method === 'balance-pay') {
        if (order?.state === 'PaymentSettled') {
            track('pay_success', { method, code: order.code, state: order.state });
            return order.code;
        }
        const declined = lastPayment?.state === 'Declined';
        throw new Error(declined ? (lastPayment.errorMessage || t('payment.balanceInsufficientPay')) : t('payment.balancePayIncomplete'));
    }
    // 已结算（如重复提交）：直接返回
    if (order?.state === 'PaymentSettled') {
        track('pay_success', { method, code: order.code, state: order.state });
        return order.code;
    }
    // 货到付款/聚合码：PaymentAuthorized 即代表下单成功（无需调起收银台）
    if (order?.state === 'PaymentAuthorized' && (isCodPaymentMethod(method) || method === 'aggregate-pay')) {
        track('pay_success', { method, code: order.code, state: order.state });
        return order.code;
    }
    // 微信支付（小程序 wx.requestPayment / 公众号 WeixinJSBridge / H5 跳转）在 addPaymentToOrder 后订单
    // 即为 PaymentAuthorized，必须调起收银台，不能提前返回成功；最终结算由 pay-result 轮询确认。
    const result = await handlePayment(method as PaymentMethod, {
        ...lastPayment,
        orderCode: order?.code,
        orderState: order?.state,
    });
    if (result.success) {
        track('pay_success', { method, code: order?.code, state: order?.state });
        return order?.code || '';
    }
    // 支付未发起/用户取消时订单已创建：仍须带订单号进结果页（可继续支付）。
    // 返回空串会让结果页按 fail 展示且无单可查，用户直接卡死。
    ui.showToast(result.message || t('payment.payFailed'));
    return order?.code || '';
}

/**
 * 提交前校验：当前 token 非空，且服务端该渠道 activeOrder 与页面展示订单一致。
 * 防止切租户/闸门异常时把 A 租户订单用 B 租户 token 提交或显示错误价格。
 */
async function verifyOrderChannelBeforeSubmit(): Promise<boolean> {
    const token = String(tenant.token || '').trim();
    if (!token) {
        ui.showToast(t('common.tenantTimeout'));
        return false;
    }
    const expectedId = cart.order?.id;
    if (!expectedId) {
        ui.showToast(t('checkout.orderExpired'));
        return false;
    }
    try {
        const res: any = await getActiveOrderInChannel(token);
        const current = res?.activeOrder;
        if (!isActiveOrderConsistent(expectedId, current)) {
            ui.showToast(t('checkout.orderChanged'));
            if (current) {
                cart.setOrder(current, {
                    tenantCode: tenant.tenantCode,
                    tenantName: tenant.tenantName,
                    channelToken: token,
                });
            }
            return false;
        }
        return true;
    } catch (e: any) {
        ui.showToast(e?.message || t('checkout.orderChanged'));
        return false;
    }
}

/** 批量结算：当前店铺无法结算时跳过，记录 failed 并推进下一家；最后汇总成功/失败结果 */
async function skipBatchItem() {
    const state = getBatchState();
    if (!state) {
        batchMode.value = false;
        return;
    }
    const nextIdx = markBatchItemFailed(state, tenant.tenantCode, 'skipped');
    if (nextIdx >= 0) {
        const next = state.items[nextIdx];
        await openTenantCheckout(next.tenantCode, true, true);
        return;
    }
    const doneCodes = batchDoneCodes(state);
    const failedCount = state.items.filter((it) => it.status === 'failed').length;
    clearBatchState();
    batchMode.value = false;
    batchItem.value = null;
    if (doneCodes.length) {
        const query =
            'codes=' + encodeURIComponent(doneCodes.join(',')) +
            '&status=success' +
            '&batchFailed=' + failedCount;
        uni.redirectTo({ url: '/pkg-order/pages/pay-result?' + query });
    } else {
        uni.showToast({ title: t('checkout.batchAllFailed', { n: failedCount }), icon: 'none', duration: 2500 });
        setTimeout(() => uni.navigateBack({ delta: 1 }), 700);
    }
}

/**
 * 批量结算推进：记录当前租户订单结果，跳到下一家租户结算页。
 * 返回 true 表示已接管跳转（调用方不要再跳 pay-result）。
 * 在线支付由 handlePayment 发起外部跳转，返回后在 pay-result 页面继续下一家。
 */
async function afterBatchItemSubmitted(codes: string[], method: string): Promise<boolean> {
    if (!batchMode.value) return false;
    const state = getBatchState();
    if (!state) {
        batchMode.value = false;
        return false;
    }
    const idx = state.items.findIndex((it) => it.tenantCode === tenant.tenantCode && it.status === 'pending');
    if (idx < 0) return false;
    const cleanCodes = codes.filter(Boolean);
    state.items[idx] = { ...state.items[idx], status: 'done', orderCode: cleanCodes.join(',') };
    const nextIdx = state.items.findIndex((it, i) => i > idx && it.status === 'pending');
    const online = method === 'alipay' || method === 'douyinpay' || isWechatpayMethod(method);
    // 仅 H5 在线支付会跳外部收银台：先让支付跳转发生，返回结果页后再继续下一家；小程序支付在本页完成可直接推进
    let deferToPayResult = false;
    // #ifdef H5
    deferToPayResult = online;
    // #endif
    if (nextIdx >= 0) {
        state.currentIndex = nextIdx;
        saveBatchState(state);
        if (deferToPayResult) return true;
        const next = state.items[nextIdx];
        await openTenantCheckout(next.tenantCode, true, true);
        return true;
    }
    // 最后一家：H5 在线支付保留批次状态给 pay-result 展示多订单列表；其余汇总后清空批次
    const allCodes = batchDoneCodes(state);
    const failedCount = state.items.filter((it) => it.status === 'failed').length;
    if (deferToPayResult) {
        saveBatchState(state);
        return false;
    }
    clearBatchState();
    batchMode.value = false;
    if (allCodes.length) {
        const query =
            'codes=' + encodeURIComponent(allCodes.join(',')) +
            '&status=success' +
            (failedCount > 0 ? '&batchFailed=' + failedCount : '');
        uni.redirectTo({ url: '/pkg-order/pages/pay-result?' + query });
        return true;
    }
    return false;
}

/**
 * 单笔订单提交（无拆单时）
 * @param method 支付方式
 * @param targetUrl 支付成功后的跳转地址（默认 pay-result）
 */
async function submitSingleOrder(method: string, targetUrl?: string) {
    if (method === 'balance-pay' && balanceInsufficient.value) {
        ui.showToast(t('payment.balanceInsufficientRecharge'));
        return;
    }
    const ok = await prepareOrderAddressAndShipping();
    if (!ok) return;
    // Transition to ArrangingPayment
    await transitionOrderToState('ArrangingPayment');
    const code = await payCurrentOrder(method);
    if (await afterBatchItemSubmitted(code ? [code] : [], method)) return;
    const url = targetUrl || '/pkg-order/pages/pay-result';
    uni.redirectTo({ url: `${url}?code=${encodeURIComponent(code)}&status=success` });
}

/**
 * 拆单提交：将购物车按支付档案分组，顺序生成多个独立订单。
 * 顺序：先处理 COD/即时结算组，最后处理在线支付（微信/支付宝）组。
 * 返回所有子订单号
 */
async function submitSplitOrders(groups: PayGroup[]): Promise<string[]> {
    // 各组支付方式解析互不依赖：并行拉取，缩短串行往返
    const resolved: PayGroup[] = await Promise.all(
        groups.map(async (g) => {
            let method = '';
            if (g.profileId) {
                try {
                    const res: any = await getEligiblePaymentMethodsByProfile([g.profileId]);
                    // 分端支付方案：微信支付系按端兜底链只保留当前环境首个可用方式
                    const allowed = filterWechatCodesForRuntime(
                        (res?.eligiblePaymentMethodsByProfile || []).map((m: any) => m.code),
                    );
                    method = allowed[0] || '';
                    // 若该档案允许在线支付，优先用在线支付；否则用第一个
                    const onlineOrder = ['wechatpay', 'alipay', 'douyinpay', 'balance-pay'];
                    const foundOnline = allowed.find((c: string) => onlineOrder.includes(c) || isWechatpayMethod(c));
                    if (foundOnline) method = foundOnline;
                } catch (e) { console.warn('[checkout] resolve group payment method failed', e); }
            }
            return { ...g, paymentMethod: method || selectedPayment.value };
        }),
    );

    // 排序：即时结算（cod/balance-pay）在前，在线支付在后
    const isOnline = (m: string) => m === 'alipay' || m === 'douyinpay' || isWechatpayMethod(m);
    resolved.sort((a, b) => {
        const aOnline = isOnline(a.paymentMethod) ? 1 : 0;
        const bOnline = isOnline(b.paymentMethod) ? 1 : 0;
        return aOnline - bOnline;
    });

    const orderCodes: string[] = [];
    for (let i = 0; i < resolved.length; i++) {
        const group = resolved[i];
        try {
            const isLastOnlineGroup = isOnline(group.paymentMethod) && resolved.slice(i + 1).every(g => !isOnline(g.paymentMethod));
            // 清空购物车，加入该组商品生成独立订单
            await removeAllOrderLines();
            for (const line of group.lines) {
                await addItemToOrder(line.productVariant.id, line.quantity);
            }
            // 重新加载订单以同步运费/配送
            try {
                const orderRes: any = await getActiveOrder();
                if (orderRes.activeOrder) cart.setOrder(orderRes.activeOrder);
            } catch (e) { console.warn('[checkout] reload order for split failed', e); }

            const ok = await prepareOrderAddressAndShipping();
            if (!ok) throw new Error(t('checkout.orderInfoIncomplete'));
            await transitionOrderToState('ArrangingPayment');
            const code = await payCurrentOrder(group.paymentMethod);
            if (code) orderCodes.push(code);

            // 在线支付组：跳转一次支付（最后一笔在线支付跳转后不在本页）
            if (isLastOnlineGroup && isOnline(group.paymentMethod)) {
                // payCurrentOrder 已触发 handlePayment 跳转，直接结束
                break;
            }
        } catch (e) {
            // 中途失败：记录已生成订单号（含当前组已创建但未支付的 active order），
            // 并把本组及后续组商品行交回页面，取消未支付订单后可回填购物车。
            const created = [...orderCodes];
            try {
                const activeRes: any = await getActiveOrder();
                const activeCode = activeRes?.activeOrder?.code;
                if (activeCode && !created.includes(activeCode)) created.push(activeCode);
            } catch { /* 查询失败也要保留已记录订单号 */ }
            const err: any = e instanceof Error ? e : new Error(String(e));
            err.splitCodes = created;
            err.restoreLines = resolved.slice(i).flatMap((g) => g.lines);
            throw err;
        }
    }
    return orderCodes;
}

/**
 * 逐单支付 marketplace 商家子单。
 * 在聚合单支付完成后调用：拉取当前顾客所有 saleSource=marketplace 的子单，
 * 对处于 ArrangingPayment（未支付）的子单，用指定支付方式逐一调用 payMarketplaceSellerOrder。
 * 返回所有成功支付的子单订单号。
 */
interface SellerPayOutcome {
    /** 支付成功的子单号 */
    paid: string[];
    /** 支付失败的子单号：必须交给结果页展示「待支付」，不得被静默吞掉 */
    failed: string[];
    /** 子单清单拉取失败：无法确认剩余子单状态 */
    listUnavailable: boolean;
}

async function payMarketplaceSellerSubOrders(method: string): Promise<SellerPayOutcome> {
    try {
        const res: any = await getMyMarketplaceSellerOrders();
        const subOrders = (res?.myMarketplaceSellerOrders || [])
            .filter((o: any) => o.state === 'ArrangingPayment');
        // 子单互不依赖：并行支付，避免一笔慢单拖住整批
        const results = await Promise.allSettled(subOrders.map(async (sub: any) => {
            // openid 由服务端客户档案推导，前端不再传
            const metadata: Record<string, any> = {};
            const payRes: any = await payMarketplaceSellerOrder(sub.id, method, metadata);
            const result = payRes?.payMarketplaceSellerOrder;
            if (!result || result.errorCode) {
                throw new Error(result?.message || 'seller order pay failed');
            }
            return String(result.code || sub.code);
        }));

        const paid: string[] = [];
        const failed: string[] = [];
        results.forEach((r, idx) => {
            const code = String(subOrders[idx]?.code || '');
            if (r.status === 'fulfilled') {
                if (r.value) paid.push(r.value);
            } else {
                if (code) failed.push(code);
                console.warn('[checkout] seller sub order pay failed', code, r.reason);
            }
        });
        return { paid, failed, listUnavailable: false };
    } catch (e) {
        console.warn('[checkout] payMarketplaceSellerSubOrders failed', e);
        return { paid: [], failed: [], listUnavailable: true };
    }
}

async function submitOrder() {
    if (submitting.value) return;
    submitting.value = true;
    try {
        ui.showLoading();

        // 提交前订单/渠道一致性校验（防串租户价格）
        if (!(await verifyOrderChannelBeforeSubmit())) return;

        // 服务类店铺：先把预约到店时间写入订单，再进入支付/拆单流程
        if (!(await persistAppointment())) return;

        // 是否需要拆单：支付档案数 > 1 时拆分
        const groups = groupLinesByPaymentProfile();
        const needSplit = groups.length > 1;

        // marketplace 聚合单：先复用主流程支付聚合单，再逐单支付各商家子单
        if ((cart.order as any)?.type === 'Aggregate') {
            if (selectedPayment.value === 'balance-pay' && balanceInsufficient.value) {
                ui.showToast(t('payment.balanceInsufficientRecharge'));
                return;
            }
            const ok = await prepareOrderAddressAndShipping();
            if (!ok) return;
            await transitionOrderToState('ArrangingPayment');
            const aggregateCode = await payCurrentOrder(selectedPayment.value);
            const sellerPay = await payMarketplaceSellerSubOrders(selectedPayment.value);
            const allCodes = [aggregateCode, ...sellerPay.paid].filter(Boolean);
            if (await afterBatchItemSubmitted(allCodes, selectedPayment.value)) return;
            if (sellerPay.failed.length > 0) {
                // 部分子单支付失败：所有子单号都进结果页轮询，失败的明确标为「待支付」，
                // 不再吞掉失败直接跳 success。
                const resultCodes = [...allCodes, ...sellerPay.failed].filter(Boolean);
                const query =
                    'codes=' + encodeURIComponent(resultCodes.join(',')) +
                    '&unpaid=' + encodeURIComponent(sellerPay.failed.join(',')) +
                    '&method=' + encodeURIComponent(selectedPayment.value);
                uni.redirectTo({ url: '/pkg-order/pages/pay-result?' + query });
            } else if (allCodes.length > 0) {
                const warn = sellerPay.listUnavailable ? '&warn=seller-list-unavailable' : '';
                uni.redirectTo({ url: '/pkg-order/pages/pay-result?codes=' + encodeURIComponent(allCodes.join(',')) + warn });
            }
            return;
        }

        if (!needSplit) {
            // 单笔订单：沿用原有逻辑
            await submitSingleOrder(selectedPayment.value);
        } else {
            // 拆单：先取可用支付方式全集（用于解析每组支付方式时的兜底）
            const payRes: any = await getEligiblePaymentMethods();
            const availableMethods = (payRes.eligiblePaymentMethods || []).filter((p: any) => p.isEligible);
            const codes = await submitSplitOrders(groups, availableMethods);
            if (await afterBatchItemSubmitted(codes, selectedPayment.value)) return;
            // 全部即时结算（无在线支付跳转）时，统一跳转结果页
            if (codes.length > 0) {
                uni.redirectTo({ url: '/pkg-order/pages/pay-result?codes=' + encodeURIComponent(codes.join(',')) + '&status=success' });
            }
        }
    } catch (e: any) {
        if (e?.splitCodes) {
            // 拆单中途失败：展示已生成订单号与「取消未支付订单」入口，不再只弹一条 toast
            splitFailureCodes.value = e.splitCodes;
            splitRestoreLines.value = e.restoreLines || [];
        } else {
            ui.showToast(e.message);
        }
    } finally {
        // 无论成功、失败还是提前 return，都必须复位加载态与按钮禁用态
        ui.hideLoading();
        submitting.value = false;
    }
}

/** 拆单中途失败后：取消未支付订单 → 把未购买商品回填购物车 → 回购物车页 */
async function cancelUnpaidAndReturn() {
    if (cancellingSplit.value) return;
    cancellingSplit.value = true;
    ui.showLoading();
    const CANCELLABLE = ['Created', 'AddingItems', 'ArrangingPayment'];
    let failed = 0;
    try {
        for (const code of splitFailureCodes.value || []) {
            try {
                const res: any = await getOrderByCode(code);
                const order = res?.orderByCode;
                // 已支付/已取消的订单不动，只取消仍可取消的未支付单
                if (!order || !CANCELLABLE.includes(order.state)) continue;
                await cancelMyOrder(order.id);
            } catch (e) {
                failed++;
                console.warn('[checkout] cancel unpaid order failed', code, e);
            }
        }
        // 取消成功后再回填：active order 仍处于不可编辑状态时 addItem 会失败
        try {
            await removeAllOrderLines();
            for (const line of splitRestoreLines.value) {
                await addItemToOrder(line.productVariant.id, line.quantity);
            }
        } catch (e) {
            failed++;
            console.warn('[checkout] restore cart after split failure failed', e);
        }
        splitFailureCodes.value = null;
        splitRestoreLines.value = [];
        ui.showToast(failed ? t('checkout.cancelPartial') : t('checkout.cancelDone'));
        if (!failed) uni.switchTab({ url: '/pages/cart/index' });
    } finally {
        ui.hideLoading();
        cancellingSplit.value = false;
    }
}

function goMyOrders() {
    uni.navigateTo({ url: '/pkg-order/pages/orders' });
}
</script>

<style lang="scss" scoped>
.checkout-page {
    padding: 20rpx; padding-bottom: 140rpx;
    &__summary { background: #fff; padding: 20rpx; border-radius: $radius-md; margin-top: 20rpx; }
    &__total { font-size: 36rpx; color: $price-color; font-weight: bold; }
    &__submit { position: fixed; bottom: 20rpx; left: 20rpx; right: 20rpx; height: 90rpx; background: $brand-color; color: #fff; font-size: 32rpx; border-radius: $radius-md; border: none; }
    &__submit[disabled] { opacity: 0.6; }
}
.section {
    background: #fff; padding: 20rpx; border-radius: $radius-md; margin-bottom: 20rpx;
    &__title { font-size: 30rpx; font-weight: bold; margin-bottom: 16rpx; display: block; }
}
.split-notice {
    background: #fff8e6; border: 1rpx solid $brand-color; border-radius: $radius-md;
    padding: 18rpx 20rpx; margin-bottom: 20rpx; font-size: 26rpx; color: #b8860b;
}
.split-failure {
    display: flex; flex-direction: column; gap: 12rpx;
    background: #fff2f0; border: 1rpx solid #ff7875; border-radius: $radius-md;
    padding: 22rpx 20rpx; margin-bottom: 20rpx;
    &__title { font-size: 28rpx; font-weight: bold; color: #cf1322; }
    &__hint { font-size: 24rpx; color: $text-color-secondary; line-height: 1.5; }
    &__codes { font-size: 24rpx; color: $text-color; word-break: break-all; }
    &__btn { height: 72rpx; line-height: 72rpx; font-size: 26rpx; border-radius: $radius-md; background: #cf1322; color: #fff; border: none;
        &[disabled] { opacity: 0.5; } }
    &__skip { font-size: 24rpx; color: $brand-color; text-align: center; padding: 6rpx 0; }
}
.balance-warn {
    display: flex; justify-content: space-between; align-items: center;
    background: #fff2f0; border: 1rpx solid #ff7875; border-radius: $radius-md;
    padding: 18rpx 20rpx; margin-bottom: 20rpx; font-size: 26rpx; color: #cf1322;
    &__btn { color: #cf1322; font-weight: bold; }
}
.points-redeem {
    &__info { margin-bottom: 12rpx; }
    &__hint { font-size: 24rpx; color: #999; margin-left: 12rpx; }
    &__row { display: flex; align-items: center; gap: 16rpx; }
    &__input { flex: 1; height: 72rpx; border-bottom: 1rpx solid $border-color; font-size: 28rpx; }
    &__go { color: $brand-color; font-weight: bold; font-size: 28rpx; padding: 0 10rpx; }
}
.address-block {
    padding: 16rpx 0; position: relative;
    &__top { display: flex; align-items: center; gap: 16rpx; }
    &__name { font-size: 30rpx; font-weight: bold; }
    &__phone { font-size: 26rpx; color: #666; }
    &__tag { font-size: 20rpx; color: $brand-color; border: 1rpx solid $brand-color; padding: 2rpx 12rpx; border-radius: 20rpx; }
    &__detail { font-size: 24rpx; color: $text-color-secondary; display: block; margin-top: 8rpx; }
    &__change { position: absolute; right: 0; top: 16rpx; font-size: 24rpx; color: $brand-color; }
}
.address-form {
    &__tip { font-size: 26rpx; color: $text-color-secondary; margin-bottom: 16rpx; }
    &__check { display: flex; justify-content: space-between; align-items: center; padding: 20rpx 0; font-size: 28rpx; }
    &__save { margin-top: 20rpx; height: 80rpx; background: $brand-color; color: #fff; border: none; border-radius: $radius-md; font-size: 28rpx; }
}
.input { height: 80rpx; border-bottom: 1rpx solid $border-color; font-size: 28rpx; }
.region-row {
    height: 80rpx; border-bottom: 1rpx solid $border-color;
    display: flex; align-items: center; justify-content: space-between;
    font-size: 28rpx; color: #333;
    &__placeholder { color: #999; }
    &__arrow { color: #ccc; font-size: 24rpx; }
}
.addr-modal-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 999; display: flex; align-items: flex-end; }
.addr-modal {
    background: #fff; width: 100%; border-radius: 24rpx 24rpx 0 0; padding: 30rpx; max-height: 80vh; display: flex; flex-direction: column;
    &__head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20rpx; }
    &__title { font-size: 32rpx; font-weight: bold; }
    &__close { font-size: 36rpx; color: #999; padding: 0 10rpx; }
    &__list { flex: 1; max-height: 60vh; }
    &__empty { padding: 60rpx 0; text-align: center; text { font-size: 28rpx; color: #999; } }
    &__fab {
        margin-top: 20rpx; height: 90rpx; background: $brand-color; color: #fff;
        display: flex; align-items: center; justify-content: center; border-radius: $radius-md;
        text { font-size: 30rpx; }
        &--save { background: #07c160; }
    }
}
.addr-option {
    padding: 24rpx 0; border-bottom: 1rpx solid $border-color;
    &.selected { background: #f0ecff; }
    &__top { display: flex; align-items: center; gap: 16rpx; margin-bottom: 8rpx; }
    &__name { font-size: 28rpx; font-weight: bold; }
    &__phone { font-size: 24rpx; color: #666; }
    &__tag { font-size: 20rpx; color: $brand-color; border: 1rpx solid $brand-color; padding: 2rpx 12rpx; border-radius: 20rpx; }
    &__detail { font-size: 24rpx; color: $text-color-secondary; display: block; }
    &__actions { display: flex; gap: 24rpx; margin-top: 12rpx; }
    &__edit { font-size: 24rpx; color: $brand-color; }
    &__del { font-size: 24rpx; color: #999; }
    &__default { font-size: 24rpx; color: #07c160; }
}
.radio-item {
    display: flex; justify-content: space-between; align-items: center; padding: 20rpx 0; border-bottom: 1rpx solid $border-color;
    &.active { color: $brand-color; }
    &__left { display: flex; align-items: center; gap: 12rpx; }
    &__icon { font-size: 36rpx; }
    &__price { color: $text-color-secondary; }
    &__balance { font-size: 24rpx; color: $text-color-secondary; }
}
.summary-row {
    display: flex; justify-content: space-between; padding: 8rpx 0; font-size: 28rpx;
    &--total { padding-top: 16rpx; border-top: 1rpx solid $border-color; margin-top: 8rpx; }
}
.pickup-item {
    padding: 20rpx 0; border-bottom: 1rpx solid $border-color;
    &.active { color: $brand-color; }
    &__name { font-size: 28rpx; font-weight: bold; display: block; }
    &__addr { font-size: 24rpx; color: $text-color-secondary; display: block; margin-top: 6rpx; }
    &__hours { font-size: 24rpx; color: $text-color-secondary; display: block; margin-top: 4rpx; }
}
.pickup-empty {
    padding: 40rpx 0; text-align: center;
    text { font-size: 28rpx; color: $text-color-secondary; display: block; }
    &__title { font-size: 28rpx; color: #333; font-weight: 500; }
    &__hint { font-size: 24rpx; color: $text-color-secondary; margin-top: 8rpx; }
    &__loading { color: #8a8a90; }
    &__actions { display: flex; gap: 20rpx; justify-content: center; margin-top: 24rpx; }
    &__btn {
        height: 72rpx; line-height: 72rpx; padding: 0 32rpx; font-size: 26rpx;
        border-radius: 36rpx; border: 1rpx solid $border-color; background: #fff; color: #333;
        &--primary { background: $brand-color; color: #fff; border-color: $brand-color; }
    }
}
.seg-control {
    display: flex; gap: 8rpx; background: #f7f7f8; padding: 8rpx; border-radius: 8rpx; margin-bottom: 16rpx;
    &__item {
        flex: 1; text-align: center; padding: 16rpx 8rpx; border-radius: 8rpx;
        font-size: 24rpx; color: #8a8a90; transition: all 0.15s;
        &.active { background: #fff; color: #6b4fff; font-weight: 500; box-shadow: 0 1rpx 4rpx rgba(0,0,0,0.06); }
    }
}
.pickup-card {
    padding: 24rpx 0; border-bottom: 1rpx solid $border-color; position: relative;
    &__name { font-size: 28rpx; font-weight: bold; display: block; }
    &__addr { font-size: 24rpx; color: $text-color-secondary; display: block; margin-top: 6rpx; }
    &__meta { display: flex; gap: 20rpx; margin-top: 8rpx; }
    &__hours { font-size: 24rpx; color: $text-color-secondary; }
    &__dist { font-size: 24rpx; color: #ff8a3d; }
    &__change { position: absolute; right: 0; top: 24rpx; font-size: 24rpx; color: $brand-color; }
}
.coupon-entry {
    display: flex; align-items: center; justify-content: space-between;
    &__label { font-size: 30rpx; font-weight: bold; }
    &__right { display: flex; align-items: center; gap: 8rpx; }
    &__discount { font-size: 28rpx; color: $price-color; font-weight: bold; }
    &__count { font-size: 26rpx; color: $brand-color; }
    &__none { font-size: 26rpx; color: #999; }
    &__arrow { font-size: 24rpx; color: #ccc; }
}
.member-benefit {
    &__head { display: flex; align-items: center; justify-content: space-between; }
    &__level { font-size: 30rpx; font-weight: bold; color: $brand-color; }
    &__chips { display: flex; flex-wrap: wrap; gap: 12rpx; margin-top: 12rpx; }
    &__chip { font-size: 22rpx; color: $brand-color; background: #f2eeff; border: 1rpx solid $brand-color; padding: 4rpx 16rpx; border-radius: 24rpx; }
    &__hint { font-size: 24rpx; color: $text-color-secondary; display: block; margin-top: 12rpx; }
}
.coupon-modal {
    &__actions { display: flex; gap: 16rpx; padding: 20rpx 0 0; }
    &__btn {
        flex: 1; height: 88rpx; line-height: 88rpx; text-align: center;
        border-radius: $radius-md; font-size: 30rpx;
        &--remove { background: #f7f7f8; color: #666; }
        &--confirm { background: $brand-color; color: #fff; }
    }
}
.coupon-pick {
    display: flex; align-items: center; padding: 24rpx 0; border-bottom: 1rpx solid $border-color; position: relative;
    &.selected { background: #f7f5ff; }
    &__left {
        width: 160rpx; background: linear-gradient(135deg, $brand-color, #8a6fff);
        border-radius: $radius-sm; padding: 16rpx 0; margin-right: 20rpx;
        display: flex; align-items: center; justify-content: center; color: #fff;
    }
    &__amount-row { display: flex; align-items: baseline; }
    &__symbol { font-size: 24rpx; font-weight: bold; }
    &__amount { font-size: 44rpx; font-weight: bold; line-height: 1; }
    &__unit { font-size: 22rpx; margin-left: 4rpx; }
    &__right { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    &__name { font-size: 28rpx; font-weight: bold; color: #333; }
    &__cond { font-size: 24rpx; color: #999; margin-top: 6rpx; }
    &__code { font-size: 22rpx; color: #666; margin-top: 6rpx; }
    &__check { position: absolute; right: 16rpx; color: $brand-color; font-size: 36rpx; }
}
.appointment {
    display: flex; gap: 20rpx;
    &__field {
        flex: 1; display: flex; align-items: center; justify-content: space-between;
        padding: 20rpx 24rpx; background: #f7f7f9; border-radius: $radius-md;
    }
    &__label { font-size: 26rpx; color: #666; }
    &__value { font-size: 28rpx; color: #333; }
    &__value.is-empty { color: #999; }
    &__hint { display: block; margin-top: 12rpx; font-size: 22rpx; color: #999; }
}
.batch-bar {
    display: flex; align-items: center; justify-content: space-between; gap: 16rpx;
    background: #f2eeff; border: 1rpx solid $brand-color; border-radius: $radius-md;
    padding: 16rpx 20rpx; margin-bottom: 16rpx;
    &--bottom { margin: 16rpx 0 0; }
    &__left { display: flex; flex-direction: column; gap: 6rpx; flex: 1; }
    &__title { font-size: 24rpx; color: $brand-color; font-weight: 500; }
    &__shop { font-size: 26rpx; color: #333; font-weight: bold; }
    &__skip { font-size: 24rpx; color: $brand-color; background: #fff; border: 1rpx solid $brand-color; border-radius: 28rpx; padding: 0 22rpx; height: 52rpx; line-height: 52rpx; }
}
</style>
