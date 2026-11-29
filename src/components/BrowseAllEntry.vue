<template>
  <view v-if="visible" class="browse-all" @click="goCategory">
    <view class="browse-all__main">
      <text class="browse-all__title">{{ t('category.browseAll') }}</text>
      <text class="browse-all__sub">{{ t('category.browseAllSub') }}</text>
    </view>
    <text class="browse-all__arrow">›</text>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { searchProducts } from '../api/queries/product';
import { track } from '../utils/telemetry';

const { t } = useI18n();
// 默认展示：商品数查询失败时不误隐藏入口
const visible = ref(true);

onMounted(async () => {
    try {
        // 只取 1 条判断本店是否有在售商品，不加载全量列表
        const res: any = await searchProducts({ take: 1 });
        visible.value = (res?.search?.totalItems ?? 0) > 0;
    } catch {
        visible.value = true;
    }
});

/** 进入租户分类页（tabBar 页需 switchTab） */
function goCategory() {
    track('home_browse_all_click', {});
    uni.switchTab({ url: '/pages/category/index' });
}
</script>

<style lang="scss" scoped>
.browse-all {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 16rpx 24rpx 32rpx;
    padding: 26rpx 28rpx;
    background: #fff;
    border: 1rpx solid $brand-color;
    border-radius: 16rpx;

    &__main {
        display: flex;
        flex-direction: column;
        gap: 6rpx;
    }

    &__title {
        font-size: 28rpx;
        font-weight: 600;
        color: $brand-color;
    }

    &__sub {
        font-size: 22rpx;
        color: #999;
    }

    &__arrow {
        font-size: 34rpx;
        color: $brand-color;
    }
}
</style>
