<template>
    <view class="subscribe-callback">
        <view class="subscribe-callback__card">
            <text class="subscribe-callback__icon">{{ done ? (ok ? '✅' : 'ℹ️') : '⏳' }}</text>
            <text class="subscribe-callback__title">{{ title }}</text>
            <text v-if="done" class="subscribe-callback__desc">{{ desc }}</text>
            <button class="subscribe-callback__btn" :disabled="!done" @click="goBack">
                {{ done ? t('wechatSubscribe.back') : t('wechatSubscribe.processing') }}
            </button>
        </view>
    </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { useI18n } from 'vue-i18n';
import { confirmWechatSubscribeAuth } from '../../api/queries/wechat';

const { t } = useI18n();
const done = ref(false);
const ok = ref(false);
const cancelled = ref(false);

const title = computed(() => {
    if (!done.value) return t('wechatSubscribe.processing');
    if (ok.value) return t('wechatSubscribe.success');
    if (cancelled.value) return t('wechatSubscribe.cancelled');
    return t('wechatSubscribe.failedTitle');
});
const desc = computed(() => (ok.value ? t('wechatSubscribe.successDesc') : t('wechatSubscribe.failedDesc')));

/**
 * 微信回跳参数可能出现在 search 或 hash 查询串中，且末尾可能带 #wechat_redirect，
 * 这里统一归一化，避免 reserved 被污染。
 */
function pickParams(query: any): Record<string, string> {
    const out: Record<string, string> = {};
    const add = (params: URLSearchParams) => params.forEach((v, k) => { out[k] = v; });
    // #ifdef H5
    try { add(new URLSearchParams(window.location.search)); } catch {}
    try {
        const hash = window.location.hash || '';
        const q = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '';
        if (q) add(new URLSearchParams(q));
    } catch {}
    // #endif
    for (const [k, v] of Object.entries(query || {})) {
        if (out[k] == null) out[k] = String(v);
    }
    for (const k of Object.keys(out)) {
        out[k] = out[k].replace(/#wechat_redirect.*$/, '');
    }
    return out;
}

onLoad(async (query: any) => {
    const params = pickParams(query);
    const action = (params.action || '').toLowerCase();
    const reserved = params.reserved || '';
    if (!reserved) {
        done.value = true;
        return;
    }
    cancelled.value = action === 'cancel';
    try {
        ok.value = await confirmWechatSubscribeAuth({
            reserved,
            openid: params.openid || undefined,
            templateId: params.template_id || undefined,
            action: action || 'cancel',
            scene: params.scene ? Number(params.scene) : undefined,
        });
    } catch (e) {
        ok.value = false;
    } finally {
        done.value = true;
    }
});

function goBack() {
    // #ifdef H5
    try {
        const back = sessionStorage.getItem('wechat_subscribe_back');
        sessionStorage.removeItem('wechat_subscribe_back');
        if (back && back.startsWith('/')) {
            uni.reLaunch({ url: back });
            return;
        }
    } catch {}
    // #endif
    uni.reLaunch({ url: '/pages/profile/index' });
}
</script>

<style lang="scss" scoped>
.subscribe-callback {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 40rpx;
    background: $bg-color;

    &__card {
        width: 100%;
        background: #fff;
        border-radius: $radius-md;
        padding: 60rpx 40rpx;
        display: flex;
        flex-direction: column;
        align-items: center;
    }

    &__icon {
        font-size: 96rpx;
        margin-bottom: 24rpx;
    }

    &__title {
        font-size: 34rpx;
        font-weight: bold;
        margin-bottom: 16rpx;
        text-align: center;
    }

    &__desc {
        font-size: 26rpx;
        color: $text-color-secondary;
        text-align: center;
        line-height: 1.6;
        margin-bottom: 40rpx;
    }

    &__btn {
        width: 100%;
        height: 88rpx;
        line-height: 88rpx;
        font-size: 30rpx;
        color: #fff;
        background: $brand-color;
        border-radius: $radius-md;
        border: none;
    }
}
</style>
