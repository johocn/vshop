<template>
  <view class="pc">
    <!-- 租户胶囊：全部租户 + 各租户，点选租户进入其租户首页 -->
    <scroll-view scroll-x class="pc__tenants">
      <view class="pc__chip pc__chip--on">{{ t('category.allTenants') }}</view>
      <view
        v-for="s in tenantList"
        :key="s.code"
        class="pc__chip"
        @click="goTenant(s.code)"
      >
        {{ s.name }}
      </view>
    </scroll-view>

    <scroll-view scroll-y class="pc__scroll">
      <view class="pc__sec">{{ t('category.tenantCategories') }}</view>
      <view class="pc__grid">
        <view
          v-for="ind in industries"
          :key="ind.key"
          class="pc__cell"
          :class="{ 'pc__cell--on': activeIndustry === ind.key }"
          @click="pickIndustry(ind.key)"
        >
          <text>{{ ind.label }}</text>
        </view>
      </view>

      <view class="pc__sec">{{ t('category.allTenantShops') }}</view>
      <view
        v-for="s in visibleShops"
        :key="s.code"
        class="pc__shop"
        @click="goTenant(s.code)"
      >
        <VImage :src="s.logo || ''" width="96rpx" height="96rpx" class="pc__logo" />
        <view class="pc__info">
          <text class="pc__name">{{ s.name }}</text>
          <text class="pc__meta">
            {{ industryLabel(s.industryType) }}<text v-if="s.rating"> · {{ Number(s.rating).toFixed(1) }}分</text>
          </text>
        </view>
        <text class="pc__arrow">›</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTenantStore } from '../../../stores/tenant';
import VImage from '../../../components/VImage.vue';

const { t } = useI18n();
const tenantStore = useTenantStore();

/** 行业细类文案（与平台首页保持同口径） */
const INDUSTRY_LABEL: Record<string, string> = {
    entertainment: '休闲娱乐',
    beauty: '美容美发',
    hotel: '酒店民宿',
    service: '生活服务',
    education: '教育培训',
    retail: '商超零售',
    fresh: '生鲜果蔬',
    other: '其他',
};

const tenantList = computed(() =>
    tenantStore.shopChannels.filter((s: any) => s.industryType !== 'catering'),
);

const industries = computed(() => {
    const seen = new Set<string>();
    const list: Array<{ key: string; label: string }> = [];
    for (const s of tenantList.value) {
        const key = String(s.industryType || 'other');
        if (seen.has(key)) continue;
        seen.add(key);
        list.push({ key, label: INDUSTRY_LABEL[key] || '好店' });
    }
    return list;
});

const activeIndustry = ref<string>('all');
const visibleShops = computed(() =>
    activeIndustry.value === 'all'
        ? tenantList.value
        : tenantList.value.filter((s: any) => String(s.industryType || 'other') === activeIndustry.value),
);

function industryLabel(type?: string | null) {
    return INDUSTRY_LABEL[type || ''] || '好店';
}

function pickIndustry(key: string) {
    activeIndustry.value = activeIndustry.value === key ? 'all' : key;
}

/** 进入租户首页（显式 ?tenant=，重置渠道上下文） */
function goTenant(code: string) {
    // #ifdef H5
    window.location.href = `/?tenant=${encodeURIComponent(code)}`;
    // #endif
}
</script>

<style lang="scss" scoped>
.pc {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: #f7f7f7;

    &__tenants {
        white-space: nowrap;
        padding: 16rpx 24rpx;
        background: #fff;
        border-bottom: 1rpx solid #eee;
    }

    &__chip {
        display: inline-block;
        margin-right: 16rpx;
        padding: 10rpx 24rpx;
        border-radius: 999rpx;
        background: #f5f5f5;
        color: #666;
        font-size: 26rpx;

        &--on {
            background: $brand-color;
            color: #fff;
        }
    }

    &__scroll {
        flex: 1;
        height: 0;
        padding: 0 24rpx;
        box-sizing: border-box;
    }

    &__sec {
        padding: 24rpx 0 16rpx;
        font-size: 28rpx;
        font-weight: 600;
        color: #333;
    }

    &__grid {
        display: flex;
        flex-wrap: wrap;
        gap: 16rpx;
    }

    &__cell {
        width: calc(25% - 12rpx);
        box-sizing: border-box;
        padding: 20rpx 0;
        text-align: center;
        background: #fff;
        border-radius: 12rpx;
        font-size: 24rpx;
        color: #333;

        &--on {
            background: #fff3e8;
            color: $brand-color;
            font-weight: 600;
        }
    }

    &__shop {
        display: flex;
        align-items: center;
        gap: 20rpx;
        padding: 24rpx;
        margin-bottom: 16rpx;
        background: #fff;
        border-radius: 16rpx;
    }

    &__logo {
        flex: none;
        border-radius: 16rpx;
        overflow: hidden;
        background: #f5f5f5;
    }

    &__info {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 6rpx;
    }

    &__name {
        font-size: 28rpx;
        font-weight: 600;
        color: #333;
    }

    &__meta {
        font-size: 22rpx;
        color: #999;
    }

    &__arrow {
        color: #bbb;
        font-size: 32rpx;
    }
}
</style>
