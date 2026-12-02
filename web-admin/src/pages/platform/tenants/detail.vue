<template>
  <view class="page">
    <view class="card danger-card">
      <view class="row between">
        <view class="info danger-info">
          <text class="name">{{ $t('platformTenantsDetail.clearTitle') }}</text>
          <text class="sub">{{ $t('platformTenantsDetail.clearSub') }}</text>
        </view>
        <text class="danger-btn" @tap="onClearProducts">{{ $t('platformTenantsDetail.clearBtn') }}</text>
      </view>
    </view>

    <view class="card" style="margin-bottom: 20rpx;">
      <view class="row head">
        <text class="title">{{ $t('platformTenantsDetail.baseInfo') }}</text>
        <text class="sub-info">{{ tenantCode }}<text v-if="tenantNo != null"> · #{{ tenantNo }}</text></text>
      </view>
      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.shopNameLabel') }}</text>
        <view class="save-row">
          <input class="input" v-model="tenantName" :placeholder="$t('platformTenantsDetail.shopNamePh')" />
          <button class="btn save-btn" @tap="saveName">{{ $t('platformTenantsDetail.save') }}</button>
        </view>
      </view>
      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.domainLabel') }}</text>
        <view class="save-row">
          <input class="input" v-model="tenantDomain" :placeholder="$t('platformTenantsDetail.domainPh')" />
          <button class="btn save-btn" @tap="saveDomain">{{ $t('platformTenantsDetail.save') }}</button>
        </view>
        <text class="tip">{{ $t('platformTenantsDetail.domainTip') }}</text>
      </view>
      <view class="field" style="margin-bottom: 0;">
        <text class="label">{{ $t('platformTenantsDetail.industryLabel') }}</text>
        <view class="save-row">
          <picker :range="industryLabels" :value="industryIndex" @change="onIndustryChange">
            <view class="input picker-val">{{ industryLabel || $t('platformTenantsDetail.industryPh') }}</view>
          </picker>
          <button class="btn save-btn" @tap="saveIndustry">{{ $t('platformTenantsDetail.save') }}</button>
        </view>
        <text class="tip">{{ $t('platformTenantsDetail.industryTip') }}</text>
      </view>
      <view class="field" style="margin-bottom: 0;">
        <text class="label">{{ $t('platformTenantsDetail.storefrontLabel') }}</text>
        <view class="save-row">
          <picker :range="storefrontModeLabels" :value="storefrontModeIndex" @change="onStorefrontModeChange">
            <view class="input picker-val">{{ storefrontModeLabel }}</view>
          </picker>
          <picker v-if="tenantStorefrontMode === 'coupon'" :range="storefrontLayoutLabels" :value="storefrontLayoutIndex" @change="onStorefrontLayoutChange">
            <view class="input picker-val">{{ storefrontLayoutLabel }}</view>
          </picker>
          <button class="btn save-btn" @tap="saveStorefront">{{ $t('platformTenantsDetail.save') }}</button>
        </view>
        <text class="tip">{{ $t('platformTenantsDetail.storefrontTip') }}</text>
      </view>
      <view class="field" v-if="tenantStorefrontMode === 'coupon'" style="margin-bottom: 0;">
        <text class="label">{{ $t('platformTenantsDetail.floorGroupsLabel') }}</text>
        <view class="save-row">
          <textarea class="input floor-groups-input" v-model="tenantFloorGroups" :placeholder="$t('platformTenantsDetail.phFloorGroups')" auto-height />
          <button class="btn save-btn" @tap="saveFloorGroups">{{ $t('platformTenantsDetail.save') }}</button>
        </view>
        <text class="tip">{{ $t('platformTenantsDetail.floorGroupsTip') }}</text>
      </view>
      <view class="field" style="margin-bottom: 0;">
        <text class="label">{{ $t('platformTenantsDetail.firstBuyLabel') }}</text>
        <view class="save-row">
          <input class="input" v-model="firstBuyYuan" type="digit" :placeholder="$t('platformTenantsDetail.phFirstBuy')" />
          <button class="btn save-btn" @tap="saveFirstBuy">{{ $t('platformTenantsDetail.save') }}</button>
        </view>
        <text class="tip">{{ $t('platformTenantsDetail.firstBuyTip') }}</text>
      </view>
    </view>

    <!-- 买单券监管参数组（T4；写 Channel customFields.billpay*，空 = 不限制） -->
    <view class="card" style="margin-bottom: 20rpx;">
      <view class="row head">
        <text class="title">{{ $t('platformTenantsDetail.billpayTitle') }}</text>
      </view>
      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.billpayMaxSalePriceLabel') }}</text>
        <view class="save-row">
          <input class="input" v-model="bpMaxSaleYuan" type="digit" :placeholder="$t('platformTenantsDetail.billpayUnsetPh')" />
          <button class="btn save-btn" @tap="saveBillpay">{{ $t('platformTenantsDetail.save') }}</button>
        </view>
      </view>
      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.billpayMaxFaceLabel') }}</text>
        <view class="save-row">
          <input class="input" v-model="bpMaxFaceYuan" type="digit" :placeholder="$t('platformTenantsDetail.billpayUnsetPh')" />
        </view>
        <text class="tip">{{ $t('platformTenantsDetail.billpayMaxFaceTip') }}</text>
      </view>
      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.billpayMaxBundleLabel') }}</text>
        <view class="save-row">
          <input class="input" v-model="bpMaxBundleYuan" type="digit" :placeholder="$t('platformTenantsDetail.billpayUnsetPh')" />
        </view>
      </view>
      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.billpayMinDaysLabel') }}</text>
        <view class="save-row">
          <input class="input" v-model="bpMinDays" type="number" :placeholder="$t('platformTenantsDetail.billpayUnsetPh')" />
        </view>
      </view>
      <view class="field" style="margin-bottom: 0;">
        <text class="label">{{ $t('platformTenantsDetail.billpayRefundLabel') }}</text>
        <view class="save-row">
          <input class="input" v-model="bpRefundPolicy" :placeholder="$t('platformTenantsDetail.billpayRefundPh')" />
        </view>
        <text class="tip">{{ $t('platformTenantsDetail.billpayRefundTip') }}</text>
      </view>
    </view>

    <!-- 倒计时活动位（单场；写 Channel customFields.couponCampaign JSON，券店首页展示） -->
    <view class="card" style="margin-bottom: 20rpx;">
      <view class="row head">
        <text class="title">{{ $t('platformTenantsDetail.campTitle') }}</text>
        <switch :checked="campEnabled" color="#4f8cff" @change="onCampEnabled" />
      </view>
      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.campNameLabel') }}</text>
        <view class="save-row">
          <input class="input" v-model="campNameZh" :placeholder="$t('platformTenantsDetail.campNamePh')" />
        </view>
        <view class="save-row">
          <input class="input" v-model="campNameEn" :placeholder="$t('platformTenantsDetail.campNameEnPh')" />
        </view>
      </view>
      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.campSubtitleLabel') }}</text>
        <view class="save-row">
          <input class="input" v-model="campSubZh" :placeholder="$t('platformTenantsDetail.campNamePh')" />
        </view>
        <view class="save-row">
          <input class="input" v-model="campSubEn" :placeholder="$t('platformTenantsDetail.campNameEnPh')" />
        </view>
      </view>
      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.campWindowLabel') }}</text>
        <view class="save-row wrap">
          <picker mode="date" :value="campStartDate" @change="onCampStartDate">
            <view class="input picker-val">{{ campStartDate || $t('platformTenantsDetail.campPickDate') }}</view>
          </picker>
          <picker mode="time" :value="campStartTime" @change="onCampStartTime">
            <view class="input picker-val">{{ campStartTime || '--:--' }}</view>
          </picker>
          <text class="arrow-sep">→</text>
          <picker mode="date" :value="campEndDate" @change="onCampEndDate">
            <view class="input picker-val">{{ campEndDate || $t('platformTenantsDetail.campPickDate') }}</view>
          </picker>
          <picker mode="time" :value="campEndTime" @change="onCampEndTime">
            <view class="input picker-val">{{ campEndTime || '--:--' }}</view>
          </picker>
        </view>
      </view>
      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.campTemplatesLabel') }}</text>
        <view class="pick-trigger" @tap="openCampTplPick">
          <text v-if="!campTplIds.length" class="ph">{{ $t('platformTenantsDetail.campTplPh') }}</text>
          <view v-else class="pick-tags">
            <text v-for="(id, i) in campTplIds" :key="id" class="pick-tag">{{ i + 1 }}. {{ campTplName(id) }}</text>
          </view>
          <text class="arrow">▾</text>
        </view>
        <text class="tip">{{ $t('platformTenantsDetail.campTplTip') }}</text>
      </view>
      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.campRulesLabel') }}</text>
        <view class="save-row">
          <input class="input" v-model="campRulesZh" :placeholder="$t('platformTenantsDetail.campNamePh')" />
        </view>
        <view class="save-row">
          <input class="input" v-model="campRulesEn" :placeholder="$t('platformTenantsDetail.campNameEnPh')" />
        </view>
      </view>
      <view class="field" style="margin-bottom: 0;">
        <view class="save-row">
          <button class="btn save-btn" @tap="saveCampaign">{{ $t('platformTenantsDetail.save') }}</button>
        </view>
        <text class="tip">{{ $t('platformTenantsDetail.campTip') }}</text>
      </view>
    </view>

    <view class="tabs">
      <text class="tab" :class="{ on: tab === 'admin' }" @tap="tab = 'admin'">{{ $t('platformTenantsDetail.tabAdmin') }}</text>
      <text class="tab" :class="{ on: tab === 'role' }" @tap="tab = 'role'">{{ $t('platformTenantsDetail.tabRole') }}</text>
    </view>

    <!-- 管理员 Tab -->
    <view v-if="tab === 'admin'" class="card">
      <view class="row head">
        <text class="title">{{ $t('platformTenantsDetail.adminTitle') }}</text>
        <text class="head-btn" @tap="onAddAdmin">{{ $t('platformTenantsDetail.addAdmin') }}</text>
      </view>
      <view class="item" v-for="m in admins" :key="m.id">
        <view class="info">
          <text class="name">{{ m.displayName || m.administratorId }}</text>
          <text class="sub">ID: {{ m.administratorId }}<text v-if="m.phone"> · {{ m.phone }}</text></text>
        </view>
        <text class="link warn-link" @tap="onResetPwd(m)">{{ $t('platformTenantsDetail.resetPwd') }}</text>
        <switch :checked="m.enabled" color="#4f8cff" @change="onToggleAdmin(m, $event)" />
      </view>
      <view v-if="!admins.length" class="empty">{{ $t('platformTenantsDetail.emptyAdmin') }}</view>
    </view>

    <!-- 角色 Tab -->
    <view v-else class="card">
      <view class="row head">
        <text class="title">{{ $t('platformTenantsDetail.roleTitle') }}</text>
        <text class="head-btn" @tap="onAddRole">{{ $t('platformTenantsDetail.addRole') }}</text>
      </view>
      <view class="item col" v-for="r in roles" :key="r.id">
        <view class="row between">
          <text class="name">{{ r.description || r.code }}</text>
          <text class="link" @tap="onEditRole(r)">{{ $t('platformTenantsDetail.permLink') }}</text>
        </view>
        <text class="sub">{{ r.code }} · {{ (r.permissions || []).length }} {{ $t('platformTenantsDetail.permCount') }}</text>
      </view>
      <view v-if="!roles.length" class="empty">{{ $t('platformTenantsDetail.emptyRole') }}</view>
    </view>
  </view>

  <!-- 添加管理员表单弹层 -->
  <view class="mask" v-if="showAdd || showCampTplPick" @tap="showAdd = false; showCampTplPick = false">
    <!-- 关联券多选弹层（倒计时活动位） -->
    <view class="pop" v-if="showCampTplPick" @tap.stop>
      <text class="pop-title">{{ $t('platformTenantsDetail.campTplPickTitle') }}</text>
      <view class="pick-list">
        <view class="cand-item" v-for="c in campTplOptions" :key="c.id" @tap="toggleCampTpl(c.id)">
          <view class="cand-info">
            <text class="name">{{ c.nameZh || c.name }}</text>
            <text class="sub">¥{{ fmtCNY(c.salePrice) }} · {{ $t('platformTenantsDetail.soldCount').replace('{n}', String(c.soldCount ?? 0)) }}</text>
          </view>
          <text class="check" :class="{ on: campTplIds.includes(c.id) }">{{ campTplIds.includes(c.id) ? '✓' : '' }}</text>
        </view>
        <view v-if="!campTplOptions.length" class="empty hint">{{ campTplLoading ? $t('platformTenantsDetail.loading') : $t('platformTenantsDetail.noCampTpl') }}</view>
      </view>
      <view class="actions">
        <button class="btn ghost" @tap="showCampTplPick = false">{{ $t('platformTenantsDetail.cancel') }}</button>
        <button class="btn" @tap="showCampTplPick = false">{{ $t('platformTenantsDetail.confirm') }}</button>
      </view>
    </view>

    <view class="pop" v-else @tap.stop>
      <text class="pop-title">{{ $t('platformTenantsDetail.addAdminTitle') }}</text>
      <view class="mode-tabs">
        <text class="mode-tab" :class="{ on: addMode === 'create' }" @tap="switchMode('create')">{{ $t('platformTenantsDetail.modeCreate') }}</text>
        <text class="mode-tab" :class="{ on: addMode === 'link' }" @tap="switchMode('link')">{{ $t('platformTenantsDetail.modeLink') }}</text>
      </view>

      <!-- 新建账号模式 -->
      <template v-if="addMode === 'create'">
        <view class="field"><text class="label">{{ $t('platformTenantsDetail.emailLabel') }} <text class="req">*</text></text><input class="input" v-model="addForm.emailAddress" :placeholder="$t('platformTenantsDetail.emailPh')" /></view>
        <view class="field"><text class="label">{{ $t('platformTenantsDetail.displayNameLabel') }}</text><input class="input" v-model="addForm.displayName" :placeholder="$t('platformTenantsDetail.optionalPh')" /></view>
        <view class="field"><text class="label">{{ $t('platformTenantsDetail.phoneLabel') }}</text><input class="input" v-model="addForm.phone" :placeholder="$t('platformTenantsDetail.optionalPh')" /></view>
      </template>

      <!-- 关联已有账号模式 -->
      <template v-else>
        <view class="field">
          <text class="label">{{ $t('platformTenantsDetail.searchAccount') }}</text>
          <view class="search-row">
            <input class="input link-search" v-model="linkKeyword" :placeholder="$t('platformTenantsDetail.searchPh')" />
            <button class="btn link-btn" @tap="doSearch">{{ $t('platformTenantsDetail.search') }}</button>
          </view>
        </view>
        <view class="field">
          <text class="label">{{ $t('platformTenantsDetail.candidate') }}</text>
          <view v-if="searched && !candidates.length" class="empty hint">{{ $t('platformTenantsDetail.noCandidate') }}</view>
          <view class="cand-list" v-if="candidates.length">
            <view
              class="cand-item" :class="{ on: selectedAdminId === c.id }"
              v-for="c in candidates" :key="c.id" @tap="selectedAdminId = c.id"
            >
              <view class="cand-info">
                <text class="name">{{ c.displayName || c.emailAddress }}</text>
                <text class="sub">{{ c.emailAddress }} · {{ $t('platformTenantsDetail.linkedCount').replace('{n}', c.linkedCount) }}</text>
              </view>
              <text class="cand-tag" v-if="c.alreadyLinked">{{ $t('platformTenantsDetail.alreadyLinked') }}</text>
              <text class="check" :class="{ on: selectedAdminId === c.id }">{{ selectedAdminId === c.id ? '✓' : '' }}</text>
            </view>
          </view>
        </view>
      </template>

      <view class="field">
        <text class="label">{{ $t('platformTenantsDetail.roleLabel') }}</text>
        <view class="pick-trigger" @tap="showRolePick = true">
          <text v-if="!selectedRoleNames.length" class="ph">{{ $t('platformTenantsDetail.selectRolePh') }}</text>
          <view v-else class="pick-tags"><text v-for="n in selectedRoleNames" :key="n" class="pick-tag">{{ n }}</text></view>
          <text class="arrow">▾</text>
        </view>
      </view>
      <view class="actions">
        <button class="btn ghost" @tap="showAdd = false">{{ $t('platformTenantsDetail.cancel') }}</button>
        <button class="btn" @tap="submitAdd">{{ addMode === 'link' ? $t('platformTenantsDetail.linkBtn') : $t('platformTenantsDetail.addBtn') }}</button>
      </view>
    </view>
  </view>

  <!-- 角色多选弹层 -->
  <view class="mask" v-if="showRolePick" @tap="showRolePick = false">
    <view class="pop" @tap.stop>
      <text class="pop-title">{{ $t('platformTenantsDetail.selectRoleTitle') }}</text>
      <view class="pick-list">
        <view v-for="r in roles" :key="r.id" class="pick-item" @tap="toggleRole(r.id)">
          <text class="pick-item-name" :class="{ on: addForm.roleIds.includes(r.id) }">{{ r.description || r.code }}</text>
          <text class="check" :class="{ on: addForm.roleIds.includes(r.id) }">{{ addForm.roleIds.includes(r.id) ? '✓' : '' }}</text>
        </view>
        <view v-if="!roles.length" class="empty">{{ $t('platformTenantsDetail.noRolePick') }}</view>
      </view>
      <view class="actions">
        <button class="btn ghost" @tap="showRolePick = false">{{ $t('platformTenantsDetail.cancel') }}</button>
        <button class="btn" @tap="showRolePick = false">{{ $t('platformTenantsDetail.confirm') }}</button>
      </view>
    </view>
  </view>

  <PasswordPopup v-if="pwdPop" :title="$t('platformTenantsDetail.initialPassword')" :account="pwdInfo.account" :password="pwdInfo.password" @close="pwdPop = false" />
</template>
<script lang="ts" setup>
import { ref, computed } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import {
  fetchTenant, updateTenant, resetTenantAdministratorPassword,
  fetchTenantAdministrators, createTenantAdministrator, setTenantAdministratorEnabled,
  fetchTenantRoles, deleteTenantRole,
  searchTenantAdmins, linkTenantMember,
  clearTenantProducts,
  type TenantMemberItem, type RoleItem, type AdminSearchCandidate, type TenantItem,
} from '../../../apis/tenant-admin';
import { graphQlErrorMsg } from '../../../apis/client';
import { fetchCouponTemplates, fmtCNY, type CouponTemplateItem } from '../../../apis/coupon';
import PasswordPopup from '../../../components/PasswordPopup.vue';
import { useLocaleStore } from '../../../stores/localeStore';

const locale = useLocaleStore();

const channelId = ref('');
const tab = ref<'admin' | 'role'>('admin');
const admins = ref<TenantMemberItem[]>([]);
const roles = ref<RoleItem[]>([]);

// 租户基础信息（改名 / 默认外网域名）
const tenantName = ref('');
const tenantDomain = ref('');
const tenantCode = ref('');
const tenantNo = ref<number | null>(null);

// 行业类型（仅平台管理员可改；catering 为外卖准入，见设计文档 2026-10-09）
// 按平台首页四大类分组：餐饮外卖 / 休闲娱乐 / 生活服务 / 商超零售；选择器内以「大类 · 细类」展示。
const INDUSTRY_GROUPS: Array<{ key: string; options: string[] }> = [
  { key: 'food', options: ['catering'] },
  { key: 'leisure', options: ['entertainment', 'beauty', 'hotel'] },
  { key: 'life', options: ['service', 'education'] },
  { key: 'other', options: ['retail', 'fresh', 'other'] },
];
const INDUSTRY_OPTIONS = INDUSTRY_GROUPS.flatMap(g => g.options);
const tenantIndustry = ref<string | null>(null);
function industryGroupLabel(key: string): string {
  return locale.t(`platformTenantsDetail.industryGroup_${key}`);
}
function industryOptionLabel(key: string, option: string): string {
  return `${industryGroupLabel(key)} · ${locale.t(`platformTenantsDetail.industry_${option}`)}`;
}
const industryLabels = computed(() =>
  INDUSTRY_GROUPS.flatMap(g => g.options.map(v => industryOptionLabel(g.key, v))),
);
const industryIndex = computed(() => Math.max(0, INDUSTRY_OPTIONS.indexOf((tenantIndustry.value || '') as any)));
const industryLabel = computed(() => {
  const g = INDUSTRY_GROUPS.find(group => group.options.includes(tenantIndustry.value || ''));
  return g ? industryOptionLabel(g.key, tenantIndustry.value as string) : '';
});
function onIndustryChange(e: any) {
  tenantIndustry.value = INDUSTRY_OPTIONS[Number(e.detail.value)];
}
async function saveIndustry() {
  if (!tenantIndustry.value) { uni.showToast({ title: locale.t('platformTenantsDetail.industryRequired'), icon: 'none' }); return; }
  try {
    await updateTenant(channelId.value, { industryType: tenantIndustry.value });
    uni.showToast({ title: locale.t('platformTenantsDetail.industryUpdated'), icon: 'none' });
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.saveFailed')), icon: 'none' });
  }
}

// 店面模式（仅平台管理员可改；coupon=整店只卖买单券，见设计文档 2026-10-18）
const STOREFRONT_MODE_OPTIONS = ['normal', 'coupon'] as const;
const STOREFRONT_LAYOUT_OPTIONS = ['floors', 'grid'] as const;
const tenantStorefrontMode = ref<string | null>(null);
const tenantStorefrontLayout = ref<string | null>(null);
const storefrontModeLabels = computed(() => STOREFRONT_MODE_OPTIONS.map(v => locale.t(`platformTenantsDetail.storefrontMode_${v}`)));
const storefrontModeIndex = computed(() => Math.max(0, STOREFRONT_MODE_OPTIONS.indexOf((tenantStorefrontMode.value || 'normal') as any)));
const storefrontModeLabel = computed(() => {
  const i = STOREFRONT_MODE_OPTIONS.indexOf((tenantStorefrontMode.value || 'normal') as any);
  return i >= 0 ? locale.t(`platformTenantsDetail.storefrontMode_${STOREFRONT_MODE_OPTIONS[i]}`) : '';
});
const storefrontLayoutLabels = computed(() => STOREFRONT_LAYOUT_OPTIONS.map(v => locale.t(`platformTenantsDetail.storefrontLayout_${v}`)));
const storefrontLayoutIndex = computed(() => Math.max(0, STOREFRONT_LAYOUT_OPTIONS.indexOf((tenantStorefrontLayout.value || 'floors') as any)));
const storefrontLayoutLabel = computed(() => {
  const i = STOREFRONT_LAYOUT_OPTIONS.indexOf((tenantStorefrontLayout.value || 'floors') as any);
  return i >= 0 ? locale.t(`platformTenantsDetail.storefrontLayout_${STOREFRONT_LAYOUT_OPTIONS[i]}`) : '';
});
function onStorefrontModeChange(e: any) {
  tenantStorefrontMode.value = STOREFRONT_MODE_OPTIONS[Number(e.detail.value)];
}
function onStorefrontLayoutChange(e: any) {
  tenantStorefrontLayout.value = STOREFRONT_LAYOUT_OPTIONS[Number(e.detail.value)];
}
async function saveStorefront() {
  try {
    await updateTenant(channelId.value, {
      storefrontMode: tenantStorefrontMode.value || 'normal',
      storefrontHomeLayout: tenantStorefrontMode.value === 'coupon' ? (tenantStorefrontLayout.value || 'floors') : undefined,
    });
    uni.showToast({ title: locale.t('platformTenantsDetail.storefrontUpdated'), icon: 'none' });
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.saveFailed')), icon: 'none' });
  }
}

// 券店楼层分组：JSON 数组字符串（key + 多语言 title），仅 coupon 模式生效；
// 券超 20 张且模板已配 category 时按此配置分组楼层（顺序=配置顺序，未命中归「更多」）
const tenantFloorGroups = ref('');
function normalizeFloorGroups(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null; // 清空 = 回退按券类型自动分组
  let arr: any;
  try { arr = JSON.parse(s); } catch { return undefined; }
  if (!Array.isArray(arr) || !arr.length) return undefined;
  const keys = new Set<string>();
  for (const it of arr) {
    if (typeof it !== 'object' || it === null || typeof it.key !== 'string' || !it.key.trim()) return undefined;
    const k = it.key.trim();
    if (keys.has(k)) return undefined;
    keys.add(k);
    if (it.title !== undefined && it.title !== null && typeof it.title !== 'string' && typeof it.title !== 'object') return undefined;
  }
  return JSON.stringify(arr.map((it: any) => ({ key: it.key.trim(), title: it.title ?? null })));
}
async function saveFloorGroups() {
  const normalized = normalizeFloorGroups(tenantFloorGroups.value);
  if (normalized === undefined) {
    uni.showToast({ title: locale.t('platformTenantsDetail.floorGroupsInvalid'), icon: 'none' });
    return;
  }
  try {
    await updateTenant(channelId.value, { couponFloorGroups: normalized });
    tenantFloorGroups.value = normalized ?? '';
    uni.showToast({ title: locale.t('platformTenantsDetail.floorGroupsUpdated'), icon: 'none' });
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.saveFailed')), icon: 'none' });
  }
}

// 首购立减（元）：写 Channel customFields.firstBuyDiscount（分），0/空 = 关闭
const firstBuyYuan = ref('');
async function saveFirstBuy() {
  const fen = Math.round((Number(firstBuyYuan.value) || 0) * 100);
  if (fen < 0) {
    uni.showToast({ title: locale.t('platformTenantsDetail.firstBuyInvalid'), icon: 'none' });
    return;
  }
  try {
    await updateTenant(channelId.value, { firstBuyDiscount: fen });
    uni.showToast({ title: locale.t('platformTenantsDetail.firstBuyUpdated'), icon: 'none' });
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.saveFailed')), icon: 'none' });
  }
}

// 买单券监管参数组（T4）：元 ↔ 分 换算；空 = 未配置（宽松默认，购买链路不校验）
const bpMaxSaleYuan = ref('');
const bpMaxFaceYuan = ref('');
const bpMaxBundleYuan = ref('');
const bpMinDays = ref('');
const bpRefundPolicy = ref('');

function yuanToFenOrClear(v: string): number | null {
  const s = String(v ?? '').trim();
  if (!s) return null; // 空 = 清除限制
  const fen = Math.round(Number(s) * 100);
  return Number.isFinite(fen) && fen > 0 ? fen : null;
}

async function saveBillpay() {
  const maxSale = yuanToFenOrClear(bpMaxSaleYuan.value);
  const maxFace = yuanToFenOrClear(bpMaxFaceYuan.value);
  const maxBundle = yuanToFenOrClear(bpMaxBundleYuan.value);
  const daysRaw = String(bpMinDays.value ?? '').trim();
  const minDays = daysRaw ? Math.floor(Number(daysRaw)) : null;
  if ((maxSale == null && bpMaxSaleYuan.value.trim()) || (maxFace == null && bpMaxFaceYuan.value.trim()) || (maxBundle == null && bpMaxBundleYuan.value.trim())) {
    uni.showToast({ title: locale.t('platformTenantsDetail.billpayInvalid'), icon: 'none' });
    return;
  }
  if (minDays != null && (!Number.isFinite(minDays) || minDays <= 0)) {
    uni.showToast({ title: locale.t('platformTenantsDetail.billpayInvalid'), icon: 'none' });
    return;
  }
  try {
    await updateTenant(channelId.value, {
      billpayMaxSalePrice: maxSale,
      billpayMaxFaceValue: maxFace,
      billpayMaxBundleTotal: maxBundle,
      billpayMinValidDays: minDays,
      billpayExpireRefundPolicy: bpRefundPolicy.value.trim() || null,
    });
    uni.showToast({ title: locale.t('platformTenantsDetail.billpayUpdated'), icon: 'none' });
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.saveFailed')), icon: 'none' });
  }
}

function hydrateBillpay(t: TenantItem) {
  const fenToYuan = (v: number | null | undefined) => (v ? String(v / 100) : '');
  bpMaxSaleYuan.value = fenToYuan(t.billpayMaxSalePrice);
  bpMaxFaceYuan.value = fenToYuan(t.billpayMaxFaceValue);
  bpMaxBundleYuan.value = fenToYuan(t.billpayMaxBundleTotal);
  bpMinDays.value = t.billpayMinValidDays ? String(t.billpayMinValidDays) : '';
  bpRefundPolicy.value = t.billpayExpireRefundPolicy ?? '';
}

// 倒计时活动位（单场；写 Channel customFields.couponCampaign JSON，券店首页展示，到点自动上下线）
const campEnabled = ref(false);
const campNameZh = ref('');
const campNameEn = ref('');
const campSubZh = ref('');
const campSubEn = ref('');
const campRulesZh = ref('');
const campRulesEn = ref('');
const campStartDate = ref('');
const campStartTime = ref('');
const campEndDate = ref('');
const campEndTime = ref('');
const campTplIds = ref<string[]>([]);
const campTplOptions = ref<CouponTemplateItem[]>([]);
const campTplLoading = ref(false);
const showCampTplPick = ref(false);

function onCampEnabled(e: any) { campEnabled.value = !!e.detail.value; }
function onCampStartDate(e: any) { campStartDate.value = e.detail.value; }
function onCampStartTime(e: any) { campStartTime.value = e.detail.value; }
function onCampEndDate(e: any) { campEndDate.value = e.detail.value; }
function onCampEndTime(e: any) { campEndTime.value = e.detail.value; }

function campTplName(id: string): string {
  const c = campTplOptions.value.find(x => x.id === id);
  return c ? (c.nameZh || c.name) : `#${id}`;
}

async function openCampTplPick() {
  showCampTplPick.value = true;
  if (campTplOptions.value.length) return;
  campTplLoading.value = true;
  try {
    const { items } = await fetchCouponTemplates({ skip: 0, take: 100 });
    campTplOptions.value = items;
    // 回显的 templateIds 可能早于本次拉取（券已删等），保留 id 以便运营看到并修正
  } catch { /* 打开弹层失败不阻断，重开再拉 */ } finally {
    campTplLoading.value = false;
  }
}

function toggleCampTpl(id: string) {
  const i = campTplIds.value.indexOf(id);
  if (i >= 0) campTplIds.value.splice(i, 1);
  else campTplIds.value.push(id);
}

/** 活动文案 LocalizedText：中/英至少填一栏，否则 null */
function campText(zh: string, en: string): Record<string, string> | null {
  const o: Record<string, string> = {};
  if (zh.trim()) o.zh = zh.trim();
  if (en.trim()) o.en = en.trim();
  return Object.keys(o).length ? o : null;
}

/** 日期 + 时间（本地时区）→ ISO 字符串；日期为空返回 null */
function campIso(date: string, time: string, endOfDay = false): string | null {
  if (!date) return null;
  const d = new Date(`${date}T${time || (endOfDay ? '23:59:59' : '00:00:00')}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

async function saveCampaign() {
  if (campEnabled.value && !campText(campNameZh.value, campNameEn.value)) {
    uni.showToast({ title: locale.t('platformTenantsDetail.campNameRequired'), icon: 'none' });
    return;
  }
  if (campEnabled.value && !campTplIds.value.length) {
    uni.showToast({ title: locale.t('platformTenantsDetail.campTplRequired'), icon: 'none' });
    return;
  }
  if (campEnabled.value && !campEndDate.value) {
    uni.showToast({ title: locale.t('platformTenantsDetail.campEndRequired'), icon: 'none' });
    return;
  }
  try {
    await updateTenant(channelId.value, {
      couponCampaign: JSON.stringify({
        enabled: campEnabled.value,
        name: campText(campNameZh.value, campNameEn.value),
        subtitle: campText(campSubZh.value, campSubEn.value),
        rules: campText(campRulesZh.value, campRulesEn.value),
        startsAt: campIso(campStartDate.value, campStartTime.value),
        endsAt: campIso(campEndDate.value, campEndTime.value, true),
        templateIds: campTplIds.value.map(Number),
      }),
    });
    uni.showToast({ title: locale.t('platformTenantsDetail.campUpdated'), icon: 'none' });
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.saveFailed')), icon: 'none' });
  }
}

/** couponCampaign JSON → 表单回显（坏 JSON 静默忽略，保持空表单） */
function hydrateCampaign(raw: string | null | undefined) {
  if (!raw) return;
  let cfg: any = null;
  try { cfg = JSON.parse(raw); } catch { return; }
  if (!cfg || typeof cfg !== 'object') return;
  campEnabled.value = cfg.enabled !== false;
  const pickText = (v: any, lang: 'zh' | 'en') =>
    (typeof v === 'string' ? (lang === 'zh' ? v : '') : (v?.[lang] ?? ''));
  campNameZh.value = pickText(cfg.name, 'zh');
  campNameEn.value = pickText(cfg.name, 'en');
  campSubZh.value = pickText(cfg.subtitle, 'zh');
  campSubEn.value = pickText(cfg.subtitle, 'en');
  campRulesZh.value = pickText(cfg.rules, 'zh');
  campRulesEn.value = pickText(cfg.rules, 'en');
  const split = (iso: string | null | undefined) => {
    if (!iso) return ['', ''];
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return ['', ''];
    const pad = (n: number) => String(n).padStart(2, '0');
    return [`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, `${pad(d.getHours())}:${pad(d.getMinutes())}`];
  };
  [campStartDate.value, campStartTime.value] = split(cfg.startsAt);
  [campEndDate.value, campEndTime.value] = split(cfg.endsAt);
  campTplIds.value = Array.isArray(cfg.templateIds) ? cfg.templateIds.map(String) : [];
}

onLoad((q: any) => { channelId.value = q.id ?? q.name ?? ''; });
onShow(() => { if (channelId.value) loadAll(); });

async function loadAll() {
  await Promise.all([loadTenant(), loadAdmins(), loadRoles()]);
}
async function loadTenant() {
  try {
    const t = await fetchTenant(channelId.value);
    tenantName.value = t.name || '';
    tenantDomain.value = t.domain || '';
    tenantCode.value = t.code;
    tenantNo.value = t.tenantNo ?? null;
    tenantIndustry.value = t.industryType ?? null;
    tenantStorefrontMode.value = t.storefrontMode ?? 'normal';
    tenantStorefrontLayout.value = t.storefrontHomeLayout ?? 'floors';
    tenantFloorGroups.value = t.couponFloorGroups ?? '';
    firstBuyYuan.value = t.firstBuyDiscount ? String(t.firstBuyDiscount / 100) : '';
    hydrateBillpay(t);
    hydrateCampaign(t.couponCampaign);
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.loadFailed')), icon: 'none' });
  }
}
async function loadAdminAndRoles() {
  await Promise.all([loadAdmins(), loadRoles()]);
}
async function loadAdmins() {
  admins.value = await fetchTenantAdministrators(channelId.value);
}
async function loadRoles() {
  roles.value = await fetchTenantRoles(channelId.value);
}

// 保存租户名（改名）
async function saveName() {
  const name = tenantName.value.trim();
  if (!name) { uni.showToast({ title: locale.t('platformTenantsDetail.requireShopName'), icon: 'none' }); return; }
  try {
    await updateTenant(channelId.value, { name });
    uni.showToast({ title: locale.t('platformTenantsDetail.nameUpdated'), icon: 'none' });
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.saveFailed')), icon: 'none' });
  }
}

// 保存默认外网域名
async function saveDomain() {
  const domain = tenantDomain.value.trim();
  if (domain && /^https?:\/\//i.test(domain)) {
    uni.showToast({ title: locale.t('platformTenantsDetail.domainPrefix'), icon: 'none' });
    return;
  }
  try {
    await updateTenant(channelId.value, { domain: domain || undefined });
    uni.showToast({ title: locale.t('platformTenantsDetail.domainUpdated'), icon: 'none' });
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.saveFailed')), icon: 'none' });
  }
}

// 重置管理员密码为随机一次性口令，并弹窗展示本次明文
function onResetPwd(m: TenantMemberItem) {
  uni.showModal({
    title: locale.t('platformTenantsDetail.resetTitle'),
    content: locale.t('platformTenantsDetail.resetContent').replace('{name}', m.displayName || m.administratorId),
    confirmText: locale.t('platformTenantsDetail.resetBtn'),
    confirmColor: '#e64340',
    success: async (r) => {
      if (!r.confirm) return;
      try {
        const pwd = await resetTenantAdministratorPassword(m.id);
        if (pwd) {
          pwdInfo.value = { account: m.emailAddress || m.displayName || m.administratorId, password: pwd };
          pwdPop.value = true;
        } else {
          uni.showToast({ title: locale.t('platformTenantsDetail.resetDone'), icon: 'none' });
        }
      } catch (err: any) {
        uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.resetFailed')), icon: 'none' });
      }
    },
  });
}

// 添加管理员表单弹层
const showAdd = ref(false);
const addMode = ref<'create' | 'link'>('create');
const addForm = ref({ emailAddress: '', displayName: '', phone: '', roleIds: [] as string[] });
// 关联已有账号模式
const linkKeyword = ref('');
const candidates = ref<AdminSearchCandidate[]>([]);
const searched = ref(false);
const selectedAdminId = ref('');
const showRolePick = ref(false);
const selectedRoleNames = computed(() =>
  roles.value.filter((r) => addForm.value.roleIds.includes(r.id)).map((r) => r.description || r.code),
);
const pwdPop = ref(false);
const pwdInfo = ref({ account: '', password: '' });

function switchMode(mode: 'create' | 'link') {
  addMode.value = mode;
  if (mode === 'create') {
    linkKeyword.value = '';
    candidates.value = [];
    searched.value = false;
    selectedAdminId.value = '';
  } else {
    addForm.value.emailAddress = '';
    selectedAdminId.value = '';
  }
}

function onAddAdmin() {
  addMode.value = 'create';
  addForm.value = { emailAddress: '', displayName: '', phone: '', roleIds: [] };
  linkKeyword.value = '';
  candidates.value = [];
  searched.value = false;
  selectedAdminId.value = '';
  showAdd.value = true;
}
function toggleRole(id: string) {
  const i = addForm.value.roleIds.indexOf(id);
  if (i >= 0) addForm.value.roleIds.splice(i, 1);
  else addForm.value.roleIds.push(id);
}
async function doSearch() {
  const kw = linkKeyword.value.trim();
  if (!kw) { uni.showToast({ title: locale.t('platformTenantsDetail.searchRequired'), icon: 'none' }); return; }
  try {
    candidates.value = await searchTenantAdmins(channelId.value, kw);
    searched.value = true;
    selectedAdminId.value = '';
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.searchFailed')), icon: 'none' });
  }
}
async function submitAdd() {
  if (addMode.value === 'link') return submitLink();
  const email = addForm.value.emailAddress.trim();
  if (!email) { uni.showToast({ title: locale.t('platformTenantsDetail.emailRequired'), icon: 'none' }); return; }
  try {
    // 不传密码：后端生成随机强口令并标记首次登录强制改密，initialPassword 仅本次返回展示一次
    const pwd = await createTenantAdministrator(channelId.value, {
      emailAddress: email,
      roleIds: addForm.value.roleIds,
      displayName: addForm.value.displayName.trim() || email,
      phone: addForm.value.phone.trim() || undefined,
    });
    showAdd.value = false;
    if (pwd) {
      pwdInfo.value = { account: email, password: pwd };
      pwdPop.value = true;
    } else {
      uni.showToast({ title: locale.t('platformTenantsDetail.added'), icon: 'none' });
    }
    loadAdminAndRoles();
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.addFailed')), icon: 'none' });
  }
}
async function submitLink() {
  if (!selectedAdminId.value) { uni.showToast({ title: locale.t('platformTenantsDetail.selectLink'), icon: 'none' }); return; }
  if (!addForm.value.roleIds.length) { uni.showToast({ title: locale.t('platformTenantsDetail.selectRole'), icon: 'none' }); return; }
  try {
    await linkTenantMember(channelId.value, {
      administratorId: selectedAdminId.value,
      roleIds: addForm.value.roleIds,
      displayName: addForm.value.displayName.trim() || undefined,
      phone: addForm.value.phone.trim() || undefined,
      remark: undefined,
    });
    showAdd.value = false;
    uni.showToast({ title: locale.t('platformTenantsDetail.linked'), icon: 'none' });
    loadAdminAndRoles();
  } catch (err: any) {
    if (/ALREADY_IN_CHANNEL/.test(graphQlErrorMsg(err, ''))) {
      uni.showToast({ title: locale.t('platformTenantsDetail.alreadyInTenant'), icon: 'none' });
    } else {
      uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.linkFailed')), icon: 'none' });
    }
  }
}

function onToggleAdmin(m: TenantMemberItem, e: any) {
  uni.showModal({
    title: e.detail.value ? locale.t('platformTenantsDetail.enableTitle') : locale.t('platformTenantsDetail.disableTitle'),
    content: locale.t('platformTenantsDetail.toggleContent').replace('{action}', locale.t(e.detail.value ? 'platformTenantsDetail.enableAction' : 'platformTenantsDetail.disableAction')),
    success: async (r) => {
      if (!r.confirm) return loadAdmins();
      try {
        await setTenantAdministratorEnabled(m.id, e.detail.value as boolean);
        m.enabled = e.detail.value as boolean;
        uni.showToast({ title: locale.t('platformTenantsDetail.updated'), icon: 'none' });
      } catch (err: any) {
        uni.showToast({ title: err?.message || locale.t('platformTenantsDetail.opFailed'), icon: 'none' });
        loadAdmins();
      }
    },
  });
}
function onClearProducts() {
  uni.showModal({
    title: locale.t('platformTenantsDetail.clearConfirmTitle'),
    content: locale.t('platformTenantsDetail.clearConfirmContent'),
    confirmText: locale.t('platformTenantsDetail.clearBtnConfirm'),
    confirmColor: '#e64340',
    success: async (r) => {
      if (!r.confirm) return;
      try {
        const n = await clearTenantProducts(channelId.value);
        uni.showToast({ title: locale.t('platformTenantsDetail.clearedProducts').replace('{n}', n), icon: 'none' });
      } catch (err: any) {
        uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenantsDetail.clearFailed')), icon: 'none' });
      }
    },
  });
}
function onAddRole() {
  uni.navigateTo({ url: `/pages/platform/roles/index?channelId=${channelId.value}` });
}
function onEditRole(r: RoleItem) {
  uni.navigateTo({ url: `/pages/platform/roles/index?channelId=${channelId.value}` });
}
</script>
<style lang="scss" scoped>
.page { padding: 24rpx; }
.tabs { display: flex; gap: 12rpx; margin-bottom: 20rpx; }
.tab { padding: 12rpx 30rpx; background: #fff; border-radius: 999rpx; font-size: 26rpx; color: #666; }
.tab.on { background: $pm-info; color: #fff; }
.card { background: #fff; border-radius: 20rpx; padding: 24rpx; }
.danger-card { margin-bottom: 20rpx; border: 1px solid #ffe2e2; background: #fffafa; }
.danger-info { flex: 1; }
.danger-info .name { display: block; font-size: 28rpx; font-weight: 600; color: #e64340; }
.danger-info .sub { display: block; font-size: 22rpx; color: #b05757; margin-top: 6rpx; }
.danger-btn { flex: 0 0 auto; padding: 10rpx 30rpx; background: #e64340; color: #fff; border-radius: 999rpx; font-size: 26rpx; }
.head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.title { font-size: 30rpx; font-weight: 700; }
.sub-info { font-size: 24rpx; color: #999; }
.head-btn { flex: 0 0 auto; padding: 8rpx 26rpx; background: $pm-info; color: #fff; border-radius: 999rpx; font-size: 26rpx; }
.save-row { display: flex; align-items: center; gap: 16rpx; }
.save-row .input { flex: 1; }
.save-btn { flex: 0 0 auto; padding: 0 30rpx; line-height: 2.4; border-radius: 12rpx; background: $pm-info; }
.save-row picker { flex: 1; min-width: 0; }
.picker-val { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tip { display: block; margin-top: 8rpx; font-size: 22rpx; color: #bbb; }
.warn-link { color: #e64340; flex: 0 0 auto; }
.row { display: flex; align-items: center; }
.between { justify-content: space-between; }
.item { display: flex; align-items: center; gap: 16rpx; padding: 20rpx 0; border-bottom: 1px solid #f2f2f2; }
.item.col { flex-direction: column; align-items: stretch; gap: 8rpx; }
.info { flex: 1; }
.name { flex: 1; font-size: 28rpx; font-weight: 600; }
.sub { display: block; font-size: 22rpx; color: #999; margin-top: 4rpx; }
.link { color: $pm-info; font-size: 26rpx; }
.empty { text-align: center; color: #bbb; padding: 40rpx 0; font-size: 26rpx; }
.mask { position: fixed; inset: 0; background: rgba(0, 0, 0, .5); display: flex; align-items: center; justify-content: center; z-index: 99; }
.pop { width: 600rpx; background: #fff; border-radius: 20rpx; padding: 40rpx; }
.pop-title { display: block; font-size: 32rpx; font-weight: 700; text-align: center; margin-bottom: 24rpx; }
.mode-tabs { display: flex; gap: 12rpx; margin-bottom: 24rpx; background: #f2f2f2; border-radius: 12rpx; padding: 6rpx; }
.mode-tab { flex: 1; text-align: center; padding: 12rpx 0; font-size: 26rpx; color: #666; border-radius: 10rpx; }
.mode-tab.on { background: #fff; color: $pm-info; font-weight: 600; }
.search-row { display: flex; gap: 16rpx; }
.link-search { flex: 1; }
.link-btn { flex: 0 0 auto; padding: 0 30rpx; line-height: 2.4; border-radius: 12rpx; }
.cand-list { max-height: 320rpx; overflow-y: auto; border: 1px solid #eee; border-radius: 12rpx; }
.cand-item { display: flex; align-items: center; gap: 12rpx; padding: 18rpx 20rpx; border-bottom: 1px solid #f2f2f2; }
.cand-item:last-child { border-bottom: none; }
.cand-item.on { background: #f2f7ff; }
.cand-info { flex: 1; }
.cand-info .name { display: block; font-size: 28rpx; font-weight: 600; }
.cand-info .sub { display: block; font-size: 22rpx; color: #999; margin-top: 4rpx; }
.cand-tag { font-size: 20rpx; color: #e64340; background: #fdeeee; border-radius: 999rpx; padding: 4rpx 14rpx; }
.hint { padding: 24rpx 0; }
.field { margin-bottom: 24rpx; }
.req { color: #e64340; }
.label { display: block; font-size: 26rpx; color: #333; margin-bottom: 8rpx; }
.input { border: 1px solid #eee; border-radius: 12rpx; padding: 16rpx 20rpx; font-size: 28rpx; }
.pick-trigger { display: flex; align-items: center; justify-content: space-between; gap: 12rpx; border: 1px solid #eee; border-radius: 12rpx; padding: 16rpx 20rpx; }
.pick-trigger .ph { color: #bbb; font-size: 26rpx; }
.pick-trigger .arrow { color: #999; font-size: 24rpx; }
.pick-tags { display: flex; flex-wrap: wrap; gap: 8rpx; flex: 1; }
.pick-tag { background: #eef4ff; color: $pm-info; border-radius: 999rpx; padding: 4rpx 16rpx; font-size: 22rpx; }
.pick-list { max-height: 480rpx; overflow-y: auto; margin-bottom: 8rpx; }
.pick-item { display: flex; align-items: center; justify-content: space-between; padding: 22rpx 8rpx; border-bottom: 1px solid #f2f2f2; }
.pick-item-name { font-size: 28rpx; color: #333; }
.pick-item-name.on { color: $pm-info; font-weight: 600; }
.check { width: 36rpx; height: 36rpx; border-radius: 50%; border: 1px solid #ddd; color: #fff; font-size: 22rpx; text-align: center; line-height: 36rpx; }
.check.on { background: $pm-info; border-color: $pm-info; }
/* 倒计时活动位：时间窗 picker 行 */
.save-row.wrap { flex-wrap: wrap; }
/* 券店楼层分组 JSON 文本域：等宽小字号 + 最小高度，长 JSON 可读可编辑 */
.floor-groups-input { flex: 1; min-height: 110rpx; font-size: 24rpx; line-height: 1.5; font-family: monospace; word-break: break-all; }
.save-row .picker-val { min-width: 170rpx; text-align: center; font-size: 26rpx; white-space: nowrap; }
.save-row .arrow-sep { color: #999; font-size: 26rpx; align-self: center; }
.actions { display: flex; gap: 24rpx; margin-top: 8rpx; }
.btn { flex: 1; border-radius: 40rpx; font-size: 28rpx; background: #4f8cff; color: #fff; line-height: 2.4; }
.ghost { background: #f2f2f2; color: #666; }
</style>