<template>
  <view class="page">
    <view class="card slots-card">
      <view class="slots-head">
        <text class="title">{{ $t('platformTenants.slotsTitle') }}</text>
        <text class="slots-meta">{{ $t('platformTenants.slotsUsed').replace('{used}', used).replace('{capacity}', capacity) }}</text>
      </view>
      <view class="slots-grid">
        <view
          v-for="s in slots"
          :key="s.no"
          class="slot"
          :class="{ on: s.occupied, off: !s.occupied }"
          @tap="s.occupied && s.tenantId && goDetailById(s.tenantId, s.name)"
        >
          <text class="slot-no">#{{ s.no }}</text>
          <text class="slot-name">{{ s.occupied ? (s.name || '—') : $t('platformTenants.reserved') }}</text>
        </view>
      </view>
      <view class="slots-tip">{{ $t('platformTenants.slotsTip').replace('{capacity}', capacity) }}</view>
    </view>

    <view class="card maint-card">
      <view class="row head">
        <text class="title">{{ $t('platformTenants.maintTitle') }}</text>
        <text class="head-btn" @tap="saveMaintenance">
          {{ maintSaving ? $t('platformTenants.maintSaving') : $t('platformTenants.maintSave') }}
        </text>
      </view>
      <text class="maint-hint">{{ $t('platformTenants.maintHint') }}</text>
      <view class="maint-batch">
        <view class="maint-batch__row">
          <input class="input maint-in" type="digit" v-model="batch.rating" :placeholder="$t('platformTenants.maintRating')" />
          <input class="input maint-in" v-model="batch.businessHours" :placeholder="$t('platformTenants.maintHours')" />
          <input class="input maint-in" type="digit" v-model="batch.minPrice" :placeholder="$t('platformTenants.maintMinPrice')" />
          <input class="input maint-in" type="digit" v-model="batch.deliveryFee" :placeholder="$t('platformTenants.maintDeliveryFee')" />
          <input class="input maint-in" type="digit" v-model="batch.freeShippingThreshold" :placeholder="$t('platformTenants.maintFreeShipping')" />
          <input class="input maint-in" type="digit" v-model="batch.serviceRadius" :placeholder="$t('platformTenants.maintRadius')" />
          <input class="input maint-in" type="digit" v-model="batch.monthlySales" :placeholder="$t('platformTenants.maintMonthlySales')" />
          <text class="maint-apply" @tap="applyBatch">{{ $t('platformTenants.maintApply') }}</text>
        </view>
        <view class="maint-batch__row">
          <text class="maint-select" @tap="toggleAll">
            {{ allSelected ? $t('platformTenants.maintUnselectAll') : $t('platformTenants.maintSelectAll') }}
          </text>
          <text class="maint-count">{{ $t('platformTenants.maintSelected').replace('{n}', String(selectedIds.length)) }}</text>
        </view>
      </view>
      <view class="maint-list">
        <view v-for="t in tenants" :key="t.id" class="maint-row">
          <view class="maint-row__head">
            <view class="maint-check" :class="{ on: selectedIds.includes(t.id) }" @tap="toggleSelect(t.id)">
              {{ selectedIds.includes(t.id) ? '✓' : '' }}
            </view>
            <text class="maint-name">{{ t.name }}</text>
            <text class="maint-code">#{{ t.tenantNo ?? '—' }} · {{ t.code }}</text>
          </view>
          <view class="maint-row__fields">
            <input class="input maint-in" type="digit" v-model="draft[t.id].rating" :placeholder="$t('platformTenants.maintRating')" />
            <input class="input maint-in" v-model="draft[t.id].businessHours" :placeholder="$t('platformTenants.maintHours')" />
            <input class="input maint-in" type="digit" v-model="draft[t.id].minPrice" :placeholder="$t('platformTenants.maintMinPrice')" />
            <input class="input maint-in" type="digit" v-model="draft[t.id].deliveryFee" :placeholder="$t('platformTenants.maintDeliveryFee')" />
            <input class="input maint-in" type="digit" v-model="draft[t.id].freeShippingThreshold" :placeholder="$t('platformTenants.maintFreeShipping')" />
            <input class="input maint-in" type="digit" v-model="draft[t.id].serviceRadius" :placeholder="$t('platformTenants.maintRadius')" />
            <input class="input maint-in" type="digit" v-model="draft[t.id].monthlySales" :placeholder="$t('platformTenants.maintMonthlySales')" />
          </view>
        </view>
        <view v-if="!tenants.length" class="empty">{{ $t('platformTenants.empty') }}</view>
      </view>
      <text v-if="maintErr" class="maint-err">{{ maintErr }}</text>
    </view>

    <view class="card">
      <view class="row head">
        <text class="title">{{ $t('platformTenants.listTitle') }}</text>
        <text class="head-btn" @tap="onCreate">{{ $t('platformTenants.createBtn') }}</text>
      </view>
      <view class="filter">
        <text
          v-for="f in FILTERS"
          :key="f.key"
          class="filter__item"
          :class="{ active: filterKey === f.key }"
          @tap="filterKey = f.key"
        >
          {{ $t(f.labelKey) }} {{ countOf(f.key) }}
        </text>
      </view>
      <view class="item" v-for="t in filteredTenants" :key="t.id">
        <view class="info">
          <text class="name">{{ t.name }}</text>
          <text class="sub">
            #{{ t.tenantNo ?? '—' }} · {{ t.code }} ·
            <text v-if="t.isOfficial" class="tag official">{{ $t('platformTenants.official') }}</text>
            <template v-else>
              <text class="tag third" :class="t.merchantStatus || 'active'">
                {{ merchantLabel(t.merchantStatus) }}
              </text>
            </template>
          </text>
        </view>
        <switch :checked="t.enabled" color="#4f8cff" @change="onToggle(t, $event)" />
        <text class="link" @tap="goDetail(t)">{{ $t('platformTenants.manage') }}</text>
      </view>
      <view v-if="!filteredTenants.length" class="empty">{{ $t('platformTenants.empty') }}</view>
    </view>
  </view>

  <view class="mask" v-if="showCreate" @tap="showCreate = false">
    <view class="pop" @tap.stop>
      <text class="pop-title">{{ $t('platformTenants.createTitle') }}</text>
      <view class="field">
        <text class="label">{{ $t('platformTenants.shopName') }} <text class="req">*</text></text>
        <input class="input" v-model="form.name" :placeholder="$t('platformTenants.shopNamePh')" />
      </view>
      <view class="field row">
        <text class="label">{{ $t('platformTenants.tenantNo') }}</text>
        <text class="auto-val">{{ $t('platformTenants.autoGenerate') }}</text>
      </view>
      <view class="field row">
        <text class="label">{{ $t('platformTenants.official') }}</text>
        <switch :checked="form.isOfficial" color="#4f8cff" @change="form.isOfficial = $event.detail.value" />
      </view>
      <view class="actions">
        <button class="btn ghost" @tap="showCreate = false">{{ $t('platformTenants.cancel') }}</button>
        <button class="btn" @tap="submitCreate">{{ $t('platformTenants.create') }}</button>
      </view>
    </view>
  </view>
</template>
<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue';
import { fetchTenants, setTenantEnabled, createTenant, updateTenant, fetchTenantSlots, type TenantItem, type TenantSlotItem } from '../../../apis/tenant-admin';
import { graphQlErrorMsg } from '../../../apis/client';
import { useLocaleStore } from '../../../stores/localeStore';

const locale = useLocaleStore();

const tenants = ref<TenantItem[]>([]);
const showCreate = ref(false);
const form = ref({ name: '', isOfficial: false });
const slots = ref<TenantSlotItem[]>([]);
const used = ref(0);
const capacity = ref(20);

// 按平台首页四大类筛选（与 C 端 industryGroup 同口径）
type GroupKey = 'all' | 'food' | 'leisure' | 'life' | 'other';
const FILTERS: Array<{ key: GroupKey; labelKey: string }> = [
  { key: 'all', labelKey: 'platformTenants.filterAll' },
  { key: 'food', labelKey: 'platformTenantsDetail.industryGroup_food' },
  { key: 'leisure', labelKey: 'platformTenantsDetail.industryGroup_leisure' },
  { key: 'life', labelKey: 'platformTenantsDetail.industryGroup_life' },
  { key: 'other', labelKey: 'platformTenantsDetail.industryGroup_other' },
];
const INDUSTRY_GROUP_MAP: Record<string, Exclude<GroupKey, 'all'>> = {
  catering: 'food',
  entertainment: 'leisure',
  beauty: 'leisure',
  hotel: 'leisure',
  service: 'life',
  education: 'life',
  retail: 'other',
  fresh: 'other',
  other: 'other',
};
const filterKey = ref<GroupKey>('all');
function groupOf(t: TenantItem): Exclude<GroupKey, 'all'> {
  if (!t.industryType) return 'food';
  return INDUSTRY_GROUP_MAP[t.industryType] || 'other';
}
const filteredTenants = computed(() =>
  filterKey.value === 'all' ? tenants.value : tenants.value.filter(t => groupOf(t) === filterKey.value),
);
function countOf(key: GroupKey): number {
  return key === 'all' ? tenants.value.length : tenants.value.filter(t => groupOf(t) === key).length;
}

async function load() {
  const res = await fetchTenants();
  tenants.value = res.items;
  rebuildDraft();
  try {
    const s = await fetchTenantSlots();
    slots.value = s.slots;
    used.value = s.used;
    capacity.value = s.capacity;
  } catch {
    slots.value = [];
  }
}
function goDetailById(id: string, name?: string | null) {
  uni.navigateTo({ url: `/pages/platform/tenants/detail?id=${id}&name=${encodeURIComponent(name || '')}` });
}
function onToggle(t: TenantItem, e: any) {
  const enabled = e.detail.value as boolean;
  uni.showModal({
    title: enabled ? locale.t('platformTenants.enableTitle') : locale.t('platformTenants.disableTitle'),
    content: locale.t('platformTenants.toggleContent')
      .replace('{action}', locale.t(enabled ? 'platformTenants.enableAction' : 'platformTenants.disableAction'))
      .replace('{name}', t.name),
    success: async (r) => {
      if (!r.confirm) return load();
      try {
        await setTenantEnabled(t.id, enabled);
        t.enabled = enabled;
        uni.showToast({ title: locale.t('platformTenants.updated'), icon: 'none' });
      } catch (err: any) {
        uni.showToast({ title: err?.message || locale.t('platformTenants.opFailed'), icon: 'none' });
        load();
      }
    },
  });
}
function onCreate() { form.value = { name: '', isOfficial: false }; showCreate.value = true; }
async function submitCreate() {
  const name = form.value.name.trim();
  if (!name) { uni.showToast({ title: locale.t('platformTenants.requireName'), icon: 'none' }); return; }
  try {
    await createTenant({ name, isOfficial: form.value.isOfficial });
    uni.showToast({ title: locale.t('platformTenants.created'), icon: 'none' });
    showCreate.value = false;
    load();
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('platformTenants.createFailed')), icon: 'none' });
  }
}
function goDetail(t: TenantItem) {
  uni.navigateTo({ url: `/pages/platform/tenants/detail?id=${t.id}&name=${encodeURIComponent(t.name)}` });
}
function merchantLabel(s?: string | null): string {
  if (!s || s === 'active') return locale.t('platformTenants.merchantActive');
  return s === 'pending' ? locale.t('platformTenants.merchantPending') : s === 'disabled' ? locale.t('platformTenants.merchantDisabled') : locale.t('platformTenants.merchantOther').replace('{status}', s);
}
// ===== 批量维护：评分 / 营业时间 / 起送价 =====
type MaintDraft = {
  rating: string;
  businessHours: string;
  minPrice: string;
  deliveryFee: string;
  freeShippingThreshold: string;
  serviceRadius: string;
  monthlySales: string;
};
const draft = ref<Record<string, MaintDraft>>({});
const selectedIds = ref<string[]>([]);
const batch = ref<MaintDraft>({
  rating: '',
  businessHours: '',
  minPrice: '',
  deliveryFee: '',
  freeShippingThreshold: '',
  serviceRadius: '',
  monthlySales: '',
});
const maintSaving = ref(false);
const maintErr = ref('');

const allSelected = computed(
  () => tenants.value.length > 0 && selectedIds.value.length === tenants.value.length,
);

/** 由租户列表回填逐行草稿（评分原值、营业时间、起送价分转元） */
function rebuildDraft() {
  const next: Record<string, MaintDraft> = {};
  for (const t of tenants.value) {
    next[t.id] = {
      rating: t.rating != null ? String(t.rating) : '',
      businessHours: t.businessHours ?? '',
      minPrice: t.minOrderAmount ? String(t.minOrderAmount / 100) : '',
      deliveryFee: t.deliveryFee != null ? String(t.deliveryFee) : '',
      freeShippingThreshold: t.freeShippingThreshold != null ? String(t.freeShippingThreshold) : '',
      serviceRadius: t.serviceRadiusMeters != null ? String(t.serviceRadiusMeters) : '',
      monthlySales: t.monthlySales != null ? String(t.monthlySales) : '',
    };
  }
  draft.value = next;
  const ids = new Set(tenants.value.map((t) => t.id));
  selectedIds.value = selectedIds.value.filter((id) => ids.has(id));
}

function toggleSelect(id: string) {
  const i = selectedIds.value.indexOf(id);
  if (i >= 0) selectedIds.value.splice(i, 1);
  else selectedIds.value.push(id);
}

function toggleAll() {
  selectedIds.value = allSelected.value ? [] : tenants.value.map((t) => t.id);
}

/** 批量套用：只写入「已填写」的列，留空表示不修改该列 */
function applyBatch() {
  maintErr.value = '';
  if (!selectedIds.value.length) {
    uni.showToast({ title: locale.t('platformTenants.maintSelectFirst'), icon: 'none' });
    return;
  }
  const rating = batch.value.rating.trim();
  const hours = batch.value.businessHours.trim();
  const minPrice = batch.value.minPrice.trim();
  const deliveryFee = batch.value.deliveryFee.trim();
  const freeShippingThreshold = batch.value.freeShippingThreshold.trim();
  const serviceRadius = batch.value.serviceRadius.trim();
  const monthlySales = batch.value.monthlySales.trim();
  if (!rating && !hours && !minPrice && !deliveryFee && !freeShippingThreshold && !serviceRadius && !monthlySales) {
    uni.showToast({ title: locale.t('platformTenants.maintBatchEmpty'), icon: 'none' });
    return;
  }
  for (const id of selectedIds.value) {
    const row = draft.value[id];
    if (!row) continue;
    if (rating) row.rating = rating;
    if (hours) row.businessHours = hours;
    if (minPrice) row.minPrice = minPrice;
    if (deliveryFee) row.deliveryFee = deliveryFee;
    if (freeShippingThreshold) row.freeShippingThreshold = freeShippingThreshold;
    if (serviceRadius) row.serviceRadius = serviceRadius;
    if (monthlySales) row.monthlySales = monthlySales;
  }
  uni.showToast({ title: locale.t('platformTenants.maintApplied'), icon: 'none' });
}

/** 营业时间：HH:MM-HH:MM（允许跨天，如 18:00-02:00） */
const HOURS_RE = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;

type MaintNorm = {
  rating: number | null;
  businessHours: string | null;
  minOrderAmount: number | null;
  deliveryFee: number | null;
  freeShippingThreshold: number | null;
  serviceRadiusMeters: number | null;
  monthlySales: number | null;
};

/** 校验并归一化单行；返回 null 表示该列格式不合法 */
function normalizeRow(d: MaintDraft): MaintNorm | null {
  const ratingRaw = d.rating.trim();
  let rating: number | null = null;
  if (ratingRaw) {
    const n = Number(ratingRaw);
    if (!Number.isFinite(n) || n < 0 || n > 5) return null;
    rating = n;
  }
  const hoursRaw = d.businessHours.trim();
  let businessHours: string | null = null;
  if (hoursRaw) {
    if (!HOURS_RE.test(hoursRaw)) return null;
    businessHours = hoursRaw;
  }
  const priceRaw = d.minPrice.trim();
  let minOrderAmount: number | null = null;
  if (priceRaw) {
    const n = Number(priceRaw);
    if (!Number.isFinite(n) || n < 0) return null;
    minOrderAmount = Math.round(n * 100) || null;
  }
  const feeRaw = d.deliveryFee.trim();
  let deliveryFee: number | null = null;
  if (feeRaw) {
    const n = Number(feeRaw);
    if (!Number.isFinite(n) || n < 0) return null;
    deliveryFee = Math.round(n);
  }
  const freeRaw = d.freeShippingThreshold.trim();
  let freeShippingThreshold: number | null = null;
  if (freeRaw) {
    const n = Number(freeRaw);
    if (!Number.isFinite(n) || n < 0) return null;
    freeShippingThreshold = Math.round(n);
  }
  const radiusRaw = d.serviceRadius.trim();
  let serviceRadiusMeters: number | null = null;
  if (radiusRaw) {
    const n = Number(radiusRaw);
    if (!Number.isFinite(n) || n < 0) return null;
    serviceRadiusMeters = Math.round(n);
  }
  const salesRaw = d.monthlySales.trim();
  let monthlySales: number | null = null;
  if (salesRaw) {
    const n = Number(salesRaw);
    if (!Number.isFinite(n) || n < 0) return null;
    monthlySales = Math.round(n);
  }
  return { rating, businessHours, minOrderAmount, deliveryFee, freeShippingThreshold, serviceRadiusMeters, monthlySales };
}

/** 与原值比较，判断该行是否有修改 */
function isChanged(t: TenantItem, n: MaintNorm): boolean {
  const origRating = t.rating ?? null;
  const origHours = t.businessHours ?? null;
  const origMin = t.minOrderAmount || null;
  const origFee = t.deliveryFee ?? null;
  const origFree = t.freeShippingThreshold ?? null;
  const origRadius = t.serviceRadiusMeters ?? null;
  const origSales = t.monthlySales ?? null;
  return (
    n.rating !== origRating ||
    n.businessHours !== origHours ||
    n.minOrderAmount !== origMin ||
    n.deliveryFee !== origFee ||
    n.freeShippingThreshold !== origFree ||
    n.serviceRadiusMeters !== origRadius ||
    n.monthlySales !== origSales
  );
}

async function saveMaintenance() {
  if (maintSaving.value) return;
  maintErr.value = '';
  const pending: Array<{ t: TenantItem; n: MaintNorm }> = [];
  for (const t of tenants.value) {
    const d = draft.value[t.id];
    if (!d) continue;
    const n = normalizeRow(d);
    if (!n) {
      maintErr.value = locale
        .t('platformTenants.maintInvalid')
        .replace('{name}', t.name)
        .replace('{field}', locale.t('platformTenants.maintFieldHint'));
      return;
    }
    if (isChanged(t, n)) pending.push({ t, n });
  }
  if (!pending.length) {
    uni.showToast({ title: locale.t('platformTenants.maintNoChange'), icon: 'none' });
    return;
  }
  maintSaving.value = true;
  let done = 0;
  try {
    for (const { t, n } of pending) {
      await updateTenant(t.id, {
        rating: n.rating,
        businessHours: n.businessHours,
        minOrderAmount: n.minOrderAmount,
        deliveryFee: n.deliveryFee,
        freeShippingThreshold: n.freeShippingThreshold,
        serviceRadiusMeters: n.serviceRadiusMeters,
        monthlySales: n.monthlySales,
      });
      done += 1;
    }
    uni.showToast({ title: locale.t('platformTenants.maintSaved').replace('{n}', String(done)), icon: 'none' });
    await load();
  } catch (err: any) {
    maintErr.value = graphQlErrorMsg(err, locale.t('platformTenants.maintSaveFailed'));
    if (done) await load();
  } finally {
    maintSaving.value = false;
  }
}

onMounted(load);
</script>
<style lang="scss" scoped>
.page { padding: 24rpx; }
.card { background: #fff; border-radius: 20rpx; padding: 24rpx; }
.head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.title { font-size: 30rpx; font-weight: 700; }
.slots-card { margin-bottom: 20rpx; }
.slots-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.slots-meta { font-size: 26rpx; color: $pm-info; font-weight: 600; }
.slots-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14rpx; }
.slot { border-radius: 12rpx; padding: 14rpx 8rpx; text-align: center; }
.slot.on { background: #f0f5ff; border: 1px solid $pm-info; }
.slot.off { background: #fafafa; border: 1px dashed #d8d8d8; }
.slot-no { display: block; font-size: 24rpx; color: #999; font-weight: 600; }
.slot.on .slot-no { color: $pm-info; }
.slot-name { display: block; font-size: 20rpx; color: #666; margin-top: 4rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.slot.on .slot-name { color: #333; }
.slot.off .slot-name { color: #bbb; }
.slots-tip { margin-top: 14rpx; font-size: 20rpx; color: #999; line-height: 1.6; }
.head-btn { flex: 0 0 auto; padding: 8rpx 26rpx; background: $pm-info; color: #fff; border-radius: 999rpx; font-size: 26rpx; }
.filter { display: flex; flex-wrap: wrap; gap: 12rpx; margin-bottom: 12rpx; }
.filter__item { padding: 8rpx 22rpx; border-radius: 999rpx; background: #f5f7fb; color: #666; font-size: 24rpx; }
.filter__item.active { background: #eaf1ff; color: $pm-info; font-weight: 600; }
.item { display: flex; align-items: center; gap: 16rpx; padding: 20rpx 0; border-bottom: 1px solid #f2f2f2; }
.info { flex: 1; }
.name { display: block; font-size: 28rpx; font-weight: 600; }
.sub { display: block; font-size: 22rpx; color: #999; margin-top: 6rpx; }
.tag { display: inline-flex; align-items: center; margin-left: 4rpx; padding: 0 12rpx; border-radius: 999rpx; font-size: 20rpx; }
.tag.official { background: #f0f5ff; color: $pm-info; }
.tag.third { background: #f6ffed; color: #52c41a; }
.tag.third.pending { background: #fff7e6; color: #f59e0b; }
.tag.third.disabled { background: #f2f2f2; color: #999; }
.link { color: $pm-info; font-size: 26rpx; }
.empty { text-align: center; color: #bbb; padding: 40rpx 0; font-size: 26rpx; }
/* 批量维护：评分 / 营业时间 / 起送价 */
.maint-card { margin-bottom: 20rpx; }
.maint-hint { display: block; font-size: 22rpx; color: #999; line-height: 1.6; margin-bottom: 16rpx; }
.maint-batch { background: #f7f9ff; border-radius: 14rpx; padding: 16rpx; margin-bottom: 16rpx; }
.maint-batch__row { display: flex; align-items: center; gap: 12rpx; flex-wrap: wrap; }
.maint-batch__row + .maint-batch__row { margin-top: 12rpx; }
.maint-in { flex: 1; min-width: 160rpx; font-size: 24rpx; padding: 12rpx 16rpx; }
.maint-apply { flex: 0 0 auto; padding: 12rpx 24rpx; border-radius: 999rpx; background: $pm-info; color: #fff; font-size: 24rpx; }
.maint-select { font-size: 24rpx; color: $pm-info; }
.maint-count { font-size: 22rpx; color: #999; }
.maint-list { max-height: 720rpx; overflow-y: auto; }
.maint-row { padding: 16rpx 0; border-bottom: 1px solid #f2f2f2; }
.maint-row:last-child { border-bottom: none; }
.maint-row__head { display: flex; align-items: center; gap: 12rpx; margin-bottom: 10rpx; }
.maint-check { width: 36rpx; height: 36rpx; flex: 0 0 auto; border-radius: 50%; border: 1px solid #ddd; color: #fff; font-size: 22rpx; text-align: center; line-height: 36rpx; }
.maint-check.on { background: $pm-info; border-color: $pm-info; }
.maint-name { font-size: 26rpx; font-weight: 600; }
.maint-code { font-size: 22rpx; color: #999; }
.maint-row__fields { display: flex; gap: 12rpx; flex-wrap: wrap; }
.maint-err { display: block; margin-top: 12rpx; font-size: 22rpx; color: #e64340; }
.mask { position: fixed; inset: 0; background: rgba(0, 0, 0, .5); display: flex; align-items: center; justify-content: center; z-index: 99; }
.pop { width: 600rpx; background: #fff; border-radius: 20rpx; padding: 40rpx; }
.pop-title { display: block; font-size: 32rpx; font-weight: 700; text-align: center; margin-bottom: 24rpx; }
.field { margin-bottom: 24rpx; }
.req { color: #e64340; }
.label { display: block; font-size: 26rpx; color: #333; margin-bottom: 8rpx; }
.input { border: 1px solid #eee; border-radius: 12rpx; padding: 16rpx 20rpx; font-size: 28rpx; }
.auto-val { color: #999; font-size: 26rpx; }
.row { display: flex; justify-content: space-between; align-items: center; }
.actions { display: flex; gap: 24rpx; margin-top: 8rpx; }
.btn { flex: 1; border-radius: 40rpx; font-size: 28rpx; background: #4f8cff; color: #fff; line-height: 2.4; }
.ghost { background: #f2f2f2; color: #666; }
</style>