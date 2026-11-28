<template>
  <image
    :src="optimizedUrl"
    :mode="mode"
    :lazy-load="true"
    :style="{ width: width, height: height }"
    @error="onError"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { cdnImage } from '../utils/image';

const props = withDefaults(defineProps<{
    src: string;
    width?: string;
    height?: string;
    mode?: string;
    quality?: number;
}>(), {
    width: '100%',
    height: 'auto',
    mode: 'aspectFill',
    quality: 80,
});

const fallback = 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22><rect fill=%22%23f5f5f5%22 width=%22100%22 height=%22100%22/></svg>';
const hasError = ref(false);

/** 缩略图宽度：优先取 width 的像素值，否则按 400 兜底 */
const thumbWidth = computed(() => {
    const n = parseInt(String(props.width), 10);
    return Number.isFinite(n) && n > 0 ? n : 400;
});

const optimizedUrl = computed(() => {
    if (hasError.value || !props.src) return fallback;
    // CDN 前缀/尺寸参数统一由 utils/image 处理；未配置时原样输出
    return cdnImage(props.src, { width: thumbWidth.value, quality: props.quality });
});

function onError() { hasError.value = true; }
</script>