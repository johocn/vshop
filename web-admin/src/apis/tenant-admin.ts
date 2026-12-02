// 租户/角色/人员管理 admin-api 封装
import { getAdminClient } from './client';

export interface TenantItem {
  id: string;
  code: string;
  token: string;
  name: string;
  enabled: boolean;
  tenantNo?: number | null;
  isOfficial: boolean;
  merchantStatus?: string | null;
  domain?: string | null;
  industryType?: string | null;
  storefrontMode?: string | null;
  storefrontHomeLayout?: string | null;
  /** 券店楼层分组（JSON 数组字符串，仅 storefrontMode=coupon；null/坏 JSON = 按券类型自动分组） */
  couponFloorGroups?: string | null;
  firstBuyDiscount?: number | null;
  /** 平台店铺名片：评分（0-5，null=不展示） */
  rating?: number | null;
  /** 营业时间（如 09:00-21:00，null=不展示） */
  businessHours?: string | null;
  /** 起送价（分，0/null=不限） */
  minOrderAmount?: number | null;
  /** 基础配送费（分，0=免配送费；null=不展示） */
  deliveryFee?: number | null;
  /** 免配送门槛（分，null=未配置） */
  freeShippingThreshold?: number | null;
  /** 配送半径（米，null=不限） */
  serviceRadiusMeters?: number | null;
  /** 月售（单，非餐饮） */
  monthlySales?: number | null;
  /** 倒计时活动位配置（JSON 字符串，单场；null=无活动） */
  couponCampaign?: string | null;
  /** 买单券监管参数组（T4）：null/0 = 未配置（宽松默认，不校验） */
  billpayMaxSalePrice?: number | null;
  billpayMaxFaceValue?: number | null;
  billpayMaxBundleTotal?: number | null;
  billpayMinValidDays?: number | null;
  billpayExpireRefundPolicy?: string | null;
}

export interface TenantMemberItem {
  id: string;
  administratorId: string;
  channelId: string;
  enabled: boolean;
  displayName?: string | null;
  remark?: string | null;
  phone?: string | null;
  emailAddress?: string | null;
  roleIds?: string[];
  /** 可核销配送档案白名单（受限核销员；为空 = 默认拒绝） */
  shippingProfileIds?: string[];
  canResetPassword?: boolean;
  createdAt: string;
}

export interface RoleItem {
  id: string;
  code: string;
  description: string;
  permissions: string[];
  grantable?: boolean;
  channels?: { id: string }[];
}

export interface RoleTemplateItem {
  key: string;
  busiPrefix: string;
  description: string;
  permissions: string[];
}

export interface PermissionCatalogItem {
  code: string;
  label: string;
}
export interface PermissionCatalogGroup {
  key: string;
  label: string;
  items: PermissionCatalogItem[];
}

/** 动态获取业务权限目录（单一来源：后端 PERMISSION_CATALOG），供角色管理页渲染 */
export async function fetchPermissionCatalog(): Promise<PermissionCatalogGroup[]> {
  const res = await getAdminClient().request<{ permissionCatalog: PermissionCatalogGroup[] }>(
    `query PermissionCatalog { permissionCatalog { key label items { code label } } }`,
  );
  return res.permissionCatalog ?? [];
}

function mapTenant(t: any): TenantItem {
  return {
    id: t.id,
    code: t.code,
    token: t.token ?? '',
    name: t.customFields?.shopName || t.code,
    enabled: t.customFields?.enabled !== false,
    tenantNo: t.customFields?.tenantNo ?? null,
    isOfficial: t.customFields?.isOfficial === true,
    merchantStatus: t.customFields?.merchantStatus ?? null,
    domain: t.customFields?.domain ?? null,
    industryType: t.customFields?.industryType ?? null,
    storefrontMode: t.customFields?.storefrontMode ?? null,
    storefrontHomeLayout: t.customFields?.storefrontHomeLayout ?? null,
    couponFloorGroups: t.customFields?.couponFloorGroups ?? null,
    firstBuyDiscount: t.customFields?.firstBuyDiscount ?? null,
    rating: t.customFields?.rating ?? null,
    businessHours: t.customFields?.businessHours ?? null,
    minOrderAmount: t.customFields?.minOrderAmount ?? null,
    deliveryFee: t.customFields?.deliveryFee ?? null,
    freeShippingThreshold: t.customFields?.freeShippingThreshold ?? null,
    serviceRadiusMeters: t.customFields?.serviceRadiusMeters ?? null,
    monthlySales: t.customFields?.monthlySales ?? null,
    couponCampaign: t.customFields?.couponCampaign ?? null,
    billpayMaxSalePrice: t.customFields?.billpayMaxSalePrice ?? null,
    billpayMaxFaceValue: t.customFields?.billpayMaxFaceValue ?? null,
    billpayMaxBundleTotal: t.customFields?.billpayMaxBundleTotal ?? null,
    billpayMinValidDays: t.customFields?.billpayMinValidDays ?? null,
    billpayExpireRefundPolicy: t.customFields?.billpayExpireRefundPolicy ?? null,
  };
}

const TENANT_FIELDS = `id code token customFields { shopName enabled tenantNo isOfficial merchantStatus domain industryType storefrontMode storefrontHomeLayout couponFloorGroups firstBuyDiscount rating businessHours minOrderAmount deliveryFee freeShippingThreshold serviceRadiusMeters monthlySales couponCampaign billpayMaxSalePrice billpayMaxFaceValue billpayMaxBundleTotal billpayMinValidDays billpayExpireRefundPolicy }`;

export async function fetchTenant(id: string): Promise<TenantItem> {
  const res = await getAdminClient().request<{ tenant: any }>(
    `query Tenant($id: ID!) { tenant(id: $id) { ${TENANT_FIELDS} } }`,
    { id },
  );
  return mapTenant(res.tenant);
}

export async function fetchTenants(skip = 0, take = 50): Promise<{ items: TenantItem[]; totalItems: number }> {
  const res = await getAdminClient().request<{ tenants: { items: any[]; totalItems: number } }>(
    `query Tenants($skip: Int, $take: Int) {
      tenants(options: { skip: $skip, take: $take }) {
        items { ${TENANT_FIELDS} }
        totalItems
      }
    }`,
    { skip, take },
  );
  return { items: res.tenants.items.map(mapTenant), totalItems: res.tenants.totalItems };
}

export async function createTenant(input: { name: string; isOfficial?: boolean }): Promise<TenantItem> {
  const res = await getAdminClient().request<{ createTenant: any }>(
    `mutation CreateTenant($input: CreateTenantInput!) { createTenant(input: $input) { ${TENANT_FIELDS} } }`,
    { input },
  );
  return mapTenant(res.createTenant);
}

export async function updateTenant(id: string, input: { name?: string; tenantNo?: number; isOfficial?: boolean; domain?: string; industryType?: string; storefrontMode?: string; storefrontHomeLayout?: string; couponFloorGroups?: string | null; rating?: number | null; businessHours?: string | null; minOrderAmount?: number | null; deliveryFee?: number | null; freeShippingThreshold?: number | null; serviceRadiusMeters?: number | null; monthlySales?: number | null; firstBuyDiscount?: number; couponCampaign?: string; billpayMaxSalePrice?: number | null; billpayMaxFaceValue?: number | null; billpayMaxBundleTotal?: number | null; billpayMinValidDays?: number | null; billpayExpireRefundPolicy?: string | null }): Promise<TenantItem> {
  const res = await getAdminClient().request<{ updateTenant: any }>(
    `mutation UpdateTenant($id: ID!, $input: UpdateTenantInput!) { updateTenant(id: $id, input: $input) { ${TENANT_FIELDS} } }`,
    { id, input },
  );
  return mapTenant(res.updateTenant);
}

/** 重置租户管理人密码为随机一次性口令（仅超管），返回本次明文供展示 */
export async function resetTenantAdministratorPassword(memberId: string): Promise<string> {
  const res = await getAdminClient().request<{ resetTenantAdministratorPassword: string }>(
    `mutation ResetTenantAdminPassword($memberId: ID!) { resetTenantAdministratorPassword(memberId: $memberId) }`,
    { memberId },
  );
  return res.resetTenantAdministratorPassword;
}

export async function setTenantEnabled(id: string, enabled: boolean): Promise<void> {
  await getAdminClient().request(
    `mutation SetTenantEnabled($id: ID!, $enabled: Boolean!) { setTenantEnabled(id: $id, enabled: $enabled) { id } }`,
    { id, enabled },
  );
}

export async function deleteTenant(id: string): Promise<void> {
  await getAdminClient().request(`mutation DeleteTenant($id: ID!) { deleteTenant(id: $id) }`, { id });
}

// ===== 租户位（预留 20 个位置） =====
export interface TenantSlotItem { no: number; occupied: boolean; tenantId?: string | null; name?: string | null; }
export interface TenantSlotsResult { capacity: number; used: number; slots: TenantSlotItem[]; }

export async function fetchTenantSlots(): Promise<TenantSlotsResult> {
  const res = await getAdminClient().request<{ tenantSlots: TenantSlotsResult }>(
    `query TenantSlots { tenantSlots { capacity used slots { no occupied tenantId name } } }`,
  );
  return res.tenantSlots;
}

/** 清空指定租户名下全部商品（从零开始）。返回被删除/隐藏的商品数。 */
export async function clearTenantProducts(channelId: string): Promise<number> {
  const res = await getAdminClient().request<{ clearTenantProducts: number }>(
    `mutation ClearTenantProducts($channelId: ID!) { clearTenantProducts(channelId: $channelId) }`,
    { channelId },
  );
  return res.clearTenantProducts;
}

export async function fetchTenantAdministrators(channelId: string): Promise<TenantMemberItem[]> {
  const res = await getAdminClient().request<{ tenantAdministrators: TenantMemberItem[] }>(
    `query TenantAdministrators($channelId: ID!) {
      tenantAdministrators(channelId: $channelId) { id administratorId channelId enabled displayName remark phone roleIds shippingProfileIds createdAt }
    }`,
    { channelId },
  );
  return res.tenantAdministrators;
}

export async function createTenantAdministrator(
  channelId: string,
  input: { emailAddress: string; password?: string; roleIds: string[]; displayName?: string; phone?: string },
): Promise<string | null> {
  const res = await getAdminClient().request<{ createTenantAdministrator: { initialPassword?: string | null } }>(
    `mutation CreateTenantAdministrator($channelId: ID!, $input: CreateTenantAdministratorInput!) {
      createTenantAdministrator(channelId: $channelId, input: $input) { id initialPassword }
    }`,
    { channelId, input },
  );
  return res.createTenantAdministrator?.initialPassword ?? null;
}

export async function setTenantAdministratorEnabled(id: string, enabled: boolean): Promise<void> {
  await getAdminClient().request(
    `mutation SetTenantAdministratorEnabled($id: ID!, $enabled: Boolean!) { setTenantAdministratorEnabled(id: $id, enabled: $enabled) { id } }`,
    { id, enabled },
  );
}

export async function deleteTenantAdministrator(id: string): Promise<void> {
  await getAdminClient().request(`mutation DeleteTenantAdministrator($id: ID!) { deleteTenantAdministrator(id: $id) }`, { id });
}

export async function fetchTenantRoles(channelId: string): Promise<RoleItem[]> {
  const res = await getAdminClient().request<{ tenantRoles: RoleItem[] }>(
    `query TenantRoles($channelId: ID!) { tenantRoles(channelId: $channelId) { id code description permissions } }`,
    { channelId },
  );
  return res.tenantRoles;
}

export async function createTenantRole(
  channelId: string,
  input: { code: string; description: string; permissions: string[] },
): Promise<void> {
  await getAdminClient().request(
    `mutation CreateTenantRole($channelId: ID!, $input: CreateTenantRoleInput!) {
      createTenantRole(channelId: $channelId, input: $input) { id }
    }`,
    { channelId, input },
  );
}

export async function updateTenantRole(roleId: string, input: { description?: string; permissions?: string[] }): Promise<void> {
  await getAdminClient().request(
    `mutation UpdateTenantRole($roleId: ID!, $input: UpdateTenantRoleInput!) { updateTenantRole(roleId: $roleId, input: $input) { id } }`,
    { roleId, input },
  );
}

export async function deleteTenantRole(roleId: string): Promise<void> {
  await getAdminClient().request(`mutation DeleteTenantRole($roleId: ID!) { deleteTenantRole(roleId: $roleId) }`, { roleId });
}

export async function importTenantDefaultRoles(channelId: string): Promise<RoleItem[]> {
  const res = await getAdminClient().request<{ importDefaultRoles: RoleItem[] }>(
    `mutation ImportDefaultRoles($channelId: ID!) { importDefaultRoles(channelId: $channelId) { id code description permissions } }`,
    { channelId },
  );
  return res.importDefaultRoles ?? [];
}

// ===== 全局角色池（超管） =====
export async function fetchGlobalRoles(): Promise<RoleItem[]> {
  const res = await getAdminClient().request<{ globalRoles: RoleItem[] }>(
    `query GlobalRoles { globalRoles { id code description permissions channels { id } } }`,
  );
  return res.globalRoles;
}

export async function fetchGlobalRoleTemplates(): Promise<RoleTemplateItem[]> {
  const res = await getAdminClient().request<{ globalRoleTemplates: RoleTemplateItem[] }>(
    `query GlobalRoleTemplates { globalRoleTemplates { key busiPrefix description permissions } }`,
  );
  return res.globalRoleTemplates ?? [];
}

export async function createGlobalRole(
  channelIds: string[],
  input: { code: string; description: string; permissions: string[] },
): Promise<RoleItem[]> {
  const res = await getAdminClient().request<{ createGlobalRole: RoleItem[] }>(
    `mutation CreateGlobalRole($channelIds: [ID!]!, $input: CreateTenantRoleInput!) {
      createGlobalRole(channelIds: $channelIds, input: $input) { id code description permissions }
    }`,
    { channelIds, input },
  );
  return res.createGlobalRole;
}

export async function referGlobalRoleToChannel(roleId: string, channelId: string): Promise<void> {
  await getAdminClient().request(
    `mutation ReferGlobalRoleToChannel($roleId: ID!, $channelId: ID!) { referGlobalRoleToChannel(roleId: $roleId, channelId: $channelId) }`,
    { roleId, channelId },
  );
}

export async function unreferGlobalRoleFromChannel(roleId: string, channelId: string): Promise<void> {
  await getAdminClient().request(
    `mutation UnreferGlobalRoleFromChannel($roleId: ID!, $channelId: ID!) { unreferGlobalRoleFromChannel(roleId: $roleId, channelId: $channelId) }`,
    { roleId, channelId },
  );
}

// ===== 全局角色池（租户自助，限定本 channel） =====
export async function fetchMyGlobalRolesAvailable(): Promise<RoleItem[]> {
  const res = await getAdminClient().request<{ myGlobalRolesAvailable: RoleItem[] }>(
    `query MyGlobalRolesAvailable { myGlobalRolesAvailable { id code description permissions } }`,
  );
  return res.myGlobalRolesAvailable;
}

export async function myReferGlobalRole(roleId: string): Promise<void> {
  await getAdminClient().request(`mutation MyReferGlobalRole($roleId: ID!) { myReferGlobalRole(roleId: $roleId) }`, { roleId });
}

export async function myUnreferGlobalRole(roleId: string): Promise<void> {
  await getAdminClient().request(`mutation MyUnreferGlobalRole($roleId: ID!) { myUnreferGlobalRole(roleId: $roleId) }`, { roleId });
}

export async function myImportDefaultRoles(): Promise<RoleItem[]> {
  const res = await getAdminClient().request<{ myImportDefaultRoles: RoleItem[] }>(
    `mutation MyImportDefaultRoles { myImportDefaultRoles { id code description permissions } }`,
  );
  return res.myImportDefaultRoles ?? [];
}

// ===== 租户管理员视角（限定本 channel） =====
export async function fetchMyTenantMembers(): Promise<TenantMemberItem[]> {
  const res = await getAdminClient().request<{ tenantMembers: TenantMemberItem[] }>(
    `query TenantMembers { tenantMembers { id administratorId channelId enabled displayName remark phone emailAddress roleIds shippingProfileIds createdAt canResetPassword } }`,
  );
  return res.tenantMembers;
}

export async function createTenantMember(input: { emailAddress: string; password?: string; roleIds: string[]; displayName?: string; phone?: string }): Promise<string | null> {
  const res = await getAdminClient().request<{ createTenantMember: { initialPassword?: string | null } }>(
    `mutation CreateTenantMember($input: CreateTenantMemberInput!) { createTenantMember(input: $input) { id initialPassword } }`,
    { input },
  );
  return res.createTenantMember?.initialPassword ?? null;
}

export async function setTenantMemberEnabled(id: string, enabled: boolean): Promise<void> {
  await getAdminClient().request(
    `mutation SetTenantMemberEnabled($id: ID!, $enabled: Boolean!) { setTenantMemberEnabled(id: $id, enabled: $enabled) { id } }`,
    { id, enabled },
  );
}

export async function deleteTenantMember(id: string): Promise<void> {
  await getAdminClient().request(`mutation DeleteTenantMember($id: ID!) { deleteTenantMember(id: $id) }`, { id });
}

export async function fetchMyTenantRoles(): Promise<RoleItem[]> {
  const res = await getAdminClient().request<{ myTenantRoles: RoleItem[] }>(
    `query MyTenantRoles { myTenantRoles { id code description permissions grantable } }`,
  );
  return res.myTenantRoles;
}

export async function updateTenantMemberRolesToMember(id: string, roleIds: string[]): Promise<void> {
  await getAdminClient().request(
    `mutation MyUpdateTenantMemberRoles($id: ID!, $roleIds: [ID!]!) { myUpdateTenantMemberRoles(id: $id, roleIds: $roleIds) }`,
    { id, roleIds },
  );
}

/** 设置某人员的可核销配送档案白名单（受限核销员，租户自助） */
export async function setMyTenantMemberRedeemProfiles(id: string, shippingProfileIds: string[]): Promise<void> {
  await getAdminClient().request(
    `mutation MySetTenantMemberRedeemProfiles($id: ID!, $shippingProfileIds: [ID!]!) {
      mySetTenantMemberRedeemProfiles(id: $id, shippingProfileIds: $shippingProfileIds) { id shippingProfileIds }
    }`,
    { id, shippingProfileIds },
  );
}

/** 租户自助重置本租户成员密码为随机一次性口令，返回本次明文供展示 */
export async function resetTenantMemberPasswordToDefault(memberId: string): Promise<string> {
  const res = await getAdminClient().request<{ myResetTenantMemberPassword: string }>(
    `mutation MyResetTenantMemberPassword($id: ID!) { myResetTenantMemberPassword(id: $id) }`,
    { id: memberId },
  );
  return res.myResetTenantMemberPassword;
}

export async function myCreateTenantRole(input: { code: string; description: string; permissions: string[] }): Promise<void> {
  await getAdminClient().request(
    `mutation MyCreateTenantRole($input: CreateTenantRoleInput!) { myCreateTenantRole(input: $input) { id } }`,
    { input },
  );
}

export async function myUpdateTenantRole(roleId: string, input: { description?: string; permissions?: string[] }): Promise<void> {
  await getAdminClient().request(
    `mutation MyUpdateTenantRole($roleId: ID!, $input: UpdateTenantRoleInput!) { myUpdateTenantRole(roleId: $roleId, input: $input) { id } }`,
    { roleId, input },
  );
}

export async function myDeleteTenantRole(roleId: string): Promise<void> {
  await getAdminClient().request(`mutation MyDeleteTenantRole($roleId: ID!) { myDeleteTenantRole(roleId: $roleId) }`, { roleId });
}

// ===== 关联已有账号（平台/租户视角） =====
export interface AdminSearchCandidate {
  id: string;
  emailAddress: string;
  displayName: string;
  linkedCount: number;
  linkedChannelIds: string[];
  alreadyLinked: boolean;
}

const SEARCH_CANDIDATE_FIELDS = `id emailAddress displayName linkedCount linkedChannelIds alreadyLinked`;

export async function searchTenantAdmins(channelId: string, keyword: string): Promise<AdminSearchCandidate[]> {
  const res = await getAdminClient().request<{ tenantSearchAdmins: AdminSearchCandidate[] }>(
    `query TenantSearchAdmins($channelId: ID!, $keyword: String!) {
      tenantSearchAdmins(channelId: $channelId, keyword: $keyword) { ${SEARCH_CANDIDATE_FIELDS} }
    }`,
    { channelId, keyword },
  );
  return res.tenantSearchAdmins;
}

export async function linkTenantMember(
  channelId: string,
  input: { administratorId: string; roleIds: string[]; displayName?: string; phone?: string; remark?: string },
): Promise<string> {
  const res = await getAdminClient().request<{ tenantLinkMember: { id: string } }>(
    `mutation TenantLinkMember($channelId: ID!,
      $administratorId: ID!, $roleIds: [ID!]!, $displayName: String, $phone: String, $remark: String) {
      tenantLinkMember(channelId: $channelId, administratorId: $administratorId, roleIds: $roleIds,
        displayName: $displayName, phone: $phone, remark: $remark) { id }
    }`,
    { channelId, ...input },
  );
  return res.tenantLinkMember.id;
}

export async function searchMyAdmins(keyword: string): Promise<AdminSearchCandidate[]> {
  const res = await getAdminClient().request<{ mySearchAdmins: AdminSearchCandidate[] }>(
    `query MySearchAdmins($keyword: String!) { mySearchAdmins(keyword: $keyword) { ${SEARCH_CANDIDATE_FIELDS} } }`,
    { keyword },
  );
  return res.mySearchAdmins;
}

export async function linkTenantMemberToSelf(
  input: { administratorId: string; roleIds: string[]; displayName?: string; phone?: string; remark?: string },
): Promise<string> {
  const res = await getAdminClient().request<{ myLinkMember: { id: string } }>(
    `mutation MyLinkMember($administratorId: ID!, $roleIds: [ID!]!, $displayName: String, $phone: String, $remark: String) {
      myLinkMember(administratorId: $administratorId, roleIds: $roleIds,
        displayName: $displayName, phone: $phone, remark: $remark) { id }
    }`,
    input,
  );
  return res.myLinkMember.id;
}