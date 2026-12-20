<template>
  <view v-if="visible" class="loc-mask" @click.self="close">
    <view class="loc-sheet">
      <view class="loc-sheet__head">
        <text class="loc-sheet__title">选择定位</text>
        <text class="loc-sheet__close" @click="close">✕</text>
      </view>

      <view class="loc-current">
        <text class="loc-current__pin">◎</text>
        <view class="loc-current__main">
          <text class="loc-current__label">{{ label }}</text>
          <text class="loc-current__hint">{{ hint }}</text>
        </view>
        <text v-if="sourceText" class="loc-current__tag">{{ sourceText }}</text>
      </view>

      <view class="loc-actions">
        <view class="loc-btn loc-btn--primary" :class="{ 'is-disabled': locating }" @click="onRelocate">
          {{ locating ? '定位中…' : '重新定位' }}
        </view>
        <view class="loc-btn" @click="onPickMap">地图选点</view>
        <view class="loc-btn" @click="onPickCity">选择城市/区</view>
      </view>

      <text class="loc-note">距离按所选位置估算；使用城市/区中心时显示「约」。</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    visible: boolean;
    label: string;
    source?: 'gps' | 'address' | 'city' | '';
    status?: 'idle' | 'locating' | 'ready' | 'failed';
    reason?: string | null;
  }>(),
  {
    source: '',
    status: 'idle',
    reason: null,
  },
);

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void;
  (e: 'relocate'): void;
  (e: 'pick-city'): void;
  (e: 'pick-map'): void;
}>();

const locating = computed(() => props.status === 'locating');

const sourceText = computed(() => {
  if (props.source === 'gps') return 'GPS 定位';
  if (props.source === 'address') return '默认地址';
  if (props.source === 'city') return '手动选择';
  if (props.source === 'map') return '地图选点';
  return '';
});

const hint = computed(() => {
  const r = props.reason || '';
  if (props.status === 'locating') return '正在获取当前位置…';
  if (r === 'denied' || r === 'privacy') {
    return '定位权限被拒绝：微信内请允许「位置信息」后重试；浏览器请在站点设置中允许定位。也可直接用「地图选点」标注位置。';
  }
  if (r === 'timeout') return '定位超时，请检查网络或到信号更好的位置重试。';
  if (r === 'unsupported') return '当前环境不支持定位，可选择城市/区继续。';
  if (props.source === 'gps') return '已使用当前 GPS 位置';
  if (props.source === 'address') return '已按默认收货地址所在城市估算';
  if (props.source === 'city') return '已按所选城市/区中心估算';
  return '未获取到位置，可重新定位或手动选择城市/区。';
});

function close() {
  emit('update:visible', false);
}

function onRelocate() {
  if (locating.value) return;
  emit('relocate');
}

function onPickCity() {
  emit('pick-city');
}

function onPickMap() {
  emit('pick-map');
}
</script>

<style lang="scss" scoped>
.loc-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  align-items: flex-end;
}

.loc-sheet {
  width: 100%;
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  padding: 0 30rpx 40rpx;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 28rpx 0 20rpx;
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
}

.loc-current {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 24rpx;
  background: #fafafa;
  border-radius: 16rpx;

  &__pin {
    font-size: 32rpx;
    color: #ff5a3c;
  }
  &__main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6rpx;
  }
  &__label {
    font-size: 30rpx;
    font-weight: 600;
    color: #333;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__hint {
    font-size: 22rpx;
    line-height: 32rpx;
    color: #999;
  }
  &__tag {
    flex: 0 0 auto;
    font-size: 20rpx;
    color: #ff5a3c;
    border: 1rpx solid #ffd2c8;
    border-radius: 999rpx;
    padding: 2rpx 14rpx;
  }
}

.loc-actions {
  display: flex;
  gap: 20rpx;
  margin-top: 28rpx;
}

.loc-btn {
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
    opacity: 0.6;
  }
}

.loc-note {
  display: block;
  margin-top: 20rpx;
  font-size: 22rpx;
  line-height: 32rpx;
  color: #aaa;
}
</style>
