<template>
  <view ref="root" class="lazy-img">
    <image
      v-if="shown && src"
      :src="src"
      :mode="mode || 'aspectFill'"
      class="lazy-img__inner"
      @load="emit('load', $event)"
      @error="emit('error', $event)"
    />
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';

/**
 * 首屏图片懒加载：只有进入视口附近才设置 src。
 * 平台首页大量店铺 Logo / 推荐商品图原图 200~400KB，全部首屏并发会拖慢打开速度；
 * 不支持 IntersectionObserver（小程序等）时直接加载，保持兼容。
 */
const props = defineProps<{ src?: string; mode?: string; rootMargin?: string }>();
const emit = defineEmits(['load', 'error']);

const root = ref<any>(null);
const shown = ref(false);
let io: IntersectionObserver | null = null;

function resolveElement(): Element | null {
    const r: any = root.value;
    if (!r) return null;
    if (typeof r.getBoundingClientRect === 'function') return r as Element;
    if (r.$el && typeof r.$el.getBoundingClientRect === 'function') return r.$el as Element;
    if (r.$el?.parentElement && typeof r.$el.parentElement.getBoundingClientRect === 'function') {
        return r.$el.parentElement as Element;
    }
    return null;
}

function observe() {
    if (shown.value) return;
    if (typeof IntersectionObserver === 'undefined') {
        shown.value = true;
        return;
    }
    const el = resolveElement();
    if (!el) {
        shown.value = true;
        return;
    }
    io = new IntersectionObserver(
        (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
                shown.value = true;
                io?.disconnect();
                io = null;
            }
        },
        { rootMargin: props.rootMargin || '240px 0px' },
    );
    io.observe(el);
}

onMounted(() => {
    if (props.src) observe();
});

watch(
    () => props.src,
    (v) => {
        if (v && !shown.value) observe();
    },
);

onBeforeUnmount(() => {
    io?.disconnect();
    io = null;
});
</script>

<style scoped>
.lazy-img {
  display: block;
  overflow: hidden;
}
.lazy-img__inner {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
