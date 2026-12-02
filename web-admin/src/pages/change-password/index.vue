<template>
  <view class="chg">
    <view class="brand">
      <view class="dot" />
      <text class="t1">{{ isManual ? $t('changePassword.titleManual') : $t('changePassword.titleSet') }}</text>
      <text class="t2">{{ isManual ? $t('changePassword.subManual') : $t('changePassword.subSet') }}</text>
    </view>
    <view class="card">
      <input v-if="isManual" v-model="oldPw" class="field" :password="!showPwd" :placeholder="$t('changePassword.phOld')" />
      <input v-model="pw1" class="field" :password="!showPwd" :placeholder="$t('changePassword.phNew')" />
      <input v-model="pw2" class="field" :password="!showPwd" :placeholder="$t('changePassword.phConfirm')" @confirm="submit" />
      <view class="opt"><text @tap="showPwd = !showPwd">{{ showPwd ? $t('changePassword.hide') : $t('changePassword.show') }}</text></view>
      <button class="btn" :disabled="loading" @tap="submit">{{ loading ? $t('changePassword.submitting') : (isManual ? $t('changePassword.submitManual') : $t('changePassword.submitSet')) }}</button>
      <view v-if="err" class="err">{{ err }}</view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue';
import { changeMyPassword } from '../../apis/auth';
import { useLocaleStore } from '../../stores/localeStore';
import { useAuthStore } from '../../stores/authStore';

const auth = useAuthStore();
const locale = useLocaleStore();
// 是否为主动改密（需验旧密码）：仅首登强改密（mustChangePassword=true）时不验旧密码。
// 不再信任 URL ?manual=1 参数决定安全行为——否则普通会话可绕过旧密码校验（见审计 B3-A P1-1）。
const isManual = computed(() => !auth.mustChangePassword);
const oldPw = ref('');
const pw1 = ref('');
const pw2 = ref('');
const showPwd = ref(false);
const loading = ref(false);
const err = ref('');

async function submit() {
  err.value = '';
  if (loading.value) return;
  if (isManual.value && !oldPw.value) {
    err.value = locale.t('changePassword.errOldRequired');
    return;
  }
  if (!pw1.value || pw1.value.length < 8) {
    err.value = locale.t('changePassword.errShort');
    return;
  }
  if (pw1.value !== pw2.value) {
    err.value = locale.t('changePassword.errMismatch');
    return;
  }
  loading.value = true;
  try {
    await changeMyPassword(pw1.value, isManual.value ? oldPw.value : undefined);
    // 改密成功后强制退出当前会话，改为用新密码重新登录，避免旧会话/旧缓存造成“新密码登不上”的误判
    await auth.logout();
    uni.reLaunch({ url: '/pages/login/index' });
    uni.showToast({ title: locale.t('changePassword.changedRelogin'), icon: 'none' });
  } catch (e: any) {
    const code = e?.response?.errors?.[0]?.extensions?.code;
    const map: Record<string, string> = {
      OLD_PASSWORD_REQUIRED: locale.t('changePassword.errOldRequired'),
      WRONG_OLD_PASSWORD: locale.t('changePassword.errOldWrong'),
      RESET_PASSWORD_EXPIRED: locale.t('changePassword.errExpired'),
      PASSWORD_UPDATE_FAILED: locale.t('changePassword.errUpdateFailed'),
      WEAK_PASSWORD: locale.t('changePassword.errShort'),
      NOT_AUTHENTICATED: locale.t('changePassword.errForbidden'),
      FORBIDDEN: locale.t('changePassword.errForbidden'),
    };
    err.value = map[code] || e?.response?.errors?.[0]?.message || locale.t('changePassword.errChangeFailed');
  } finally {
    loading.value = false;
  }
}
</script>

<style lang="scss" scoped>
.chg { min-height: 100vh; background: $wa-bg; padding: 120rpx 48rpx; box-sizing: border-box; }
.brand { display: flex; flex-direction: column; align-items: center; margin-bottom: 80rpx;
  .dot { width: 72rpx; height: 72rpx; border-radius: 18rpx; background: $wa-accent; margin-bottom: 24rpx; }
  .t1 { font-size: 44rpx; font-weight: 700; color: $wa-ink; }
  .t2 { font-size: 24rpx; color: $wa-muted; margin-top: 8rpx; text-align: center; }
}
.card { background: $wa-card; border-radius: 24rpx; padding: 40rpx 32rpx; box-shadow: 0 8rpx 30rpx rgba(0,0,0,.06);
  .field { height: 92rpx; border: 1rpx solid $wa-rule; border-radius: $wa-radius; padding: 0 24rpx; margin-bottom: 24rpx; font-size: 30rpx; }
  .opt { text-align: right; font-size: 24rpx; color: $wa-muted; padding-bottom: 16rpx; }
  .btn { height: 92rpx; background: $wa-accent; color: #fff; border-radius: $wa-radius; font-size: 32rpx; font-weight: 600; margin-top: 8rpx; }
  .btn[disabled] { opacity: .6; }
  .err { color: $wa-danger; font-size: 26rpx; margin-top: 16rpx; text-align: center; }
}
</style>