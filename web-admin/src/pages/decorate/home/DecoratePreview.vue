<template>
  <view class="dpreview">
    <view v-if="!sections.length" class="dp-empty">{{ locale.t('decorateHome.previewEmpty') }}</view>

    <view v-for="(sec, i) in sections" :key="i" class="dp-sec">
      <!-- banner：轮播图（展示首图与张数） -->
      <template v-if="sec.type === 'banner'">
        <image v-if="sec.images && sec.images[0] && sec.images[0].image" class="dp-banner" :src="sec.images[0].image" mode="aspectFill" />
        <view v-else class="dp-banner dp-banner--ph">
          <text class="dp-banner-ph-txt">{{ $t('decorateHome.previewBannerEmpty') }}</text>
        </view>
        <view v-if="sec.images && sec.images.length > 1" class="dp-dots">
          <text v-for="(im, ii) in sec.images" :key="ii" class="dp-dot" :class="{ on: ii === 0 }" />
        </view>
      </template>

      <!-- notice：公告 -->
      <view v-else-if="sec.type === 'notice'" class="dp-notice">
        <text class="dp-notice-ic">📢</text>
        <text class="dp-notice-txt">{{ sec.text || $t('decorateHome.noticePlaceholder') }}</text>
      </view>

      <!-- nav：宫格导航 -->
      <view v-else-if="sec.type === 'nav'" class="dp-nav" :class="navGridClass(sec)">
        <view v-for="(it, ii) in sec.items || []" :key="ii" class="dp-nav-item">
          <image v-if="it.image" class="dp-nav-img" :src="it.image" mode="aspectFill" />
          <view v-else class="dp-nav-ph" :class="{ round: sec.shape === 'round' }">
            <text class="dp-nav-char">{{ (it.label || '?').slice(0, 1) }}</text>
          </view>
          <text class="dp-nav-label">{{ it.label || '—' }}</text>
        </view>
      </view>

      <!-- flash：限时精选 -->
      <view v-else-if="sec.type === 'flash'" class="dp-block">
        <view class="dp-sec-head">
          <text class="dp-sec-title">{{ sec.title || $t('decorateHome.flashTitlePlaceholder') }}</text>
          <text class="dp-sec-more">›</text>
        </view>
        <view class="dp-goods" :class="sec.layout === 'grid2' ? 'cols2' : 'row'">
          <view v-for="n in Math.min(sec.limit || 4, 6)" :key="n" class="dp-card">
            <view class="dp-card-img dp-card-img--ph" />
            <text class="dp-card-name">{{ $t('decorateHome.previewProductName') }}</text>
            <text class="dp-card-price">¥--</text>
          </view>
        </view>
        <text class="dp-data-tip">{{ $t('decorateHome.previewDataFloor') }}</text>
      </view>

      <!-- goods：商品推荐（旧版积木） -->
      <view v-else-if="sec.type === 'goods'" class="dp-block">
        <view class="dp-sec-head">
          <text class="dp-sec-title">{{ sec.title || $t('decorateHome.typeGoods') }}</text>
          <text class="dp-sec-more">›</text>
        </view>
        <view class="dp-goods" :class="sec.layout === 'single' ? 'cols1' : 'cols2'">
          <view v-for="n in 4" :key="n" class="dp-card">
            <view class="dp-card-img dp-card-img--ph" />
            <text class="dp-card-name">{{ $t('decorateHome.previewProductName') }}</text>
            <text class="dp-card-price">¥--</text>
          </view>
        </view>
        <text class="dp-data-tip">{{ $t('decorateHome.previewDataFloor') }}</text>
      </view>

      <!-- hot / recommend / latest / limitGoods / hotGoods：商品楼层 -->
      <view v-else-if="isGoodsFloor(sec.type)" class="dp-block">
        <view class="dp-sec-head">
          <text class="dp-sec-title">{{ sec.title || typeName(sec.type) }}</text>
          <text class="dp-sec-more">›</text>
        </view>
        <view class="dp-goods" :class="goodsClass(sec)">
          <view v-for="n in goodsCount(sec)" :key="n" class="dp-card">
            <view class="dp-card-img dp-card-img--ph" />
            <text class="dp-card-name">{{ $t('decorateHome.previewProductName') }}</text>
            <text class="dp-card-price">¥--</text>
          </view>
        </view>
        <text class="dp-data-tip">{{ $t('decorateHome.previewDataFloor') }}</text>
      </view>

      <!-- coupon：领券楼层 -->
      <view v-else-if="sec.type === 'coupon'" class="dp-block">
        <view class="dp-sec-head">
          <text class="dp-sec-title">{{ sec.title || $t('decorateHome.typeCoupon') }}</text>
        </view>
        <view class="dp-coupons">
          <view v-for="n in Math.min(sec.limit || 6, 4)" :key="n" class="dp-coupon">
            <text class="dp-coupon-amt">¥--</text>
            <text class="dp-coupon-txt">{{ $t('decorateHome.previewCoupon') }}</text>
          </view>
        </view>
        <text class="dp-data-tip">{{ $t('decorateHome.previewDataFloor') }}</text>
      </view>

      <!-- pointsGoods：积分楼层 -->
      <view v-else-if="sec.type === 'pointsGoods'" class="dp-block">
        <view class="dp-sec-head">
          <text class="dp-sec-title">{{ sec.title || $t('decorateHome.typePointsGoods') }}</text>
        </view>
        <view class="dp-goods cols2">
          <view v-for="n in Math.min(sec.limit || 6, 4)" :key="n" class="dp-card">
            <view class="dp-card-img dp-card-img--ph" />
            <text class="dp-card-name">{{ $t('decorateHome.previewProductName') }}</text>
            <text class="dp-card-price dp-card-price--points">{{ $t('decorateHome.previewPoints') }}</text>
          </view>
        </view>
        <text class="dp-data-tip">{{ $t('decorateHome.previewDataFloor') }}</text>
      </view>

      <!-- video：视频楼层 -->
      <view v-else-if="sec.type === 'video'" class="dp-block">
        <view class="dp-sec-head">
          <text class="dp-sec-title">{{ sec.title || $t('decorateHome.typeVideo') }}</text>
        </view>
        <view class="dp-video">
          <image v-if="sec.poster" class="dp-video-poster" :src="sec.poster" mode="aspectFill" />
          <view v-else class="dp-video-poster dp-banner--ph" />
          <view class="dp-play"><text class="dp-play-ic">▶</text></view>
        </view>
      </view>

      <!-- richText：富文本（去标签预览） -->
      <view v-else-if="sec.type === 'richText'" class="dp-block">
        <text class="dp-rich">{{ plainText(sec.html) || $t('decorateHome.previewRichEmpty') }}</text>
      </view>

      <!-- brandFloor / plaza：版式楼层（标题占位预览） -->
      <view v-else class="dp-block">
        <view class="dp-sec-head">
          <text class="dp-sec-title">{{ sec.title || typeName(sec.type) }}</text>
          <text class="dp-sec-more">›</text>
        </view>
        <view class="dp-tiles">
          <view v-for="n in 3" :key="n" class="dp-tile">{{ typeName(sec.type) }}</view>
        </view>
        <text class="dp-data-tip">{{ $t('decorateHome.previewDataFloor') }}</text>
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import { useLocaleStore } from '../../../stores/localeStore';

defineProps<{ sections: any[] }>();

const locale = useLocaleStore();

const GOODS_FLOORS = ['hot', 'recommend', 'latest', 'limitGoods', 'hotGoods'];

function isGoodsFloor(type: string): boolean {
  return GOODS_FLOORS.includes(type);
}

function navGridClass(sec: any): string {
  if (sec.layout === 'row') return 'row';
  return sec.layout === 'grid4x2' ? 'cols4' : 'cols5';
}

function goodsClass(sec: any): string {
  if (sec.layout === 'sliding' || sec.layout === 'hero' || sec.layout === 'row') return 'row';
  if (sec.layout === 'single') return 'cols1';
  return 'cols2';
}

function goodsCount(sec: any): number {
  if (sec.layout === 'sliding' || sec.layout === 'hero' || sec.layout === 'row') return 3;
  if (sec.layout === 'single') return 2;
  return Math.min(sec.limit || 10, 4);
}

function plainText(html: string): string {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);
}

function typeName(type: string): string {
  const map: Record<string, string> = {
    hot: 'decorateHome.typeHot',
    recommend: 'decorateHome.typeRecommend',
    latest: 'decorateHome.typeLatest',
    limitGoods: 'decorateHome.typeLimitGoods',
    hotGoods: 'decorateHome.typeHotGoods',
    brandFloor: 'decorateHome.typeBrandFloor',
    plaza: 'decorateHome.typePlaza',
  };
  return locale.t(map[type] || 'decorateHome.typeGoods');
}
</script>

<style lang="scss" scoped>
.dpreview {
  background: #f5f5f7;
  padding: 20rpx;
}
.dp-empty {
  padding: 120rpx 0;
  text-align: center;
  font-size: 24rpx;
  color: $wa-muted;
}
.dp-sec {
  margin-bottom: 20rpx;
}
.dp-banner {
  display: block;
  width: 100%;
  height: 300rpx;
  border-radius: 16rpx;
  &--ph {
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #e8ecf3 0%, #d5dbe6 100%);
  }
}
.dp-banner-ph-txt {
  font-size: 24rpx;
  color: #9aa2b1;
}
.dp-dots {
  display: flex;
  justify-content: center;
  gap: 8rpx;
  margin-top: 10rpx;
}
.dp-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: #d4d8e0;
  &.on {
    width: 22rpx;
    border-radius: 6rpx;
    background: $wa-accent;
  }
}
.dp-notice {
  display: flex;
  align-items: center;
  gap: 10rpx;
  padding: 18rpx 20rpx;
  background: #fff;
  border-radius: 12rpx;
}
.dp-notice-ic {
  font-size: 26rpx;
}
.dp-notice-txt {
  flex: 1;
  min-width: 0;
  font-size: 24rpx;
  color: $wa-ink;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dp-nav {
  display: grid;
  gap: 18rpx 0;
  padding: 24rpx 10rpx;
  background: #fff;
  border-radius: 16rpx;
  &.cols5 { grid-template-columns: repeat(5, 1fr); }
  &.cols4 { grid-template-columns: repeat(4, 1fr); }
  &.row { grid-template-columns: repeat(5, 1fr); }
}
.dp-nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
}
.dp-nav-img {
  width: 76rpx;
  height: 76rpx;
  border-radius: 16rpx;
}
.dp-nav-ph {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76rpx;
  height: 76rpx;
  border-radius: 16rpx;
  background: #eef1f6;
  &.round {
    border-radius: 50%;
  }
}
.dp-nav-char {
  font-size: 30rpx;
  color: #7a8393;
}
.dp-nav-label {
  max-width: 110rpx;
  font-size: 22rpx;
  color: $wa-ink;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dp-block {
  background: #fff;
  border-radius: 16rpx;
  padding: 20rpx;
}
.dp-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}
.dp-sec-title {
  font-size: 28rpx;
  font-weight: 600;
  color: $wa-ink;
}
.dp-sec-more {
  font-size: 30rpx;
  color: #b6bcc7;
}
.dp-goods {
  display: grid;
  gap: 14rpx;
  &.cols2 { grid-template-columns: repeat(2, 1fr); }
  &.cols1 { grid-template-columns: 1fr; }
  &.row { grid-template-columns: repeat(3, 1fr); }
}
.dp-card {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}
.dp-card-img {
  width: 100%;
  height: 170rpx;
  border-radius: 12rpx;
  &--ph {
    background: #f0f2f6;
  }
}
.dp-card-name {
  font-size: 22rpx;
  color: $wa-ink;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dp-card-price {
  font-size: 24rpx;
  color: $wa-danger;
  &--points {
    color: $wa-accent;
  }
}
.dp-data-tip {
  display: block;
  margin-top: 12rpx;
  font-size: 20rpx;
  color: #b6bcc7;
}
.dp-coupons {
  display: flex;
  gap: 12rpx;
}
.dp-coupon {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 14rpx 0;
  border: 1rpx dashed #f0b3a8;
  border-radius: 12rpx;
  background: #fff7f4;
}
.dp-coupon-amt {
  font-size: 28rpx;
  font-weight: 600;
  color: $wa-danger;
}
.dp-coupon-txt {
  margin-top: 4rpx;
  font-size: 20rpx;
  color: #b07a70;
}
.dp-video {
  position: relative;
  border-radius: 12rpx;
  overflow: hidden;
}
.dp-video-poster {
  display: block;
  width: 100%;
  height: 260rpx;
}
.dp-play {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 76rpx;
  height: 76rpx;
  margin: -38rpx 0 0 -38rpx;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
}
.dp-play-ic {
  font-size: 26rpx;
  color: #fff;
}
.dp-rich {
  font-size: 24rpx;
  line-height: 1.6;
  color: $wa-ink;
}
.dp-tiles {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12rpx;
}
.dp-tile {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 120rpx;
  border-radius: 12rpx;
  background: #eef1f6;
  font-size: 22rpx;
  color: #8b93a2;
}
</style>
