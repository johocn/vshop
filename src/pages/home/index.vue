<template>
  <view class="home-page" @scroll="broadcastScroll">
    <!-- 平台聚合首页（根路径、无 ?tenant=、非独立租户域名）：自带定位/搜索/行业频道 -->
    <PlatformHome v-if="platformMode" />
    <template v-else>
      <TenantBar v-if="tenantStore.showTenantSwitch" />
      <!-- 未开启店铺切换器时，仍保留返回邻达帮平台首页的入口，并展示当前租户名称 -->
      <view v-else class="home-back-strip">
        <text class="home-back-strip__pill" @click="tenantStore.goPlatformHome()">‹ {{ t('category.platformBrand') }}</text>
        <text class="home-back-strip__name">{{ channelName }}</text>
        <view class="home-back-strip__spacer" />
      </view>
      <!-- #ifdef H5 -->
      <view v-if="hasTakeawayTenants" class="takeaway-entry" @click="goTakeaway">
        <text class="takeaway-entry__title">{{ t('home.takeaway') }}</text>
        <text class="takeaway-entry__arrow">›</text>
      </view>
      <component :is="layoutComponent" />
      <!-- #endif -->
      <!-- #ifndef H5 -->
      <!-- 小程序端不支持 <component :is>，回退 v-if 硬编码链；与 templates/layouts.ts 注册表同步维护 -->
      <UsemallHome v-if="hasShopContent && layoutKey === 'usemall'" />
      <DynamicHome v-else-if="hasShopContent" />
      <FreshHome v-else-if="layoutKey === 'fresh'" />
      <MarketplaceHome v-else-if="layoutKey === 'marketplace'" />
      <DefaultHome v-else />
      <!-- #endif -->
      <!-- 店铺详情页推荐位：本店热销 + 同城同类好店（数据取自当前租户渠道自身） -->
      <ShopRecommend />
      <!-- 首页只做推荐，全量商品统一走分类页 -->
      <BrowseAllEntry />
    </template>
    <BackTop />
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { onPageScroll, onReachBottom } from '@dcloudio/uni-app';
import { useI18n } from 'vue-i18n';
import { useTenantStore } from '../../stores/tenant';
import { useAuthStore } from '../../stores/auth';
import { useShare } from '../../composables/useShare';
import { KNOWN_LAYOUTS } from '../../utils/merge-config';
// #ifdef H5
import { LAYOUT_COMPONENTS } from '../../templates/layouts';
// #endif
// #ifndef H5
// 小程序端 v-if 链直接静态引入（无运行时动态组件能力）
import DynamicHome from '../../templates/shared/DynamicHome.vue';
import UsemallHome from '../../templates/usemall/pages/HomeContent.vue';
import FreshHome from '../../templates/fresh/pages/HomeContent.vue';
import MarketplaceHome from '../../templates/marketplace/pages/HomeContent.vue';
import DefaultHome from '../../templates/default/pages/HomeContent.vue';
// #endif
import TenantBar from '../../components/TenantBar.vue';
import BackTop from '../../components/BackTop.vue';
import ShopRecommend from '../../components/ShopRecommend.vue';
import BrowseAllEntry from '../../components/BrowseAllEntry.vue';
import PlatformHome from '../../templates/platform/pages/PlatformHome.vue';

const { t } = useI18n();
const tenantStore = useTenantStore();
const authStore = useAuthStore();
const platformMode = computed(() => tenantStore.platformMode);
const channelName = computed(() => tenantStore.tenantName);
const hasTakeawayTenants = computed(() => tenantStore.hasTakeawayTenants);
const inviteCode = computed(() => authStore.inviteCode);
const hasShopContent = computed(() => !!tenantStore.mergedShopContent?.sections?.length);
const layoutKey = computed(() => {
    const k = tenantStore.homeLayout || 'default';
    // usemall 骨架自带楼层消费（consumesSections），模板声明 usemall 时优先于 sections→dynamic 短路
    if (hasShopContent.value && k === 'usemall') return 'usemall';
    if (hasShopContent.value) return 'dynamic'; // sections 优先（原体系行为）
    return KNOWN_LAYOUTS.includes(k as any) ? k : 'default';
});
// #ifdef H5
const layoutComponent = computed(() => LAYOUT_COMPONENTS[layoutKey.value]);
// #endif
useShare({
    title: `${channelName.value} - ${t('home.shareTitle')}`,
    path: inviteCode.value ? `/?ref=${inviteCode.value}` : '/',
});

function goTakeaway() {
    // #ifdef H5
    // 外卖独立应用（vshop 的 /waimai/ 子应用），直接整页跳转以重置租户上下文
    window.location.href = '/waimai/';
    // #endif
}

function broadcastScroll(e: any) {
    uni.$emit('page-scroll', e);
}
onPageScroll((e: any) => broadcastScroll(e));
onReachBottom(() => uni.$emit('home-reach-bottom'));
</script>

<style lang="scss" scoped>
.home-page { min-height: 100vh; background: $bg-color; }
.takeaway-entry {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 16rpx 24rpx 0;
    padding: 24rpx 28rpx;
    border-radius: 16rpx;
    background: linear-gradient(135deg, #ff7a45 0%, #ff4d4f 100%);
    color: #fff;

    &__title { font-size: 30rpx; font-weight: 600; }
    &__arrow { font-size: 36rpx; color: #fff; }
}

.home-back-strip {
    display: flex;
    align-items: center;
    gap: 16rpx;
    padding: 16rpx 24rpx 0;
    background: #fff;

    &__pill {
        display: inline-block;
        font-size: 22rpx;
        color: $brand-color;
        background: #fff3e8;
        border-radius: 999rpx;
        padding: 6rpx 18rpx;
        flex: none;
    }

    &__name {
        flex: 1;
        text-align: center;
        font-size: 30rpx;
        font-weight: 600;
        color: $text-color;
    }

    &__spacer {
        width: 110rpx;
        flex: none;
    }
}
</style>