<template>
  <view v-if="hotProducts.length || (canSwitchShop && similar.length)" class="srec">
    <!-- 本店热销：当前店铺近 30 天销量靠前的商品（无成交时由人工精选/上架顺序兜底） -->
    <view v-if="hotProducts.length" class="srec-sec">
      <view class="srec-head">
        <view class="srec-head__left">
          <view class="srec-bar" />
          <text class="srec-title">本店热销</text>
          <text class="srec-sub">近30天销量</text>
        </view>
        <text class="srec-more" @click="goShopProducts">全部 ›</text>
      </view>
      <scroll-view scroll-x class="srec-scroll" :show-scrollbar="false">
        <view class="srec-track">
          <view v-for="p in hotProducts" :key="p.id" class="srec-hot" @click="openProduct(p)">
            <view class="srec-hot__cover">
              <image v-if="p.image" :src="cdnImage(p.image, { width: 320 })" class="srec-hot__img" mode="aspectFill" />
              <text v-else class="srec-hot__char">{{ (p.name || '?').slice(0, 1) }}</text>
              <text v-if="p.sales" class="srec-hot__sales">已售 {{ p.sales }}</text>
            </view>
            <text class="srec-hot__name">{{ p.name }}</text>
            <text class="srec-hot__price">¥{{ yuan(p.price) }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 同城同类好店：同行业大类的其他官方店铺（H5 下整页切换租户；点击商品直达对方店铺商品详情） -->
    <view v-if="canSwitchShop && similar.length" class="srec-sec">
      <view class="srec-head">
        <view class="srec-head__left">
          <view class="srec-bar" />
          <text class="srec-title">同城同类好店</text>
        </view>
        <text class="srec-more" @click="goAllShops">更多 ›</text>
      </view>
      <view class="srec-grid" :class="{ 'is-single': similar.length < 2 }">
        <view v-for="s in similar" :key="s.code" class="srec-card" @click="openShop(s)">
          <view class="srec-card__cover">
            <image v-if="shopCover(s)" :src="shopCover(s)" class="srec-card__img" mode="aspectFill" />
            <view v-else class="srec-card__ph">
              <image v-if="s.logo" :src="cdnImage(s.logo, { width: 160 })" class="srec-card__logo" mode="aspectFill" />
              <text v-else class="srec-card__char">{{ (s.name || '?').slice(0, 1) }}</text>
            </view>
            <text v-if="typeof s.rating === 'number'" class="srec-card__rate">★ {{ s.rating.toFixed(1) }}</text>
            <text class="srec-card__go">进店 ›</text>
          </view>
          <view class="srec-card__body">
            <text class="srec-card__name">{{ s.name || s.code }}</text>
            <text class="srec-card__meta">{{ shopMeta(s) }}</text>
            <view v-if="shopGoods(s).length" class="srec-card__prices">
              <text
                v-for="p in shopGoods(s).slice(0, 2)"
                :key="p.id"
                class="srec-card__price"
                @click.stop="openProduct(p, s, 'similar')"
              >¥{{ yuan(p.price) }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { platformShopHotProducts, similarShops } from '../api/queries/channel';
import { track, flush, reportError } from '../utils/telemetry';
import { rememberRecommendClick } from '../utils/recommend-attribution';
import { cdnImage } from '../utils/image';
import { useTenantStore } from '../stores/tenant';
import { usePlatformLocation } from '../composables/usePlatformLocation';

const store = useTenantStore();
const { coords: userLoc, approx: locApprox, hydrate: hydrateLocation, autoResolve } = usePlatformLocation();
hydrateLocation();
const hotProducts = ref<any[]>([]);
const similar = ref<any[]>([]);

/** 跨租户切换店铺只支持 H5（与平台首页、店铺切换器同口径） */
// #ifdef H5
const canSwitchShop = true;
// #endif
// #ifndef H5
const canSwitchShop = false;
// #endif

const INDUSTRY_LABEL: Record<string, string> = {
  catering: '外卖',
  entertainment: '休闲娱乐',
  beauty: '美容美发',
  hotel: '酒店民宿',
  service: '生活服务',
  education: '教育培训',
  retail: '商超零售',
  fresh: '生鲜果蔬',
  other: '其他',
};

function industryLabel(industryType?: string | null): string {
  return (industryType && INDUSTRY_LABEL[industryType]) || '同城好店';
}

/** 价格单位分 → 元（整数不显示小数） */
function yuan(cents: number): string {
  const n = Number(cents) || 0;
  return (n / 100).toFixed(n % 100 === 0 ? 0 : 2);
}

/** 球面距离（km）：用户定位与店铺 geo 均为 GCJ-02 */
function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function distanceOf(s: any): number | null {
  if (!userLoc.value || !s?.geo) return null;
  return haversineKm(userLoc.value, s.geo);
}

/** 距离文案：<1km 用米；城市中心等近似基准加「约」 */
function distanceText(s: any): string {
  const d = distanceOf(s);
  if (d == null) return '';
  const text = d < 1 ? `${Math.max(1, Math.round(d * 1000))}m` : `${d.toFixed(1)}km`;
  return locApprox.value ? `约${text}` : text;
}

function shopGoods(s: any): any[] {
  return Array.isArray(s?.topProducts) ? s.topProducts : [];
}

/** 店铺卡封面：优先取首个有图商品的图片，缺图时回退 logo / 首字 */
function shopCover(s: any): string {
  const img = shopGoods(s).find((p: any) => p?.image)?.image;
  return img ? cdnImage(img, { width: 480 }) : '';
}

/** 店铺卡副标题：行业 + 距离；取不到距离时回退营业时间/起价 */
function shopMeta(s: any): string {
  const parts = [industryLabel(s.industryType)];
  const dist = distanceText(s);
  if (dist) parts.push(dist);
  else if (s.businessHours) parts.push(s.businessHours);
  else if (s.minPrice != null) parts.push(`起价 ¥${s.minPrice}`);
  return parts.filter(Boolean).join(' · ');
}

/**
 * 商品点击：本店商品走站内路由；同类店铺商品先切到对方租户再进详情（H5）。
 * 统一记录推荐点击，支付成功页据此归因「本店热销 / 同类好店」带来的下单与成交额。
 */
function openProduct(p: any, shop?: any, module: 'shop_hot' | 'similar' = 'shop_hot') {
  track('platform_shop_product_click', {
    code: shop?.code || store.tenantCode,
    productId: p?.id,
    slug: p?.slug,
    module,
  });
  rememberRecommendClick({ productId: p?.id, module });
  // 跳转前先冲队列，保证点击埋点不因页面卸载丢失
  flush();
  // #ifdef H5
  if (shop && shop.code && shop.code !== store.tenantCode) {
    if (!p?.slug) {
      window.location.href = `/?tenant=${encodeURIComponent(shop.code)}`;
      return;
    }
    window.location.href = `/?tenant=${encodeURIComponent(shop.code)}#/pkg-product/pages/detail?slug=${encodeURIComponent(p.slug)}`;
    return;
  }
  // #endif
  if (p?.slug) {
    uni.navigateTo({ url: `/pkg-product/pages/detail?slug=${encodeURIComponent(p.slug)}` });
  }
}

/** 同类店铺进店：整页切换租户（餐饮走外卖子应用，与平台首页口径一致） */
function openShop(s: any) {
  track('platform_shop_click', { code: s.code, group: s.industryGroup, module: 'similar' });
  flush();
  // #ifdef H5
  window.location.href =
    s.industryGroup === 'food' ? '/waimai/' : `/?tenant=${encodeURIComponent(s.code)}`;
  // #endif
}

/** 本店热销「全部」：进入本店分类页（tabBar 页需 switchTab） */
function goShopProducts() {
  uni.switchTab({ url: '/pages/category/index' });
}

/** 同类好店「更多」：进入平台聚合首页继续浏览全部店铺 */
function goAllShops() {
  // #ifdef H5
  window.location.href = '/';
  // #endif
}

onMounted(async () => {
  // 定位与推荐数据并行：距离就绪后卡片副标题自动刷新
  if (canSwitchShop) void autoResolve();
  try {
    const res: any = await platformShopHotProducts(8);
    hotProducts.value = res?.platformShopHotProducts ?? [];
    if (hotProducts.value.length) {
      track('platform_recommend_impression', { module: 'shop_hot', items: hotProducts.value.length });
    }
  } catch (e) {
    reportError(e);
  }
  if (!canSwitchShop) return;
  try {
    const res: any = await similarShops(6);
    similar.value = res?.similarShops ?? [];
    const goods = similar.value.reduce((n: number, s: any) => n + shopGoods(s).length, 0);
    if (goods > 0) track('platform_recommend_impression', { module: 'similar', items: goods });
  } catch (e) {
    reportError(e);
  }
});
</script>

<style lang="scss" scoped>
.srec {
  padding: 0 20rpx 20rpx;
}

.srec-sec {
  margin-bottom: 20rpx;
  padding: 20rpx;
  background: #fff;
  border-radius: $radius-md;
}

.srec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;

  &__left {
    display: flex;
    align-items: center;
    gap: 12rpx;
  }
}

.srec-bar {
  width: 6rpx;
  height: 26rpx;
  border-radius: 6rpx;
  background: $price-color;
}

.srec-title {
  font-size: 32rpx;
  font-weight: 700;
  color: $text-color;
}

.srec-sub {
  font-size: 22rpx;
  color: #9ca3af;
}

.srec-more {
  font-size: 24rpx;
  color: #999;
}

.srec-scroll {
  width: 100%;
  white-space: nowrap;
}

.srec-track {
  display: flex;
  gap: 16rpx;
}

.srec-hot {
  flex: 0 0 220rpx;
  border: 1rpx solid #f3f3f3;
  border-radius: 16rpx;
  overflow: hidden;

  &__cover {
    position: relative;
    height: 200rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f6f6f6;
  }

  &__img {
    width: 100%;
    height: 100%;
  }

  &__char {
    font-size: 52rpx;
    font-weight: 700;
    color: #ccc;
  }

  &__sales {
    position: absolute;
    right: 10rpx;
    bottom: 10rpx;
    padding: 2rpx 10rpx;
    border-radius: 999rpx;
    background: rgba(0, 0, 0, 0.45);
    color: #fff;
    font-size: 18rpx;
  }

  &__name {
    display: block;
    padding: 12rpx 14rpx 0;
    font-size: 24rpx;
    color: $text-color;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__price {
    display: block;
    padding: 8rpx 14rpx 14rpx;
    font-size: 26rpx;
    font-weight: 700;
    color: #ff5a3c;
  }
}

.srec-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;

  &.is-single {
    grid-template-columns: 1fr;

    .srec-card__cover {
      height: 260rpx;
    }
  }
}

.srec-card {
  overflow: hidden;
  border: 1rpx solid #f3f3f3;
  border-radius: 16rpx;
  background: #fff;

  &__cover {
    position: relative;
    height: 200rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f3f4f6;
  }

  &__img {
    width: 100%;
    height: 100%;
  }

  &__ph {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
  }

  &__logo {
    width: 96rpx;
    height: 96rpx;
    border-radius: 16rpx;
  }

  &__char {
    font-size: 52rpx;
    font-weight: 700;
    color: #ccc;
  }

  &__rate,
  &__go {
    position: absolute;
    bottom: 12rpx;
    padding: 4rpx 14rpx;
    border-radius: 999rpx;
    background: rgba(0, 0, 0, 0.55);
    color: #fff;
    font-size: 22rpx;
  }

  &__rate {
    left: 12rpx;
  }

  &__go {
    right: 12rpx;
  }

  &__body {
    padding: 16rpx;
  }

  &__name {
    display: block;
    font-size: 28rpx;
    font-weight: 600;
    color: $text-color;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: block;
    margin-top: 6rpx;
    font-size: 22rpx;
    color: #9ca3af;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__prices {
    display: flex;
    gap: 8rpx;
    margin-top: 12rpx;
  }

  &__price {
    padding: 4rpx 12rpx;
    border-radius: 10rpx;
    background: #fafafa;
    color: $price-color;
    font-size: 22rpx;
    font-weight: 600;
    white-space: nowrap;
  }
}
</style>
