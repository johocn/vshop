<template>
  <view class="ss">
    <!-- 店铺建议：命中关键词的店铺可直接进店 -->
    <view v-if="matchedShops.length" class="ss__block">
      <text class="ss__title">店铺</text>
      <view class="ss__shops">
        <view v-for="s in matchedShops" :key="s.code" class="ss__shop" @click="$emit('pick-shop', s)">
          <text class="ss__shop-icon">店</text>
          <text class="ss__shop-name">{{ s.name }}</text>
          <text class="ss__shop-go">进店 ›</text>
        </view>
      </view>
    </view>

    <!-- 本地搜索历史（点击直搜，可清空） -->
    <view v-if="history.length" class="ss__block">
      <view class="ss__head">
        <text class="ss__title">搜索历史</text>
        <text class="ss__clear" @click="$emit('clear-history')">清空</text>
      </view>
      <view class="ss__chips">
        <view v-for="h in history" :key="h" class="ss__chip" @click="$emit('pick', h)">{{ h }}</view>
      </view>
    </view>

    <!-- 热门搜索：店铺名 + 行业热词 -->
    <view v-if="hot.length" class="ss__block">
      <text class="ss__title">热门搜索</text>
      <view class="ss__chips">
        <view v-for="h in hot" :key="h" class="ss__chip" @click="$emit('pick', h)">{{ h }}</view>
      </view>
    </view>

    <view v-if="!matchedShops.length && !history.length && !hot.length" class="ss__empty">
      暂无搜索建议
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';

/** 店铺建议项；industryGroup 供页面决定进店路径（餐饮走外卖子应用） */
type SuggestShop = {
  code: string;
  name: string;
  industryGroup?: string;
};

const props = defineProps<{
  /** 当前输入的关键词：用于筛选店铺建议 */
  keyword: string;
  /** 本地搜索历史 */
  history: string[];
  /** 热门搜索词 */
  hot: string[];
  /** 可进店的店铺候选 */
  shops: SuggestShop[];
}>();

defineEmits<{
  /** 点击历史/热词：直接搜索该词 */
  pick: [term: string];
  /** 点击店铺建议：直接进店 */
  'pick-shop': [shop: SuggestShop];
  /** 清空搜索历史 */
  'clear-history': [];
}>();

/** 店铺建议：关键词为空时展示前 4 家，否则按名称/编码模糊匹配，最多 5 家 */
const matchedShops = computed<SuggestShop[]>(() => {
  const q = props.keyword.trim().toLowerCase();
  const list = (props.shops || []).filter((s) => {
    if (!s?.name) return false;
    if (!q) return true;
    return `${s.name} ${s.code}`.toLowerCase().includes(q);
  });
  return list.slice(0, q ? 5 : 4);
});
</script>

<style lang="scss" scoped>
.ss {
  margin: 20rpx 24rpx 0;
  padding: 8rpx 24rpx 20rpx;
  background: #fff;
  border-radius: 20rpx;
  box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.08);
}

.ss__block {
  padding: 18rpx 0 4rpx;

  & + & {
    border-top: 1rpx solid #f5f5f5;
  }
}

.ss__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ss__title {
  display: block;
  font-size: 24rpx;
  color: #999;
}

.ss__clear {
  font-size: 22rpx;
  color: #bbb;
}

.ss__shops {
  margin-top: 8rpx;
}

.ss__shop {
  display: flex;
  align-items: center;
  gap: 14rpx;
  padding: 16rpx 0;

  & + & {
    border-top: 1rpx solid #fafafa;
  }
}

.ss__shop-icon {
  flex: 0 0 auto;
  width: 48rpx;
  height: 48rpx;
  line-height: 48rpx;
  text-align: center;
  font-size: 22rpx;
  color: #fff;
  background: linear-gradient(135deg, #ff9a44 0%, #ff5a3c 100%);
  border-radius: 12rpx;
}

.ss__shop-name {
  flex: 1;
  min-width: 0;
  font-size: 26rpx;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ss__shop-go {
  flex: 0 0 auto;
  font-size: 22rpx;
  color: #ff5a3c;
}

.ss__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 14rpx;
}

.ss__chip {
  max-width: 100%;
  padding: 10rpx 22rpx;
  font-size: 24rpx;
  color: #555;
  background: #f5f6f8;
  border-radius: 999rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ss__empty {
  padding: 40rpx 0 24rpx;
  text-align: center;
  font-size: 24rpx;
  color: #bbb;
}
</style>
