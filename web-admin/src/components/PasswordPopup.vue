<template>
  <view class="mask" @tap="$emit('close')">
    <view class="pop" @tap.stop>
      <text class="pop-title">{{ title }}</text>
      <view class="pwd-box">
        <text class="pwd-label">{{ $t('passwordPopup.account') }}</text>
        <text class="pwd-val">{{ account }}</text>
      </view>
      <view class="pwd-box">
        <text class="pwd-label">{{ $t('passwordPopup.initialPwd') }}</text>
        <text class="pwd-val mono" @tap.stop="copyPwd">{{ password }}</text>
      </view>
      <text class="tip">{{ $t('passwordPopup.tip') }}</text>
      <button class="btn" @tap="copyPwd">{{ $t('passwordPopup.copyBtn') }}</button>
      <view class="done" @tap="$emit('close')">{{ $t('passwordPopup.done') }}</view>
    </view>
  </view>
</template>
<script lang="ts" setup>
import { useLocaleStore } from '../stores/localeStore';
const locale = useLocaleStore();
const props = defineProps<{ title: string; account: string; password: string }>();
async function copyPwd() {
  const text = props.password || '';
  if (!text) {
    uni.showToast({ title: locale.t('passwordPopup.copyFailed'), icon: 'none' });
    return;
  }
  let ok = false;
  // HTTPS 下优先用 Clipboard API；失败再回退到 execCommand，兼容旧浏览器和被拦截的场景
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (!ok) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
  }
  uni.showToast({
    title: locale.t(ok ? 'passwordPopup.copied' : 'passwordPopup.copyFailed'),
    icon: 'none',
  });
}
</script>
<style lang="scss" scoped>
.mask { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.5); display: flex; align-items: center; justify-content: center; z-index: 99; }
.pop { width: 560rpx; background: #fff; border-radius: 20rpx; padding: 40rpx; }
.pop-title { font-size: 32rpx; font-weight: 700; display: block; text-align: center; margin-bottom: 24rpx; }
.pwd-box { display: flex; justify-content: space-between; padding: 20rpx 0; border-bottom: 1px solid #f0f0f0; align-items: center; }
.pwd-label { color: #999; font-size: 26rpx; }
.pwd-val { font-size: 28rpx; font-weight: 600; user-select: text; -webkit-user-select: text; word-break: break-all; }
.mono { font-family: monospace; letter-spacing: 1rpx; cursor: pointer; }
.tip { display: block; color: #e64340; font-size: 22rpx; margin: 20rpx 0; }
.btn { background: #4f8cff; color: #fff; border-radius: 40rpx; font-size: 28rpx; line-height: 2.4; }
.done { text-align: center; color: #999; font-size: 26rpx; margin-top: 24rpx; }
</style>