<template>
  <view class="profile-page">
    <view class="profile-page__header">
      <text class="profile-page__name">{{ displayName }}</text>
      <text class="profile-page__email">{{ customer?.emailAddress || '' }}</text>
    </view>
    <view class="profile-page__menu">
      <view v-if="!authStore.isLoggedIn" class="menu-item" @click="goLogin">
        <text>{{ t('profile.loginRegister') }}</text><text class="menu-arrow">></text>
      </view>
      <view v-if="!tenantStore.platformMode" class="menu-item" @click="tenantStore.goPlatformHome()">
        <text>{{ t('category.backToPlatform') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-order/pages/orders')">
        <text>{{ t('profile.myOrders') }}</text><text class="menu-arrow">></text>
      </view>
      <!-- 外卖与门店订单已在同一个「我的订单」页聚合展示，这里只做子集入口 -->
      <view class="menu-item" @click="navTo('/pkg-order/pages/orders?type=takeaway')">
        <text>{{ t('profile.takeawayOrders') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" v-if="IS_H5" @click="openWaimai('/pkg-user/pages/address-book')">
        <text>{{ t('profile.takeawayAddress') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" v-if="IS_H5" @click="openWaimai('/pkg-promotion/pages/my-coupons')">
        <text>{{ t('profile.takeawayCoupons') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" v-if="IS_H5" @click="goWaimaiHome">
        <text>{{ t('profile.backToTakeaway') }}</text><text class="menu-arrow">></text>
      </view>
      <view v-if="subscribeAvailable" class="menu-item" @click="openAuth">
        <view class="menu-item__label">
          <text>{{ t('wechatSubscribe.entry') }}</text>
          <text class="menu-sub">{{ t('wechatSubscribe.entryHint') }}</text>
        </view>
        <text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-user/pages/browsing/index')">
        <text>{{ t('profile.footprints') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-user/pages/addresses')">
        <text>{{ t('profile.addressManagement') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-user/pages/recharge')">
        <text>{{ t('nav.recharge') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-user/pages/balance-history')">
        <text>{{ t('profile.balanceHistory') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-user/pages/withdraw')">
        <text>{{ t('nav.withdraw') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-after-sale/pages/list')">
        <text>{{ t('profile.afterSaleRecords') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-promotion/pages/coupons')">
        <text>{{ t('profile.coupons') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-promotion/pages/coupon-mall')">
        <text>{{ t('nav.couponMall') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-user/pages/distribution')">
        <text>{{ t('profile.distributionCenter') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-circle/pages/feed')">
        <text>{{ t('nav.circleFeed') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-user/pages/lottery')">
        <text>{{ t('nav.lottery') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-user/pages/faq')">
        <text>{{ t('nav.faq') }}</text><text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="navTo('/pkg-user/pages/feedback')">
        <view class="menu-item__label">
          <text>{{ t('nav.feedback') }}</text>
          <view v-if="fbUnread > 0" class="fb-badge">{{ fbUnread > 99 ? '99+' : fbUnread }}</view>
        </view>
        <text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="chooseLanguage">
        <text>{{ t('profile.language') }}</text><text class="menu-lang">{{ currentLangLabel }}</text>
      </view>
    </view>
    <button class="profile-page__logout" @click="doLogout">{{ t('profile.logout') }}</button>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { useI18n } from 'vue-i18n';
import { getActiveCustomer } from '../../api/queries/user';
import { getUnreadFeedbackCount } from '../../api/queries/feedback';
import { useAuthStore } from '../../stores/auth';
import { useCartStore } from '../../stores/cart';
import { useTenantStore } from '../../stores/tenant';
import { logout } from '../../api/mutations/auth';
import { setAppLocale } from '../../i18n/nav-titles';
import { useWechatSubscribe } from '../../composables/useWechatSubscribe';

const { t, locale } = useI18n();
const authStore = useAuthStore();
const cartStore = useCartStore();
const tenantStore = useTenantStore();
const { available: subscribeAvailable, openAuth } = useWechatSubscribe();
const customer = ref<any>(null);
/** 意见反馈未读数（登录态 onShow 拉取；未登录/失败静默 0） */
const fbUnread = ref(0);

/** 当前平台是否 H5（外卖子应用只有 H5 有，非 H5 隐藏相关入口避免死链） */
const IS_H5 = (() => {
    let h5 = false;
    // #ifdef H5
    h5 = true;
    // #endif
    return h5;
})();

/** 头部昵称：登录且资料就绪才展示姓名，否则明确提示登录 */
const displayName = computed(() => {
    const name = [customer.value?.firstName, customer.value?.lastName].filter(Boolean).join(' ');
    if (name) return name;
    return authStore.isLoggedIn ? t('profile.defaultName') : t('profile.notLoggedIn');
});

/** 拉取意见反馈未读数（失败/未登录静默 0） */
async function fetchUnread() {
    try {
        const r: any = await getUnreadFeedbackCount();
        fbUnread.value = r?.unreadFeedbackCount || 0;
    } catch (e) {
        fbUnread.value = 0;
    }
}

onShow(() => {
    if (authStore.isLoggedIn) {
        fetchUnread();
        // 登录态可能在别处（外卖站/登录页）发生变化，回到本页时刷新一次资料
        if (!customer.value) fetchCustomer();
    } else {
        fbUnread.value = 0;
        customer.value = null;
    }
});

/** 拉取当前顾客资料（未登录/失败静默） */
async function fetchCustomer() {
    try { const res: any = await getActiveCustomer(); customer.value = res.activeCustomer; } catch (e) { customer.value = null; }
}

// 冷启动竞态兜底：uni-app 不等 App.onLaunch（async initTenant+restoreSession）结束就触发页面 onShow，
// onShow 可能先以未登录态返回；登录态就绪翻转时补拉一次，保证冷启动直进「我的」也能看到角标
watch(() => authStore.isLoggedIn, (v) => { if (v) fetchUnread(); });

// 语言原生名（各语言下展示一致，不随界面语言翻译，故不入语言包）
const LOCALE_OPTIONS = [
    { locale: 'zh-CN', label: '简体中文' },
    { locale: 'zh-TW', label: '繁體中文' },
    { locale: 'en', label: 'English' },
    { locale: 'ja', label: '日本語' },
    { locale: 'ko', label: '한국어' },
];
const currentLocale = computed(() => String(locale.value));
const currentLangLabel = computed(() => LOCALE_OPTIONS.find((o) => o.locale === currentLocale.value)?.label || currentLocale.value);

function chooseLanguage() {
    uni.showActionSheet({
        itemList: LOCALE_OPTIONS.map((o) => o.label),
        success: async (res) => {
            const opt = res.tapIndex != null ? LOCALE_OPTIONS[res.tapIndex] : undefined;
            if (!opt || opt.locale === currentLocale.value) return;
            await setAppLocale(opt.locale);
            uni.showToast({ title: t('profile.languageSwitched'), icon: 'none' });
        },
    });
}

onMounted(async () => {
    if (authStore.isLoggedIn) fetchCustomer();
});

function navTo(url: string) { uni.navigateTo({ url }); }

function goLogin() { uni.navigateTo({ url: '/pages/login/index' }); }

/** 外卖侧页面统一在 /waimai/ 子应用里（H5 用绝对 hash 路径整页跳转，其他端无该应用则忽略） */
function openWaimai(path: string) {
    // #ifdef H5
    window.location.href = '/waimai/#' + path;
    // #endif
}

function goWaimaiHome() {
    // #ifdef H5
    window.location.href = '/waimai/';
    // #endif
}

async function doLogout() {
    try { await logout(); } catch (e) {}
    authStore.logout();
    cartStore.clearAllCart();
    uni.reLaunch({ url: '/pages/login/index' });
}
</script>

<style lang="scss" scoped>
.profile-page {
    min-height: 100vh; background: $bg-color;
    &__header {
        background: $brand-color; color: #fff; padding: 60rpx 30rpx;
    }
    &__name { font-size: 36rpx; font-weight: bold; display: block; }
    &__email { font-size: 26rpx; opacity: 0.8; margin-top: 8rpx; display: block; }
    &__menu { background: #fff; margin: 20rpx; border-radius: $radius-md; }
    &__logout {
        margin: 40rpx 20rpx; background: #fff; color: #999;
        border: 1rpx solid $border-color; border-radius: $radius-md; height: 88rpx; font-size: 28rpx;
    }
}
.menu-item {
    display: flex; justify-content: space-between; align-items: center;
    padding: 30rpx; border-bottom: 1rpx solid $border-color; font-size: 28rpx;
}
.menu-item__label { position: relative; display: inline-flex; align-items: center; }
.fb-badge {
    position: absolute; top: -14rpx; right: -26rpx;
    min-width: 32rpx; height: 32rpx; border-radius: 999rpx;
    background: #e5484d; color: #fff; font-size: 20rpx; line-height: 32rpx;
    text-align: center; padding: 0 6rpx;
}
.menu-arrow { color: #ccc; }
.menu-lang { color: #999; }
.menu-sub { font-size: 22rpx; color: #999; margin-left: 12rpx; }
</style>
