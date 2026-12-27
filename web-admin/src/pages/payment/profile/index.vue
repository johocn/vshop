<template>
  <view class="page">
    <view class="toolbar"><button class="add" @tap="onCreate">＋ {{ $t('paymentShipping.payment.profile.createNew') }}</button></view>

    <!-- 内联编辑面板 -->
    <view v-if="creating || editing" class="panel">
      <view class="panel-title">{{ editing ? $t('paymentShipping.payment.profile.editTitle') : $t('paymentShipping.payment.profile.newTitle') }}</view>

      <view class="field">
        <text class="label">{{ $t('paymentShipping.payment.profile.labelName') }}</text>
        <input class="ipt" v-model="form.name" :placeholder="$t('paymentShipping.payment.profile.placeholderName')" />
      </view>
      <view class="field">
        <text class="label">{{ $t('paymentShipping.payment.profile.labelCode') }}</text>
        <input class="ipt" v-model="form.code" :placeholder="$t('paymentShipping.payment.profile.placeholderCode')" />
      </view>
      <view class="field">
        <text class="label">{{ $t('paymentShipping.payment.profile.labelDesc') }}</text>
        <textarea class="area" v-model="form.description" :placeholder="$t('paymentShipping.payment.profile.placeholderOptional')"></textarea>
      </view>

      <view class="field">
        <text class="label">{{ $t('paymentShipping.payment.profile.labelMethods') }}</text>
        <button class="mini" @tap="onAddMethod">＋ {{ $t('paymentShipping.payment.profile.addMethod') }}</button>
      </view>

      <view class="methods" v-for="(e, i) in methodEntries" :key="e.paymentMethodId">
        <view class="method-row">
          <text class="method-code">{{ e.name }}</text>
          <text class="method-code-tag">{{ e.code }}</text>
          <text class="method-del" @tap="onRemoveMethod(i)">{{ $t('paymentShipping.payment.profile.remove') }}</text>
        </view>

        <view class="entry-ops">
          <button class="mini" @tap="onConfigInstallment(i)">{{ $t('paymentShipping.payment.profile.configInstallment') }}</button>
          <text v-if="e.options" class="options-preview">{{ optionsPreview(e.options) }}</text>
          <text v-else class="options-empty">{{ $t('paymentShipping.payment.profile.notConfigured') }}</text>
        </view>
      </view>

      <view v-if="isSuperAdmin" class="field row">
        <text class="label">{{ $t('paymentShipping.payment.profile.setGlobal') }}</text>
        <switch :checked="isGlobal" @change="isGlobal = $event.detail.value" color="#2563eb" style="transform: scale(0.8);" />
      </view>
      <view class="field row">
        <text class="label">{{ $t('paymentShipping.payment.profile.setTenantDefault') }}</text>
        <switch :checked="setDefault" :disabled="isGlobal" @change="setDefault = $event.detail.value" color="#2563eb" style="transform: scale(0.8);" />
      </view>

      <view class="panel-ops">
        <button class="btn ghost" @tap="onClose">{{ $t('paymentShipping.payment.profile.cancel') }}</button>
        <button class="btn main" @tap="onSave">{{ $t('paymentShipping.payment.profile.save') }}</button>
      </view>
    </view>

    <view class="section-title">{{ $t('paymentShipping.payment.profile.sectionMine') }}</view>
    <view class="card" v-for="s in myItems" :key="s.id">
      <view class="row">
        <view class="row-left">
          <text class="name">{{ s.name }}</text>
          <text v-if="s.isTenantDefault" class="default-badge">{{ $t('paymentShipping.payment.profile.default') }}</text>
          <text v-if="!s.enabled" class="off-badge">{{ $t('paymentShipping.payment.profile.disabled') }}</text>
          <text class="code">{{ s.code }}</text>
        </view>
        <switch :checked="s.enabled" color="#2563eb" style="transform: scale(.7);" @change="onToggle(s, $event)" />
      </view>
      <text class="desc">{{ s.description || '—' }}</text>
      <view class="ops">
        <text @tap="onEdit(s)">{{ $t('paymentShipping.payment.profile.edit') }}</text>
        <text v-if="!s.isTenantDefault" @tap="onSetDefault(s)">{{ $t('paymentShipping.payment.profile.setDefault') }}</text>
        <text class="del" @tap="onDel(s)">{{ $t('paymentShipping.payment.profile.del') }}</text>
      </view>
    </view>
    <view v-if="!myItems.length" class="empty">{{ $t('paymentShipping.payment.profile.empty') }}</view>

    <view class="section-title">{{ $t('paymentShipping.payment.profile.sectionGlobal') }}</view>
    <view class="hint">{{ $t('paymentShipping.payment.profile.globalHint') }}</view>
    <view class="card" v-for="s in globalItems" :key="s.id">
      <view class="row">
        <view class="row-left">
          <text class="name">{{ s.name }}</text>
          <text class="global-badge">{{ $t('paymentShipping.payment.profile.global') }}</text>
          <text v-if="!s.enabled" class="off-badge">{{ $t('paymentShipping.payment.profile.disabled') }}</text>
          <text class="code">{{ s.code }}</text>
        </view>
        <switch v-if="isSuperAdmin" :checked="s.enabled" color="#2563eb" style="transform: scale(.7);" @change="onToggle(s, $event)" />
      </view>
      <text class="desc">{{ s.description || '—' }}</text>
      <view class="ops" v-if="isSuperAdmin">
        <text @tap="onEdit(s)">{{ $t('paymentShipping.payment.profile.edit') }}</text>
        <text class="del" @tap="onDel(s)">{{ $t('paymentShipping.payment.profile.del') }}</text>
      </view>
      <view class="ops" v-else>
        <text class="import" @tap="onImportGlobal(s)">{{ $t('paymentShipping.payment.profile.importFromGlobal') }}</text>
      </view>
    </view>
    <view v-if="!globalItems.length" class="empty">{{ $t('paymentShipping.payment.profile.emptyGlobal') }}</view>
  </view>
</template>
<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue';
import {
  fetchPaymentProfiles, fetchPaymentMethods, createPaymentProfile,
  updatePaymentProfile, deletePaymentProfile, setTenantDefaultPaymentProfile,
  importGlobalPaymentProfile, PaymentProfileItem,
} from '../../../apis/payment-profile';
import { useAuthStore } from '../../../stores/authStore';
import { useLocaleStore } from '../../../stores/localeStore';

const locale = useLocaleStore();
const auth = useAuthStore();
const isSuperAdmin = computed(() => auth.isSuperAdmin);

interface MethodEntry {
  paymentMethodId: string;
  code: string;
  name: string;
  mode: string; // 'installment'
  options: Record<string, unknown> | null;
}

const items = ref<any[]>([]);
const myItems = computed(() => items.value.filter((s) => !s.isGlobal));
const globalItems = computed(() => items.value.filter((s) => s.isGlobal));
const methods = ref<{ id: string; code: string; name?: string }[]>([]);

const creating = ref(false);
const editing = ref(false);
const editingId = ref<string | null>(null);
const setDefault = ref(false);
const isGlobal = ref(false);

const form = ref({ name: '', code: '', description: '' });
const methodEntries = ref<MethodEntry[]>([]);

async function reload() {
  items.value = await fetchPaymentProfiles();
}
function loadMethods() {
  return fetchPaymentMethods().then((m) => { methods.value = m; });
}
onMounted(async () => {
  await Promise.all([reload(), loadMethods()]);
});

function onCreate() {
  creating.value = true;
  editing.value = false;
  editingId.value = null;
  form.value = { name: '', code: '', description: '' };
  methodEntries.value = [];
  setDefault.value = false;
  isGlobal.value = false;
}

function onEdit(s: PaymentProfileItem) {
  creating.value = false;
  editing.value = true;
  editingId.value = s.id;
  form.value = { name: s.name, code: s.code, description: s.description || '' };
  setDefault.value = false;
  isGlobal.value = s.isGlobal ?? false;
  const cfgs = (s.methodConfigs || []).reduce<Record<string, any>>((acc, c) => {
    acc[c.paymentMethodId] = c;
    return acc;
  }, {});
  const nameByCode = new Map(methods.value.map((m) => [m.code, (m.name || m.code)]));
  methodEntries.value = (s.paymentMethods || []).map((m: { id: string; code: string }) => {
    const cfg = cfgs[m.id];
    return {
      paymentMethodId: m.id,
      code: m.code,
      name: nameByCode.get(m.code) || m.code,
      mode: cfg?.mode || 'installment',
      options: cfg?.options ?? null,
    };
  });
}

function onClose() {
  creating.value = false;
  editing.value = false;
  editingId.value = null;
}

async function onAddMethod() {
  if (!methods.value.length) {
    uni.showToast({ title: locale.t('paymentShipping.payment.profile.needConfigMethods'), icon: 'none' });
    return;
  }
  const selected = new Set(methodEntries.value.map((e) => e.paymentMethodId));
  const avail = methods.value.filter((m) => !selected.has(m.id));
  if (!avail.length) {
    uni.showToast({ title: locale.t('paymentShipping.payment.profile.allAdded'), icon: 'none' });
    return;
  }
  uni.showActionSheet({
    itemList: avail.map((m) => m.name || m.code),
    success: (res) => {
      const m = avail[res.tapIndex];
      if (!m) return;
      methodEntries.value.push({ paymentMethodId: m.id, code: m.code, name: m.name || m.code, mode: 'installment', options: null });
    },
    fail: () => {},
  });
}

function onRemoveMethod(i: number) {
  methodEntries.value.splice(i, 1);
}

function optionsPreview(options: Record<string, unknown>): string {
  const s = JSON.stringify(options);
  return s.length > 30 ? s.slice(0, 30) + '…' : s;
}

function onConfigInstallment(i: number) {
  const e = methodEntries.value[i];
  if (!e) return;
  const oldText = e.options ? JSON.stringify(e.options) : '{}';
  uni.showModal({
    title: locale.t('paymentShipping.payment.profile.configInstallmentTitle').replace('{code}', e.code),
    editable: true,
    content: oldText,
    success: (r) => {
      if (!r.confirm) return;
      try {
        const parsed = JSON.parse(r.content);
        e.options = parsed;
        e.mode = 'installment';
      } catch (err) {
        uni.showToast({ title: locale.t('paymentShipping.payment.profile.jsonInvalid'), icon: 'none' });
      }
    },
  });
}

async function onSave() {
  if (!form.value.name.trim()) { uni.showToast({ title: locale.t('paymentShipping.payment.profile.requireName'), icon: 'none' }); return; }
  if (!form.value.code.trim()) { uni.showToast({ title: locale.t('paymentShipping.payment.profile.requireCode'), icon: 'none' }); return; }
  if (!methodEntries.value.length) { uni.showToast({ title: locale.t('paymentShipping.payment.profile.requireMethod'), icon: 'none' }); return; }

  const paymentMethodIds = methodEntries.value.map((e) => e.paymentMethodId);
  const methodConfigs = methodEntries.value.map((e) => ({
    paymentMethodId: e.paymentMethodId,
    mode: e.mode || 'installment',
    options: e.options ?? null,
  }));

  try {
    let id = editingId.value;
    const globalFlag = isSuperAdmin.value ? { isGlobal: isGlobal.value } : {};
    if (creating.value || id == null) {
      id = await createPaymentProfile({
        name: form.value.name.trim(),
        code: form.value.code.trim(),
        description: form.value.description,
        paymentMethodIds,
        methodConfigs,
        ...globalFlag,
      });
    } else {
      await updatePaymentProfile(id, {
        name: form.value.name.trim(),
        code: form.value.code.trim(),
        description: form.value.description,
        paymentMethodIds,
        methodConfigs,
        ...globalFlag,
      });
    }
    if (setDefault.value && id && !isGlobal.value) {
      await setTenantDefaultPaymentProfile(id);
    }
    creating.value = false;
    editing.value = false;
    editingId.value = null;
    await reload();
    uni.showToast({ title: locale.t('paymentShipping.payment.profile.saveSuccess') });
  } catch (err: any) {
    uni.showToast({ title: err?.message || locale.t('paymentShipping.payment.profile.saveFailed'), icon: 'none' });
  }
}

async function onSetDefault(s: PaymentProfileItem) {
  try {
    await setTenantDefaultPaymentProfile(s.id);
    await reload();
    uni.showToast({ title: locale.t('paymentShipping.payment.profile.setDefaultSuccess') });
  } catch (err: any) {
    uni.showToast({ title: err?.message || locale.t('paymentShipping.payment.profile.setDefaultFailed'), icon: 'none' });
  }
}

async function onImportGlobal(s: PaymentProfileItem) {
  try {
    await importGlobalPaymentProfile(s.id);
    await reload();
    uni.showToast({ title: locale.t('paymentShipping.payment.profile.importSuccess') });
  } catch (err: any) {
    uni.showToast({ title: err?.message || locale.t('paymentShipping.payment.profile.importFailed'), icon: 'none' });
  }
}

async function onToggle(s: PaymentProfileItem, e: any) {
  const enabled = Boolean(e.detail.value);
  try {
    await updatePaymentProfile(s.id, { enabled });
    s.enabled = enabled;
  } catch (err: any) {
    uni.showToast({ title: err?.message || locale.t('paymentShipping.payment.profile.opFailed'), icon: 'none' });
  }
}

function onDel(s: PaymentProfileItem) {
  uni.showModal({
    title: locale.t('paymentShipping.payment.profile.confirmDel'),
    content: locale.t('paymentShipping.payment.profile.confirmDelContent').replace('{name}', s.name),
    success: async (r) => {
      if (!r.confirm) return;
      try { await deletePaymentProfile(s.id); await reload(); } catch (e: any) { uni.showToast({ title: e?.message || locale.t('paymentShipping.payment.profile.delFailed'), icon: 'none' }); }
    },
  });
}
</script>
<style lang="scss" scoped>
.page { min-height: 100vh; background: $wa-bg; padding: 32rpx 32rpx 160rpx;
  .toolbar .add { width: 260rpx; background: $wa-accent; color: #fff; font-size: 28rpx; border-radius: $wa-radius; margin-bottom: 24rpx; }
  .section-title { font-size: 28rpx; color: $wa-ink; font-weight: 600; margin: 24rpx 0 12rpx; }
  .hint { background: #fff7f0; border: 1rpx solid #ffe0c4; color: #b05000; font-size: 24rpx; border-radius: $wa-radius; padding: 16rpx 20rpx; margin-bottom: 16rpx; }

  .panel { background: $wa-card; border-radius: $wa-radius; padding: 28rpx 32rpx; margin-bottom: 24rpx;
    .panel-title { font-size: 30rpx; color: $wa-ink; font-weight: 600; margin-bottom: 20rpx; }
    .field { margin-bottom: 18rpx;
      &.row { display: flex; align-items: center; justify-content: space-between; }
      .label { display: block; font-size: 26rpx; color: $wa-muted; margin-bottom: 10rpx; }
      .ipt { background: $wa-bg; border-radius: $wa-radius; padding: 16rpx 20rpx; font-size: 28rpx; color: $wa-ink; }
      .area { background: $wa-bg; border-radius: $wa-radius; padding: 16rpx 20rpx; font-size: 28rpx; color: $wa-ink; width: 100%; height: 120rpx; box-sizing: border-box; }
    }
    .mini { display: inline-block; width: auto; margin: 8rpx 0 0; padding: 0 28rpx; line-height: 56rpx; font-size: 26rpx; background: $wa-accent; color: #fff; border-radius: $wa-radius; }

    .methods { border: 1rpx solid $wa-rule; border-radius: $wa-radius; padding: 20rpx; margin-bottom: 16rpx;
      .method-row { display: flex; align-items: center; justify-content: space-between;
        .method-code { font-size: 28rpx; color: $wa-ink; font-weight: 500; }
        .method-code-tag { font-size: 22rpx; color: $wa-muted; margin-left: 12rpx; }
        .method-del { font-size: 24rpx; color: #e64340; }
      }
      .entry-ops { margin-top: 16rpx; padding-top: 16rpx; border-top: 1rpx dashed $wa-rule; display: flex; align-items: center; flex-wrap: wrap;
        .mini { margin: 0; }
        .options-preview { font-size: 22rpx; color: $wa-muted; margin-left: 16rpx; flex: 1; word-break: break-all; }
        .options-empty { font-size: 22rpx; color: $wa-muted; margin-left: 16rpx; }
      }
    }

    .panel-ops { display: flex; justify-content: flex-end; margin-top: 12rpx;
      .btn { flex: 1; margin: 0 8rpx; font-size: 28rpx; border-radius: $wa-radius; line-height: 72rpx; }
      .main { background: $wa-accent; color: #fff; }
      .ghost { background: $wa-bg; color: $wa-muted; }
    }
  }

  .card { background: $wa-card; border-radius: $wa-radius; padding: 28rpx 32rpx; margin-bottom: 20rpx;
    .row { display: flex; align-items: center; justify-content: space-between;
      .row-left { display: flex; align-items: center; flex: 1; min-width: 0; flex-wrap: wrap;
        .name { font-size: 28rpx; color: $wa-ink; font-weight: 500; }
        .code { font-size: 24rpx; color: $wa-muted; margin-left: 16rpx; }
      }
      .default-badge { font-size: 22rpx; color: #fff; background: $wa-accent; border-radius: 20rpx; padding: 2rpx 16rpx; margin-left: 16rpx; }
      .global-badge { font-size: 22rpx; color: #fff; background: #7c5cfc; border-radius: 20rpx; padding: 2rpx 16rpx; margin-left: 16rpx; }
      .off-badge { font-size: 22rpx; color: #fff; background: #bbb; border-radius: 20rpx; padding: 2rpx 16rpx; margin-left: 16rpx; }
    }
    .desc { display: block; margin-top: 8rpx; font-size: 26rpx; color: $wa-muted; }
    .ops { margin-top: 16rpx; padding-top: 16rpx; border-top: 1rpx solid $wa-rule;
      text { font-size: 26rpx; color: $wa-accent; margin-right: 32rpx;
        &.del { color: #e64340; }
        &.import { color: #7c5cfc; font-weight: 600; }
      }
    }
  }
  .empty { text-align: center; color: $wa-muted; font-size: 28rpx; padding: 80rpx 0; }
}
</style>