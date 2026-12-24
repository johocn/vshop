<template>
  <view class="pf">
    <!-- 顶部：定位 + 搜索（仿美团） -->
    <view class="pf-head">
      <view class="pf-head__top">
        <view
          class="pf-loc"
          :class="{ 'is-locating': locStatus === 'locating', 'is-failed': locStatus === 'failed' }"
          @click="onLocate"
        >
          <text class="pf-loc__pin">◎</text>
          <text class="pf-loc__city">{{ locText }}</text>
          <text class="pf-loc__arrow">⌄</text>
        </view>
        <text class="pf-head__title">{{ headerTitle }}</text>
      </view>
      <view class="pf-search">
        <text class="pf-search__icon">⌕</text>
        <input
          v-model="keyword"
          class="pf-search__input"
          type="text"
          confirm-type="search"
          :placeholder="searchPlaceholder"
          placeholder-class="pf-search__ph"
          @focus="searchFocused = true"
          @blur="onSearchBlur"
          @confirm="onSearch"
        />
        <text v-if="keyword" class="pf-search__clear" @click="keyword = ''">×</text>
        <text class="pf-search__btn" @click="onSearch">{{ searchButtonText }}</text>
      </view>

      <!-- 搜索建议：历史 + 热词 + 店铺直达 -->
      <SearchSuggest
        v-if="searchFocused"
        :keyword="keyword"
        :history="historyList"
        :hot="hotKeywords"
        :shops="suggestShops"
        @pick="onPickSuggest"
        @pick-shop="openShop"
        @clear-history="clearHistory"
      />
    </view>

    <!-- 运营区块容器：模块顺序由后台配置（CSS order 排序，DOM 结构不变） -->
    <view class="pf-body">
    <!-- 运营公告条：后台可配文案/链接/排期/启停，空文案或停用自动隐藏，可手动关闭 -->
    <view v-if="modules.notice && noticeVisible" class="pf-notice" :style="{ order: moduleOrderIndex.notice }">
      <text class="pf-notice__tag">{{ noticeTag }}</text>
      <text class="pf-notice__text" @click="openNotice">{{ noticeText }}</text>
      <text v-if="noticeLink" class="pf-notice__go" @click="openNotice">›</text>
      <text class="pf-notice__close" @click.stop="dismissNotice">×</text>
    </view>

    <!-- 金刚区（L0 内建 ← L1 ← L2 ← L3 合并） -->
    <view v-if="modules.nav && navItems.length" class="pf-nav" :style="{ order: moduleOrderIndex.nav }">
      <view v-for="(it, i) in navItems" :key="it.label" class="pf-nav__item" @click="openNav(it)">
        <view class="pf-nav__ic">
        <view class="pf-nav__icon" :style="iconStyle(i)">
          <!-- 首字垫底：图片加载前/失败时都有可见图标，加载成功后图片渐显覆盖 -->
          <text class="pf-nav__char">{{ navChar(it) }}</text>
          <!-- 加载中骨架微光，避免图片未就绪时图标发闷 -->
          <view v-if="isNavLoading(it)" class="pf-nav__skeleton" />
          <image
            v-if="it.image && !failedIcons[iconKey(it)]"
            :src="cdnImage(it.image, { width: 96 })"
            class="pf-nav__img"
            :class="{ 'is-loaded': loadedIcons[iconKey(it)] }"
            mode="aspectFill"
            @load="markIconLoaded(iconKey(it))"
            @error="markIconFailed(iconKey(it))"
          />
        </view>
        <!-- 运营角标：后台可配，留空不展示 -->
        <text v-if="it.badge" class="pf-nav__badge">{{ it.badge }}</text>
        </view>
        <text class="pf-nav__label">{{ it.label }}</text>
      </view>
    </view>

    <!-- Banner -->
    <swiper
      v-if="modules.banner && slides.length"
      class="pf-banner"
      :style="{ order: moduleOrderIndex.banner }"
      autoplay
      circular
      :interval="bannerInterval"
      :indicator-dots="slides.length > 1"
      indicator-color="rgba(255,255,255,.4)"
      indicator-active-color="#ffffff"
    >
      <swiper-item v-for="(s, i) in slides" :key="i">
        <view class="pf-banner__slide" :style="{ background: s.image ? undefined : (s.background || defaultBannerBg) }" @click="openBanner(s, i)">
          <image v-if="s.image" :src="cdnImage(s.image, { width: 750 })" class="pf-banner__img" mode="aspectFill" />
          <view v-else class="pf-banner__text">
            <text class="pf-banner__title">{{ s.title }}</text>
            <text v-if="s.subtitle" class="pf-banner__sub">{{ s.subtitle }}</text>
          </view>
        </view>
      </swiper-item>
    </swiper>

    <!-- 神券（区块标题与「更多」入口由后台配置；空列表自动隐藏） -->
    <view v-if="modules.coupon && coupons.length" class="pf-coupon-block" :style="{ order: moduleOrderIndex.coupon }">
      <view v-if="couponTitle || couponMoreLink" class="pf-coupon-head">
        <text class="pf-coupon-head__title">{{ couponTitle }}</text>
        <text v-if="couponMoreLink" class="pf-coupon-head__more" @click="openLink(couponMoreLink)">更多 ›</text>
      </view>
      <view class="pf-coupon">
        <view v-for="(c, i) in coupons" :key="i" class="pf-coupon__item" @click="openCoupon(c)">
          <text class="pf-coupon__amount">{{ c.amount }}</text>
          <view class="pf-coupon__meta">
            <text class="pf-coupon__title">{{ c.title }}</text>
            <text v-if="c.desc" class="pf-coupon__desc">{{ c.desc }}</text>
          </view>
          <text v-if="c.link" class="pf-coupon__go">›</text>
        </view>
      </view>
    </view>

    <!-- 精选推广（首页广告位投放：按排期/启停过滤，点击埋点进入后台投放统计） -->
    <view v-if="modules.ad && ads.length" class="pf-section" :style="{ order: moduleOrderIndex.ad }">
      <view class="pf-section__head">
        <text class="pf-section__title">{{ adTitle }}</text>
      </view>
      <scroll-view scroll-x class="pf-ads" :show-scrollbar="false">
        <view class="pf-ads__track">
          <view v-for="a in ads" :key="a.id" class="pf-ads__card" @click="openAd(a)">
            <view class="pf-ads__cover" :style="a.image ? undefined : defaultBannerBg">
              <LazyImage v-if="a.image" :src="cdnImage(a.image, { width: 560 })" class="pf-ads__img" mode="aspectFill" />
              <text v-else class="pf-ads__ph">{{ a.title }}</text>
              <text class="pf-ads__tag">推广</text>
            </view>
            <view class="pf-ads__body">
              <text class="pf-ads__title">{{ a.title }}</text>
              <text v-if="a.subtitle" class="pf-ads__sub">{{ a.subtitle }}</text>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 三行业频道卡（餐饮不建卡，统一走外卖入口；空分组自动隐藏） -->
    <view v-if="modules.channels && channelCards.length" class="pf-channels" :style="{ order: moduleOrderIndex.channels }">
      <view
        v-for="c in channelCards"
        :key="c.group"
        class="pf-channels__card"
        :class="'is-' + c.group"
        @click="openChannel(c)"
      >
        <view class="pf-channels__info">
          <text class="pf-channels__label">{{ c.label }}</text>
          <text v-if="c.sub" class="pf-channels__sub">{{ c.sub }}</text>
          <text v-if="showChannelCount" class="pf-channels__count">{{ groupCounts[c.group] || 0 }} 家店铺</text>
        </view>
        <view class="pf-channels__badge">{{ c.label.slice(0, 1) }}</view>
      </view>
    </view>

    <!-- 附近店铺 -->
    <view v-if="modules.nearby" class="pf-section" :style="{ order: moduleOrderIndex.nearby }">
      <view class="pf-section__head">
        <text class="pf-section__title">{{ nearbyTitle }}</text>
        <text v-if="nearbyMoreLink" class="pf-section__more" @click="openLink(nearbyMoreLink)">全部 ›</text>
      </view>
      <view class="pf-sorts">
        <text
          v-for="o in NEARBY_SORT_OPTIONS"
          :key="o.key"
          class="pf-sort"
          :class="{ on: nearbySort === o.key }"
          @click="pickNearbySort(o.key)"
        >{{ o.label }}</text>
      </view>
      <view v-if="nearbyIndustries.length > 1" class="pf-filters">
        <text
          class="pf-filter"
          :class="{ on: nearbyIndustry === 'all' }"
          @click="pickNearbyIndustry('all')"
        >全部</text>
        <text
          v-for="g in nearbyIndustries"
          :key="g.key"
          class="pf-filter"
          :class="{ on: nearbyIndustry === g.key }"
          @click="pickNearbyIndustry(g.key)"
        >{{ g.label }}</text>
      </view>
      <view v-if="loading && !refreshing" class="pf-empty">正在加载…</view>
      <view v-else-if="!nearby.length" class="pf-empty">{{ nearbyEmptyShown }}</view>
      <view v-else class="pf-shops">
        <view
          v-for="s in nearby"
          :key="s.code"
          class="pf-shop"
          :class="{ 'is-unserviceable': isUnserviceable(s) }"
          @click="onShopTap(s)"
        >
          <view class="pf-shop__head">
            <view class="pf-shop__logo" :class="'is-' + s.industryGroup">
              <LazyImage v-if="s.logo" :src="cdnImage(s.logo, { width: 160 })" class="pf-shop__img" mode="aspectFill" />
              <text v-else class="pf-shop__char">{{ s.displayName.slice(0, 1) }}</text>
            </view>
            <view class="pf-shop__info">
              <text class="pf-shop__name">{{ s.displayName }}</text>
              <view class="pf-shop__meta">
                <text class="pf-shop__tag">{{ industryLabel(s.industryType) }}</text>
                <text class="pf-shop__dot">·</text>
                <text class="pf-shop__status" :class="{ closed: s.businessStatus === 'closed' }">
                  {{ shopStatusText(s) }}
                </text>
                <template v-if="showShopDistance && distanceText(s)">
                  <text class="pf-shop__dot">·</text>
                  <text class="pf-shop__dist">{{ distanceText(s) }}</text>
                </template>
                <template v-if="s.businessHours">
                  <text class="pf-shop__dot">·</text>
                  <text class="pf-shop__hours">{{ s.businessHours }}</text>
                </template>
              </view>
              <view v-if="econLine(s)" class="pf-shop__econ">{{ econLine(s) }}</view>
            </view>
            <text class="pf-shop__go">{{ shopActionText(s) }} ›</text>
          </view>
          <view v-if="s.promoTags?.length" class="pf-shop__promos">
            <text v-for="t in s.promoTags" :key="t" class="pf-shop__promo">{{ t }}</text>
          </view>
          <text v-if="isUnserviceable(s)" class="pf-shop__out">超出配送范围</text>
          <!-- 推荐商品：热销前 10，横向滑动查看更多；点击直达商品详情/规格 -->
          <scroll-view
            v-if="shopGoods(s).length"
            scroll-x
            class="pf-shop__goods-scroll"
            :show-scrollbar="false"
          >
            <view class="pf-shop__goods">
              <view
                v-for="p in shopGoods(s)"
                :key="p.id"
                class="pf-shop__good"
                @click.stop="openProduct(s, p, 'nearby')"
              >
                <view class="pf-shop__good-img">
                  <LazyImage v-if="p.image" :src="cdnImage(p.image, { width: 160 })" class="pf-shop__good-pic" mode="aspectFill" />
                  <text v-else class="pf-shop__good-char">{{ (p.name || '?').slice(0, 1) }}</text>
                </view>
                <text class="pf-shop__good-name">{{ p.name }}</text>
                <view class="pf-shop__good-row">
                  <text class="pf-shop__good-price">¥{{ yuan(p.price) }}</text>
                  <text class="pf-shop__good-add" @click.stop="quickAdd(shop.code, p, shop.name || shop.displayName)">{{ addingKey === addKey(shop.code, p) ? '…' : '+' }}</text>
                </view>
              </view>
            </view>
          </scroll-view>
        </view>
      </view>
      <view v-if="nearbyHasMore" class="pf-more" @click="expandNearby">
        展开更多 · 还有 {{ nearbyRemain }} 家
      </view>
    </view>

    <!-- 今日热销（跨店商品流，按近 30 天销量排序；标题与展示数量由后台配置） -->
    <view v-if="modules.hot && hotList.length" class="pf-section" :style="{ order: moduleOrderIndex.hot }">
      <view class="pf-section__head">
        <text class="pf-section__title">{{ hotTitle }}</text>
        <text v-if="hotMoreLink" class="pf-section__more" @click="openLink(hotMoreLink)">全部 ›</text>
      </view>
      <view class="pf-hot">
        <view
          v-for="(p, idx) in hotList"
          :key="p.shopCode + '-' + p.id"
          class="pf-hot__card"
          :class="{ 'pf-hot__card--wide': hotList.length % 2 === 1 && idx === hotList.length - 1 }"
          @click="openHotProduct(p)"
        >
          <view class="pf-hot__cover">
            <LazyImage v-if="p.image" :src="cdnImage(p.image, { width: 320 })" class="pf-hot__img" mode="aspectFill" />
            <text v-else class="pf-hot__char">{{ (p.name || '?').slice(0, 1) }}</text>
            <text v-if="hotSalesText(p.sales)" class="pf-hot__sales">{{ hotSalesText(p.sales) }}</text>
          </view>
          <view class="pf-hot__body">
            <text class="pf-hot__name">{{ p.name }}</text>
            <text class="pf-hot__shop">{{ p.shopName }}</text>
            <view class="pf-hot__row">
              <text class="pf-hot__price">¥{{ yuan(p.price) }}</text>
              <text class="pf-hot__buy" @click.stop="quickAdd(p.shopCode, p, p.shopName)">{{ addingKey === addKey(p.shopCode, p) ? '…' : '加购' }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 猜你喜欢（标题与「更多」入口由后台配置） -->
    <view v-if="modules.recommend" class="pf-section" :style="{ order: moduleOrderIndex.recommend }">
      <view class="pf-section__head">
        <text class="pf-section__title">{{ recommendTitle }}</text>
        <text v-if="recommendMoreLink" class="pf-section__more" @click="openLink(recommendMoreLink)">更多 ›</text>
      </view>
      <view v-if="recommend.length" class="pf-grid">
        <view v-for="s in recommend" :key="s.code" class="pf-card" @click="openShop(s)">
          <view class="pf-card__cover" :class="'is-' + s.industryGroup">
            <LazyImage v-if="s.logo" :src="cdnImage(s.logo, { width: 360 })" class="pf-card__img" mode="aspectFill" />
            <text v-else class="pf-card__char">{{ s.displayName.slice(0, 1) }}</text>
            <text class="pf-card__badge">{{ industryLabel(s.industryType) }}</text>
          </view>
          <view class="pf-card__body">
            <text class="pf-card__name">{{ s.displayName }}</text>
            <text class="pf-card__sub">{{ groupLabel(s.industryGroup) }} · {{ recommendCardSubtitle }}</text>
            <!-- 推荐商品：卡片内最多 2 个，点击直达商品详情 -->
            <view v-if="shopGoods(s).length" class="pf-card__goods">
              <view
                v-for="p in shopGoods(s).slice(0, 2)"
                :key="p.id"
                class="pf-card__good"
                @click.stop="openProduct(s, p, 'likes')"
              >
                <LazyImage v-if="p.image" :src="cdnImage(p.image, { width: 120 })" class="pf-card__good-pic" mode="aspectFill" />
                <text class="pf-card__good-price">¥{{ yuan(p.price) }}</text>
                <text class="pf-card__good-add" @click.stop="quickAdd(s.code, p, s.displayName || s.name)">{{ addingKey === addKey(s.code, p) ? '…' : '+' }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
      <view v-else-if="!loading" class="pf-empty">{{ recommendEmptyText }}</view>
    </view>
    </view>

    <view class="pf-footer">— {{ footerText }} —</view>

    <!-- 定位/城市选择 -->
    <PlatformLocationSheet
      v-model:visible="locSheetVisible"
      :label="locText"
      :source="locBase?.source || ''"
      :status="locStatus"
      :reason="locReason"
      @relocate="onRelocate"
      @pick-city="onPickCity"
      @pick-map="onPickMap"
    />
    <PlatformMapPicker
      v-model:visible="mapPickerVisible"
      :center="userLoc"
      @confirm="onMapConfirm"
    />
    <RegionPicker
      v-model:visible="regionPickerVisible"
      :init-province="locBase?.province || ''"
      :init-city="locBase?.city || ''"
      :init-district="locBase?.district || ''"
      @confirm="onPickRegion"
    />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import LazyImage from '../components/LazyImage.vue';
import { onPullDownRefresh } from '@dcloudio/uni-app';
import { useTenantStore } from '../../../stores/tenant';
import { shopDiscovery, platformHotProducts, resolveChannelByCode } from '../../../api/queries/channel';
import { useCartStore } from '../../../stores/cart';
import { useAuthStore } from '../../../stores/auth';
import { getProductInChannel } from '../../../api/queries/product';
import { addItemToOrder } from '../../../api/mutations/cart';
import { track, flush, reportError } from '../../../utils/telemetry';
import { rememberRecommendClick } from '../../../utils/recommend-attribution';
import { cdnImage } from '../../../utils/image';
import { formatDeliveryFee, formatEta, formatSales } from '../../../utils/shopDisplay';
import { useSearchHistory } from '../../../composables/useSearchHistory';
import SearchSuggest from '../../../components/SearchSuggest.vue';
import PlatformLocationSheet from '../../../components/PlatformLocationSheet.vue';
import PlatformMapPicker from '../../../components/PlatformMapPicker.vue';
import RegionPicker from '../../../components/RegionPicker.vue';
import { usePlatformLocation } from '../../../composables/usePlatformLocation';
import { PLATFORM_MODULE_KEYS } from '../../../utils/merge-config';
import type {
  PlatformPageConfig,
  PlatformBannerSlide,
  PlatformAdItem,
  PlatformNavItem,
  PlatformCouponItem,
  PlatformChannelCard,
  PlatformGroup,
  PlatformModuleKey,
} from '../../../utils/merge-config';

const store = useTenantStore();
const cart = useCartStore();
const auth = useAuthStore();
const keyword = ref('');
/** 平台首页直接加购：正在加购的商品 key（防连点） */
const addingKey = ref('');
const tokenCache = new Map<string, Promise<string>>();
const loading = ref(true);
/** 下拉刷新中：避免首屏 loading 空态被当作刷新反馈 */
const refreshing = ref(false);
const shops = ref<any[]>([]);
/** 今日热销：跨店商品流（服务端按近 30 天销量排序） */
const hotProducts = ref<any[]>([]);
/** 定位基准（地址 > GPS > 手动城市）：首帧水合，刷新不闪 */
const {
  base: locBase,
  coords: userLoc,
  label: locText,
  approx: locApprox,
  status: locStatus,
  reason: locReason,
  hydrate: hydrateLocation,
  autoResolve,
  relocate: relocateGps,
  applyRegion,
  applyPoint,
} = usePlatformLocation();
hydrateLocation();
/** 定位/城市选择弹层 */
const locSheetVisible = ref(false);
const regionPickerVisible = ref(false);
/** 地图选点弹层（H5） */
const mapPickerVisible = ref(false);
/** 搜索建议面板：聚焦时展示（失焦延迟收起，保证建议项点击能命中） */
const searchFocused = ref(false);
const { list: historyList, add: addHistory, clear: clearHistory } = useSearchHistory();
/** 金刚区图标状态：按「链接+图片」作键，改配置/重排后不会串位；失败保留首字，成功渐显 */
const failedIcons = ref<Record<string, boolean>>({});
const loadedIcons = ref<Record<string, boolean>>({});

function iconKey(it: PlatformNavItem): string {
  return `${it.link}::${it.image || ''}`;
}
function navChar(it: PlatformNavItem): string {
  return it.short || (it.label || '').slice(0, 1) || '?';
}
function markIconFailed(key: string) {
  failedIcons.value = { ...failedIcons.value, [key]: true };
}
function markIconLoaded(key: string) {
  loadedIcons.value = { ...loadedIcons.value, [key]: true };
}
/** 图片已配置但尚未加载完成（且未失败）时展示骨架微光 */
function isNavLoading(it: PlatformNavItem): boolean {
  const key = iconKey(it);
  return !!it.image && !loadedIcons.value[key] && !failedIcons.value[key];
}

const defaultBannerBg = 'linear-gradient(135deg, var(--brand-color, #ff7a45) 0%, #ff4d4f 100%)';
const ICON_BACKGROUNDS = [
  'linear-gradient(135deg, #ff9a44 0%, #ff5a3c 100%)',
  'linear-gradient(135deg, #7b61ff 0%, #b44dff 100%)',
  'linear-gradient(135deg, #17b8a6 0%, #2f80ed 100%)',
  'linear-gradient(135deg, #ffb347 0%, #ffcc33 100%)',
  'linear-gradient(135deg, #6fcf97 0%, #27ae60 100%)',
  'linear-gradient(135deg, #56ccf2 0%, #2f80ed 100%)',
  'linear-gradient(135deg, #f78ca0 0%, #f9748f 100%)',
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
];

const cfg = computed<PlatformPageConfig>(() => store.platformConfig || {});
/** 模块显示开关：未配置视为显示（运营关闭后整块不渲染，块内数据与排期逻辑不变） */
const modules = computed<Record<PlatformModuleKey, boolean>>(() => {
  const raw = cfg.value.modules || {};
  const out = {} as Record<PlatformModuleKey, boolean>;
  for (const k of PLATFORM_MODULE_KEYS) out[k] = raw[k] !== false;
  return out;
});
/** 模块展示顺序索引：按配置顺序归一化（未知 key 忽略，缺失 key 按默认顺序补到末尾） */
const moduleOrderIndex = computed<Record<PlatformModuleKey, number>>(() => {
  const order: PlatformModuleKey[] = [];
  for (const k of cfg.value.modulesOrder || []) {
    if (PLATFORM_MODULE_KEYS.includes(k) && !order.includes(k)) order.push(k);
  }
  for (const k of PLATFORM_MODULE_KEYS) {
    if (!order.includes(k)) order.push(k);
  }
  const out = {} as Record<PlatformModuleKey, number>;
  order.forEach((k, i) => { out[k] = i; });
  return out;
});
/** Banner 定时上下线 + 启停：未配置时间即长期有效，配置后按当前时间过滤；停用不展示 */
const slides = computed<PlatformBannerSlide[]>(() => {
  const now = Date.now();
  return (cfg.value.banner?.slides ?? []).filter((s) => {
    if (s.enabled === false) return false;
    const start = s.startAt ? Date.parse(s.startAt) : NaN;
    const end = s.endAt ? Date.parse(s.endAt) : NaN;
    if (!Number.isNaN(start) && now < start) return false;
    if (!Number.isNaN(end) && now > end) return false;
    return true;
  });
});
/** Banner 轮播间隔：后台可配（毫秒），非法回退 4000，夹紧 2000–10000 */
const bannerInterval = computed(() => {
  const n = Math.floor(Number(cfg.value.banner?.interval));
  return Number.isFinite(n) && n > 0 ? Math.min(10000, Math.max(2000, n)) : 4000;
});
/** 金刚区：过滤显式关闭的入口（enabled=false），配置保留在后台便于随时恢复 */
const navItems = computed<PlatformNavItem[]>(() =>
  (cfg.value.nav?.items ?? []).filter((it) => it.enabled !== false),
);
/** 神券：启用 + 排期窗口过滤（与 Banner / 广告位的定时口径一致） */
const coupons = computed<PlatformCouponItem[]>(() => {
  const now = Date.now();
  return (cfg.value.coupon?.items ?? []).filter((c) => {
    if (!c || c.enabled === false) return false;
    const start = c.startAt ? Date.parse(c.startAt) : NaN;
    const end = c.endAt ? Date.parse(c.endAt) : NaN;
    if (!Number.isNaN(start) && now < start) return false;
    if (!Number.isNaN(end) && now > end) return false;
    return true;
  });
});

/** 广告位投放：启用 + 排期窗口过滤（留空不限；与 Banner 的定时口径一致） */
const couponTitle = computed(() => String(cfg.value.coupon?.title || '神券').trim());
const couponMoreLink = computed(() => String(cfg.value.coupon?.moreLink || '').trim());

/** 今日热销：标题 + 展示数量（后台可配；数量非法回退 10，夹紧 1–20） */
const hotTitle = computed(() => String(cfg.value.hot?.title || '今日热销').trim());
const hotLimit = computed(() => {
  const n = Math.floor(Number(cfg.value.hot?.limit));
  return Number.isFinite(n) && n > 0 ? Math.min(20, n) : 10;
});
const hotList = computed<any[]>(() => hotProducts.value.slice(0, hotLimit.value));
/** 今日热销「全部」入口：配置后以配置为准（留空隐藏）；未配置 moreLink 时保留默认入口 */
const hotMoreLink = computed(() => {
  const h = cfg.value.hot;
  if (h && typeof h.moreLink === 'string') return h.moreLink.trim();
  return '/pages/category-group/index?group=all';
});
/** 热销销量文案模板（后台可配；缺 {n} 时按「模板+数值」兜底；≥1万自动缩写） */
const hotSalesTpl = computed(() => String(cfg.value.hot?.salesText || '').trim() || '已售 {n}');
function hotSalesText(n: any): string {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return '';
  const num = v >= 10000 ? `${(v / 10000).toFixed(1).replace(/\.0$/, '')}万` : String(v);
  const tpl = hotSalesTpl.value;
  return tpl.includes('{n}') ? tpl.replace('{n}', num) : `${tpl}${num}`;
}

/** 猜你喜欢：标题 + 更多入口（入口链接留空时不展示） */
const recommendTitle = computed(() => String(cfg.value.recommend?.title || '猜你喜欢').trim());
const recommendMoreLink = computed(() => String(cfg.value.recommend?.moreLink || '').trim());
/** 猜你喜欢空态文案（后台可配；留空回退默认） */
const recommendEmptyText = computed(
  () => String(cfg.value.recommend?.emptyText || '').trim() || '暂无推荐店铺',
);
/** 猜你喜欢卡片副标题后缀（后台可配；留空回退「同城好店」） */
const recommendCardSubtitle = computed(
  () => String(cfg.value.recommend?.cardSubtitle || '').trim() || '同城好店',
);

/** 首页底部文案（后台可配；留空回退「已经到底啦」） */
const footerText = computed(() => String(cfg.value.footer?.text || '').trim() || '已经到底啦');

/** 附近店铺：标题 + 「全部」入口（未配置 nearby 时保留默认入口；配置后链接留空则不展示） */
const nearbyTitle = computed(() => String(cfg.value.nearby?.title || '附近店铺').trim());
const nearbyMoreLink = computed(() => {
  const n = cfg.value.nearby;
  if (!n) return '/pages/category-group/index?group=all';
  return String(n.moreLink || '').trim();
});
/** 附近店铺空态文案（后台可配；留空回退默认） */
const nearbyEmptyText = computed(
  () => String(cfg.value.nearby?.emptyText || '').trim() || '附近暂无店铺，去外卖频道看看',
);

const ads = computed<PlatformAdItem[]>(() => {
  const now = Date.now();
  return (cfg.value.ad?.items ?? []).filter((a) => {
    if (!a || !a.id || a.enabled === false) return false;
    const start = a.startAt ? Date.parse(a.startAt) : NaN;
    const end = a.endAt ? Date.parse(a.endAt) : NaN;
    if (!Number.isNaN(start) && now < start) return false;
    if (!Number.isNaN(end) && now > end) return false;
    return true;
  });
});
const adTitle = computed(() => cfg.value.ad?.title || '精选推广');

/** 公告条：启用 + 至少一条文案非空 + 在排期内才展示；多条按序轮播，用户关闭后本次会话不再显示 */
const noticeClosed = ref(false);
const noticeIndex = ref(0);
let noticeTimer: ReturnType<typeof setInterval> | null = null;
/** 公告多条轮播间隔：后台可配（毫秒），非法回退 4000，夹紧 2000–10000 */
const noticeRotateMs = computed(() => {
  const n = Math.floor(Number(cfg.value.notice?.interval));
  return Number.isFinite(n) && n > 0 ? Math.min(10000, Math.max(2000, n)) : 4000;
});
let noticeElapsed = 0;
const activeNotices = computed<{ text: string; link: string }[]>(() => {
  const n = cfg.value.notice;
  if (!n || n.enabled !== true) return [];
  const now = Date.now();
  const start = n.startAt ? Date.parse(n.startAt) : NaN;
  const end = n.endAt ? Date.parse(n.endAt) : NaN;
  if (!Number.isNaN(start) && now < start) return [];
  if (!Number.isNaN(end) && now > end) return [];
  const list = (Array.isArray(n.items) ? n.items : [])
    .map((it) => ({ text: String(it?.text || '').trim(), link: String(it?.link || '').trim() }))
    .filter((it) => it.text);
  if (list.length) return list;
  // 兼容单条旧配置
  const text = String(n.text || '').trim();
  return text ? [{ text, link: String(n.link || '').trim() }] : [];
});
const activeNotice = computed(() => {
  const list = activeNotices.value;
  return list.length ? list[noticeIndex.value % list.length] : null;
});
const noticeVisible = computed(() => !!activeNotice.value && !noticeClosed.value);
const noticeText = computed(() => activeNotice.value?.text ?? '');
const noticeLink = computed(() => activeNotice.value?.link ?? '');
/** 公告左侧角标文案（后台可配；留空回退「公告」） */
const noticeTag = computed(() => {
  const t = cfg.value.notice?.tag;
  return typeof t === 'string' && t.trim() ? t.trim() : '公告';
});
function dismissNotice() {
  noticeClosed.value = true;
}
function openNotice() {
  openLink(activeNotice.value?.link);
}

const groupCounts = computed<Record<PlatformGroup, number>>(() => {
  const counts: Record<PlatformGroup, number> = { food: 0, leisure: 0, life: 0, other: 0 };
  for (const t of store.shopChannels ?? []) {
    const g = (t.industryGroup || 'other') as PlatformGroup;
    counts[g] = (counts[g] || 0) + 1;
  }
  return counts;
});

/** 行业频道卡：food 不建卡（走外卖入口）；停用的卡与店铺数为 0 的分组自动隐藏 */
/** 频道卡「N 家店铺」数量文案开关（默认展示，后台显式关闭才隐藏） */
const showChannelCount = computed(() => cfg.value.channelCards?.showCount !== false);

/** 店铺卡片距离文案开关（默认展示；后台关闭或无距离数据时不展示） */
const showShopDistance = computed(() => cfg.value.shop?.showDistance !== false);

/** 店铺卡片入口按钮文案（外卖默认「去点单」，其他默认「进店」；后台可配） */
function shopActionText(s: any): string {
  const t = cfg.value.shop?.actionText;
  const custom = s.industryGroup === 'food' ? t?.food : t?.other;
  return custom && custom.trim() ? custom.trim() : (s.industryGroup === 'food' ? '去点单' : '进店');
}

/** 店铺卡片营业状态文案（默认「营业中」/「休息中」；后台可配） */
function shopStatusText(s: any): string {
  const closed = s.businessStatus === 'closed';
  const t = cfg.value.shop?.statusText;
  const custom = closed ? t?.closed : t?.open;
  return custom && custom.trim() ? custom.trim() : (closed ? '休息中' : '营业中');
}

const channelCards = computed<PlatformChannelCard[]>(() =>
  (cfg.value.channelCards?.items ?? []).filter(
    c => c.enabled !== false && (groupCounts.value[c.group] || 0) > 0,
  ),
);

const nearbyLimit = computed(() => cfg.value.shop?.nearbyLimit ?? 6);

/** 附近店铺排序：默认跟随后台配置，用户手动切换后本次会话以其为准 */
type NearbySortKey = 'recommend' | 'distance' | 'rating' | 'deliveryTime';
const NEARBY_SORT_OPTIONS: Array<{ key: NearbySortKey; label: string }> = [
  { key: 'recommend', label: '综合' },
  { key: 'distance', label: '距离' },
  { key: 'rating', label: '评分' },
  { key: 'deliveryTime', label: '送达最快' },
];
const nearbySort = ref<NearbySortKey>('recommend');
let nearbySortTouched = false;
watch(
  () => cfg.value.shop?.sortBy,
  (v) => {
    if (nearbySortTouched) return;
    nearbySort.value = v === 'recommend' || v === 'rating' ? v : 'distance';
  },
  { immediate: true },
);
/** 展开更多：null 表示按后台配置的默认条数展示 */
const nearbyShown = ref<number | null>(null);

/** 距离计算：userLoc 来自 usePlatformLocation（地址 > GPS > 手动城市） */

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
  // 有用户定位时本地实时计算；否则回退服务端按请求定位算好的距离（避免无 geo 时距离不展示）
  if (userLoc.value && s?.geo) return haversineKm(userLoc.value, s.geo);
  if (typeof s?.distanceMeters === 'number' && Number.isFinite(s.distanceMeters)) {
    return s.distanceMeters / 1000;
  }
  return null;
}

function distanceText(s: any): string {
  const d = distanceOf(s);
  if (d == null) return '';
  const text = d < 1 ? `${Math.max(1, Math.round(d * 1000))}m` : `${d.toFixed(1)}km`;
  return locApprox.value ? `约${text}` : text;
}

/** 定位由 usePlatformLocation 统一处理（地址 > GPS > 手动城市），此处仅保留排序逻辑 */

/** 店铺是否超出配送范围：有定位且已配置配送半径时判定；否则不判定 */
function isUnserviceable(s: any): boolean {
  if (!userLoc.value || s?.serviceRadiusMeters == null) return false;
  const d = distanceOf(s);
  return d != null && d * 1000 > Number(s.serviceRadiusMeters);
}

/** 店铺卡经济信息一行：评分/月售/起送/配送费/预计送达（无数据的项自动省略） */
function econLine(s: any): string {
  const parts: string[] = [];
  const rating = Number(s?.rating);
  if (Number.isFinite(rating) && rating > 0) parts.push(`★ ${rating.toFixed(1)}`);
  const sales = formatSales(s?.monthlySales);
  if (sales) parts.push(sales);
  if (typeof s?.minPrice === 'number' && s.minPrice > 0) parts.push(`起送 ¥${s.minPrice}`);
  const fee = formatDeliveryFee(s?.deliveryFee, s?.freeShippingThreshold);
  if (fee) parts.push(fee);
  const eta = formatEta(s?.deliveryMinutes);
  if (eta) parts.push(eta);
  return parts.join(' · ');
}

/** 点击店铺：超出配送范围时提示，不进入店铺 */
function onShopTap(s: any) {
  if (isUnserviceable(s)) {
    uni.showToast({ title: `「${s.displayName || s.name || s.code}」超出当前配送范围`, icon: 'none' });
    return;
  }
  openShop(s);
}

/** 运营干预：先按屏蔽列表过滤，再把置顶店铺按配置顺序排到最前（pinned 中不在列表的自动忽略） */
const shopSource = computed(() => {
  const hidden = new Set(
    (cfg.value.shop?.hidden ?? []).map((c) => String(c || '').trim()).filter(Boolean),
  );
  const list = (shops.value as any[]).filter((s) => !hidden.has(String(s.code)));
  const pinned = (cfg.value.shop?.pinned ?? [])
    .map((c) => String(c || '').trim())
    .filter(Boolean);
  if (!pinned.length) return { head: [] as any[], tail: list };
  const rank = new Map(pinned.map((code, i) => [code, i]));
  const head = list
    .filter((s) => rank.has(String(s.code)))
    .sort((a, b) => (rank.get(String(a.code)) as number) - (rank.get(String(b.code)) as number));
  const tail = list.filter((s) => !rank.has(String(s.code)));
  return { head, tail };
});

function ratingOf(s: any): number | null {
  const n = Number(s?.rating);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** 附近店铺：置顶优先；距离优先需定位成功（无定位回退综合），评分优先按评分降序（无评分排后），综合保持服务端顺序 */
const nearbyOrdered = computed(() => {
  const { head, tail } = shopSource.value;
  const strategy = nearbySort.value;
  if (strategy === 'distance' && userLoc.value) {
    const sorted = [...tail].sort((a, b) => {
      const da = typeof a.distanceMeters === 'number' ? a.distanceMeters / 1000 : distanceOf(a);
      const db = typeof b.distanceMeters === 'number' ? b.distanceMeters / 1000 : distanceOf(b);
      if (da == null && db == null) return 0;
      if (da == null) return 1;
      if (db == null) return -1;
      return da - db;
    });
    return [...head, ...sorted];
  }
  if (strategy === 'rating') {
    const sorted = [...tail].sort((a, b) => {
      const ra = ratingOf(a);
      const rb = ratingOf(b);
      if (ra == null && rb == null) return 0;
      if (ra == null) return 1;
      if (rb == null) return -1;
      return rb - ra;
    });
    return [...head, ...sorted];
  }
  if (strategy === 'deliveryTime') {
    const sorted = [...tail].sort((a, b) => {
      const ma = Number(a.deliveryMinutes);
      const mb = Number(b.deliveryMinutes);
      const va = Number.isFinite(ma) && ma > 0 ? ma : Infinity;
      const vb = Number.isFinite(mb) && mb > 0 ? mb : Infinity;
      return va - vb;
    });
    return [...head, ...sorted];
  }
  return [...head, ...tail];
});
/** 附近店铺行业筛选：all = 全部；按店铺细分行业（industryType）而非大分组，筛选结果与卡片上的行业标签一致 */
/** 筛选记忆 key：按行业细分值存储，非法值回落「全部」 */
const NEARBY_INDUSTRY_KEY = 'vshop:platform:nearby-industry';
const nearbyIndustry = ref<string>(String(uni.getStorageSync(NEARBY_INDUSTRY_KEY) || 'all'));
/** 切换行业筛选：写入本地存储，刷新/返回首页后保持 */
function pickNearbyIndustry(k: string) {
  nearbyIndustry.value = k;
  nearbyShown.value = null;
  uni.setStorageSync(NEARBY_INDUSTRY_KEY, k);
  track('platform_nearby_filter', { industry: k });
}
/** 切换排序：切到「距离」需定位成功，失败保留当前排序 */
async function pickNearbySort(key: NearbySortKey) {
  if (nearbySort.value === key) return;
  if (key === 'distance' && !userLoc.value) {
    const loc = await relocateGps();
    if (!loc) {
      uni.showToast({ title: '无法获取定位，已保留当前排序', icon: 'none' });
      return;
    }
  }
  nearbySortTouched = true;
  nearbySort.value = key;
  nearbyShown.value = null;
  track('platform_nearby_sort', { sort: key });
}
/** 展开更多：每次追加一屏（按后台配置条数），到底后按钮隐藏 */
function expandNearby() {
  const limit = (nearbyShown.value ?? nearbyLimit.value) + nearbyLimit.value;
  nearbyShown.value = Math.min(limit, nearbyFiltered.value.length);
  track('platform_nearby_expand', {
    shown: nearbyShown.value,
    total: nearbyFiltered.value.length,
  });
}
/** 附近店铺：按所选行业过滤（筛选在排序/置顶之后、截断之前，保证各分类都有内容） */
const nearbyFiltered = computed(() => {
  const k = nearbyIndustry.value;
  if (k === 'all') return nearbyOrdered.value;
  return nearbyOrdered.value.filter((s: any) => String(s?.industryType || 'other') === k);
});
const nearby = computed(() => nearbyFiltered.value.slice(0, nearbyShown.value ?? nearbyLimit.value));
const nearbyHasMore = computed(() => nearbyFiltered.value.length > nearby.value.length);
const nearbyRemain = computed(() => Math.max(0, nearbyFiltered.value.length - nearby.value.length));
/** 空态文案：筛选状态下给分类专属提示，避免误导 */
const nearbyEmptyShown = computed(() =>
  nearbyIndustry.value === 'all' ? nearbyEmptyText.value : '该分类暂无店铺，看看其他分类吧',
);
/** 筛选标签：仅展示当前列表实际存在的细分行业，顺序按固定行业表 */
const nearbyIndustries = computed(() => {
  const { head, tail } = shopSource.value;
  const counts: Record<string, number> = {};
  for (const s of [...head, ...tail]) {
    const k = String(s?.industryType || 'other');
    counts[k] = (counts[k] || 0) + 1;
  }
  return Object.keys(INDUSTRY_LABEL)
    .filter((k) => (counts[k] || 0) > 0)
    .map((k) => ({ key: k, label: INDUSTRY_LABEL[k] }));
});
/** 猜你喜欢：保持综合排序（置顶优先），排除已出现在附近的店铺 */
const recommend = computed(() => {
  const nearCodes = new Set(nearby.value.map((s: any) => s.code));
  const { head, tail } = shopSource.value;
  return [...head, ...tail]
    .filter((s: any) => !nearCodes.has(s.code))
    .slice(0, cfg.value.shop?.recommendLimit ?? 12);
});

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
/** 行业失效回退：记忆的分类在本次列表中不存在（如该行业店铺全部下线）时自动回「全部」 */
/** 注意：watch 创建时会立即执行一次 getter 取旧值，必须放在 INDUSTRY_LABEL 声明之后，否则 TDZ 报错 */
watch(nearbyIndustries, (list) => {
  const cur = nearbyIndustry.value;
  // 列表为空说明数据尚未加载/加载失败，不能据此判定行业失效（否则会误清记忆）
  if (!list.length) return;
  if (cur !== 'all' && !list.some((g) => g.key === cur)) pickNearbyIndustry('all');
});
const GROUP_LABEL: Record<string, string> = {
  food: '外卖',
  leisure: '休闲娱乐',
  life: '生活服务',
  other: '商超购物',
};

/** 搜索建议候选：非餐饮店铺（餐饮统一走外卖子应用，不参与平台站内搜索） */
const suggestShops = computed(() =>
  (store.shopChannels ?? [])
    .filter((t) => t.industryType !== 'catering')
    .map((t) => ({ code: t.code, name: t.name || (t.isDefault ? '平台自营店' : t.code) })),
);

/** 搜索框占位文案：运营可配置，留空回退默认 */
const searchPlaceholder = computed(() => String(cfg.value.search?.placeholder || '搜索店铺、商品').trim());
/** 搜索按钮文案（后台可配；留空回退「搜索」） */
const searchButtonText = computed(() => String(cfg.value.search?.buttonText || '').trim() || '搜索');

/** 首页顶部标题：运营可配置，留空回退「同城精选」 */
const headerTitle = computed(() => String(cfg.value.header?.title || '同城精选').trim());

/** 热门搜索：运营配置优先；留空时按行业名与店铺名自动生成（数据驱动，无需前端写死） */
const hotKeywords = computed(() => {
  const configured = (cfg.value.search?.hotKeywords ?? [])
    .map((k) => String(k || '').trim())
    .filter(Boolean);
  if (configured.length) return [...new Set(configured)].slice(0, 10);
  const set = new Set<string>();
  for (const t of store.shopChannels ?? []) {
    if (t.industryType === 'catering') continue;
    const label = INDUSTRY_LABEL[t.industryType || ''];
    if (label) set.add(label);
  }
  for (const s of suggestShops.value) set.add(s.name);
  return [...set].filter(Boolean).slice(0, 8);
});

function industryLabel(industryType?: string | null): string {
  if (!industryType) return '外卖';
  return INDUSTRY_LABEL[industryType] || '好店';
}
function groupLabel(group?: string | null): string {
  return (group && GROUP_LABEL[group]) || '同城';
}
function iconStyle(index: number) {
  const bg = ICON_BACKGROUNDS[index % ICON_BACKGROUNDS.length];
  return { background: bg };
}

async function loadShops(silent = false): Promise<boolean> {
  if (!silent) loading.value = true;
  let ok = false;
  try {
    // 热销流失败不阻塞店铺列表：单独 catch 并上报
    const [res, hot] = await Promise.all([
      shopDiscovery({
        page: 1,
        pageSize: 30,
        sort: 'recommend',
        lat: userLoc.value?.lat,
        lng: userLoc.value?.lng,
        onlyServiceable: false,
      }),
      platformHotProducts(hotLimit.value).catch((e) => {
        reportError(e);
        return null;
      }),
    ]);
    const items = (res as any)?.shopDiscovery?.items ?? [];
    shops.value = items.map((s: any) => ({
      ...s,
      displayName: s.name || (s.isDefault ? '平台自营店' : s.code),
    }));
    hotProducts.value = (hot as any)?.platformHotProducts ?? [];
    ok = true;
  } catch (e) {
    // 下拉刷新失败时保留旧数据，避免列表被清空；首屏加载失败才清空
    if (!silent) {
      shops.value = [];
      hotProducts.value = [];
    }
    // 平台页数据加载失败纳入错误监控（此前静默吞掉，无法排查线上问题）
    reportError(e);
  } finally {
    if (!silent) loading.value = false;
  }
  return ok;
}

function onSearch() {
  const q = keyword.value.trim();
  if (q) addHistory(q);
  searchFocused.value = false;
  const suffix = q ? `&keyword=${encodeURIComponent(q)}` : '';
  uni.navigateTo({ url: `/pages/category-group/index?group=all${suffix}` });
}

/** 点击建议词：回填并直接搜索 */
function onPickSuggest(term: string) {
  keyword.value = term;
  onSearch();
}

/** 失焦延迟收起：先让建议项的点击事件完成，再隐藏面板（300ms 覆盖弱网/低端机点击延迟） */
function onSearchBlur() {
  setTimeout(() => {
    searchFocused.value = false;
  }, 300);
}

function openLink(link?: string) {
  if (!link) return;
  // #ifdef H5
  // 外卖子应用 / 外部地址 / 店铺切换（?tenant=）整页跳转（重置租户上下文）；站内页走 uni 路由
  if (link.startsWith('http') || link.startsWith('/waimai') || link.startsWith('/?')) {
    window.location.href = link;
    return;
  }
  // #endif
  if (link.startsWith('/pages/') || link.startsWith('/pkg-')) {
    uni.navigateTo({ url: link });
  }
}

function openShop(shop: any) {
  track('platform_shop_click', { code: shop.code, group: shop.industryGroup });
  // #ifdef H5
  // 餐饮下单统一走外卖子应用；非餐饮进入该店铺首页（显式 ?tenant=）
  if (shop.industryGroup === 'food') {
    window.location.href = '/waimai/';
  } else {
    window.location.href = `/?tenant=${encodeURIComponent(shop.code)}`;
  }
  // #endif
}

/** 店铺卡片推荐商品数量：后台可配（1–10），默认 10（热销前 10） */
const goodsPerShop = computed(() => {
  const n = Math.floor(Number(cfg.value.shop?.goodsPerShop));
  return Number.isFinite(n) && n > 0 ? Math.min(10, n) : 10;
});

/** 店铺推荐商品（服务端已按「人工精选 → 销量 → 上架顺序」排序，最多 10 个；按配置截取） */
function shopGoods(s: any): any[] {
  const list = Array.isArray(s?.topProducts) ? s.topProducts : [];
  return list.slice(0, goodsPerShop.value);
}

/** 价格单位分 → 元（整数不显示小数） */
function yuan(cents: number): string {
  const n = Number(cents) || 0;
  return (n / 100).toFixed(n % 100 === 0 ? 0 : 2);
}

function addKey(shopCode: string, p: any): string {
  return `${shopCode || ''}:${p?.id || p?.slug || ''}`;
}

/** 解析店铺渠道 token：同当前租户直接复用，否则按 code 解析并缓存 */
function resolveShopToken(shopCode: string): Promise<string> {
  if (!shopCode) return Promise.reject(new Error('店铺信息缺失'));
  if (store.tenantCode === shopCode && store.token) return Promise.resolve(store.token);
  let p = tokenCache.get(shopCode);
  if (!p) {
    p = resolveChannelByCode(shopCode)
      .then((res: any) => {
        const token = String(res?.resolveChannelByCode?.token || '').trim();
        if (!token) throw new Error('店铺暂不可用');
        return token;
      })
      .catch((e) => {
        tokenCache.delete(shopCode);
        throw e;
      });
    tokenCache.set(shopCode, p);
  }
  return p;
}

/**
 * 平台首页直接加购：不切当前租户上下文，用目标店铺 token 查商品并加购，
 * 写入对应租户购物车分组，后续在平台购物车按租户分组结算。
 */
async function quickAdd(shopCode: string, p: any, shopName?: string) {
  if (addingKey.value) return;
  if (!auth.isLoggedIn) {
    uni.showToast({ title: '请先登录', icon: 'none' });
    uni.navigateTo({ url: '/pages/login/index' });
    return;
  }
  if (!shopCode || !p?.slug) {
    uni.showToast({ title: '商品信息不完整', icon: 'none' });
    return;
  }
  const key = addKey(shopCode, p);
  addingKey.value = key;
  try {
    const token = await resolveShopToken(shopCode);
    const prodRes: any = await getProductInChannel(p.slug, token);
    const variants: any[] = prodRes?.product?.variants || [];
    const variant = variants.find((v) => v.enabled !== false && (v.stockLevel == null || v.stockLevel > 0)) || variants[0];
    if (!variant?.id) throw new Error('商品暂不可售');
    const addRes: any = await addItemToOrder(variant.id, 1, token);
    const order = addRes?.addItemToOrder;
    if (!order || order.errorCode) throw new Error(order?.message || '加入购物车失败');
    cart.setGroupOrder(token, order, { tenantCode: shopCode, tenantName: shopName || shopCode });
    uni.showToast({ title: '已加入购物车', icon: 'success' });
  } catch (e: any) {
    uni.showToast({ title: e?.message || '加入购物车失败', icon: 'none' });
  } finally {
    if (addingKey.value === key) addingKey.value = '';
  }
}

/** 首页商品直达：先切到店铺租户上下文，再进入商品详情（slug 路由） */
function openProduct(shop: any, p: any, module: 'nearby' | 'likes' = 'nearby') {
  track('platform_shop_product_click', { code: shop.code, productId: p.id, slug: p.slug, module });
  // 记录推荐点击，支付成功页据此归因下单与 GMV
  rememberRecommendClick({ productId: p.id, module });
  // 跳转前先冲队列，保证点击埋点不因页面卸载丢失
  flush();
  // #ifdef H5
  if (!p?.slug) {
    window.location.href = `/?tenant=${encodeURIComponent(shop.code)}`;
    return;
  }
  window.location.href = `/?tenant=${encodeURIComponent(shop.code)}#/pkg-product/pages/detail?slug=${encodeURIComponent(p.slug)}`;
  // #endif
}

/** 今日热销商品点击：带所属店铺上下文直达商品详情 */
function openHotProduct(p: any) {
  track('platform_hot_product_click', { code: p.shopCode, productId: p.id, slug: p.slug });
  // 记录推荐点击，支付成功页据此归因下单与 GMV
  rememberRecommendClick({ productId: p.id, module: 'hot' });
  // 跳转前先冲队列，保证点击埋点不因页面卸载丢失
  flush();
  // #ifdef H5
  if (!p?.slug) {
    window.location.href = `/?tenant=${encodeURIComponent(p.shopCode)}`;
    return;
  }
  window.location.href = `/?tenant=${encodeURIComponent(p.shopCode)}#/pkg-product/pages/detail?slug=${encodeURIComponent(p.slug)}`;
  // #endif
}

/** 金刚区点击埋点（投放效果分析） */
function openNav(it: PlatformNavItem) {
  track('platform_nav_click', { label: it.label, link: it.link });
  openLink(it.link);
}

/** Banner 点击埋点：titles/索引用于后台按投放位统计 */
function openBanner(s: PlatformBannerSlide, index: number) {
  track('platform_banner_click', { title: s.title, link: s.link || '', index });
  openLink(s.link);
}

/** 行业频道卡点击埋点：group 为投放统计的主维度 */
function openChannel(c: PlatformChannelCard) {
  track('platform_channel_click', { group: c.group, label: c.label, link: c.link });
  openLink(c.link);
}

/** 神券位点击：配置了跳转才导航（未配置仅展示）；埋点用于券位效果统计 */
function openCoupon(c: PlatformCouponItem) {
  track('platform_coupon_click', { title: c.title, link: c.link || '' });
  if (c.link) openLink(c.link);
}

/** 广告位点击埋点：id 为投放维度（后台按投放统计曝光/点击/CTR 与 GMV 无关，纯投放效果） */
function openAd(a: PlatformAdItem) {
  track('platform_ad_click', { id: a.id, title: a.title, link: a.link || '' });
  flush();
  openLink(a.link);
}

/** 顶部定位入口：打开定位/城市弹层（不再直接触发权限） */
function onLocate() {
  locSheetVisible.value = true;
}

/** 主动重新定位：强制 GPS，覆盖手动城市 */
async function onRelocate() {
  const loc = await relocateGps();
  if (loc) {
    uni.showToast({ title: '定位已更新', icon: 'none' });
    return;
  }
  uni.showToast({
    title: locReason.value === 'denied' ? '定位权限被拒绝：请允许微信/浏览器定位，或用「地图选点」' : '定位失败，请稍后重试',
    icon: 'none',
  });
}

/** 打开城市/区选择（与定位弹层互斥，避免双层遮罩） */
function onPickCity() {
  locSheetVisible.value = false;
  regionPickerVisible.value = true;
}

/** 打开地图选点（与定位弹层互斥） */
function onPickMap() {
  locSheetVisible.value = false;
  mapPickerVisible.value = true;
}

/** 地图选点确认：直接以所选坐标作为定位基准 */
function onMapConfirm(point: { lat: number; lng: number }) {
  if (!applyPoint(point.lat, point.lng)) {
    uni.showToast({ title: '位置无效，请重新选择', icon: 'none' });
    return;
  }
  uni.showToast({ title: '已切换位置', icon: 'none' });
}

function onPickRegion(region: any) {
  if (!applyRegion(region)) {
    uni.showToast({ title: '城市中心暂不可用（需配置地图服务）', icon: 'none' });
    return;
  }
  uni.showToast({ title: '已切换位置', icon: 'none' });
}

onMounted(async () => {
  // 公告多条按序轮播（间隔由后台配置；仅一条时保持不动）；1s 心跳累计，便于配置热更新
  noticeTimer = setInterval(() => {
    const total = activeNotices.value.length;
    if (total <= 1) {
      noticeElapsed = 0;
      return;
    }
    noticeElapsed += 1000;
    if (noticeElapsed >= noticeRotateMs.value) {
      noticeElapsed = 0;
      noticeIndex.value = (noticeIndex.value + 1) % total;
    }
  }, 1000);
  await loadShops();
  // 附近优先：地址 > GPS > 手动城市；失败保持综合排序
  void autoResolve();
  // 投放曝光：每次进入平台首页各记一条（拼接串由后台拆开统计 CTR）
  track('platform_channel_impression', { groups: channelCards.value.map(c => c.group).join('|') });
  track('platform_banner_impression', { titles: slides.value.map(s => s.title).join('|') });
  // 推荐商品曝光：按模块各记一条，items 为该模块本次曝光的商品数（后台据此计算点击率）
  const goodsCount = (list: any[]) =>
    list.reduce((n: number, s: any) => n + shopGoods(s).length, 0);
  const nearbyItems = goodsCount(nearby.value);
  const likesItems = goodsCount(recommend.value);
  if (nearbyItems > 0) track('platform_recommend_impression', { module: 'nearby', items: nearbyItems });
  if (likesItems > 0) track('platform_recommend_impression', { module: 'likes', items: likesItems });
  if (hotList.value.length > 0) {
    track('platform_recommend_impression', { module: 'hot', items: hotList.value.length });
  }
  // 广告位曝光：按投放逐条上报（id 为统计维度，后台聚合曝光/点击/CTR）
  for (const a of ads.value) {
    track('platform_ad_impression', { id: a.id, title: a.title });
  }
});

/** 下拉刷新：重拉店铺 + 热销 + 重新定位；最短 400ms 防闪；失败 toast 且保留旧数据 */
onPullDownRefresh(async () => {
  if (refreshing.value) {
    uni.stopPullDownRefresh();
    return;
  }
  refreshing.value = true;
  const started = Date.now();
  let ok = false;
  try {
    const loaded = await loadShops(true);
    // 手动选择的城市/地图选点优先，不被下拉刷新覆盖
    if (locBase.value?.source !== 'city' && locBase.value?.source !== 'map') await autoResolve();
    if (!loaded) throw new Error('pull refresh failed');
    ok = true;
  } catch (e) {
    reportError(e);
    uni.showToast({ title: '刷新失败，请稍后再试', icon: 'none' });
  } finally {
    const rest = 400 - (Date.now() - started);
    if (rest > 0) await new Promise((r) => setTimeout(r, rest));
    refreshing.value = false;
    uni.stopPullDownRefresh();
    track('platform_pull_refresh', { ok });
  }
});

onUnmounted(() => {
  if (noticeTimer) clearInterval(noticeTimer);
  noticeTimer = null;
});
</script>

<style lang="scss" scoped>
/* 区块纵向间距统一为 $pf-gap（区块之间视觉节奏一致） */
$pf-gap: 24rpx;

.pf {
  min-height: 100vh;
  background: $bg-color;
  padding-bottom: 40rpx;
}

/* 运营区块容器：flex 列布局，各区块用 style.order 控制视觉顺序（DOM 不变） */
.pf-body {
  display: flex;
  flex-direction: column;
}

.pf-head {
  padding: 20rpx 24rpx 28rpx;
  background: linear-gradient(135deg, var(--brand-color, #ff7a45) 0%, #ff4d4f 100%);
  border-radius: 0 0 32rpx 32rpx;

  &__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20rpx;
  }
  &__title {
    color: #fff;
    font-size: 34rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    max-width: 45%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.pf-loc {
  display: flex;
  align-items: center;
  gap: 6rpx;
  color: #fff;

  &__pin { font-size: 26rpx; }
  &__city { font-size: 28rpx; font-weight: 600; max-width: 220rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  &__arrow { font-size: 24rpx; opacity: .85; }

  &.is-locating &__city { opacity: .85; }
  &.is-failed &__city { text-decoration: underline; text-underline-offset: 4rpx; }
}

.pf-search {
  display: flex;
  align-items: center;
  height: 76rpx;
  padding: 0 8rpx 0 24rpx;
  background: #fff;
  border-radius: 999rpx;

  &__icon { font-size: 32rpx; color: #999; margin-right: 10rpx; }
  &__input { flex: 1; font-size: 28rpx; color: #333; }
  &__ph { color: #bbb; }
  &__clear { padding: 0 12rpx; color: #bbb; font-size: 34rpx; }
  &__btn {
    flex: 0 0 auto;
    padding: 12rpx 28rpx;
    border-radius: 999rpx;
    background: linear-gradient(135deg, #ff9a44 0%, #ff5a3c 100%);
    color: #fff;
    font-size: 26rpx;
    font-weight: 600;
  }
}

.pf-notice {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin: $pf-gap 24rpx 0;
  padding: 16rpx 20rpx;
  background: #fff8f0;
  border: 1rpx solid #ffe2c7;
  border-radius: 16rpx;

  &__tag {
    flex: 0 0 auto;
    padding: 4rpx 12rpx;
    border-radius: 8rpx;
    background: linear-gradient(135deg, #ff9a44 0%, #ff5a3c 100%);
    color: #fff;
    font-size: 22rpx;
    line-height: 1.4;
  }
  &__text {
    flex: 1;
    font-size: 26rpx;
    color: #8a4b1f;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__go { flex: 0 0 auto; color: #ff5a3c; font-size: 30rpx; }
  &__close { flex: 0 0 auto; padding: 0 6rpx; color: #c9a288; font-size: 32rpx; }
}

.pf-nav {
  display: flex;
  flex-wrap: wrap;
  padding: 28rpx 12rpx 8rpx;
  background: #fff;
  margin: $pf-gap 24rpx 0;
  border-radius: 24rpx;

  &__item {
    width: 25%;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 24rpx;
  }
  &__ic { position: relative; }
  &__badge {
    position: absolute;
    top: -10rpx;
    right: -18rpx;
    max-width: 96rpx;
    padding: 0 8rpx;
    height: 28rpx;
    line-height: 28rpx;
    border-radius: 999rpx;
    background: #ff4d4f;
    color: #fff;
    font-size: 18rpx;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__icon {
    position: relative;
    width: 84rpx;
    height: 84rpx;
    border-radius: 28rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    box-shadow: 0 6rpx 16rpx rgba(0, 0, 0, .1), inset 0 0 0 1rpx rgba(255, 255, 255, .18);
  }
  &__img {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    transition: opacity .18s ease;
    &.is-loaded { opacity: 1; }
  }
  &__char { color: #fff; font-size: 34rpx; font-weight: 700; }
  &__skeleton {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background: linear-gradient(100deg, rgba(255, 255, 255, 0) 20%, rgba(255, 255, 255, .5) 50%, rgba(255, 255, 255, 0) 80%);
    background-size: 220% 100%;
    animation: pfNavSkeleton 1.1s ease-in-out infinite;
  }
  &__label { margin-top: 12rpx; font-size: 24rpx; color: #333; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}

@keyframes pfNavSkeleton {
  0% { background-position: -120% 0; }
  100% { background-position: 220% 0; }
}

.pf-banner {
  height: 300rpx;
  margin: $pf-gap 24rpx 0;
  border-radius: 24rpx;
  overflow: hidden;

  &__slide {
    height: 300rpx;
    display: flex;
    align-items: center;
    padding: 0 40rpx;
    border-radius: 24rpx;
    overflow: hidden;
  }
  &__img { width: 100%; height: 100%; }
  &__text { display: flex; flex-direction: column; }
  &__title { color: #fff; font-size: 40rpx; font-weight: 700; letter-spacing: 2rpx; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  &__sub { color: rgba(255, 255, 255, .9); font-size: 26rpx; margin-top: 12rpx; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}

.pf-coupon-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: $pf-gap 24rpx 0;

  &__title { flex: 1; min-width: 0; margin-right: 12rpx; font-size: 32rpx; font-weight: 700; color: #222; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  &__more { flex: 0 0 auto; font-size: 24rpx; color: #ff5a3c; white-space: nowrap; }
}

.pf-coupon {
  display: flex;
  gap: 16rpx;
  margin: 16rpx 24rpx 0;

  &__item {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12rpx;
    padding: 20rpx 18rpx;
    background: #fff;
    border-radius: 20rpx;
    border: 1rpx solid #ffe0d2;
  }
  &__amount { color: #ff4d4f; font-size: 34rpx; font-weight: 700; }
  &__meta { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
  &__title { font-size: 24rpx; color: #333; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  &__desc { font-size: 20rpx; color: #999; margin-top: 4rpx; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  &__go { flex: 0 0 auto; font-size: 26rpx; color: #bbb; }
}

.pf-channels {
  display: flex;
  gap: 16rpx;
  margin: $pf-gap 24rpx 0;

  &__card {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 20rpx;
    border-radius: 24rpx;
    color: #fff;
    overflow: hidden;

    &.is-leisure { background: linear-gradient(135deg, #7b61ff 0%, #b44dff 100%); }
    &.is-life { background: linear-gradient(135deg, #17b8a6 0%, #2f80ed 100%); }
    &.is-other { background: linear-gradient(135deg, #ff9a44 0%, #ff6a3c 100%); }
  }
  &__info { display: flex; flex-direction: column; min-width: 0; }
  &__label { font-size: 30rpx; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  &__sub { font-size: 20rpx; opacity: .9; margin-top: 8rpx; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  &__count { font-size: 20rpx; opacity: .8; margin-top: 10rpx; }
  &__badge {
    flex: 0 0 auto;
    width: 64rpx;
    height: 64rpx;
    margin-left: 10rpx;
    border-radius: 50%;
    background: rgba(255, 255, 255, .22);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 30rpx;
    font-weight: 700;
  }
}

.pf-section {
  margin: $pf-gap 24rpx 0;
  background: #fff;
  border-radius: 24rpx;
  padding: 24rpx;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16rpx;
  }
  &__title {
    flex: 1;
    min-width: 0;
    margin-right: 12rpx;
    font-size: 32rpx;
    font-weight: 700;
    color: #222;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__more { flex: 0 0 auto; font-size: 24rpx; color: #ff5a3c; white-space: nowrap; }
}

.pf-shops { display: flex; flex-direction: column; }

/* 附近店铺行业筛选：胶囊标签，选中用品牌渐变 */
.pf-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 16rpx;
}

.pf-filter {
  padding: 8rpx 22rpx;
  border-radius: 999rpx;
  background: #f5f5f5;
  color: #666;
  font-size: 22rpx;
  transition: background .15s ease, color .15s ease;

  &.on {
    background: linear-gradient(135deg, #ff9a44 0%, #ff5a3c 100%);
    color: #fff;
    font-weight: 600;
  }
}

/* 附近店铺排序：文字 Tab，选中用品牌色 */
.pf-sorts {
  display: flex;
  align-items: center;
  gap: 28rpx;
  margin-bottom: 12rpx;
}

.pf-sort {
  font-size: 24rpx;
  color: #999;
  transition: color .15s ease;

  &.on {
    color: #ff5a3c;
    font-weight: 600;
  }
}

/* 附近店铺「展开更多」：整行可点，轻量文字按钮 */
.pf-more {
  padding: 18rpx 0 4rpx;
  text-align: center;
  font-size: 24rpx;
  color: #ff5a3c;
}

.pf-shop {
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f5f5f5;

  &:last-child { border-bottom: none; }

  &__head {
    display: flex;
    align-items: center;
    gap: 20rpx;
  }

  &__logo {
    flex: 0 0 auto;
    width: 96rpx;
    height: 96rpx;
    border-radius: 20rpx;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;

    &.is-food { background: linear-gradient(135deg, #ffc08a 0%, #ff7a45 55%, #ff5a3c 100%); }
    &.is-leisure { background: linear-gradient(135deg, #a98bff 0%, #8a5cf6 55%, #b44dff 100%); }
    &.is-life { background: linear-gradient(135deg, #6fe3d4 0%, #22c1b0 55%, #2f80ed 100%); }
    &.is-other { background: linear-gradient(135deg, #ffd98a 0%, #ffb347 55%, #ff9a2e 100%); }
    box-shadow: inset 0 0 0 1rpx rgba(255, 255, 255, .22);
  }
  &__img { width: 100%; height: 100%; }
  &__char { color: #fff; font-size: 36rpx; font-weight: 700; letter-spacing: 2rpx; text-shadow: 0 2rpx 6rpx rgba(0, 0, 0, .16); }
  &__info { flex: 1; min-width: 0; }
  &__name {
    display: block;
    font-size: 28rpx;
    font-weight: 600;
    color: #222;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__meta { display: flex; align-items: center; margin-top: 10rpx; }
  &.is-unserviceable { opacity: .55; }
  &__econ {
    margin-top: 6rpx;
    font-size: 22rpx;
    color: #666;
  }
  &__promos {
    display: flex;
    flex-wrap: wrap;
    gap: 8rpx;
    margin-top: 8rpx;
  }
  &__promo {
    font-size: 20rpx;
    color: #ff5a3c;
    border: 1rpx solid #ffd2c8;
    border-radius: 6rpx;
    padding: 2rpx 10rpx;
  }
  &__out {
    display: block;
    margin-top: 8rpx;
    font-size: 22rpx;
    color: #999;
  }
  &__tag {
    font-size: 20rpx;
    color: #ff5a3c;
    background: #fff1ec;
    padding: 2rpx 12rpx;
    border-radius: 6rpx;
  }
  &__dot { color: #ccc; margin: 0 8rpx; font-size: 20rpx; }
  &__status { font-size: 22rpx; color: #52c41a; &.closed { color: #999; } }
  &__dist { font-size: 22rpx; color: #4f8cff; }
  &__hours { max-width: 180rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 22rpx; color: #999; }
  &__go {
    flex: 0 0 auto;
    align-self: center;
    max-width: 160rpx;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding: 8rpx 20rpx;
    border: 1rpx solid #ff5a3c;
    border-radius: 999rpx;
    font-size: 22rpx;
    color: #ff5a3c;
  }
  &__goods-scroll { width: 100%; margin-top: 14rpx; white-space: nowrap; }
  &__goods { display: inline-flex; gap: 12rpx; }
  &__good {
    flex: 0 0 140rpx;
    width: 140rpx;
    min-width: 0;
    padding: 10rpx;
    background: #fafafa;
    border-radius: 12rpx;
  }
  &__good-img {
    width: 100%;
    height: 120rpx;
    border-radius: 10rpx;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f4f4f4;
  }
  &__good-pic { width: 100%; height: 100%; }
  &__good-char { font-size: 28rpx; color: #bbb; }
  &__good-name {
    display: block;
    margin-top: 8rpx;
    font-size: 20rpx;
    color: #333;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__good-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 6rpx;
  }
  &__good-price {
    font-size: 22rpx;
    color: #ff5a3c;
    font-weight: 600;
  }
  &__good-add {
    flex: 0 0 auto;
    width: 32rpx;
    height: 32rpx;
    line-height: 32rpx;
    text-align: center;
    border-radius: 50%;
    background: #ff5a3c;
    color: #fff;
    font-size: 24rpx;
    font-weight: 600;
  }
}

.pf-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.pf-hot {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  /* 与区块左右留白（24rpx）保持一致，行列间距统一 */
  gap: 24rpx;
}

.pf-hot__card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #fff;
  border: 1rpx solid #f3f3f3;
  border-radius: 20rpx;
  overflow: hidden;
}

.pf-hot__cover {
  position: relative;
  height: 200rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f6f6f6;
}

.pf-hot__img { width: 100%; height: 100%; }
.pf-hot__char { font-size: 56rpx; color: #ccc; font-weight: 700; }

.pf-hot__sales {
  position: absolute;
  right: 12rpx;
  bottom: 12rpx;
  padding: 2rpx 12rpx;
  border-radius: 999rpx;
  background: rgba(0, 0, 0, .45);
  color: #fff;
  font-size: 20rpx;
}

.pf-hot__body { flex: 1; display: flex; flex-direction: column; padding: 16rpx; }

.pf-hot__name {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: #222;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pf-hot__shop { display: block; margin-top: 6rpx; font-size: 20rpx; color: #999; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pf-hot__row { display: flex; align-items: center; justify-content: space-between; margin-top: 10rpx; }
.pf-hot__price { font-size: 26rpx; color: #ff5a3c; font-weight: 700; }
.pf-hot__buy {
  flex: 0 0 auto;
  padding: 4rpx 16rpx;
  border-radius: 999rpx;
  background: #ff5a3c;
  color: #fff;
  font-size: 20rpx;
}

/* 奇数末条通栏：右侧不再留白 */
.pf-hot__card--wide {
  grid-column: 1 / -1;
  flex-direction: row;
}
.pf-hot__card--wide .pf-hot__cover {
  flex: 0 0 200rpx;
  width: 200rpx;
  height: 200rpx;
}
.pf-hot__card--wide .pf-hot__body {
  flex: 1;
  min-width: 0;
  padding: 16rpx;
}
.pf-hot__card--wide .pf-hot__row { margin-top: auto; padding-top: 10rpx; }

.pf-ads {
  width: 100%;
  white-space: nowrap;
}

.pf-ads__track {
  display: flex;
  gap: 16rpx;
}

.pf-ads__card {
  flex: 0 0 400rpx;
  background: #fff;
  border: 1rpx solid #f3f3f3;
  border-radius: 20rpx;
  overflow: hidden;
}

.pf-ads__cover {
  position: relative;
  height: 200rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.pf-ads__img {
  width: 100%;
  height: 100%;
}

.pf-ads__ph {
  padding: 0 20rpx;
  color: #fff;
  font-size: 30rpx;
  font-weight: 700;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pf-ads__tag {
  position: absolute;
  left: 12rpx;
  top: 12rpx;
  padding: 2rpx 12rpx;
  border-radius: 999rpx;
  background: rgba(0, 0, 0, .35);
  color: #fff;
  font-size: 18rpx;
}

.pf-ads__body {
  min-height: 100rpx;
  padding: 14rpx 16rpx 18rpx;
}

.pf-ads__title {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: #222;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pf-ads__sub {
  display: block;
  margin-top: 6rpx;
  font-size: 20rpx;
  color: #999;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pf-card {
  width: calc(50% - 8rpx);
  display: flex;
  flex-direction: column;
  background: #fafafa;
  border-radius: 20rpx;
  overflow: hidden;

  &__cover {
    position: relative;
    height: 180rpx;
    display: flex;
    align-items: center;
    justify-content: center;

    &.is-food { background: linear-gradient(135deg, #ffc08a 0%, #ff7a45 55%, #ff5a3c 100%); }
    &.is-leisure { background: linear-gradient(135deg, #a98bff 0%, #8a5cf6 55%, #b44dff 100%); }
    &.is-life { background: linear-gradient(135deg, #6fe3d4 0%, #22c1b0 55%, #2f80ed 100%); }
    &.is-other { background: linear-gradient(135deg, #ffd98a 0%, #ffb347 55%, #ff9a2e 100%); }
    box-shadow: inset 0 0 0 1rpx rgba(255, 255, 255, .16);
  }
  &__img { width: 100%; height: 100%; }
  &__char { color: #fff; font-size: 56rpx; font-weight: 700; letter-spacing: 2rpx; text-shadow: 0 4rpx 10rpx rgba(0, 0, 0, .18); }
  &__badge {
    position: absolute;
    left: 12rpx;
    top: 12rpx;
    padding: 2rpx 12rpx;
    border-radius: 999rpx;
    background: rgba(0, 0, 0, .35);
    color: #fff;
    font-size: 20rpx;
  }
  &__body { flex: 1; display: flex; flex-direction: column; padding: 14rpx 16rpx 18rpx; }
  &__name {
    display: block;
    font-size: 26rpx;
    font-weight: 600;
    color: #222;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__sub { display: block; font-size: 20rpx; color: #999; margin-top: 8rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  &__goods { display: flex; gap: 10rpx; margin-top: auto; padding-top: 10rpx; flex-wrap: wrap; }
  &__good {
    display: flex;
    align-items: center;
    gap: 6rpx;
    background: #fff;
    border-radius: 8rpx;
    padding: 4rpx 8rpx;
  }
  &__good-pic { width: 40rpx; height: 40rpx; border-radius: 6rpx; }
  &__good-price { font-size: 20rpx; color: #ff5a3c; }
  &__good-add { width: 28rpx; height: 28rpx; line-height: 28rpx; text-align: center; font-size: 22rpx; color: #fff; background: #ff5a3c; border-radius: 50%; }
}

.pf-empty {
  text-align: center;
  color: #aaa;
  font-size: 24rpx;
  padding: 40rpx 0;
}

.pf-footer {
  text-align: center;
  color: #ccc;
  font-size: 22rpx;
  padding: 36rpx 0 10rpx;
}
</style>
