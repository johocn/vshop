<template>
  <view v-if="visible" class="mp-mask" @click.self="close">
    <view class="mp-panel">
      <view class="mp-panel__head">
        <text class="mp-panel__title">地图选点</text>
        <text class="mp-panel__close" @click="close">✕</text>
      </view>
      <text class="mp-panel__hint">拖动地图，把中心点对准你的位置；也可以直接点击地图</text>

      <view class="mp-wrap">
        <view id="platform-map-container" class="mp-canvas" />
        <view class="mp-pin">
          <text class="mp-pin__dot">◎</text>
        </view>
        <view v-if="loading" class="mp-loading">地图加载中…</view>
        <view v-else-if="err" class="mp-error">{{ err }}</view>
      </view>

      <view class="mp-panel__foot">
        <view class="mp-btn" @click="close">取消</view>
        <view class="mp-btn mp-btn--primary" :class="{ 'is-disabled': !picked || loading || !!err }" @click="confirm">
          使用该位置
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { loadAmapSdk } from '../utils/amap-sdk';

const DEFAULT_CENTER = { lat: 23.135, lng: 113.33 };

const props = withDefaults(
  defineProps<{
    visible: boolean;
    /** 打开时的初始中心（当前定位基准） */
    center?: { lat: number; lng: number } | null;
  }>(),
  { center: null },
);

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void;
  (e: 'confirm', val: { lat: number; lng: number }): void;
}>();

const loading = ref(false);
const err = ref('');
const picked = ref<{ lat: number; lng: number } | null>(null);
let map: any = null;

function syncCenter() {
  if (!map) return;
  const c = map.getCenter();
  const lat = Number(c?.getLat?.());
  const lng = Number(c?.getLng?.());
  if (Number.isFinite(lat) && Number.isFinite(lng)) picked.value = { lat, lng };
}

async function initMap() {
  loading.value = true;
  err.value = '';
  picked.value = null;
  try {
    const AMap = await loadAmapSdk();
    // #ifdef H5
    await nextTick();
    await new Promise((r) => setTimeout(r, 80));
    const host = document.getElementById('platform-map-container');
    if (!host) throw new Error('地图容器未就绪');
    // 高德 SDK 只接受原生 div（uni-view 自定义元素会被判定为容器不存在）
    while (host.firstChild) host.removeChild(host.firstChild);
    const el = document.createElement('div');
    el.style.width = '100%';
    el.style.height = '100%';
    host.appendChild(el);
    const c = props.center && Number.isFinite(props.center.lat) ? props.center : DEFAULT_CENTER;
    map = new AMap.Map(el, {
      zoom: 15,
      center: [c.lng, c.lat],
      resizeEnable: true,
    });
    map.on('moveend', syncCenter);
    map.on('click', (e: any) => {
      if (e?.lnglat) map.setCenter(e.lnglat);
    });
    syncCenter();
    // #endif
  } catch (e: any) {
    console.warn('[PlatformMapPicker] init failed', e);
    err.value = e?.message === 'unsupported' ? '当前环境不支持地图选点' : '地图加载失败，请检查网络后重试';
  } finally {
    loading.value = false;
  }
}

function destroyMap() {
  if (map) {
    try {
      map.destroy();
    } catch {
      /* ignore */
    }
    map = null;
  }
}

watch(
  () => props.visible,
  (v) => {
    if (v) void initMap();
    else destroyMap();
  },
);

function close() {
  emit('update:visible', false);
}

function confirm() {
  if (!picked.value) return;
  emit('confirm', picked.value);
  emit('update:visible', false);
}
</script>

<style lang="scss" scoped>
.mp-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1200;
  display: flex;
  align-items: flex-end;
}

.mp-panel {
  width: 100%;
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  padding-bottom: 32rpx;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 28rpx 30rpx 12rpx;
  }
  &__title {
    font-size: 32rpx;
    font-weight: 700;
    color: #333;
  }
  &__close {
    font-size: 30rpx;
    color: #999;
    padding: 8rpx;
  }
  &__hint {
    display: block;
    padding: 0 30rpx 20rpx;
    font-size: 22rpx;
    line-height: 32rpx;
    color: #999;
  }
  &__foot {
    display: flex;
    gap: 20rpx;
    padding: 24rpx 30rpx 0;
  }
}

.mp-wrap {
  position: relative;
  height: 58vh;
  margin: 0 30rpx;
  border-radius: 20rpx;
  overflow: hidden;
  background: #f5f6f8;
}

.mp-canvas {
  width: 100%;
  height: 100%;
}

/* 固定中心准星：移动地图即选点 */
.mp-pin {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -100%);
  pointer-events: none;

  &__dot {
    font-size: 56rpx;
    color: #ff5a3c;
    text-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.25);
  }
}

.mp-loading,
.mp-error {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  text-align: center;
  font-size: 24rpx;
  color: #999;
}
.mp-error { color: #ff5a3c; }

.mp-btn {
  flex: 1;
  height: 84rpx;
  line-height: 84rpx;
  text-align: center;
  border-radius: 999rpx;
  font-size: 28rpx;
  font-weight: 500;
  color: #ff5a3c;
  border: 1rpx solid #ff5a3c;
  background: #fff;

  &--primary {
    color: #fff;
    background: #ff5a3c;
    border-color: #ff5a3c;
  }
  &.is-disabled {
    opacity: 0.5;
  }
}
</style>
