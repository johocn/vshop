// 配送档案（ShippingProfile）admin-api 调用
// schema 已通过本地 admin-api 实测校准（cjk-plugin shipping-profile-admin.resolver）：
//   - shippingProfiles(options) 返回 ShippingProfileList { items { id name code description isGlobal
//     freeShippingThreshold shippingMethods pickupLocations } totalItems }（OBJECT 不暴露 createdAt/updatedAt/ownerChannelId）
//   - PickupLocation 类型无 code 字段，仅查询 id
//   - createShippingProfile(输入 CreateShippingProfileInput!)，shippingMethodIds 必填且非空
//   - deleteShippingProfile(id) 返回 Boolean!（实测为 true）
import { getAdminClient } from './client';
import type { PickupLocationItem } from './pickup-location';

export interface ShippingProfileItem {
  id: string;
  name: string;
  code: string;
  description: string | null;
  isGlobal: boolean;
  enabled: boolean;
  freeShippingThreshold: number | null;
  isTenantDefault: boolean;
  requiresAddress: boolean;
  requiresContact: boolean;
  shippingMethodIds: string[];
  pickupLocationIds: string[];
  methodConfigs?: { shippingMethodId: string; mode: string; options?: Record<string, unknown> | null }[];
  /** 档案真实绑定的自提点（档案级 + 方式级，不受租户可见性过滤） */
  boundPickupLocations?: PickupLocationItem[];
}

export interface ShippingProfileInput {
  name: string;
  code: string;
  description?: string;
  isGlobal?: boolean;
  enabled?: boolean;
  freeShippingThreshold?: number;
  isTenantDefault?: boolean;
  /** 物流配送是否需要填写收货地址 */
  requiresAddress?: boolean;
  /** 自提是否需要填写收货人/联系方式 */
  requiresContact?: boolean;
  /** create 必填，至少一个配送方式 */
  shippingMethodIds: string[];
  /** undefined=不变（create 时省略），[]=清空，[ids]=设置 */
  pickupLocationIds?: string[];
  methodConfigs?: { shippingMethodId: string; mode: string; options?: Record<string, unknown> | null }[];
}

export async function fetchShippingProfiles(): Promise<ShippingProfileItem[]> {
  const { shippingProfiles } = await getAdminClient().request<{
    shippingProfiles: { items: ShippingProfileItem[]; totalItems: number };
  }>(`query ShippingProfiles {
    shippingProfiles(options: { take: 100 }) {
      items {
        id name code description isGlobal enabled freeShippingThreshold isTenantDefault
        requiresAddress requiresContact
        shippingMethods { id code name }
        pickupLocations { id }
        boundPickupLocations { id name type address phoneNumber coordinates isPublic }
        methodConfigs { shippingMethodId mode options }
      }
      totalItems
    }
  }`);
  return shippingProfiles.items;
}

export async function createShippingProfile(input: ShippingProfileInput): Promise<string> {
  const { createShippingProfile } = await getAdminClient().request<{
    createShippingProfile: { id: string };
  }>(`mutation CreateShippingProfile($input: CreateShippingProfileInput!) {
    createShippingProfile(input: $input) { id }
  }`, { input });
  return createShippingProfile.id;
}

export async function updateShippingProfile(
  id: string,
  input: Partial<ShippingProfileInput>,
): Promise<void> {
  const { shippingMethodIds, pickupLocationIds, methodConfigs, ...rest } = input;
  await getAdminClient().request<{
    updateShippingProfile: { id: string };
  }>(`mutation UpdateShippingProfile($input: UpdateShippingProfileInput!) {
    updateShippingProfile(input: $input) { id }
  }`, {
    input: { id, ...rest, ...(shippingMethodIds !== undefined ? { shippingMethodIds } : {}),
      ...(pickupLocationIds !== undefined ? { pickupLocationIds } : {}),
      ...(methodConfigs !== undefined ? { methodConfigs } : {}) },
  } as { input: { id: string } & Record<string, unknown> });
}

/** 设为租户默认档案；全局档案后端会拒绝 */
export async function setTenantDefaultShippingProfile(id: string): Promise<void> {
  await getAdminClient().request<{ setTenantDefaultShippingProfile: boolean }>(
    `mutation SetTenantDefault($id: ID!) { setTenantDefaultShippingProfile(id: $id) }`, { id },
  );
}

export async function deleteShippingProfile(id: string): Promise<void> {
  await getAdminClient().request<{ deleteShippingProfile: boolean }>(
    `mutation DeleteShippingProfile($id: ID!) { deleteShippingProfile(id: $id) }`,
    { id },
  );
}

/** 从全局配送档案导入一份本店档案（后端幂等，重复导入返回已有档案） */
export async function importGlobalShippingProfile(profileId: string): Promise<string> {
  const { importGlobalShippingProfile } = await getAdminClient().request<{
    importGlobalShippingProfile: { id: string };
  }>(`mutation ImportGlobalShippingProfile($profileId: ID!) {
    importGlobalShippingProfile(profileId: $profileId) { id }
  }`, { profileId });
  return importGlobalShippingProfile.id;
}