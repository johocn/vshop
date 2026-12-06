<template>
  <view class="page">
    <view class="card">
      <view class="row head">
        <text class="title">{{ $t('platformGlobalConfig.title') }}</text>
        <view class="head-ops">
          <text class="head-btn" @tap="load">{{ $t('platformGlobalConfig.refresh') }}</text>
        </view>
      </view>
      <view class="chips">
        <text
          v-for="a in APP_OPTS"
          :key="a.key"
          class="chip"
          :class="{ on: app === a.key }"
          @tap="switchApp(a.key)"
        >{{ a.label }}</text>
      </view>
      <view class="hint">{{ $t('platformGlobalConfig.hint') }}</view>

      <view class="img-title">{{ $t('platformGlobalConfig.themeTokens') }}</view>
      <view class="field" v-for="f in TOKEN_FIELDS" :key="f.path">
        <text class="label">{{ $t('platformGlobalConfig.' + f.labelKey) }}</text>
        <input
          class="in"
          :type="f.kind === 'number' ? 'number' : 'text'"
          :value="String(readField(f) ?? '')"
          @input="onFieldInput(f, ($event as any).detail.value)"
          @blur="checkField(f)"
        />
        <text v-if="fieldErrors[f.path]" class="err">{{ $t('platformGlobalConfig.err_' + fieldErrors[f.path]) }}</text>
      </view>

      <view class="img-title">{{ $t('platformGlobalConfig.productDefaults') }}</view>
      <view class="field" v-for="f in PRODUCT_FIELDS" :key="f.path">
        <view v-if="f.kind === 'boolean'" class="blk">
          <text class="blk-name">{{ $t('platformGlobalConfig.' + f.labelKey) }}</text>
          <switch :checked="!!readField(f)" color="#4f8cff" @change="writeField(f, ($event as any).detail.value)" />
        </view>
        <view v-else>
          <text class="label">{{ $t('platformGlobalConfig.' + f.labelKey) }}</text>
          <view class="chips">
            <text
              v-for="o in f.options"
              :key="o"
              class="chip"
              :class="{ on: readField(f) === o }"
              @tap="writeField(f, o)"
            >{{ $t('platformGlobalConfig.layout_' + o) }}</text>
          </view>
        </view>
        <text v-if="fieldErrors[f.path]" class="err">{{ $t('platformGlobalConfig.err_' + fieldErrors[f.path]) }}</text>
      </view>
      <text class="hint">{{ $t('platformGlobalConfig.otherPagesHint') }}</text>

      <view class="field">
        <view class="chips">
          <text class="chip" :class="{ on: jsonOpen }" @tap="jsonOpen = !jsonOpen">{{ $t('platformGlobalConfig.advancedJson') }}</text>
        </view>
        <textarea v-if="jsonOpen" class="ta tall" v-model="draftJson" @blur="syncFromJson" />
      </view>
      <view v-if="err" class="err">{{ err }}</view>
      <button class="btn" :disabled="saving" @tap="save">{{ saving ? $t('platformGlobalConfig.saving') : $t('platformGlobalConfig.save') }}</button>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.headerSection') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.headerHint') }}</text>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.headerTitleLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="homeHeaderTitle"
          :placeholder="$t('platformGlobalConfig.headerTitlePh')"
          @input="homeHeaderTitle = ($event as any).detail.value"
        />
      </view>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.kingKongSection') }}</text>
        <text class="kk-add" @tap="addNavItem">{{ $t('platformGlobalConfig.kingKongAdd') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.kingKongHint') }}</text>
      <text class="muted">{{ $t('platformGlobalConfig.kingKongDragHint') }}</text>
      <text v-if="!navItems.length" class="muted">{{ $t('platformGlobalConfig.kingKongEmpty') }}</text>
      <view
        v-for="(it, i) in navItems"
        :key="i"
        class="kk-row"
        :class="{ 'is-dragging': navDragFrom === i, 'is-over': navDragOver === i && navDragFrom !== i }"
        :draggable="true"
        @dragstart="onNavDragStart(i, $event)"
        @dragover="onNavDragOver(i, $event)"
        @drop="onNavDrop(i, $event)"
        @dragend="onNavDragEnd"
      >
        <view class="kk-line">
          <text class="kk-drag">⋮⋮</text>
          <view class="kk-pv">
            <image v-if="it.image" :src="it.image" class="kk-img" mode="aspectFill" />
            <text v-else class="kk-char">{{ (it.short || it.label || '?').slice(0, 1) }}</text>
          </view>
          <view class="kk-main">
            <input class="in" type="text" :value="it.label" :placeholder="$t('platformGlobalConfig.kingKongLabel')" @input="it.label = ($event as any).detail.value" />
            <input class="in" type="text" :value="it.link" :placeholder="$t('platformGlobalConfig.kingKongLink')" @input="it.link = ($event as any).detail.value" />
          </view>
          <view class="kk-ops">
            <text class="kk-op" @tap="moveNavItem(i, -1)">↑</text>
            <text class="kk-op" @tap="moveNavItem(i, 1)">↓</text>
            <text class="kk-op" @tap="removeNavItem(i)">✕</text>
          </view>
        </view>
        <view class="kk-sub">
          <input class="in kk-url" type="text" :value="it.image" :placeholder="$t('platformGlobalConfig.kingKongImage')" @input="it.image = ($event as any).detail.value" />
          <view class="kk-up" :class="{ off: !!navUploading[i] }" @tap="pickNavIcon(i)">
            {{ navUploading[i] ? $t('platformGlobalConfig.kingKongUploading') : $t('platformGlobalConfig.kingKongUpload') }}
          </view>
          <text v-if="it.image" class="kk-clear" @tap="it.image = ''">{{ $t('platformGlobalConfig.kingKongClear') }}</text>
        </view>
        <view class="kk-sub2">
          <input class="in kk-short" type="text" :value="it.short" :placeholder="$t('platformGlobalConfig.kingKongShort')" @input="it.short = ($event as any).detail.value" />
          <input class="in kk-badge" type="text" :value="it.badge" :placeholder="$t('platformGlobalConfig.kingKongBadge')" @input="it.badge = ($event as any).detail.value" />
          <view class="kk-en">
            <text class="kk-en-lbl">{{ $t('platformGlobalConfig.kingKongEnabled') }}</text>
            <switch :checked="it.enabled" color="#4f8cff" @change="it.enabled = !!($event as any).detail.value" />
          </view>
        </view>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.kingKongLinkHint') }}</text>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.bannerSection') }}</text>
        <text class="kk-add" @tap="addBannerSlide">{{ $t('platformGlobalConfig.bannerAdd') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.bannerHint') }}</text>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.bannerIntervalLabel') }}</text>
        <input
          class="in"
          type="number"
          :value="bannerIntervalSec"
          @input="bannerIntervalSec = ($event as any).detail.value"
        />
        <text class="muted">{{ $t('platformGlobalConfig.bannerIntervalHint') }}</text>
      </view>
      <text v-if="!bannerSlides.length" class="muted">{{ $t('platformGlobalConfig.bannerEmpty') }}</text>
      <view v-for="(s, i) in bannerSlides" :key="i" class="kk-row">
        <view class="kk-line">
          <view class="os-pv">
            <image v-if="s.image" :src="s.image" class="kk-img" mode="aspectFill" />
            <text v-else class="os-pv-bg" :style="{ background: s.background || DEFAULT_BANNER_BG }">{{ s.title.slice(0, 1) || 'B' }}</text>
          </view>
          <view class="kk-main">
            <input class="in" type="text" :value="s.title" :placeholder="$t('platformGlobalConfig.bannerTitle')" @input="s.title = ($event as any).detail.value" />
            <input class="in" type="text" :value="s.subtitle" :placeholder="$t('platformGlobalConfig.bannerSubtitle')" @input="s.subtitle = ($event as any).detail.value" />
          </view>
          <view class="kk-ops">
            <text class="kk-op" @tap="moveBannerSlide(i, -1)">↑</text>
            <text class="kk-op" @tap="moveBannerSlide(i, 1)">↓</text>
            <text class="kk-op" @tap="removeBannerSlide(i)">✕</text>
          </view>
        </view>
        <view class="kk-sub">
          <input class="in kk-url" type="text" :value="s.image" :placeholder="$t('platformGlobalConfig.bannerImage')" @input="s.image = ($event as any).detail.value" />
          <view class="kk-up" :class="{ off: !!slideUploading[i] }" @tap="pickSlideImage(i)">
            {{ slideUploading[i] ? $t('platformGlobalConfig.imgUploading') : $t('platformGlobalConfig.imgUpload') }}
          </view>
          <text v-if="s.image" class="kk-clear" @tap="s.image = ''">{{ $t('platformGlobalConfig.kingKongClear') }}</text>
        </view>
        <view class="kk-sub">
          <input class="in" type="text" :value="s.background" :placeholder="$t('platformGlobalConfig.bannerBg')" @input="s.background = ($event as any).detail.value" />
        </view>
        <view class="kk-sub2">
          <input class="in" type="text" :value="s.link" :placeholder="$t('platformGlobalConfig.bannerLink')" @input="s.link = ($event as any).detail.value" />
        </view>
        <view class="kk-sub">
          <input class="in" type="datetime-local" :value="s.startAt" :placeholder="$t('platformGlobalConfig.bannerStartAt')" @input="s.startAt = ($event as any).detail.value" />
          <input class="in" type="datetime-local" :value="s.endAt" :placeholder="$t('platformGlobalConfig.bannerEndAt')" @input="s.endAt = ($event as any).detail.value" />
        </view>
        <view class="kk-sub ad-enabled">
          <text class="label ad-enabled-lbl">{{ $t('platformGlobalConfig.bannerEnabled') }}</text>
          <switch :checked="s.enabled" color="#4f8cff" @change="s.enabled = !!($event as any).detail.value" />
        </view>
        <view class="os-meta">
          <text class="os-state" :class="'is-' + scheduleState(s.startAt, s.endAt, s.enabled)">{{ slotStateLabel(scheduleState(s.startAt, s.endAt, s.enabled)) }}</text>
          <text class="muted os-meta-hint">{{ $t('platformGlobalConfig.bannerTimeHint') }}</text>
        </view>
      </view>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.couponSection') }}</text>
        <text class="kk-add" @tap="addCouponItem">{{ $t('platformGlobalConfig.couponAdd') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.couponHint') }}</text>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.couponBlockTitle') }}</text>
        <input class="in" type="text" :value="couponTitle" :placeholder="$t('platformGlobalConfig.couponBlockTitlePh')" @input="couponTitle = ($event as any).detail.value" />
      </view>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.couponMoreLink') }}</text>
        <input class="in" type="text" :value="couponMoreLink" :placeholder="$t('platformGlobalConfig.couponMoreLinkPh')" @input="couponMoreLink = ($event as any).detail.value" />
      </view>
      <text v-if="!couponItems.length" class="muted">{{ $t('platformGlobalConfig.couponEmpty') }}</text>
      <view v-for="(c, i) in couponItems" :key="i" class="kk-row">
        <view class="kk-line">
          <view class="kk-pv os-coupon-pv">
            <text class="os-coupon-amt">{{ c.amount || '券' }}</text>
          </view>
          <view class="kk-main">
            <input class="in" type="text" :value="c.amount" :placeholder="$t('platformGlobalConfig.couponAmount')" @input="c.amount = ($event as any).detail.value" />
            <input class="in" type="text" :value="c.title" :placeholder="$t('platformGlobalConfig.couponTitle')" @input="c.title = ($event as any).detail.value" />
          </view>
          <view class="kk-ops">
            <text class="kk-op" @tap="moveCouponItem(i, -1)">↑</text>
            <text class="kk-op" @tap="moveCouponItem(i, 1)">↓</text>
            <text class="kk-op" @tap="removeCouponItem(i)">✕</text>
          </view>
        </view>
        <view class="kk-sub2">
          <input class="in" type="text" :value="c.desc" :placeholder="$t('platformGlobalConfig.couponDesc')" @input="c.desc = ($event as any).detail.value" />
        </view>
        <view class="kk-sub2">
          <input class="in" type="text" :value="c.link" :placeholder="$t('platformGlobalConfig.couponLink')" @input="c.link = ($event as any).detail.value" />
        </view>
        <view class="kk-sub">
          <input class="in" type="datetime-local" :value="c.startAt" :placeholder="$t('platformGlobalConfig.bannerStartAt')" @input="c.startAt = ($event as any).detail.value" />
          <input class="in" type="datetime-local" :value="c.endAt" :placeholder="$t('platformGlobalConfig.bannerEndAt')" @input="c.endAt = ($event as any).detail.value" />
        </view>
        <view class="kk-sub ad-enabled">
          <text class="label ad-enabled-lbl">{{ $t('platformGlobalConfig.couponEnabled') }}</text>
          <switch :checked="c.enabled" color="#4f8cff" @change="c.enabled = !!($event as any).detail.value" />
        </view>
        <view class="os-meta">
          <text class="os-state" :class="'is-' + scheduleState(c.startAt, c.endAt, c.enabled)">{{ slotStateLabel(scheduleState(c.startAt, c.endAt, c.enabled)) }}</text>
          <text class="muted os-meta-hint">{{ $t('platformGlobalConfig.couponTimeHint') }}</text>
        </view>
      </view>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.channelCardSection') }}</text>
        <text class="kk-add" @tap="addChannelCard">{{ $t('platformGlobalConfig.channelCardAdd') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.channelCardHint') }}</text>
      <view class="kk-sub ad-enabled">
        <text class="label ad-enabled-lbl">{{ $t('platformGlobalConfig.channelShowCount') }}</text>
        <switch :checked="channelShowCount" color="#4f8cff" @change="channelShowCount = !!($event as any).detail.value" />
      </view>
      <text v-if="!channelCards.length" class="muted">{{ $t('platformGlobalConfig.channelCardEmpty') }}</text>
      <view v-for="(c, i) in channelCards" :key="i" class="kk-row">
        <view class="kk-line">
          <view class="kk-main">
            <input class="in" type="text" :value="c.label" :placeholder="$t('platformGlobalConfig.channelCardLabel')" @input="c.label = ($event as any).detail.value" />
            <input class="in" type="text" :value="c.link" :placeholder="$t('platformGlobalConfig.channelCardLink')" @input="c.link = ($event as any).detail.value" />
          </view>
          <view class="kk-ops">
            <text class="kk-op" @tap="moveChannelCard(i, -1)">↑</text>
            <text class="kk-op" @tap="moveChannelCard(i, 1)">↓</text>
            <text class="kk-op" @tap="removeChannelCard(i)">✕</text>
          </view>
        </view>
        <view class="kk-sub">
          <view class="chips" style="margin: 0;">
            <text v-for="g in PLATFORM_GROUP_OPTS" :key="g.key" class="chip" :class="{ on: c.group === g.key }" @tap="c.group = g.key">
              {{ $t('platformGlobalConfig.' + g.labelKey) }}
            </text>
          </view>
        </view>
        <view class="kk-sub2">
          <input class="in" type="text" :value="c.sub" :placeholder="$t('platformGlobalConfig.channelCardSub')" @input="c.sub = ($event as any).detail.value" />
        </view>
        <view class="kk-sub ad-enabled">
          <text class="label ad-enabled-lbl">{{ $t('platformGlobalConfig.channelCardEnabled') }}</text>
          <switch :checked="c.enabled" color="#4f8cff" @change="c.enabled = !!($event as any).detail.value" />
        </view>
      </view>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.adSection') }}</text>
        <text class="kk-add" @tap="addAdItem">{{ $t('platformGlobalConfig.adAdd') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.adHint') }}</text>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.adBlockTitle') }}</text>
        <input
          class="in"
          type="text"
          :value="adTitle"
          :placeholder="$t('platformGlobalConfig.adBlockTitlePh')"
          @input="adTitle = ($event as any).detail.value"
        />
      </view>
      <text v-if="!adItems.length" class="muted">{{ $t('platformGlobalConfig.adEmpty') }}</text>
      <view v-for="(a, i) in adItems" :key="a.id" class="kk-row">
        <view class="kk-line">
          <view class="os-pv os-ad-pv">
            <image v-if="a.image" :src="a.image" class="kk-img" mode="aspectFill" />
            <text v-else class="os-pv-bg" :style="{ background: DEFAULT_BANNER_BG }">{{ (a.title || '广').slice(0, 1) }}</text>
          </view>
          <view class="kk-main">
            <input class="in" type="text" :value="a.title" :placeholder="$t('platformGlobalConfig.adTitle')" @input="a.title = ($event as any).detail.value" />
            <input class="in" type="text" :value="a.subtitle" :placeholder="$t('platformGlobalConfig.adSubtitle')" @input="a.subtitle = ($event as any).detail.value" />
          </view>
          <view class="kk-ops">
            <text class="kk-op" @tap="moveAdItem(i, -1)">↑</text>
            <text class="kk-op" @tap="moveAdItem(i, 1)">↓</text>
            <text class="kk-op" @tap="removeAdItem(i)">✕</text>
          </view>
        </view>
        <view class="kk-sub">
          <input class="in kk-url" type="text" :value="a.image" :placeholder="$t('platformGlobalConfig.adImage')" @input="a.image = ($event as any).detail.value" />
          <view class="kk-up" :class="{ off: !!adUploading[i] }" @tap="pickAdImage(i)">
            {{ adUploading[i] ? $t('platformGlobalConfig.imgUploading') : $t('platformGlobalConfig.imgUpload') }}
          </view>
          <text v-if="a.image" class="kk-clear" @tap="a.image = ''">{{ $t('platformGlobalConfig.kingKongClear') }}</text>
        </view>
        <view class="kk-sub2">
          <input class="in" type="text" :value="a.link" :placeholder="$t('platformGlobalConfig.adLink')" @input="a.link = ($event as any).detail.value" />
        </view>
        <view class="kk-sub">
          <input class="in" type="datetime-local" :value="a.startAt" :placeholder="$t('platformGlobalConfig.bannerStartAt')" @input="a.startAt = ($event as any).detail.value" />
          <input class="in" type="datetime-local" :value="a.endAt" :placeholder="$t('platformGlobalConfig.bannerEndAt')" @input="a.endAt = ($event as any).detail.value" />
        </view>
        <view class="kk-sub ad-enabled">
          <text class="label ad-enabled-lbl">{{ $t('platformGlobalConfig.adEnabled') }}</text>
          <switch :checked="a.enabled" color="#4f8cff" @change="a.enabled = !!($event as any).detail.value" />
          <text class="muted ad-id">{{ a.id }}</text>
        </view>
        <view class="os-meta">
          <text class="os-state" :class="'is-' + scheduleState(a.startAt, a.endAt, a.enabled)">{{ slotStateLabel(scheduleState(a.startAt, a.endAt, a.enabled)) }}</text>
          <text class="muted os-meta-hint">{{ $t('platformGlobalConfig.adTimeHint') }}</text>
        </view>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.adLinkHint') }}</text>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.searchSection') }}</text>
        <text class="kk-add" @tap="addHotKeyword">{{ $t('platformGlobalConfig.searchAdd') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.searchHint') }}</text>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.searchPlaceholderLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="searchPlaceholder"
          :placeholder="$t('platformGlobalConfig.searchPlaceholderPh')"
          @input="searchPlaceholder = ($event as any).detail.value"
        />
      </view>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.searchButtonLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="searchButtonText"
          :placeholder="$t('platformGlobalConfig.searchButtonPh')"
          @input="searchButtonText = ($event as any).detail.value"
        />
      </view>
      <text v-if="!hotKeywords.length" class="muted">{{ $t('platformGlobalConfig.searchEmpty') }}</text>
      <view v-for="(k, i) in hotKeywords" :key="'hot-' + i" class="kk-row">
        <view class="kk-line">
          <view class="kk-main">
            <input
              class="in"
              type="text"
              :value="k"
              :placeholder="$t('platformGlobalConfig.searchHotPh')"
              @input="hotKeywords[i] = ($event as any).detail.value"
            />
          </view>
          <view class="kk-ops">
            <text class="kk-op" @tap="moveHotKeyword(i, -1)">↑</text>
            <text class="kk-op" @tap="moveHotKeyword(i, 1)">↓</text>
            <text class="kk-op" @tap="removeHotKeyword(i)">✕</text>
          </view>
        </view>
      </view>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.nearbySection') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.nearbyHint') }}</text>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.nearbyTitleLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="nearbyTitle"
          :placeholder="$t('platformGlobalConfig.nearbyTitlePh')"
          @input="nearbyTitle = ($event as any).detail.value"
        />
      </view>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.nearbyEmptyLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="nearbyEmptyText"
          :placeholder="$t('platformGlobalConfig.nearbyEmptyPh')"
          @input="nearbyEmptyText = ($event as any).detail.value"
        />
      </view>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.hotSection') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.hotHint') }}</text>
      <view class="kk-sub2">
        <view class="field shop-limit">
          <text class="label">{{ $t('platformGlobalConfig.hotTitleLabel') }}</text>
          <input
            class="in"
            type="text"
            :value="hotTitle"
            :placeholder="$t('platformGlobalConfig.hotTitlePh')"
            @input="hotTitle = ($event as any).detail.value"
          />
        </view>
        <view class="field shop-limit">
          <text class="label">{{ $t('platformGlobalConfig.hotLimitLabel') }}</text>
          <input class="in" type="number" :value="hotLimit" @input="hotLimit = ($event as any).detail.value" />
        </view>
      </view>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.hotMoreLinkLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="hotMoreLink"
          :placeholder="$t('platformGlobalConfig.hotMoreLinkPh')"
          @input="hotMoreLink = ($event as any).detail.value"
        />
      </view>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.hotSalesTextLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="hotSalesText"
          :placeholder="$t('platformGlobalConfig.hotSalesTextPh')"
          @input="hotSalesText = ($event as any).detail.value"
        />
      </view>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.recommendSection') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.recommendHint') }}</text>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.recommendTitleLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="recommendTitle"
          :placeholder="$t('platformGlobalConfig.recommendTitlePh')"
          @input="recommendTitle = ($event as any).detail.value"
        />
      </view>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.recommendMoreLinkLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="recommendMoreLink"
          :placeholder="$t('platformGlobalConfig.recommendMoreLinkPh')"
          @input="recommendMoreLink = ($event as any).detail.value"
        />
      </view>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.recommendEmptyLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="recommendEmptyText"
          :placeholder="$t('platformGlobalConfig.recommendEmptyPh')"
          @input="recommendEmptyText = ($event as any).detail.value"
        />
      </view>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.recommendCardSubLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="recommendCardSub"
          :placeholder="$t('platformGlobalConfig.recommendCardSubPh')"
          @input="recommendCardSub = ($event as any).detail.value"
        />
      </view>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.footerSection') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.footerHint') }}</text>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.footerTextLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="footerText"
          :placeholder="$t('platformGlobalConfig.footerTextPh')"
          @input="footerText = ($event as any).detail.value"
        />
      </view>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.modulesSection') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.modulesHint') }}</text>
      <view class="mod-grid">
        <view v-for="(k, i) in platformModuleOrder" :key="k" class="mod-row">
          <text class="mod-lbl">{{ $t('platformGlobalConfig.' + MODULE_LABEL_KEY[k]) }}</text>
          <view class="mod-ops">
            <text class="mod-op" @tap="moveModule(i, -1)">↑</text>
            <text class="mod-op" @tap="moveModule(i, 1)">↓</text>
          </view>
          <switch :checked="platformModules[k]" color="#4f8cff" @change="platformModules[k] = !!($event as any).detail.value" />
        </view>
      </view>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.noticeSection') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.noticeHint') }}</text>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.noticeTagLabel') }}</text>
        <input
          class="in"
          type="text"
          :value="noticeTag"
          :placeholder="$t('platformGlobalConfig.noticeTagPh')"
          @input="noticeTag = ($event as any).detail.value"
        />
      </view>
      <view class="row head shop-sub-head">
        <text class="sub-sec">{{ $t('platformGlobalConfig.noticeItemsTitle') }}</text>
        <text class="kk-add" @tap="addNoticeItem">{{ $t('platformGlobalConfig.noticeAdd') }}</text>
      </view>
      <text v-if="!noticeItems.length" class="muted">{{ $t('platformGlobalConfig.noticeEmpty') }}</text>
      <view v-for="(n, i) in noticeItems" :key="i" class="kk-row">
        <view class="kk-line">
          <view class="kk-main">
            <input class="in" type="text" :value="n.text" :placeholder="$t('platformGlobalConfig.noticeTextPh')" @input="n.text = ($event as any).detail.value" />
            <input class="in" type="text" :value="n.link" :placeholder="$t('platformGlobalConfig.noticeLinkPh')" @input="n.link = ($event as any).detail.value" />
          </view>
          <view class="kk-ops">
            <text class="kk-op" @tap="moveNoticeItem(i, -1)">↑</text>
            <text class="kk-op" @tap="moveNoticeItem(i, 1)">↓</text>
            <text class="kk-op" @tap="removeNoticeItem(i)">✕</text>
          </view>
        </view>
      </view>
      <view class="kk-sub ad-enabled">
        <text class="label ad-enabled-lbl">{{ $t('platformGlobalConfig.noticeEnabled') }}</text>
        <switch :checked="noticeEnabled" color="#4f8cff" @change="noticeEnabled = !!($event as any).detail.value" />
      </view>
      <view class="field">
        <text class="label">{{ $t('platformGlobalConfig.noticeIntervalLabel') }}</text>
        <input
          class="in"
          type="number"
          :value="noticeIntervalSec"
          @input="noticeIntervalSec = ($event as any).detail.value"
        />
        <text class="muted">{{ $t('platformGlobalConfig.noticeIntervalHint') }}</text>
      </view>
      <view class="kk-sub">
        <input class="in" type="datetime-local" :value="noticeStartAt" :placeholder="$t('platformGlobalConfig.bannerStartAt')" @input="noticeStartAt = ($event as any).detail.value" />
        <input class="in" type="datetime-local" :value="noticeEndAt" :placeholder="$t('platformGlobalConfig.bannerEndAt')" @input="noticeEndAt = ($event as any).detail.value" />
      </view>
      <view class="os-meta">
        <text class="os-state" :class="'is-' + scheduleState(noticeStartAt, noticeEndAt, noticeEnabled)">{{ slotStateLabel(scheduleState(noticeStartAt, noticeEndAt, noticeEnabled)) }}</text>
        <text class="muted os-meta-hint">{{ $t('platformGlobalConfig.noticeTimeHint') }}</text>
      </view>
    </view>

    <view v-if="app === 'vshop'" class="card">
      <view class="row head">
        <text class="sec kk-sec">{{ $t('platformGlobalConfig.shopPinSection') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.shopPinHint') }}</text>

      <view class="row head shop-sub-head">
        <text class="sub-sec">{{ $t('platformGlobalConfig.shopLimitTitle') }}</text>
      </view>
      <view class="kk-sub2">
        <view class="field shop-limit">
          <text class="label">{{ $t('platformGlobalConfig.shopNearbyLimit') }}</text>
          <input class="in" type="number" :value="nearbyLimit" @input="nearbyLimit = ($event as any).detail.value" />
        </view>
        <view class="field shop-limit">
          <text class="label">{{ $t('platformGlobalConfig.shopRecommendLimit') }}</text>
          <input class="in" type="number" :value="recommendLimit" @input="recommendLimit = ($event as any).detail.value" />
        </view>
        <view class="field shop-limit">
          <text class="label">{{ $t('platformGlobalConfig.shopGoodsPerShop') }}</text>
          <input class="in" type="number" :value="goodsPerShop" @input="goodsPerShop = ($event as any).detail.value" />
        </view>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.shopLimitHint') }}</text>

      <view class="row head shop-sub-head">
        <text class="sub-sec">{{ $t('platformGlobalConfig.shopSortTitle') }}</text>
      </view>
      <view class="chips">
        <text
          v-for="o in SHOP_SORT_OPTS"
          :key="o"
          class="chip"
          :class="{ on: shopSortBy === o }"
          @tap="shopSortBy = o"
        >{{ $t('platformGlobalConfig.shopSort_' + o) }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.shopSortHint') }}</text>

      <view class="kk-sub ad-enabled">
        <text class="label ad-enabled-lbl">{{ $t('platformGlobalConfig.shopShowDistance') }}</text>
        <switch :checked="shopShowDistance" color="#4f8cff" @change="shopShowDistance = !!($event as any).detail.value" />
      </view>

      <view class="kk-sub2">
        <view class="field shop-limit">
          <text class="label">{{ $t('platformGlobalConfig.shopFoodAction') }}</text>
          <input class="in" type="text" :value="shopFoodAction" :placeholder="$t('platformGlobalConfig.shopFoodAction')" @input="shopFoodAction = ($event as any).detail.value" />
        </view>
        <view class="field shop-limit">
          <text class="label">{{ $t('platformGlobalConfig.shopOtherAction') }}</text>
          <input class="in" type="text" :value="shopOtherAction" :placeholder="$t('platformGlobalConfig.shopOtherAction')" @input="shopOtherAction = ($event as any).detail.value" />
        </view>
      </view>

      <view class="kk-sub2">
        <view class="field shop-limit">
          <text class="label">{{ $t('platformGlobalConfig.shopOpenText') }}</text>
          <input class="in" type="text" :value="shopOpenText" :placeholder="$t('platformGlobalConfig.shopOpenText')" @input="shopOpenText = ($event as any).detail.value" />
        </view>
        <view class="field shop-limit">
          <text class="label">{{ $t('platformGlobalConfig.shopClosedText') }}</text>
          <input class="in" type="text" :value="shopClosedText" :placeholder="$t('platformGlobalConfig.shopClosedText')" @input="shopClosedText = ($event as any).detail.value" />
        </view>
      </view>

      <view class="row head shop-sub-head">
        <text class="sub-sec">{{ $t('platformGlobalConfig.shopPinnedTitle') }}</text>
        <text class="kk-add" @tap="addPinnedShop">{{ $t('platformGlobalConfig.shopPinAdd') }}</text>
      </view>
      <text v-if="!shopPinned.length" class="muted">{{ $t('platformGlobalConfig.shopPinEmpty') }}</text>
      <view v-for="(code, i) in shopPinned" :key="'shop-pin-' + i" class="kk-row">
        <view class="kk-line">
          <view class="kk-main">
            <picker
              v-if="tenantShops.length"
              mode="selector"
              :range="shopPickerLabels"
              :value="shopPickerIndex(code)"
              @change="onPickPinnedShop(i, $event)"
            >
              <view class="in shop-pick">{{ shopPickLabel(code) }}</view>
            </picker>
            <input
              v-else
              class="in"
              type="text"
              :value="code"
              :placeholder="$t('platformGlobalConfig.shopCodePh')"
              @input="shopPinned[i] = ($event as any).detail.value"
            />
          </view>
          <view class="kk-ops">
            <text class="kk-op" @tap="movePinnedShop(i, -1)">↑</text>
            <text class="kk-op" @tap="movePinnedShop(i, 1)">↓</text>
            <text class="kk-op" @tap="removePinnedShop(i)">✕</text>
          </view>
        </view>
      </view>

      <view class="row head shop-sub-head">
        <text class="sub-sec">{{ $t('platformGlobalConfig.shopHiddenTitle') }}</text>
        <text class="kk-add" @tap="addHiddenShop">{{ $t('platformGlobalConfig.shopHiddenAdd') }}</text>
      </view>
      <text v-if="!shopHidden.length" class="muted">{{ $t('platformGlobalConfig.shopHiddenEmpty') }}</text>
      <view v-for="(code, i) in shopHidden" :key="'shop-hid-' + i" class="kk-row">
        <view class="kk-line">
          <view class="kk-main">
            <picker
              v-if="tenantShops.length"
              mode="selector"
              :range="shopPickerLabels"
              :value="shopPickerIndex(code)"
              @change="onPickHiddenShop(i, $event)"
            >
              <view class="in shop-pick">{{ shopPickLabel(code) }}</view>
            </picker>
            <input
              v-else
              class="in"
              type="text"
              :value="code"
              :placeholder="$t('platformGlobalConfig.shopCodePh')"
              @input="shopHidden[i] = ($event as any).detail.value"
            />
          </view>
          <view class="kk-ops">
            <text class="kk-op" @tap="removeHiddenShop(i)">✕</text>
          </view>
        </view>
      </view>
    </view>

    <view class="card">
      <view class="row head">
        <text class="sec hot-sec">{{ $t('platformGlobalConfig.hotCitySection') }}</text>
        <text class="hot-badge">{{ $t('platformGlobalConfig.hotCityConfigured').replace('{n}', String(hotCities.length)) }}</text>
        <text class="hot-mgmt" @tap="openHotSheet">{{ $t('platformGlobalConfig.hotCityManage') }}</text>
      </view>
      <text class="muted">{{ $t('platformGlobalConfig.hotCityHint') }}</text>
      <view class="hot-pv" v-if="hotCities.length">
        <template v-for="(c, i) in hotPreview" :key="c.name">
          <text v-if="i" class="hot-pv-a">→</text>
          <text class="hot-pv-c">{{ c.name }}</text>
        </template>
        <text v-if="hotMore > 0" class="hot-pv-more">+{{ hotMore }}</text>
      </view>
    </view>

    <view class="card">
      <text class="sec">{{ $t('platformGlobalConfig.agreementSection') }}</text>
      <text class="muted">{{ $t('platformGlobalConfig.agreementHint') }}</text>
      <text v-if="agreementUpdatedAt" class="muted">{{ $t('platformGlobalConfig.agreementUpdatedAt').replace('{time}', agreementUpdatedAt) }}</text>
      <view class="ag-block">
        <text class="label">{{ $t('platformGlobalConfig.agreementService') }}</text>
        <LocaleTabs v-model="agreementService" multiline :rows="8" :max-bytes="32768" :placeholder="$t('platformGlobalConfig.agreementPlaceholder')" />
      </view>
      <view class="ag-block">
        <text class="label">{{ $t('platformGlobalConfig.agreementPrivacy') }}</text>
        <LocaleTabs v-model="agreementPrivacy" multiline :rows="8" :max-bytes="32768" :placeholder="$t('platformGlobalConfig.agreementPlaceholder')" />
      </view>
      <view v-if="agreementErr" class="err">{{ agreementErr }}</view>
      <button class="btn" :disabled="agreementSaving" @tap="saveAgreement">{{ agreementSaving ? $t('platformGlobalConfig.agreementSaving') : $t('platformGlobalConfig.agreementSave') }}</button>
    </view>

    <view class="card">
      <text class="sec">{{ $t('platformGlobalConfig.mergedPreview') }}</text>
      <text class="muted">{{ $t('platformGlobalConfig.mergedHint') }}</text>
      <view class="chips">
        <text class="chip" @tap="genPreview">{{ $t('platformGlobalConfig.previewNow') }}</text>
        <text class="chip" :class="{ on: previewOn }" @tap="previewOn = !previewOn">
          {{ previewOn ? $t('platformGlobalConfig.hideSources') : $t('platformGlobalConfig.showSources') }}
        </text>
      </view>
      <text v-if="previewErr" class="err">{{ previewErr }}</text>
      <pre v-if="previewText" class="json">{{ previewText }}</pre>
      <view v-if="previewOn && previewSources.length" class="srcs">
        <view class="src" v-for="s in previewSources" :key="s.key">
          <text class="k">{{ s.key }}</text>
          <text class="v" :class="'src-' + s.source">{{ s.source }}</text>
        </view>
      </view>
    </view>

    <view class="mask" v-if="showHotSheet" @tap="closeHotSheet">
      <view class="sheet" @tap.stop>
        <view class="sheet-grip"></view>
        <view class="row head">
          <text class="sec hot-sec">{{ $t('platformGlobalConfig.hotCityManageTitle') }}</text>
          <text class="sheet-done" :class="{ off: hotSaving }" @tap="doneHotSheet">{{ hotSaving ? $t('platformGlobalConfig.saving') : $t('platformGlobalConfig.hotCityDone') }}</text>
        </view>
        <scroll-view scroll-y class="hot-rows">
          <view class="hot-row" v-for="(c, i) in hotCities" :key="c.name">
            <view class="hot-line">
              <text class="hot-name" @tap="toggleHotEdit(i)">{{ c.name }}</text>
              <text class="hot-meta">{{ hotMeta(c) }}</text>
              <view class="hot-ops">
                <text class="hot-op" @tap="moveHot(i, -1)">↑</text>
                <text class="hot-op" @tap="moveHot(i, 1)">↓</text>
                <text class="hot-op" @tap="removeHot(i)">✕</text>
              </view>
            </view>
            <view v-if="editingHotIdx === i" class="hot-edit">
              <input class="in sm" type="text" :value="hotDraft.adcode" :placeholder="$t('platformGlobalConfig.hotCityAdcode')" @input="hotDraft.adcode = ($event as any).detail.value" />
              <input class="in sm" type="digit" :value="hotDraft.lat" :placeholder="$t('platformGlobalConfig.hotCityLat')" @input="hotDraft.lat = ($event as any).detail.value" />
              <input class="in sm" type="digit" :value="hotDraft.lng" :placeholder="$t('platformGlobalConfig.hotCityLng')" @input="hotDraft.lng = ($event as any).detail.value" />
            </view>
          </view>
        </scroll-view>
        <text class="muted hot-tip">{{ $t('platformGlobalConfig.hotCityExpandHint') }}</text>
        <text class="sec hot-sub">{{ $t('platformGlobalConfig.hotCityQuickAdd') }}</text>
        <view class="chips">
          <text v-for="c in hotLibraryLeft" :key="c.name" class="chip" @tap="addQuick(c)">{{ c.name }}</text>
        </view>
        <view class="chips" style="margin-top: 12rpx;">
          <text class="chip" :class="{ on: hotCustomOpen }" @tap="hotCustomOpen = !hotCustomOpen">{{ $t('platformGlobalConfig.hotCityCustom') }}</text>
        </view>
        <view v-if="hotCustomOpen" class="hot-cform">
          <input class="in sm" type="text" :value="hotCustom.name" :placeholder="$t('platformGlobalConfig.hotCityNameLabel')" @input="hotCustom.name = ($event as any).detail.value" />
          <input class="in sm" type="text" :value="hotCustom.adcode" :placeholder="$t('platformGlobalConfig.hotCityAdcode')" @input="hotCustom.adcode = ($event as any).detail.value" />
          <input class="in sm" type="digit" :value="hotCustom.lat" :placeholder="$t('platformGlobalConfig.hotCityLat')" @input="hotCustom.lat = ($event as any).detail.value" />
          <input class="in sm" type="digit" :value="hotCustom.lng" :placeholder="$t('platformGlobalConfig.hotCityLng')" @input="hotCustom.lng = ($event as any).detail.value" />
          <text class="hot-cadd" @tap="addCustom">{{ $t('platformGlobalConfig.hotCityAdd') }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { templateApi } from '../../../apis/template';
import { uploadAsset } from '../../../apis/asset';
import { fetchTenants } from '../../../apis/tenant-admin';
import { graphQlErrorMsg } from '../../../apis/client';
import { GLOBAL_CONFIG_FIELDS, validateField, type ConfigField } from '../../../constants/config-schema';
import { HOT_CITY_LIBRARY, HOT_CITY_LIMIT, normalizeHotCities, coordError, type HotCity } from '../../../constants/hot-cities';
import { getByPath, setByPath } from '../../../utils/config-path';
import { cleanLocaleMap, localeMapBytes, type LocaleMap } from '../../../utils/i18n-map';
import LocaleTabs from '../../../components/LocaleTabs.vue';
import { useLocaleStore } from '../../../stores/localeStore';
import { fmtBeijing } from '../../../utils/datetime'

const locale = useLocaleStore();

/** 平台首页金刚区入口（defaults.platform.nav.items）；与 vshop L0 内建默认保持一致 */
type NavItemForm = { label: string; short: string; image: string; link: string; badge: string; enabled: boolean };
const DEFAULT_NAV_ITEMS: NavItemForm[] = [
  { label: '外卖', short: '外', image: '', link: '/waimai/', badge: '', enabled: true },
  { label: '休闲娱乐', short: '娱', image: '', link: '/pages/category-group/index?group=leisure', badge: '', enabled: true },
  { label: '生活服务', short: '生', image: '', link: '/pages/category-group/index?group=life', badge: '', enabled: true },
  { label: '商超零售', short: '超', image: '', link: '/pages/category-group/index?group=other&industry=retail', badge: '', enabled: true },
  { label: '生鲜果蔬', short: '鲜', image: '', link: '/pages/category-group/index?group=other&industry=fresh', badge: '', enabled: true },
  { label: '酒店民宿', short: '酒', image: '', link: '/pages/category-group/index?group=leisure&industry=hotel', badge: '', enabled: true },
  { label: '美容美发', short: '美', image: '', link: '/pages/category-group/index?group=leisure&industry=beauty', badge: '', enabled: true },
  { label: '教育培训', short: '教', image: '', link: '/pages/category-group/index?group=life&industry=education', badge: '', enabled: true },
];

/** 运营 Banner（defaults.platform.banner.slides）；startAt/endAt 为定时上下线（留空不限），enabled 为启停 */
type BannerSlideForm = { title: string; subtitle: string; image: string; background: string; link: string; startAt: string; endAt: string; enabled: boolean };
const DEFAULT_BANNER_SLIDES: BannerSlideForm[] = [
  { title: '同城好店 · 一站直达', subtitle: '外卖 / 休闲 / 生活服务', image: '', background: 'linear-gradient(135deg, #ff7a45 0%, #ff4d4f 100%)', link: '', startAt: '', endAt: '', enabled: true },
  { title: '休闲娱乐 到店即享', subtitle: 'KTV · 洗浴 · 酒店民宿', image: '', background: 'linear-gradient(135deg, #7b61ff 0%, #b44dff 100%)', link: '', startAt: '', endAt: '', enabled: true },
  { title: '生活服务 上门到家', subtitle: '维修 · 家政 · 教育培训', image: '', background: 'linear-gradient(135deg, #17b8a6 0%, #2f80ed 100%)', link: '', startAt: '', endAt: '', enabled: true },
];

/** 神券（defaults.platform.coupon.items）；link 为点击跳转，留空不可点击；排期/启停与其他运营位口径一致 */
type CouponForm = { amount: string; title: string; desc: string; link: string; startAt: string; endAt: string; enabled: boolean };
const DEFAULT_COUPONS: CouponForm[] = [
  { amount: '¥10', title: '新客立减', desc: '满 30 可用', link: '/pkg-promotion/pages/coupons', startAt: '', endAt: '', enabled: true },
  { amount: '¥20', title: '店铺专享', desc: '满 100 可用', link: '/pkg-promotion/pages/coupons', startAt: '', endAt: '', enabled: true },
  { amount: '免配送', title: '外卖神券', desc: '限外卖订单', link: '/pkg-promotion/pages/coupons', startAt: '', endAt: '', enabled: true },
];

/** 行业频道卡（defaults.platform.channelCards.items）；food 不建卡 */
type ChannelCardForm = { group: 'leisure' | 'life' | 'other'; label: string; sub: string; link: string; enabled: boolean };
const DEFAULT_CHANNEL_CARDS: ChannelCardForm[] = [
  { group: 'leisure', label: '休闲娱乐', sub: 'KTV · 洗浴 · 酒店民宿', link: '/pages/category-group/index?group=leisure', enabled: true },
  { group: 'life', label: '生活服务', sub: '维修 · 家政 · 教育培训', link: '/pages/category-group/index?group=life', enabled: true },
  { group: 'other', label: '商超购物', sub: '零售 · 生鲜 · 其他', link: '/pages/category-group/index?group=other', enabled: true },
];
const PLATFORM_GROUP_OPTS = [
  { key: 'leisure', labelKey: 'groupLeisure' },
  { key: 'life', labelKey: 'groupLife' },
  { key: 'other', labelKey: 'groupOther' },
] as const;
const DEFAULT_BANNER_BG = 'linear-gradient(135deg, #ff7a45 0%, #ff4d4f 100%)';

/** 广告位投放（defaults.platform.ad）：id 为投放统计维度，排期/启停在前台过滤 */
type AdItemForm = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  link: string;
  startAt: string;
  endAt: string;
  enabled: boolean;
};

const APP_OPTS = computed(() => [
  { key: 'nshop', label: locale.t('platformTemplates.appNshop') },
  { key: 'vshop', label: locale.t('platformTemplates.appVshop') },
]);

const FIELDS = GLOBAL_CONFIG_FIELDS;
const TOKEN_FIELDS = FIELDS.filter((f) => f.path.startsWith('themeTokens.'));
const PRODUCT_FIELDS = FIELDS.filter((f) => f.path.startsWith('defaults.'));

const app = ref<'nshop' | 'vshop'>('nshop');
const tokens = ref<Record<string, string>>({ primaryColor: '#ff6600', accentColor: '#fff3e6', radius: '8' });
const defs = ref<Record<string, any>>({});
const jsonOpen = ref(false);
const draftJson = ref('{}');
const err = ref('');
const saving = ref(false);
const fieldErrors = ref<Record<string, string>>({});

/* ---------------- 热门城市（defaults.hotCities，独立编辑态，保存时并入 defaults） ---------------- */
const hotCities = ref<HotCity[]>([]);
const showHotSheet = ref(false);
const editingHotIdx = ref(-1);
const hotDraft = ref({ adcode: '', lat: '', lng: '' });
const hotCustomOpen = ref(false);
const hotCustom = ref({ name: '', adcode: '', lat: '', lng: '' });
const hotSaving = ref(false);
const hotLibraryLeft = computed(() => HOT_CITY_LIBRARY.filter((c) => !hotCities.value.some((h) => h.name === c.name)));
const hotPreview = computed(() => hotCities.value.slice(0, 5));
const hotMore = computed(() => hotCities.value.length - hotPreview.value.length);

/* ---------------- 平台首页运营位（defaults.platform 下的 nav/banner/coupon/channelCards，
   均走结构化编辑，保存时并入 defaults；不进入 JSON 高级框） ---------------- */
const navItems = ref<NavItemForm[]>([]);
/** 首页顶部标题（defaults.platform.header.title；留空回退「同城精选」） */
const homeHeaderTitle = ref('同城精选');
const bannerSlides = ref<BannerSlideForm[]>([]);
/** Banner 轮播间隔（秒，defaults.platform.banner.interval 存毫秒；2–10，默认 4） */
const BANNER_INTERVAL_SEC_DEFAULT = 4;
const bannerIntervalSec = ref(String(BANNER_INTERVAL_SEC_DEFAULT));
const couponItems = ref<CouponForm[]>([]);
/** 神券位标题与「更多」入口（defaults.platform.coupon.title/moreLink） */
const couponTitle = ref('神券');
const couponMoreLink = ref('');
const channelCards = ref<ChannelCardForm[]>([]);
/** 频道卡是否显示「N 家店铺」数量文案（defaults.platform.channelCards.showCount；未配置视为显示） */
const channelShowCount = ref(true);
const adTitle = ref('精选推广');
const adItems = ref<AdItemForm[]>([]);
/** 搜索建议热词（defaults.platform.search.hotKeywords；留空由前台按行业与店铺名自动生成） */
const hotKeywords = ref<string[]>([]);
/** 搜索框占位文案（defaults.platform.search.placeholder；留空回退「搜索店铺、商品」） */
const searchPlaceholder = ref('搜索店铺、商品');
/** 搜索按钮文案（defaults.platform.search.buttonText；留空回退「搜索」） */
const searchButtonText = ref('搜索');
const HOT_KEYWORD_LIMIT = 10;
/** 今日热销（defaults.platform.hot）：区块标题 + 展示数量（1–20）+ 「全部」入口（链接留空不展示） */
const DEFAULT_HOT_MORE_LINK = '/pages/category-group/index?group=all';
const hotTitle = ref('今日热销');
const hotMoreLink = ref(DEFAULT_HOT_MORE_LINK);
const hotLimit = ref('10');
const HOT_LIMIT_DEFAULT = 10;
/** 热销销量文案模板（{n} 为数量占位；留空回退「已售 {n}」） */
const hotSalesText = ref('已售 {n}');
/** 猜你喜欢（defaults.platform.recommend）：区块标题 + 更多入口（链接留空不展示） */
const recommendTitle = ref('猜你喜欢');
const recommendMoreLink = ref('');
/** 猜你喜欢空态文案（defaults.platform.recommend.emptyText；留空回退默认） */
const RECOMMEND_EMPTY_DEFAULT = '暂无推荐店铺';
/** 猜你喜欢卡片副标题后缀（defaults.platform.recommend.cardSubtitle；留空回退「同城好店」） */
const RECOMMEND_CARD_SUB_DEFAULT = '同城好店';
const recommendEmptyText = ref(RECOMMEND_EMPTY_DEFAULT);
const recommendCardSub = ref(RECOMMEND_CARD_SUB_DEFAULT);
/** 首页底部文案（defaults.platform.footer.text；留空回退「已经到底啦」） */
const FOOTER_TEXT_DEFAULT = '已经到底啦';
const footerText = ref(FOOTER_TEXT_DEFAULT);
/** 附近店铺（defaults.platform.nearby）：区块标题 + 「全部」入口（链接留空不展示） */
const DEFAULT_NEARBY_MORE_LINK = '/pages/category-group/index?group=all';
const nearbyTitle = ref('附近店铺');
const nearbyMoreLink = ref(DEFAULT_NEARBY_MORE_LINK);
/** 附近店铺空态文案（defaults.platform.nearby.emptyText；留空回退默认） */
const NEARBY_EMPTY_DEFAULT = '附近暂无店铺，去外卖频道看看';
const nearbyEmptyText = ref(NEARBY_EMPTY_DEFAULT);
/** 首页公告条（defaults.platform.notice）：启用 + 文案 + 排期 */
/** 首页公告条（defaults.platform.notice）：启用 + 多条文案轮播 + 排期 */
type NoticeItemForm = { text: string; link: string };
const noticeEnabled = ref(false);
const noticeItems = ref<NoticeItemForm[]>([]);
/** 公告左侧角标文案（defaults.platform.notice.tag；留空回退「公告」） */
const noticeTag = ref('公告');
const noticeStartAt = ref('');
const noticeEndAt = ref('');
/** 公告多条轮播间隔（秒，defaults.platform.notice.interval 存毫秒；2–10，默认 4） */
const NOTICE_INTERVAL_SEC_DEFAULT = 4;
const noticeIntervalSec = ref(String(NOTICE_INTERVAL_SEC_DEFAULT));
/** 首页店铺运营干预（defaults.platform.shop.pinned/hidden）：置顶顺序 + 屏蔽列表 */
const shopPinned = ref<string[]>([]);
const shopHidden = ref<string[]>([]);
/** 首页店铺列表展示数量（defaults.platform.shop.nearbyLimit/recommendLimit） */
const nearbyLimit = ref('6');
const recommendLimit = ref('12');
const NEARBY_LIMIT_DEFAULT = 6;
const RECOMMEND_LIMIT_DEFAULT = 12;
/** 附近店铺排序策略（defaults.platform.shop.sortBy）：距离 / 综合 / 评分，置顶店铺始终最前 */
const SHOP_SORT_OPTS = ['distance', 'recommend', 'rating'] as const;
const shopSortBy = ref<(typeof SHOP_SORT_OPTS)[number]>('distance');
/** 店铺卡片推荐商品数量（defaults.platform.shop.goodsPerShop）：1–10，默认 10 */
const goodsPerShop = ref('10');
/** 店铺卡片是否展示距离（defaults.platform.shop.showDistance；未配置视为展示） */
const shopShowDistance = ref(true);
/** 店铺卡片右下入口文案（defaults.platform.shop.actionText；外卖默认「去点单」，其他默认「进店」） */
const shopFoodAction = ref('去点单');
const shopOtherAction = ref('进店');
/** 店铺卡片营业状态文案（defaults.platform.shop.statusText；默认「营业中」/「休息中」） */
const shopOpenText = ref('营业中');
const shopClosedText = ref('休息中');
const GOODS_PER_SHOP_DEFAULT = 10;
/** 正整数收敛：非法/<=0 回默认值，超出区间夹紧 */
function clampInt(raw: string, fallback: number, min: number, max: number): number {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(max, Math.max(min, n));
}
/** 店铺候选（渠道列表 code + 店名）；加载失败时回退手动输入 code */
const tenantShops = ref<{ code: string; name: string }[]>([]);
/** 首页模块显示开关（defaults.platform.modules）：关闭后前台整块隐藏，未配置默认显示 */
const PLATFORM_MODULE_KEYS = [
  'notice',
  'nav',
  'banner',
  'coupon',
  'ad',
  'channels',
  'nearby',
  'hot',
  'recommend',
] as const;
type PlatformModuleKey = (typeof PLATFORM_MODULE_KEYS)[number];
const MODULE_LABEL_KEY: Record<PlatformModuleKey, string> = {
  notice: 'moduleNotice',
  nav: 'moduleNav',
  banner: 'moduleBanner',
  coupon: 'moduleCoupon',
  ad: 'moduleAd',
  channels: 'moduleChannels',
  nearby: 'moduleNearby',
  hot: 'moduleHot',
  recommend: 'moduleRecommend',
};
function allModulesOn(): Record<PlatformModuleKey, boolean> {
  const out = {} as Record<PlatformModuleKey, boolean>;
  for (const k of PLATFORM_MODULE_KEYS) out[k] = true;
  return out;
}
const platformModules = ref<Record<PlatformModuleKey, boolean>>(allModulesOn());
/** 仅 false 视为关闭；缺省/其他值一律显示（与 C 端 modules[k] !== false 口径一致） */
function normalizeModules(raw: any): Record<PlatformModuleKey, boolean> {
  const out = {} as Record<PlatformModuleKey, boolean>;
  for (const k of PLATFORM_MODULE_KEYS) out[k] = !(raw && raw[k] === false);
  return out;
}
/** 模块顺序（defaults.platform.modulesOrder）：未知 key 忽略，缺失 key 按默认顺序补到末尾 */
const platformModuleOrder = ref<PlatformModuleKey[]>([...PLATFORM_MODULE_KEYS]);
function normalizeModuleOrder(raw: any): PlatformModuleKey[] {
  const order: PlatformModuleKey[] = [];
  if (Array.isArray(raw)) {
    for (const k of raw) {
      if (PLATFORM_MODULE_KEYS.includes(k as PlatformModuleKey) && !order.includes(k as PlatformModuleKey)) {
        order.push(k as PlatformModuleKey);
      }
    }
  }
  for (const k of PLATFORM_MODULE_KEYS) {
    if (!order.includes(k)) order.push(k);
  }
  return order;
}
function moveModule(i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= platformModuleOrder.value.length) return;
  const next = [...platformModuleOrder.value];
  [next[i], next[j]] = [next[j], next[i]];
  platformModuleOrder.value = next;
}

function normalizeNavItems(raw: any): NavItemForm[] {
  if (raw === undefined) return DEFAULT_NAV_ITEMS.map((x) => ({ ...x }));
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x) => x && typeof x === 'object' && typeof x.label === 'string' && typeof x.link === 'string')
    .map((x) => ({
      label: x.label,
      short: x.short || '',
      image: x.image || '',
      link: x.link,
      badge: typeof x.badge === 'string' ? x.badge : '',
      enabled: x.enabled !== false,
    }));
}

function normalizeBannerSlides(raw: any): BannerSlideForm[] {
  if (raw === undefined) return DEFAULT_BANNER_SLIDES.map((x) => ({ ...x }));
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x) => x && typeof x === 'object' && typeof x.title === 'string')
    .map((x) => ({
      title: x.title,
      subtitle: x.subtitle || '',
      image: x.image || '',
      background: x.background || '',
      link: x.link || '',
      startAt: x.startAt || '',
      endAt: x.endAt || '',
      enabled: x.enabled !== false,
    }));
}

function normalizeCoupons(raw: any): CouponForm[] {
  if (raw === undefined) return DEFAULT_COUPONS.map((x) => ({ ...x }));
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x) => x && typeof x === 'object' && typeof x.amount === 'string' && typeof x.title === 'string')
    .map((x) => ({
      amount: x.amount,
      title: x.title,
      desc: x.desc || '',
      link: x.link || '',
      startAt: x.startAt || '',
      endAt: x.endAt || '',
      enabled: x.enabled !== false,
    }));
}

const CHANNEL_CARD_GROUPS = ['leisure', 'life', 'other'];
function normalizeChannelCards(raw: any): ChannelCardForm[] {
  if (raw === undefined) return DEFAULT_CHANNEL_CARDS.map((x) => ({ ...x }));
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x) => x && typeof x === 'object' && CHANNEL_CARD_GROUPS.includes(x.group) && typeof x.label === 'string' && typeof x.link === 'string')
    .map((x) => ({ group: x.group, label: x.label, sub: x.sub || '', link: x.link, enabled: x.enabled !== false }));
}

/** 广告位 ID：新增时生成稳定短 ID（埋点/统计维度）；老数据缺 id 时按序号补齐 */
function newAdId(index: number): string {
  return `ad-${Date.now().toString(36)}${index}${Math.random().toString(36).slice(2, 5)}`;
}

function normalizeAdItems(raw: any): AdItemForm[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x) => x && typeof x === 'object' && typeof x.title === 'string' && typeof x.link === 'string')
    .map((x, i) => ({
      id: typeof x.id === 'string' && x.id ? x.id : `ad-legacy-${i + 1}`,
      title: x.title,
      subtitle: x.subtitle || '',
      image: x.image || '',
      link: x.link,
      startAt: x.startAt || '',
      endAt: x.endAt || '',
      enabled: x.enabled !== false,
    }));
}

function normalizeHotKeywords(raw: any): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x) => typeof x === 'string')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, HOT_KEYWORD_LIMIT);
}

/** 公告多条：优先 items；老配置只有 text/link 时收敛为单条 */
function normalizeNoticeItems(raw: any, fallbackText?: any, fallbackLink?: any): NoticeItemForm[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((x) => x && typeof x === 'object' && typeof x.text === 'string')
      .map((x) => ({ text: x.text, link: typeof x.link === 'string' ? x.link : '' }));
  }
  const text = typeof fallbackText === 'string' ? fallbackText : '';
  return text ? [{ text, link: typeof fallbackLink === 'string' ? fallbackLink : '' }] : [];
}

/** 投放状态：与 C 端过滤口径一致（时间留空不限；启停开关见 enabled） */
type SlotState = 'live' | 'pending' | 'expired' | 'off';
function scheduleState(startAt: string, endAt: string, enabled = true): SlotState {
  if (!enabled) return 'off';
  const now = Date.now();
  const start = startAt ? Date.parse(startAt) : NaN;
  const end = endAt ? Date.parse(endAt) : NaN;
  if (!Number.isNaN(start) && now < start) return 'pending';
  if (!Number.isNaN(end) && now > end) return 'expired';
  return 'live';
}
const SLOT_STATE_KEY: Record<SlotState, string> = {
  live: 'slotStateLive',
  pending: 'slotStatePending',
  expired: 'slotStateExpired',
  off: 'slotStateOff',
};
function slotStateLabel(s: SlotState): string {
  return locale.t(`platformGlobalConfig.${SLOT_STATE_KEY[s]}`);
}

/** 从 defs.platform 中剥离结构化编辑的四个运营位（避免重复出现在 JSON 高级框，防止两处编辑分叉） */
function extractPlatformFromDefs() {
  const p = defs.value.platform;
  if (!p || typeof p !== 'object' || Array.isArray(p)) {
    navItems.value = normalizeNavItems(undefined);
    homeHeaderTitle.value = '同城精选';
    bannerSlides.value = normalizeBannerSlides(undefined);
    bannerIntervalSec.value = String(BANNER_INTERVAL_SEC_DEFAULT);
    couponItems.value = normalizeCoupons(undefined);
    couponTitle.value = '神券';
    couponMoreLink.value = '';
    channelCards.value = normalizeChannelCards(undefined);
    channelShowCount.value = true;
    adTitle.value = '精选推广';
    adItems.value = [];
    hotKeywords.value = [];
    searchPlaceholder.value = '搜索店铺、商品';
    searchButtonText.value = '搜索';
    hotTitle.value = '今日热销';
    hotMoreLink.value = DEFAULT_HOT_MORE_LINK;
    hotLimit.value = String(HOT_LIMIT_DEFAULT);
    hotSalesText.value = '已售 {n}';
    recommendTitle.value = '猜你喜欢';
    recommendMoreLink.value = '';
    recommendEmptyText.value = RECOMMEND_EMPTY_DEFAULT;
    recommendCardSub.value = RECOMMEND_CARD_SUB_DEFAULT;
    footerText.value = FOOTER_TEXT_DEFAULT;
    nearbyTitle.value = '附近店铺';
    nearbyMoreLink.value = DEFAULT_NEARBY_MORE_LINK;
    nearbyEmptyText.value = NEARBY_EMPTY_DEFAULT;
    noticeEnabled.value = false;
    noticeItems.value = [];
    noticeTag.value = '公告';
    noticeStartAt.value = '';
    noticeEndAt.value = '';
    noticeIntervalSec.value = String(NOTICE_INTERVAL_SEC_DEFAULT);
    shopPinned.value = [];
    shopHidden.value = [];
    nearbyLimit.value = String(NEARBY_LIMIT_DEFAULT);
    recommendLimit.value = String(RECOMMEND_LIMIT_DEFAULT);
    shopSortBy.value = 'distance';
    goodsPerShop.value = String(GOODS_PER_SHOP_DEFAULT);
    shopShowDistance.value = true;
    shopFoodAction.value = '去点单';
    shopOtherAction.value = '进店';
    shopOpenText.value = '营业中';
    shopClosedText.value = '休息中';
    platformModules.value = normalizeModules(undefined);
    platformModuleOrder.value = normalizeModuleOrder(undefined);
    return;
  }
  const src = p as Record<string, any>;
  const itemsOf = (key: string): any =>
    src[key] && typeof src[key] === 'object' && Object.prototype.hasOwnProperty.call(src[key], 'items')
      ? src[key].items
      : undefined;
  navItems.value = normalizeNavItems(itemsOf('nav'));
  homeHeaderTitle.value =
    typeof src.header?.title === 'string' && src.header.title ? src.header.title : '同城精选';
  bannerSlides.value = normalizeBannerSlides(
    src.banner && typeof src.banner === 'object' && Array.isArray(src.banner.slides) ? src.banner.slides : undefined,
  );
  bannerIntervalSec.value = String(clampInt(String(Math.round(Number(src.banner?.interval) / 1000)), BANNER_INTERVAL_SEC_DEFAULT, 2, 10));
  couponItems.value = normalizeCoupons(itemsOf('coupon'));
  couponTitle.value = typeof src.coupon?.title === 'string' && src.coupon.title ? src.coupon.title : '神券';
  couponMoreLink.value = typeof src.coupon?.moreLink === 'string' ? src.coupon.moreLink : '';
  channelCards.value = normalizeChannelCards(itemsOf('channelCards'));
  channelShowCount.value = src.channelCards?.showCount !== false;
  adTitle.value = typeof src.ad?.title === 'string' && src.ad.title ? src.ad.title : '精选推广';
  adItems.value = normalizeAdItems(src.ad?.items);
  hotKeywords.value = normalizeHotKeywords(src.search?.hotKeywords);
  searchPlaceholder.value =
    typeof src.search?.placeholder === 'string' && src.search.placeholder
      ? src.search.placeholder
      : '搜索店铺、商品';
  searchButtonText.value =
    typeof src.search?.buttonText === 'string' && src.search.buttonText ? src.search.buttonText : '搜索';
  hotTitle.value = typeof src.hot?.title === 'string' && src.hot.title ? src.hot.title : '今日热销';
  hotMoreLink.value = typeof src.hot?.moreLink === 'string' ? src.hot.moreLink : DEFAULT_HOT_MORE_LINK;
  hotLimit.value = String(clampInt(src.hot?.limit, HOT_LIMIT_DEFAULT, 1, 20));
  hotSalesText.value =
    typeof src.hot?.salesText === 'string' && src.hot.salesText ? src.hot.salesText : '已售 {n}';
  recommendTitle.value =
    typeof src.recommend?.title === 'string' && src.recommend.title ? src.recommend.title : '猜你喜欢';
  recommendMoreLink.value = typeof src.recommend?.moreLink === 'string' ? src.recommend.moreLink : '';
  recommendEmptyText.value =
    typeof src.recommend?.emptyText === 'string' && src.recommend.emptyText
      ? src.recommend.emptyText
      : RECOMMEND_EMPTY_DEFAULT;
  recommendCardSub.value =
    typeof src.recommend?.cardSubtitle === 'string' && src.recommend.cardSubtitle
      ? src.recommend.cardSubtitle
      : RECOMMEND_CARD_SUB_DEFAULT;
  footerText.value =
    typeof src.footer?.text === 'string' && src.footer.text ? src.footer.text : FOOTER_TEXT_DEFAULT;
  nearbyTitle.value = typeof src.nearby?.title === 'string' && src.nearby.title ? src.nearby.title : '附近店铺';
  nearbyMoreLink.value =
    typeof src.nearby?.moreLink === 'string' ? src.nearby.moreLink : DEFAULT_NEARBY_MORE_LINK;
  nearbyEmptyText.value =
    typeof src.nearby?.emptyText === 'string' && src.nearby.emptyText ? src.nearby.emptyText : NEARBY_EMPTY_DEFAULT;
  const notice = src.notice && typeof src.notice === 'object' && !Array.isArray(src.notice) ? src.notice : null;
  noticeEnabled.value = notice?.enabled === true;
  noticeItems.value = normalizeNoticeItems(notice?.items, notice?.text, notice?.link);
  noticeTag.value = typeof notice?.tag === 'string' && notice.tag ? notice.tag : '公告';
  noticeStartAt.value = typeof notice?.startAt === 'string' ? notice.startAt : '';
  noticeEndAt.value = typeof notice?.endAt === 'string' ? notice.endAt : '';
  noticeIntervalSec.value = String(
    clampInt(String(Math.round(Number(notice?.interval) / 1000)), NOTICE_INTERVAL_SEC_DEFAULT, 2, 10),
  );
  shopPinned.value = normalizeShopCodes(src.shop?.pinned);
  shopHidden.value = normalizeShopCodes(src.shop?.hidden);
  nearbyLimit.value = String(clampInt(src.shop?.nearbyLimit, NEARBY_LIMIT_DEFAULT, 1, 30));
  recommendLimit.value = String(clampInt(src.shop?.recommendLimit, RECOMMEND_LIMIT_DEFAULT, 1, 60));
  shopSortBy.value =
    src.shop?.sortBy === 'recommend' || src.shop?.sortBy === 'rating' ? src.shop.sortBy : 'distance';
  goodsPerShop.value = String(clampInt(src.shop?.goodsPerShop, GOODS_PER_SHOP_DEFAULT, 1, 10));
  shopShowDistance.value = src.shop?.showDistance !== false;
  shopFoodAction.value =
    typeof src.shop?.actionText?.food === 'string' && src.shop.actionText.food ? src.shop.actionText.food : '去点单';
  shopOtherAction.value =
    typeof src.shop?.actionText?.other === 'string' && src.shop.actionText.other ? src.shop.actionText.other : '进店';
  shopOpenText.value =
    typeof src.shop?.statusText?.open === 'string' && src.shop.statusText.open ? src.shop.statusText.open : '营业中';
  shopClosedText.value =
    typeof src.shop?.statusText?.closed === 'string' && src.shop.statusText.closed
      ? src.shop.statusText.closed
      : '休息中';
  platformModules.value = normalizeModules(src.modules);
  platformModuleOrder.value = normalizeModuleOrder(src.modulesOrder);

  const nextPlatform = { ...src };
  delete nextPlatform.header;
  delete nextPlatform.nav;
  delete nextPlatform.banner;
  delete nextPlatform.coupon;
  delete nextPlatform.channelCards;
  delete nextPlatform.ad;
  delete nextPlatform.search;
  delete nextPlatform.hot;
  delete nextPlatform.recommend;
  delete nextPlatform.footer;
  delete nextPlatform.nearby;
  delete nextPlatform.notice;
  delete nextPlatform.modules;
  delete nextPlatform.modulesOrder;
  if (Object.keys(nextPlatform).length) {
    defs.value = { ...defs.value, platform: nextPlatform };
  } else {
    const nextDefs = { ...defs.value };
    delete nextDefs.platform;
    defs.value = nextDefs;
  }
}

function navError(): string | null {
  for (const it of navItems.value) {
    if (!it.label.trim() || !it.link.trim()) return 'kingKongInvalid';
    if (!/^(https?:\/\/|\/)/.test(it.link.trim())) return 'kingKongBadLink';
    if (it.image.trim() && !/^(https?:\/\/|\/)/.test(it.image.trim())) return 'kingKongBadImage';
  }
  return null;
}

/** 运营位校验：只校验必填项与 URL 前缀；文本型（渐变背景）不校验 */
function platformSlotsError(): string | null {
  for (const s of bannerSlides.value) {
    if (!s.title.trim()) return 'bannerTitleRequired';
    if (s.link.trim() && !/^(https?:\/\/|\/)/.test(s.link.trim())) return 'slotBadLink';
    if (s.image.trim() && !/^(https?:\/\/|\/)/.test(s.image.trim())) return 'slotBadImage';
    // 定时上下线：两个都填时必须 开始 < 结束
    if (s.startAt && s.endAt && Date.parse(s.startAt) > Date.parse(s.endAt)) return 'bannerTimeInvalid';
  }
  for (const c of couponItems.value) {
    if (!c.amount.trim() || !c.title.trim()) return 'couponRequired';
    if (c.link.trim() && !/^(https?:\/\/|\/)/.test(c.link.trim())) return 'slotBadLink';
    if (c.startAt && c.endAt && Date.parse(c.startAt) > Date.parse(c.endAt)) return 'couponTimeInvalid';
  }
  for (const c of channelCards.value) {
    if (!c.label.trim() || !c.link.trim()) return 'channelCardRequired';
    if (!/^(https?:\/\/|\/)/.test(c.link.trim())) return 'slotBadLink';
  }
  for (const a of adItems.value) {
    if (!a.title.trim() || !a.link.trim()) return 'adRequired';
    if (!/^(https?:\/\/|\/)/.test(a.link.trim())) return 'slotBadLink';
    if (a.image.trim() && !/^(https?:\/\/|\/)/.test(a.image.trim())) return 'slotBadImage';
    if (a.startAt && a.endAt && Date.parse(a.startAt) > Date.parse(a.endAt)) return 'adTimeInvalid';
  }
  if (noticeEnabled.value) {
    const items = noticeItems.value.filter((n) => n.text.trim());
    if (!items.length) return 'noticeTextRequired';
    for (const n of items) {
      if (n.link.trim() && !/^(https?:\/\/|\/)/.test(n.link.trim())) return 'slotBadLink';
    }
    if (noticeStartAt.value && noticeEndAt.value && Date.parse(noticeStartAt.value) > Date.parse(noticeEndAt.value)) {
      return 'noticeTimeInvalid';
    }
  }
  return null;
}

function addNavItem() {
  navItems.value = [
    ...navItems.value,
    { label: '新入口', short: '新', image: '', link: '/pages/category-group/index?group=all', badge: '', enabled: true },
  ];
}

function removeNavItem(i: number) {
  navItems.value = navItems.value.filter((_, idx) => idx !== i);
}

function moveNavItem(i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= navItems.value.length) return;
  const next = [...navItems.value];
  [next[i], next[j]] = [next[j], next[i]];
  navItems.value = next;
}

/* ---- 金刚区拖拽排序（H5 原生 drag；↑↓ 保留作为兼容/微调） ---- */
const navDragFrom = ref<number | null>(null);
const navDragOver = ref<number | null>(null);

function navDragEvent(e: any) {
  const ev = e?.mp ?? e;
  const dt = ev?.dataTransfer ?? e?.dataTransfer ?? null;
  return { ev, dt };
}

function onNavDragStart(i: number, e: any) {
  const { ev, dt } = navDragEvent(e);
  navDragFrom.value = i;
  navDragOver.value = i;
  try {
    dt?.setData?.('text/plain', String(i));
    if (dt) dt.effectAllowed = 'move';
  } catch {
    /* 某些浏览器拖拽数据受保护，忽略即可 */
  }
  try { ev?.stopPropagation?.(); } catch { /* noop */ }
}

function onNavDragOver(i: number, e: any) {
  const { ev } = navDragEvent(e);
  try { ev?.preventDefault?.(); } catch { /* noop */ }
  if (navDragFrom.value === null) return;
  navDragOver.value = i;
}

function onNavDrop(i: number, e: any) {
  const { ev, dt } = navDragEvent(e);
  try { ev?.preventDefault?.(); } catch { /* noop */ }
  let from = navDragFrom.value;
  if (from === null) {
    const raw = Number(dt?.getData?.('text/plain'));
    from = Number.isNaN(raw) ? null : raw;
  }
  if (from === null || from === i) {
    onNavDragEnd();
    return;
  }
  const next = [...navItems.value];
  const [moved] = next.splice(from, 1);
  next.splice(i, 0, moved);
  navItems.value = next;
  onNavDragEnd();
}

function onNavDragEnd() {
  navDragFrom.value = null;
  navDragOver.value = null;
}

function addBannerSlide() {
  bannerSlides.value = [
    ...bannerSlides.value,
    { title: '新 Banner', subtitle: '', image: '', background: DEFAULT_BANNER_BG, link: '', startAt: '', endAt: '', enabled: true },
  ];
}

function removeBannerSlide(i: number) {
  bannerSlides.value = bannerSlides.value.filter((_, idx) => idx !== i);
}

function moveBannerSlide(i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= bannerSlides.value.length) return;
  const next = [...bannerSlides.value];
  [next[i], next[j]] = [next[j], next[i]];
  bannerSlides.value = next;
}

function addCouponItem() {
  couponItems.value = [
    ...couponItems.value,
    { amount: '¥5', title: '新神券', desc: '', link: '/pkg-promotion/pages/coupons', startAt: '', endAt: '', enabled: true },
  ];
}

function removeCouponItem(i: number) {
  couponItems.value = couponItems.value.filter((_, idx) => idx !== i);
}

function moveCouponItem(i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= couponItems.value.length) return;
  const next = [...couponItems.value];
  [next[i], next[j]] = [next[j], next[i]];
  couponItems.value = next;
}

function addChannelCard() {
  channelCards.value = [
    ...channelCards.value,
    { group: 'leisure', label: '新频道', sub: '', link: '/pages/category-group/index?group=leisure', enabled: true },
  ];
}

function removeChannelCard(i: number) {
  channelCards.value = channelCards.value.filter((_, idx) => idx !== i);
}

function moveChannelCard(i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= channelCards.value.length) return;
  const next = [...channelCards.value];
  [next[i], next[j]] = [next[j], next[i]];
  channelCards.value = next;
}

function addAdItem() {
  adItems.value = [
    ...adItems.value,
    {
      id: newAdId(adItems.value.length),
      title: '新投放',
      subtitle: '',
      image: '',
      link: '/pages/category-group/index?group=all',
      startAt: '',
      endAt: '',
      enabled: true,
    },
  ];
}

function removeAdItem(i: number) {
  adItems.value = adItems.value.filter((_, idx) => idx !== i);
}

function moveAdItem(i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= adItems.value.length) return;
  const next = [...adItems.value];
  [next[i], next[j]] = [next[j], next[i]];
  adItems.value = next;
}

function addNoticeItem() {
  noticeItems.value = [...noticeItems.value, { text: '', link: '' }];
}

function removeNoticeItem(i: number) {
  noticeItems.value = noticeItems.value.filter((_, idx) => idx !== i);
}

function moveNoticeItem(i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= noticeItems.value.length) return;
  const next = [...noticeItems.value];
  [next[i], next[j]] = [next[j], next[i]];
  noticeItems.value = next;
}

function addHotKeyword() {
  if (hotKeywords.value.length >= HOT_KEYWORD_LIMIT) return;
  hotKeywords.value = [...hotKeywords.value, ''];
}

function removeHotKeyword(i: number) {
  hotKeywords.value = hotKeywords.value.filter((_, idx) => idx !== i);
}

function moveHotKeyword(i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= hotKeywords.value.length) return;
  const next = [...hotKeywords.value];
  [next[i], next[j]] = [next[j], next[i]];
  hotKeywords.value = next;
}

/* ---- 店铺运营干预（置顶 / 屏蔽） ---- */
function normalizeShopCodes(raw: any): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((c) => String(c || '').trim()).filter(Boolean);
}

/** 渠道列表仅用于下拉展示店名；失败时静默降级为手动输入 code */
function loadTenantShops() {
  fetchTenants(0, 200)
    .then((r) => {
      tenantShops.value = (r.items || []).map((t) => ({ code: t.code, name: t.name || t.code }));
    })
    .catch(() => {
      tenantShops.value = [];
    });
}

const shopPickerLabels = computed(() => [
  locale.t('platformGlobalConfig.shopCodePh'),
  ...tenantShops.value.map((s) => `${s.name}（${s.code}）`),
]);

function shopPickerIndex(code: string): number {
  const i = tenantShops.value.findIndex((s) => s.code === code);
  return i >= 0 ? i + 1 : 0;
}

function shopPickLabel(code: string): string {
  const hit = tenantShops.value.find((s) => s.code === code);
  return hit ? `${hit.name}（${hit.code}）` : code || locale.t('platformGlobalConfig.shopCodePh');
}

function onPickPinnedShop(i: number, e: any) {
  const idx = Number((e as any)?.detail?.value);
  shopPinned.value[i] = idx > 0 ? tenantShops.value[idx - 1].code : '';
}

function onPickHiddenShop(i: number, e: any) {
  const idx = Number((e as any)?.detail?.value);
  shopHidden.value[i] = idx > 0 ? tenantShops.value[idx - 1].code : '';
}

function addPinnedShop() {
  shopPinned.value = [...shopPinned.value, ''];
}

function removePinnedShop(i: number) {
  shopPinned.value = shopPinned.value.filter((_, idx) => idx !== i);
}

function movePinnedShop(i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= shopPinned.value.length) return;
  const next = [...shopPinned.value];
  [next[i], next[j]] = [next[j], next[i]];
  shopPinned.value = next;
}

function addHiddenShop() {
  shopHidden.value = [...shopHidden.value, ''];
}

function removeHiddenShop(i: number) {
  shopHidden.value = shopHidden.value.filter((_, idx) => idx !== i);
}

/* ---- 金刚区图标上传（复用 Vendure 资产库 createAssets） ---- */
const NAV_ICON_MAX = 5 * 1024 * 1024;
const NAV_ICON_MIME = /^image\/(png|jpe?g|webp|gif)$/;
/** 上传前压缩：金刚区图标限制 512px，Banner 限制 1280px，减小首屏体积 */
const NAV_ICON_DIM = 512;
const BANNER_IMAGE_DIM = 1280;
const navUploading = ref<Record<number, boolean>>({});

/** 浏览器端 canvas 压缩：限制最长边与质量，gif 保持原样，任何异常回退原文件 */
async function compressImage(file: File, maxDim: number, quality: number): Promise<File> {
  if (typeof document === 'undefined' || /gif/i.test(file.type)) return file;
  let url = '';
  try {
    url = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('decode failed'));
      el.src = url;
    });
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    // 尺寸与体积都已达标，跳过重编码
    if (scale >= 1 && file.size <= 300 * 1024) return file;
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, cw, ch);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) return file;
    const base = (file.name || 'image').replace(/\.[^.]+$/, '');
    return new File([blob], `${base}.jpg`, { type: 'image/jpeg' });
  } catch {
    return file;
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}

/** 上传失败统一用弹窗提示，说明具体原因，且不改动已有图片 */
function notifyUploadError(e: any) {
  uni.showModal({
    title: locale.t('platformGlobalConfig.imgUploadFailedTitle'),
    content: e?.message || locale.t('platformGlobalConfig.imgUploadFailed'),
    showCancel: false,
  });
}

function pickNavIcon(i: number) {
  if (navUploading.value[i]) return;
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (r: any) => {
      const tf = (r.tempFiles && r.tempFiles[0]) || r.tempFilePaths?.[0];
      if (tf) uploadNavIcon(i, tf);
    },
  });
}

/** H5 的 chooseImage 结果可能是 File 或 blob 临时路径，统一转成 File 供 multipart 上传 */
async function toNavFile(tf: any): Promise<{ file: File; name: string }> {
  const raw: File | undefined = tf?.file || tf?.originalFile;
  if (raw) return { file: raw, name: raw.name || `icon-${Date.now()}.png` };
  const path: string = tf?.path || (typeof tf === 'string' ? tf : '');
  const res = await fetch(path);
  const buf = await res.arrayBuffer();
  const mime = path.startsWith('data:') ? path.split(':')[1].split(';')[0] : (tf?.type || 'image/png');
  const ext = (mime.split('/')[1] || 'png').replace('+', '');
  const name = `icon-${Date.now()}.${ext}`;
  return { file: new File([buf], name, { type: mime }), name };
}

/** chooseImage 结果校验 → 压缩 → 上传，返回资产 URL；失败抛错（调用方统一弹窗） */
async function uploadPicked(tf: any, opts: { maxDim?: number; quality?: number } = {}): Promise<string> {
  let { file, name } = await toNavFile(tf);
  if (file.type && !NAV_ICON_MIME.test(file.type)) throw new Error(locale.t('platformGlobalConfig.kingKongBadType'));
  if (file.size > NAV_ICON_MAX) throw new Error(locale.t('platformGlobalConfig.kingKongTooLarge'));
  const compressed = await compressImage(file, opts.maxDim ?? NAV_ICON_DIM, opts.quality ?? 0.86);
  if (compressed !== file) {
    file = compressed;
    name = compressed.name;
  }
  const asset = await uploadAsset(file, name);
  const url = asset.source || asset.preview;
  if (!url) throw new Error(locale.t('platformGlobalConfig.imgUploadFailed'));
  return url;
}

async function uploadNavIcon(i: number, tf: any) {
  navUploading.value = { ...navUploading.value, [i]: true };
  try {
    const url = await uploadPicked(tf, { maxDim: NAV_ICON_DIM, quality: 0.86 });
    if (navItems.value[i]) navItems.value[i].image = url;
    uni.showToast({ title: locale.t('platformGlobalConfig.kingKongUploaded'), icon: 'success' });
  } catch (e: any) {
    // 失败时保留原有图片，只弹窗说明原因
    notifyUploadError(e);
  } finally {
    const next = { ...navUploading.value };
    delete next[i];
    navUploading.value = next;
  }
}

/* ---- Banner 图片上传（复用同一资产库上传链路） ---- */
const slideUploading = ref<Record<number, boolean>>({});

function pickSlideImage(i: number) {
  if (slideUploading.value[i]) return;
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (r: any) => {
      const tf = (r.tempFiles && r.tempFiles[0]) || r.tempFilePaths?.[0];
      if (tf) uploadSlideImage(i, tf);
    },
  });
}

async function uploadSlideImage(i: number, tf: any) {
  slideUploading.value = { ...slideUploading.value, [i]: true };
  try {
    const url = await uploadPicked(tf, { maxDim: BANNER_IMAGE_DIM, quality: 0.82 });
    if (bannerSlides.value[i]) bannerSlides.value[i].image = url;
    uni.showToast({ title: locale.t('platformGlobalConfig.imgUploaded'), icon: 'success' });
  } catch (e: any) {
    // 失败时保留原有 Banner 图，只弹窗说明原因
    notifyUploadError(e);
  } finally {
    const next = { ...slideUploading.value };
    delete next[i];
    slideUploading.value = next;
  }
}

/* ---- 广告位素材上传（与 Banner 同一条资产上传链路） ---- */
const adUploading = ref<Record<number, boolean>>({});

function pickAdImage(i: number) {
  if (adUploading.value[i]) return;
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (r: any) => {
      const tf = (r.tempFiles && r.tempFiles[0]) || r.tempFilePaths?.[0];
      if (tf) uploadAdImage(i, tf);
    },
  });
}

async function uploadAdImage(i: number, tf: any) {
  adUploading.value = { ...adUploading.value, [i]: true };
  try {
    const url = await uploadPicked(tf, { maxDim: BANNER_IMAGE_DIM, quality: 0.82 });
    if (adItems.value[i]) adItems.value[i].image = url;
    uni.showToast({ title: locale.t('platformGlobalConfig.imgUploaded'), icon: 'success' });
  } catch (e: any) {
    // 失败时保留原素材，只弹窗说明原因
    notifyUploadError(e);
  } finally {
    const next = { ...adUploading.value };
    delete next[i];
    adUploading.value = next;
  }
}

/** 汇总 defaults：热门城市 + 平台首页运营位（仅 vshop 写入 platform.nav/banner/coupon/channelCards/ad） */
function collectDefaults(): Record<string, any> {
  const defaults: Record<string, any> = { ...defs.value, hotCities: hotCities.value };
  const base = defaults.platform && typeof defaults.platform === 'object' && !Array.isArray(defaults.platform)
    ? { ...defaults.platform }
    : {};
  if (app.value === 'vshop') {
    // 模块显示开关：仅落关闭项（默认显示），与 L0 全开默认及 C 端 `modules[k] !== false` 口径一致
    base.modules = PLATFORM_MODULE_KEYS.reduce<Record<string, boolean>>((acc, k) => {
      if (!platformModules.value[k]) acc[k] = false;
      return acc;
    }, {});
    // 模块顺序：始终下发完整顺序，前台按此排列（缺失/未知 key 由前台兜底）
    base.modulesOrder = [...platformModuleOrder.value];

    // 首页顶部标题：留空回退默认
    base.header = { title: homeHeaderTitle.value.trim() || '同城精选' };

    const items = navItems.value
      .map((x) => ({
        label: x.label.trim(),
        short: (x.short || '').trim(),
        image: (x.image || '').trim(),
        link: x.link.trim(),
        ...(x.badge.trim() ? { badge: x.badge.trim() } : {}),
        ...(x.enabled ? {} : { enabled: false }),
      }))
      .filter((x) => x.label || x.short || x.image || x.link);
    base.nav = { items };

    const slides = bannerSlides.value
      .map((s) => ({
        title: s.title.trim(),
        ...(s.subtitle.trim() ? { subtitle: s.subtitle.trim() } : {}),
        ...(s.image.trim() ? { image: s.image.trim() } : {}),
        ...(s.background.trim() ? { background: s.background.trim() } : {}),
        ...(s.link.trim() ? { link: s.link.trim() } : {}),
        ...(s.startAt ? { startAt: s.startAt } : {}),
        ...(s.endAt ? { endAt: s.endAt } : {}),
        ...(s.enabled ? {} : { enabled: false }),
      }))
      .filter((s) => s.title);
    base.banner = { slides, interval: clampInt(bannerIntervalSec.value, BANNER_INTERVAL_SEC_DEFAULT, 2, 10) * 1000 };

    base.coupon = {
      ...(couponTitle.value.trim() ? { title: couponTitle.value.trim() } : {}),
      ...(couponMoreLink.value.trim() ? { moreLink: couponMoreLink.value.trim() } : {}),
      items: couponItems.value
        .map((c) => ({
          amount: c.amount.trim(),
          title: c.title.trim(),
          ...(c.desc.trim() ? { desc: c.desc.trim() } : {}),
          ...(c.link.trim() ? { link: c.link.trim() } : {}),
          ...(c.startAt ? { startAt: c.startAt } : {}),
          ...(c.endAt ? { endAt: c.endAt } : {}),
          ...(c.enabled ? {} : { enabled: false }),
        }))
        .filter((c) => c.amount && c.title),
    };

    base.channelCards = {
      ...(channelShowCount.value ? {} : { showCount: false }),
      items: channelCards.value
        .map((c) => ({
          group: c.group,
          label: c.label.trim(),
          ...(c.sub.trim() ? { sub: c.sub.trim() } : {}),
          link: c.link.trim(),
          ...(c.enabled ? {} : { enabled: false }),
        }))
        .filter((c) => c.label && c.link),
    };

    // 广告位投放：id 必须保留（埋点统计维度），排期/启停原样下发，前台按当前时间过滤
    base.ad = {
      title: adTitle.value.trim() || '精选推广',
      items: adItems.value
        .map((a) => ({
          id: a.id,
          title: a.title.trim(),
          ...(a.subtitle.trim() ? { subtitle: a.subtitle.trim() } : {}),
          ...(a.image.trim() ? { image: a.image.trim() } : {}),
          link: a.link.trim(),
          ...(a.startAt ? { startAt: a.startAt } : {}),
          ...(a.endAt ? { endAt: a.endAt } : {}),
          ...(a.enabled ? {} : { enabled: false }),
        }))
        .filter((a) => a.title && a.link),
    };

    // 搜索热词：过滤空值、限 10 个；为空时同步下发空数组，前台回退自动热词
    base.search = {
      hotKeywords: hotKeywords.value
        .map((k) => k.trim())
        .filter(Boolean)
        .slice(0, HOT_KEYWORD_LIMIT),
      placeholder: searchPlaceholder.value.trim() || '搜索店铺、商品',
      buttonText: searchButtonText.value.trim() || '搜索',
    };

    // 今日热销：标题留空回退默认，展示数量夹紧 1–20，「全部」入口链接留空则不展示
    base.hot = {
      title: hotTitle.value.trim() || '今日热销',
      moreLink: hotMoreLink.value.trim(),
      limit: clampInt(hotLimit.value, HOT_LIMIT_DEFAULT, 1, 20),
      salesText: hotSalesText.value.trim() || '已售 {n}',
    };

    // 猜你喜欢：标题留空回退默认，更多入口链接留空则不展示
    base.recommend = {
      title: recommendTitle.value.trim() || '猜你喜欢',
      ...(recommendMoreLink.value.trim() ? { moreLink: recommendMoreLink.value.trim() } : {}),
      emptyText: recommendEmptyText.value.trim() || RECOMMEND_EMPTY_DEFAULT,
      cardSubtitle: recommendCardSub.value.trim() || RECOMMEND_CARD_SUB_DEFAULT,
    };

    // 首页底部文案：留空回退默认
    base.footer = { text: footerText.value.trim() || FOOTER_TEXT_DEFAULT };

    // 附近店铺：标题留空回退默认；「全部」入口链接留空则不展示入口
    base.nearby = {
      title: nearbyTitle.value.trim() || '附近店铺',
      moreLink: nearbyMoreLink.value.trim(),
      emptyText: nearbyEmptyText.value.trim() || NEARBY_EMPTY_DEFAULT,
    };

    // 公告条：多条按序轮播；同时下发首条 text/link 兼容旧版 C 端，排期/启停照旧
    const noticeOut = noticeItems.value
      .map((n) => ({ text: n.text.trim(), link: n.link.trim() }))
      .filter((n) => n.text);
    base.notice = {
      enabled: noticeEnabled.value,
      tag: noticeTag.value.trim() || '公告',
      ...(noticeOut.length
        ? {
            items: noticeOut.map((n) => ({ text: n.text, ...(n.link ? { link: n.link } : {}) })),
            text: noticeOut[0].text,
            ...(noticeOut[0].link ? { link: noticeOut[0].link } : {}),
          }
        : {}),
      ...(noticeStartAt.value ? { startAt: noticeStartAt.value } : {}),
      ...(noticeEndAt.value ? { endAt: noticeEndAt.value } : {}),
      interval: clampInt(noticeIntervalSec.value, NOTICE_INTERVAL_SEC_DEFAULT, 2, 10) * 1000,
    };

    // 店铺运营干预：置顶保序、屏蔽优先（同时出现按屏蔽处理）；nearbyLimit/recommendLimit 等其余字段原样保留
    const uniq = (arr: string[]) => [...new Set(arr)];
    const hidden = uniq(shopHidden.value.map((c) => c.trim()).filter(Boolean));
    const pinned = uniq(shopPinned.value.map((c) => c.trim()).filter(Boolean)).filter((c) => !hidden.includes(c));
    const prevShop = base.shop && typeof base.shop === 'object' && !Array.isArray(base.shop) ? { ...base.shop } : {};
    base.shop = {
      ...prevShop,
      pinned,
      hidden,
      nearbyLimit: clampInt(nearbyLimit.value, NEARBY_LIMIT_DEFAULT, 1, 30),
      recommendLimit: clampInt(recommendLimit.value, RECOMMEND_LIMIT_DEFAULT, 1, 60),
      sortBy: shopSortBy.value,
      goodsPerShop: clampInt(goodsPerShop.value, GOODS_PER_SHOP_DEFAULT, 1, 10),
      showDistance: shopShowDistance.value,
      actionText: {
        food: shopFoodAction.value.trim() || '去点单',
        other: shopOtherAction.value.trim() || '进店',
      },
      statusText: {
        open: shopOpenText.value.trim() || '营业中',
        closed: shopClosedText.value.trim() || '休息中',
      },
    };
  }
  if (Object.keys(base).length) defaults.platform = base;
  else delete defaults.platform;
  return defaults;
}

const hotMeta = (c: HotCity) => {
  const parts: string[] = [];
  if (c.adcode) parts.push(c.adcode);
  if (typeof c.lat === 'number' && typeof c.lng === 'number') parts.push(`${c.lat}, ${c.lng}`);
  return parts.join(' · ');
};

/**
 * 设计口径：themeTokens 与 defaults 合成同一份编辑态（draft），结构化表单与 JSON 框
 * 是这份编辑态的两个视图 —— 改任一边立即同步另一边。JSON 框在高级模式下是完整编辑态，
 * themeTokens / defaults 缺哪个就以空对象覆盖哪个。
 */

/** themeTokens 的可编辑键：JSON 并入时只认这三项，其余键不参与表单往返 */
const TOKEN_KEYS = ['primaryColor', 'accentColor', 'radius'] as const;

/** 结构化字段的合并根：themeTokens + defaults 一条记录，路径前缀已含二者 */
const draft = computed<Record<string, any>>(() => ({ themeTokens: tokens.value, defaults: defs.value }));

const readField = (f: ConfigField) => getByPath(draft.value, f.path);

/** 编辑态的完整 JSON 形态：JSON 高级编辑框与结构化表单共用同一份编辑态 */
function syncToJson() {
  draftJson.value = JSON.stringify({ themeTokens: tokens.value, defaults: defs.value }, null, 2);
}

/** 把 JSON 里的 themeTokens 并入令牌：只覆盖 TOKEN_KEYS 中出现的键，值统一成字符串（与输入框态一致），缺键沿用当前编辑态 */
function mergeTokensFromJson(raw: unknown) {
  const t = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
  const next: Record<string, string> = { ...tokens.value };
  for (const k of TOKEN_KEYS) {
    if (t[k] !== undefined) next[k] = String(t[k]);
  }
  tokens.value = next;
}

function writeField(f: ConfigField, v: unknown) {
  if (f.path.startsWith('themeTokens.')) {
    tokens.value = setByPath({ themeTokens: tokens.value }, f.path, v).themeTokens;
  } else {
    defs.value = setByPath({ defaults: defs.value }, f.path, v).defaults;
  }
  syncToJson();
  checkField(f);
}

function onFieldInput(f: ConfigField, v: string) {
  writeField(f, v);
}

function checkField(f: ConfigField): boolean {
  const code = validateField(f, readField(f));
  fieldErrors.value = { ...fieldErrors.value, [f.path]: code ?? '' };
  return !code;
}

/** 逃生口：JSON 手改在失焦时并入编辑态（坏 JSON / 非对象保持表单值不变，保存时由 save() 统一报错） */
function syncFromJson() {
  const text = draftJson.value.trim();
  if (!text) return;
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return;
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return;
  const root = v as Record<string, unknown>;
  mergeTokensFromJson(root.themeTokens);
  if (root.defaults && typeof root.defaults === 'object' && !Array.isArray(root.defaults)) {
    defs.value = root.defaults as Record<string, any>;
    extractPlatformFromDefs();
  }
  syncToJson();
  fieldErrors.value = {};
}

function switchApp(a: string) {
  app.value = a as 'nshop' | 'vshop';
  load();
}

// 协议文案卡：五语言编辑，保存合并进 defaults.agreement（C 端按语言读取，未填语言回退 zh-CN）
const AGREEMENT_MAX_BYTES = 32 * 1024;
const agreementService = ref<LocaleMap>({});
const agreementPrivacy = ref<LocaleMap>({});
const agreementSaving = ref(false);
const agreementErr = ref('');
const agreementUpdatedAt = computed(() => {
  const t = (defs.value?.agreement as any)?.updatedAt;
  return typeof t === 'string' ? fmtBeijing(t, 'date') : '';
});

async function saveAgreement() {
  agreementErr.value = '';
  if (localeMapBytes(agreementService.value) > AGREEMENT_MAX_BYTES || localeMapBytes(agreementPrivacy.value) > AGREEMENT_MAX_BYTES) {
    agreementErr.value = locale.t('platformGlobalConfig.errTooLarge');
    return;
  }
  agreementSaving.value = true;
  try {
    const prevAgreement = (defs.value?.agreement && typeof defs.value.agreement === 'object' ? defs.value.agreement : {}) as Record<string, any>;
    const agreement = {
      ...prevAgreement,
      service: cleanLocaleMap(agreementService.value),
      privacy: cleanLocaleMap(agreementPrivacy.value),
      updatedAt: new Date().toISOString(),
    };
    await templateApi.updateGlobalConfig({
      app: app.value,
      themeTokens: {
        primaryColor: String(tokens.value.primaryColor ?? '').trim(),
        accentColor: String(tokens.value.accentColor ?? '').trim(),
        radius: Number(tokens.value.radius) || 8,
      },
      defaults: { ...collectDefaults(), agreement },
    });
    defs.value = { ...defs.value, agreement };
    uni.showToast({ title: locale.t('platformGlobalConfig.agreementSaved'), icon: 'success' });
  } catch (e: any) {
    agreementErr.value = graphQlErrorMsg(e, locale.t('platformGlobalConfig.saveFailed'));
  } finally {
    agreementSaving.value = false;
  }
}

onLoad(load);
async function load() {
  try {
    const cfg = await templateApi.globalConfig(app.value);
    if (cfg?.themeTokens) {
      tokens.value = {
        primaryColor: (cfg.themeTokens.primaryColor as string) ?? '#ff6600',
        accentColor: (cfg.themeTokens.accentColor as string) ?? '#fff3e6',
        radius: String(cfg.themeTokens.radius ?? 8),
      };
    }
    defs.value = cfg?.defaults && typeof cfg.defaults === 'object' ? cfg.defaults : {};
    // 热门城市走独立编辑态（弹层），从 defs 剥离使 JSON 高级框保持精简；保存时再并入 defaults
    hotCities.value = normalizeHotCities(defs.value.hotCities);
    if (defs.value.hotCities !== undefined) delete defs.value.hotCities;
    // 金刚区同样走独立编辑态（vshop 生效）
    extractPlatformFromDefs();
    loadTenantShops();
    const ag = (defs.value.agreement && typeof defs.value.agreement === 'object' ? defs.value.agreement : null) as Record<string, any> | null;
    agreementService.value = cleanLocaleMap(ag?.service as LocaleMap | null);
    agreementPrivacy.value = cleanLocaleMap(ag?.privacy as LocaleMap | null);
    syncToJson();
    fieldErrors.value = {};
  } catch (e: any) {
    uni.showToast({ title: graphQlErrorMsg(e, locale.t('platformGlobalConfig.loadFailed')), icon: 'none' });
  }
}

async function save() {
  err.value = '';
  // 1) 高级 JSON 模式：先并入编辑态（themeTokens + defaults），再做结构化校验
  if (jsonOpen.value) {
    const text = draftJson.value.trim();
    if (text) {
      let v: unknown;
      try {
        v = JSON.parse(text);
      } catch {
        err.value = locale.t('platformGlobalConfig.invalidJson');
        return;
      }
      if (!v || typeof v !== 'object' || Array.isArray(v)) {
        err.value = locale.t('platformGlobalConfig.invalidJson');
        return;
      }
      const root = v as Record<string, unknown>;
      mergeTokensFromJson(root.themeTokens);
      defs.value = root.defaults && typeof root.defaults === 'object' && !Array.isArray(root.defaults)
        ? (root.defaults as Record<string, any>)
        : {};
      extractPlatformFromDefs();
      syncToJson();
    }
  }
  // 2) 结构化字段逐项校验：只标红出错项，保留其余编辑态
  const failed = FIELDS.filter((f) => validateField(f, readField(f)) !== null);
  fieldErrors.value = failed.reduce<Record<string, string>>((acc, f) => {
    acc[f.path] = validateField(f, readField(f))!;
    return acc;
  }, {});
  if (failed.length) {
    uni.showToast({
      title: locale.t('platformGlobalConfig.errFixFirst').replace('{n}', String(failed.length)),
      icon: 'none',
    });
    return;
  }
  // 3) 金刚区 / 运营位校验（仅 vshop）
  if (app.value === 'vshop') {
    const slotErr = navError() || platformSlotsError();
    if (slotErr) {
      uni.showToast({ title: locale.t('platformGlobalConfig.' + slotErr), icon: 'none' });
      return;
    }
  }
  saving.value = true;
  try {
    await templateApi.updateGlobalConfig({
      app: app.value,
      themeTokens: {
        primaryColor: String(tokens.value.primaryColor ?? '').trim(),
        accentColor: String(tokens.value.accentColor ?? '').trim(),
        radius: Number(tokens.value.radius) || 8,
      },
      defaults: collectDefaults(),
    });
    uni.showToast({ title: locale.t('platformGlobalConfig.saved'), icon: 'success' });
  } catch (e: any) {
    uni.showToast({ title: graphQlErrorMsg(e, locale.t('platformGlobalConfig.saveFailed')), icon: 'none' });
  } finally {
    saving.value = false;
  }
}

/* ---------------- 热门城市弹层（方案 C：编辑即时生效于编辑态，「完成」统一校验并保存） ---------------- */

function openHotSheet() {
  editingHotIdx.value = -1;
  hotCustomOpen.value = false;
  showHotSheet.value = true;
}

function closeHotSheet() {
  applyHotEdit(); // 尽力应用展开行草稿；未过校验的输入不生效（与 JSON 逃生口「坏值不并入」口径一致）
  showHotSheet.value = false;
}

/** 应用当前展开行的坐标草稿；失败 toast 并返回 false */
function applyHotEdit(): boolean {
  const i = editingHotIdx.value;
  if (i < 0 || !hotCities.value[i]) {
    editingHotIdx.value = -1;
    return true;
  }
  const code = coordError(hotDraft.value.lat, hotDraft.value.lng);
  if (code) {
    uni.showToast({ title: locale.t('platformGlobalConfig.hotCityErr_' + code), icon: 'none' });
    return false;
  }
  const adcode = hotDraft.value.adcode.trim();
  const lat = hotDraft.value.lat.trim() === '' ? undefined : Number(hotDraft.value.lat);
  const lng = hotDraft.value.lng.trim() === '' ? undefined : Number(hotDraft.value.lng);
  hotCities.value = hotCities.value.map((h, idx) =>
    idx === i ? { ...h, adcode: adcode || undefined, lat, lng } : h,
  );
  editingHotIdx.value = -1;
  return true;
}

function toggleHotEdit(i: number) {
  if (editingHotIdx.value === i) {
    applyHotEdit();
    return;
  }
  if (!applyHotEdit()) return; // 当前行校验未过，先修正再切换
  const c = hotCities.value[i];
  hotDraft.value = {
    adcode: c.adcode ?? '',
    lat: c.lat == null ? '' : String(c.lat),
    lng: c.lng == null ? '' : String(c.lng),
  };
  editingHotIdx.value = i;
}

/** 追加城市：去重 + 上限；成功返回 true */
function pushHot(item: HotCity): boolean {
  if (hotCities.value.some((h) => h.name === item.name)) {
    uni.showToast({ title: locale.t('platformGlobalConfig.hotCityErrDup'), icon: 'none' });
    return false;
  }
  if (hotCities.value.length >= HOT_CITY_LIMIT) {
    uni.showToast({
      title: locale.t('platformGlobalConfig.hotCityErrMax').replace('{n}', String(HOT_CITY_LIMIT)),
      icon: 'none',
    });
    return false;
  }
  hotCities.value = [...hotCities.value, { ...item }];
  return true;
}

function addQuick(item: HotCity) {
  if (!pushHot(item)) return;
  editingHotIdx.value = -1;
}

function addCustom() {
  const name = hotCustom.value.name.trim();
  if (!name) {
    uni.showToast({ title: locale.t('platformGlobalConfig.hotCityErrName'), icon: 'none' });
    return;
  }
  const code = coordError(hotCustom.value.lat, hotCustom.value.lng);
  if (code) {
    uni.showToast({ title: locale.t('platformGlobalConfig.hotCityErr_' + code), icon: 'none' });
    return;
  }
  const adcode = hotCustom.value.adcode.trim();
  const lat = hotCustom.value.lat.trim() === '' ? undefined : Number(hotCustom.value.lat);
  const lng = hotCustom.value.lng.trim() === '' ? undefined : Number(hotCustom.value.lng);
  if (!pushHot({ name, adcode: adcode || undefined, lat, lng })) return;
  hotCustom.value = { name: '', adcode: '', lat: '', lng: '' };
  hotCustomOpen.value = false;
}

function removeHot(i: number) {
  hotCities.value = hotCities.value.filter((_, idx) => idx !== i);
  if (editingHotIdx.value === i) editingHotIdx.value = -1;
  else if (editingHotIdx.value > i) editingHotIdx.value -= 1;
}

function moveHot(i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= hotCities.value.length) return;
  if (editingHotIdx.value === i && !applyHotEdit()) return;
  const next = [...hotCities.value];
  [next[i], next[j]] = [next[j], next[i]];
  hotCities.value = next;
  if (editingHotIdx.value === i) editingHotIdx.value = j;
  else if (editingHotIdx.value === j) editingHotIdx.value = i;
}

/** 弹层「完成」：应用行草稿 → 保存到后端（defaults 全量合并，含其他未保存编辑，与协议卡独立保存口径一致） */
async function doneHotSheet() {
  if (!applyHotEdit()) return;
  hotSaving.value = true;
  try {
    await templateApi.updateGlobalConfig({
      app: app.value,
      themeTokens: {
        primaryColor: String(tokens.value.primaryColor ?? '').trim(),
        accentColor: String(tokens.value.accentColor ?? '').trim(),
        radius: Number(tokens.value.radius) || 8,
      },
      defaults: collectDefaults(),
    });
    showHotSheet.value = false;
    uni.showToast({ title: locale.t('platformGlobalConfig.hotCitySaved'), icon: 'success' });
  } catch (e: any) {
    uni.showToast({ title: graphQlErrorMsg(e, locale.t('platformGlobalConfig.saveFailed')), icon: 'none' });
  } finally {
    hotSaving.value = false;
  }
}

const previewText = ref('');
const previewErr = ref('');
const previewOn = ref(false);
const previewSources = ref<Array<{ key: string; source: string }>>([]);

/** 用「当前编辑态」而非已保存态做预览 —— 这就是「改前可见」 */
async function genPreview() {
  previewErr.value = '';
  previewText.value = '';
  previewSources.value = [];
  try {
    const overrides = {
      themeTokens: tokens.value,
      defaults: collectDefaults(),
    };
    const r = await templateApi.mergedPreview(app.value, undefined, overrides);
    previewText.value = JSON.stringify(r.merged, null, 2);
    previewSources.value = Object.entries(r.sourceByKey ?? {}).map(([key, source]) => ({
      key,
      source: String(source),
    }));
    previewOn.value = true;
  } catch (e: any) {
    previewErr.value = graphQlErrorMsg(e, locale.t('platformGlobalConfig.previewFailed'));
  }
}
</script>

<style lang="scss" scoped>
.page { padding: 24rpx; }
.card { background: #fff; border-radius: 20rpx; padding: 24rpx; }
.head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.title { font-size: 30rpx; font-weight: 700; }
.head-ops { display: flex; align-items: center; gap: 16rpx; }
.head-btn { flex: 0 0 auto; padding: 8rpx 26rpx; background: $pm-info; color: #fff; border-radius: 999rpx; font-size: 26rpx; }
.chips { display: flex; flex-wrap: wrap; gap: 12rpx; margin-bottom: 8rpx; }
.chip { flex: 0 0 auto; padding: 6rpx 22rpx; border: 1px solid #eee; border-radius: 999rpx; font-size: 24rpx; color: #666; background: #fafafa; }
.chip.on { background: #4f8cff; border-color: #4f8cff; color: #fff; }
.hint { font-size: 22rpx; color: #999; line-height: 1.6; margin-bottom: 16rpx; }
.img-title { font-size: 28rpx; color: #333; padding: 16rpx 0 8rpx; }
.in { box-sizing: border-box; width: 100%; border: 1px solid #eee; border-radius: 12rpx; padding: 12rpx 20rpx; font-size: 26rpx; }
.ta { box-sizing: border-box; width: 100%; border: 1px solid #eee; border-radius: 12rpx; padding: 16rpx 20rpx; font-size: 24rpx; height: 180rpx; }
.ta.tall { height: 280rpx; margin-bottom: 16rpx; }
.blk { display: flex; align-items: center; justify-content: space-between; padding: 16rpx 0; border-bottom: 1px solid #f2f2f2; }
.blk-name { font-size: 26rpx; color: #333; }
.label { display: block; font-size: 26rpx; color: #333; margin-bottom: 8rpx; }
.field { margin-bottom: 24rpx; }
.ag-block { margin-bottom: 24rpx; }
.err { color: #e64340; font-size: 24rpx; margin-bottom: 16rpx; }
.btn { border-radius: 40rpx; font-size: 28rpx; background: #4f8cff; color: #fff; line-height: 2.4; margin-top: 8rpx; }
.btn[disabled] { opacity: .6; }
.card + .card { margin-top: 24rpx; }
.sec { display: block; font-size: 28rpx; font-weight: 700; color: #333; margin-bottom: 8rpx; }
.muted { display: block; font-size: 22rpx; color: #999; line-height: 1.6; margin-bottom: 12rpx; }
.json { margin-top: 12rpx; padding: 16rpx 20rpx; background: #f7f8fa; border-radius: 12rpx; font-family: Consolas, Monaco, monospace; font-size: 22rpx; color: #333; white-space: pre-wrap; word-break: break-all; max-height: 640rpx; overflow: auto; }
.srcs { display: flex; flex-direction: column; margin-top: 12rpx; }
.src { display: flex; align-items: center; justify-content: space-between; padding: 8rpx 0; border-bottom: 1px solid #f2f2f2; }
.src .k { flex: 1; font-size: 24rpx; color: #666; margin-right: 16rpx; word-break: break-all; }
.src .v { flex: 0 0 auto; padding: 2rpx 16rpx; border-radius: 999rpx; font-size: 20rpx; color: #fff; }
.src-L1 { background: #4f8cff; }
.src-L2 { background: #f0a020; }
.src-L3 { background: #52c41a; }

/* 首页金刚区 */
.kk-sec { margin-bottom: 0; }
.kk-add { margin-left: auto; padding: 8rpx 26rpx; background: #4f8cff; color: #fff; border-radius: 999rpx; font-size: 24rpx; }
.kk-row { padding: 16rpx 0; border-bottom: 1px solid #f2f2f2; }
.kk-row:last-of-type { border-bottom: none; }
.kk-row.is-dragging { opacity: .45; }
.kk-row.is-over { background: #f0f6ff; box-shadow: inset 0 2rpx 0 #4f8cff; }
.kk-drag { flex: 0 0 auto; width: 40rpx; text-align: center; color: #bbb; font-size: 26rpx; cursor: grab; user-select: none; }
.kk-line { display: flex; align-items: center; gap: 12rpx; }
.kk-pv { flex: 0 0 auto; width: 72rpx; height: 72rpx; border-radius: 18rpx; overflow: hidden; background: linear-gradient(135deg, #ff9a44, #ff5a3c); display: flex; align-items: center; justify-content: center; }
.kk-img { width: 100%; height: 100%; }
.kk-char { color: #fff; font-size: 30rpx; font-weight: 700; }
.kk-main { flex: 1; display: flex; flex-direction: column; gap: 8rpx; min-width: 0; }
.kk-ops { flex: 0 0 auto; display: flex; flex-direction: column; gap: 6rpx; }
.kk-op { width: 44rpx; height: 44rpx; border-radius: 12rpx; background: #f5f6f8; color: #666; display: flex; align-items: center; justify-content: center; font-size: 22rpx; }
.kk-sub { display: flex; gap: 12rpx; margin-top: 8rpx; align-items: center; }
.kk-url { flex: 1; }
.kk-up { flex: 0 0 auto; padding: 12rpx 24rpx; background: #eaf2ff; color: #1d5fd6; border-radius: 999rpx; font-size: 24rpx; }
.kk-up.off { opacity: .55; }
.kk-clear { flex: 0 0 auto; color: #e64340; font-size: 24rpx; padding: 0 8rpx; }
.kk-sub2 { display: flex; align-items: center; gap: 12rpx; margin-top: 8rpx; }
.kk-short { width: 200rpx; }
.kk-badge { flex: 1; min-width: 0; }
.kk-en { flex: 0 0 auto; display: flex; align-items: center; gap: 8rpx; }
.kk-en-lbl { font-size: 22rpx; color: #666; }

/* 运营位（Banner / 神券 / 频道卡）预览 */
.os-pv { flex: 0 0 auto; width: 120rpx; height: 68rpx; border-radius: 12rpx; overflow: hidden; background: #f5f6f8; display: flex; align-items: center; justify-content: center; }
.os-ad-pv { width: 160rpx; height: 80rpx; }
.os-pv-bg { width: 100%; height: 100%; color: #fff; font-size: 26rpx; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.ad-enabled { align-items: center; }
.ad-enabled-lbl { margin-bottom: 0; margin-right: 12rpx; }
.ad-id { margin-left: auto; margin-bottom: 0; font-family: Consolas, Monaco, monospace; font-size: 20rpx; }
.os-coupon-pv { width: 92rpx; height: 92rpx; border-radius: 16rpx; background: #fff1f0; }
.os-coupon-amt { color: #e64340; font-size: 26rpx; font-weight: 700; padding: 0 6rpx; text-align: center; }

/* 运营位投放状态徽标（与 C 端排期过滤口径一致） */
.os-meta { display: flex; align-items: center; gap: 12rpx; margin-top: 6rpx; }
.os-state { flex: 0 0 auto; padding: 2rpx 14rpx; border-radius: 999rpx; font-size: 20rpx; line-height: 1.6; }
.os-state.is-live { background: #e8f8ef; color: #1f9d55; }
.os-state.is-pending { background: #eaf2ff; color: #1d5fd6; }
.os-state.is-expired { background: #f2f3f7; color: #8a94a6; }
.os-state.is-off { background: #fff1f0; color: #e64340; }
.os-meta-hint { flex: 1; min-width: 0; margin-bottom: 0; }

/* 首页模块（9 个区块的显隐与顺序） */
.mod-grid { display: flex; flex-direction: column; margin-top: 8rpx; }
.mod-row { display: flex; align-items: center; gap: 16rpx; padding: 12rpx 0; border-bottom: 1px solid #f5f5f5; }
.mod-lbl { flex: 1; font-size: 26rpx; color: #333; }
.mod-ops { display: flex; align-items: center; gap: 8rpx; }
.mod-op { width: 48rpx; height: 48rpx; line-height: 48rpx; text-align: center; border-radius: 8rpx; background: #f2f3f7; color: #666; font-size: 24rpx; }

/* 首页店铺运营干预（置顶 / 屏蔽） */
.shop-sub-head { margin-top: 16rpx; margin-bottom: 12rpx; }
.shop-limit { flex: 1; margin-bottom: 0; }
.sub-sec { font-size: 26rpx; font-weight: 600; color: #333; }
.shop-pick { display: flex; align-items: center; min-height: 60rpx; line-height: 36rpx; color: #333; word-break: break-all; }

/* 热门城市（摘要卡 + 底部弹层） */
.hot-sec { margin-bottom: 0; }
.hot-badge { flex: 0 0 auto; padding: 2rpx 18rpx; background: #eaf2ff; color: #1d5fd6; border-radius: 999rpx; font-size: 22rpx; }
.hot-mgmt { margin-left: auto; padding: 8rpx 26rpx; background: #4f8cff; color: #fff; border-radius: 999rpx; font-size: 24rpx; }
.hot-pv { display: flex; flex-wrap: wrap; align-items: center; gap: 8rpx; margin-top: 12rpx; }
.hot-pv-c { padding: 4rpx 18rpx; background: #f2f3f7; border-radius: 999rpx; font-size: 24rpx; color: #333; }
.hot-pv-a { font-size: 22rpx; color: #999; }
.hot-pv-more { font-size: 24rpx; color: #1d5fd6; font-weight: 600; }
.mask { position: fixed; inset: 0; background: rgba(0, 0, 0, .5); z-index: 99; display: flex; align-items: flex-end; }
.sheet { width: 100%; max-height: 84vh; background: #fff; border-radius: 24rpx 24rpx 0 0; padding: 20rpx 24rpx 40rpx; box-sizing: border-box; display: flex; flex-direction: column; }
.sheet-grip { width: 64rpx; height: 8rpx; border-radius: 999rpx; background: #e5e6eb; margin: 0 auto 16rpx; }
.sheet-done { margin-left: auto; padding: 8rpx 30rpx; background: #4f8cff; color: #fff; border-radius: 999rpx; font-size: 26rpx; }
.sheet-done.off { opacity: .6; }
.hot-rows { max-height: 42vh; }
.hot-row { padding: 14rpx 0; border-bottom: 1px solid #f2f2f2; }
.hot-row:last-child { border-bottom: none; }
.hot-line { display: flex; align-items: center; gap: 12rpx; }
.hot-name { font-size: 26rpx; font-weight: 600; color: #1d5fd6; }
.hot-meta { margin-left: auto; font-family: Consolas, Monaco, monospace; font-size: 22rpx; color: #999; word-break: break-all; text-align: right; }
.hot-ops { display: flex; gap: 8rpx; flex: 0 0 auto; }
.hot-op { width: 44rpx; height: 44rpx; border-radius: 12rpx; background: #f5f6f8; color: #666; display: flex; align-items: center; justify-content: center; font-size: 24rpx; }
.hot-edit { display: flex; gap: 12rpx; margin-top: 12rpx; }
.hot-tip { margin-top: 8rpx; }
.hot-sub { padding: 16rpx 0 8rpx; }
.hot-cform { display: flex; flex-wrap: wrap; gap: 12rpx; margin-top: 12rpx; }
.in.sm { box-sizing: border-box; width: calc((100% - 24rpx) / 3); border: 1px solid #eee; border-radius: 12rpx; padding: 10rpx 18rpx; font-size: 24rpx; }
.hot-cform .in.sm { width: calc((100% - 36rpx) / 2); }
.hot-cadd { padding: 10rpx 30rpx; background: #eaf2ff; border: 1px solid #4f8cff; color: #1d5fd6; border-radius: 999rpx; font-size: 24rpx; }
</style>