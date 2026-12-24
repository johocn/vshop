<template>
  <view v-if="tenants.length" class="tenant-bar">
    <view class="tenant-bar__current">
      <view class="tenant-bar__back" @click="backToPlatform">‹ {{ t('category.platformBrand') }}</view>
      <view class="tenant-bar__title" @click="togglePopup">
        <text class="tenant-bar__name">{{ tenantName }}</text>
        <text class="tenant-bar__icon">{{ showPopup ? '▲' : '▼' }}</text>
      </view>
      <view class="tenant-bar__spacer" />
    </view>
    <view v-if="showPopup" class="tenant-bar__popup">
      <view
        v-for="item in tenants"
        :key="item.code"
        class="tenant-bar__option"
        :class="{ active: item.code === tenantCode }"
        @click="selectTenant(item.code)"
      >
        <text>{{ item.name }}</text>
        <text v-if="item.code === tenantCode" class="tenant-bar__check">✓</text>
      </view>
      <view class="tenant-bar__exit" @click="backToPlatform">‹ {{ t('category.backToPlatform') }}</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTenantStore } from '../stores/tenant';
import { useCartStore } from '../stores/cart';
import { resetClient } from '../api/client';

const { t } = useI18n();
const tenantStore = useTenantStore();
const cartStore = useCartStore();
const tenantName = computed(() => tenantStore.tenantName);
const tenantCode = computed(() => tenantStore.tenantCode);
const tenants = computed(() => tenantStore.listTenants());
const showPopup = ref(false);

function togglePopup() {
    showPopup.value = !showPopup.value;
}

/** 返回邻达帮平台首页 */
function backToPlatform() {
    showPopup.value = false;
    tenantStore.goPlatformHome();
}

async function selectTenant(code: string) {
    if (code === tenantCode.value) {
        showPopup.value = false;
        return;
    }
    await tenantStore.switchTenant(code);
    resetClient();
    // 切租户先清当前租户内存订单（平台购物车各租户分组仍保留），避免旧订单/旧价格被带到新租户
    cartStore.clearCart();
    cartStore.syncTenant(tenantStore.tenantCode);
    showPopup.value = false;
    // #ifdef H5
    // 刷新页面以重新加载所有数据；带 ?tenant= 跳转确保域名绑定默认店时也能切到分店
    setTimeout(() => {
        const url = new URL(window.location.href);
        url.searchParams.set('tenant', code);
        window.location.href = url.toString();
    }, 100);
    // #endif
    // #ifndef H5
    // 小程序不能整页刷新：重载首页让各页面按新租户 token 重新取数
    uni.reLaunch({ url: '/pages/home/index' });
    // #endif
}
</script>

<style lang="scss" scoped>
.tenant-bar {
    position: relative;
    background: #fff;
    padding: 16rpx 24rpx;
    border-bottom: 1rpx solid #eee;

    &__current {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    &__back {
        font-size: 22rpx;
        color: $brand-color;
        background: #fff3e8;
        border-radius: 999rpx;
        padding: 6rpx 18rpx;
        flex: none;
    }

    &__title {
        display: flex;
        align-items: center;
        gap: 8rpx;
    }

    &__spacer {
        width: 110rpx;
        flex: none;
    }

    &__name {
        font-size: 30rpx;
        font-weight: 600;
        color: #333;
    }

    &__icon {
        font-size: 20rpx;
        color: #999;
    }

    &__popup {
        position: absolute;
        top: 100%;
        left: 50%;
        transform: translateX(-50%);
        background: #fff;
        border-radius: 12rpx;
        box-shadow: 0 4rpx 24rpx rgba(0, 0, 0, 0.12);
        min-width: 320rpx;
        z-index: 100;
        overflow: hidden;
    }

    &__option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 24rpx;
        font-size: 28rpx;
        border-bottom: 1rpx solid #f5f5f5;

        &:last-child {
            border-bottom: none;
        }

        &.active {
            color: $brand-color;
            background: #fff8f3;
        }
    }

    &__check {
        color: $brand-color;
        font-weight: bold;
    }

    &__exit {
        padding: 24rpx;
        font-size: 26rpx;
        color: $brand-color;
        background: #fafafa;
        border-top: 8rpx solid #f5f5f5;
    }
}
</style>
