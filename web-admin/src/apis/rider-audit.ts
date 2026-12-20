// 骑手注册审核域 admin-api 调用（schema 以 vendure/packages/campus-delivery-plugin/src/campus-delivery.plugin.ts adminApiExtensions 为准）
//   - Query riderApplications(status, skip, take): RiderApplicationList { items: [Customer!]!, total: Int! }（F8 分页）
//   - Mutation campusSetRiderStatus(customerId, status): CampusSetRiderStatusResult { status }
//   - Mutation campusSetRiderRoles(customerId, roles): CampusRiderRolesResult { customerId, roles }
//   - Mutation campusUpdateRiderCompliance(customerId, input): RiderComplianceResult（P2-5 健康证/保险/背调）
//   - status：pending（审核中）/ approved（已通过）/ suspended（已暂停）/ none（未申请/已清退）
import { getAdminClient } from './client';

export interface RiderApplicationRow {
  id: string;
  emailAddress: string;
  firstName?: string | null;
  lastName?: string | null;
  customFields: {
    riderStatus?: string | null;
    riderRealName?: string | null;
    riderStudentNo?: string | null;
    riderCampus?: string | null;
    riderIdImg?: string | null;
    /** 学生证照片（三证之一） */
    riderStudentCardImg?: string | null;
    /** 骑手角色 CSV：owned=邻达帮骑手、campus=拾光传信者（可多选） */
    riderRoles?: string | null;
    /** 申请来源店铺（方案 A 平台跨渠道审核）；历史数据为空 */
    riderApplyChannelId?: number | null;
    riderApplyChannelName?: string | null;
    riderCredit?: number | null;
    riderOnlineAt?: string | null;
    // P2-5 合规资料
    riderHealthCertNo?: string | null;
    riderHealthCertImg?: string | null;
    riderHealthCertExpiry?: string | null;
    riderInsuranceNo?: string | null;
    riderInsuranceExpiry?: string | null;
    /** 是否有保险（后台登记） */
    riderHasInsurance?: boolean | null;
    riderBackgroundCheck?: string | null;
    riderBackgroundCheckAt?: string | null;
    /** P2-4 驻点骑手标签（交接点名称），空=机动 */
    riderStationPoint?: string | null;
  };
}

/** 合规判定项（与后端 rider-compliance.ts 同口径） */
export interface RiderComplianceItem {
  key: 'healthCert' | 'insurance' | 'backgroundCheck' | string;
  label: string;
  status: 'ok' | 'expiring' | 'expired' | 'pending' | 'missing' | 'failed' | string;
  expiry?: string | null;
  detail?: string | null;
}

export interface RiderComplianceResult {
  customerId: string;
  ok: boolean;
  blocked: boolean;
  pending: boolean;
  items: RiderComplianceItem[];
}

export interface RiderComplianceInput {
  healthCertNo?: string | null;
  healthCertImg?: string | null;
  healthCertExpiry?: string | null;
  insuranceNo?: string | null;
  insuranceExpiry?: string | null;
  /** 是否有保险（后台勾选，与单号/到期日独立） */
  insuranceHas?: boolean | null;
  backgroundCheck?: string | null;
}

const APPLICATION_FIELDS = `
  id emailAddress firstName lastName
  customFields {
    riderStatus riderRealName riderStudentNo riderCampus riderIdImg riderCredit riderOnlineAt
    riderStudentCardImg riderRoles
    riderApplyChannelId riderApplyChannelName
    riderHealthCertNo riderHealthCertImg riderHealthCertExpiry
    riderInsuranceNo riderInsuranceExpiry riderHasInsurance riderBackgroundCheck riderBackgroundCheckAt
    riderStationPoint
  }
`;

/** 按状态分页查询骑手申请/名单 */
export async function fetchRiderApplications(
  status: string,
  skip = 0,
  take = 50,
): Promise<{ items: RiderApplicationRow[]; total: number }> {
  const { riderApplications } = await getAdminClient().request<{
    riderApplications: { items: RiderApplicationRow[]; total: number };
  }>(
    `query RiderApplications($status: String!, $skip: Int, $take: Int) {
      riderApplications(status: $status, skip: $skip, take: $take) {
        items { ${APPLICATION_FIELDS} }
        total
      }
    }`,
    { status, skip, take },
  );
  return { items: riderApplications?.items ?? [], total: riderApplications?.total ?? 0 };
}

/** 审核操作：approved 通过 / suspended 暂停 / none 拒绝（清退） */
export async function campusSetRiderStatus(customerId: string, status: 'approved' | 'suspended' | 'none'): Promise<string> {
  const { campusSetRiderStatus } = await getAdminClient().request<{ campusSetRiderStatus: { status: string } }>(
    `mutation CampusSetRiderStatus($customerId: ID!, $status: String!) {
      campusSetRiderStatus(customerId: $customerId, status: $status) { status }
    }`,
    { customerId, status },
  );
  return campusSetRiderStatus.status;
}

/** 驻点骑手标签（P2-4）：point 为空即清除 */
export async function campusSetRiderStation(customerId: string, point: string | null): Promise<string | null> {
  const { campusSetRiderStation } = await getAdminClient().request<{
    campusSetRiderStation: { customerId: string; stationPoint?: string | null };
  }>(
    `mutation CampusSetRiderStation($customerId: ID!, $point: String) {
      campusSetRiderStation(customerId: $customerId, point: $point) { customerId stationPoint }
    }`,
    { customerId, point },
  );
  return campusSetRiderStation.stationPoint ?? null;
}

/** 骑手角色（后台选定，可多选）：owned=邻达帮骑手、campus=拾光传信者；空数组清除 */
export async function campusSetRiderRoles(customerId: string, roles: string[]): Promise<string[]> {
  const { campusSetRiderRoles } = await getAdminClient().request<{
    campusSetRiderRoles: { customerId: string; roles: string[] };
  }>(
    `mutation CampusSetRiderRoles($customerId: ID!, $roles: [String!]!) {
      campusSetRiderRoles(customerId: $customerId, roles: $roles) { customerId roles }
    }`,
    { customerId, roles },
  );
  return campusSetRiderRoles.roles ?? [];
}

/** 人工调整骑手信用分（运营纠错/申诉补偿）：delta 正负均可（|delta|≤100），理由必填并落信用流水 */
export async function campusAdjustRiderCredit(
  customerId: string,
  delta: number,
  reason: string,
): Promise<{ customerId: string; credit: number; delta: number }> {
  const { campusAdjustRiderCredit } = await getAdminClient().request<{
    campusAdjustRiderCredit: { customerId: string; credit: number; delta: number };
  }>(
    `mutation CampusAdjustRiderCredit($customerId: ID!, $delta: Int!, $reason: String!) {
      campusAdjustRiderCredit(customerId: $customerId, delta: $delta, reason: $reason) { customerId credit delta }
    }`,
    { customerId, delta, reason },
  );
  return campusAdjustRiderCredit;
}

const COMPLIANCE_FIELDS = `
  customerId ok blocked pending
  items { key label status expiry detail }
`;

/** P2-5 合规登记：健康证 / 保险 / 背调（仅传需要更新的字段），返回最新合规判定 */
export async function campusUpdateRiderCompliance(
  customerId: string,
  input: RiderComplianceInput,
): Promise<RiderComplianceResult> {
  const { campusUpdateRiderCompliance } = await getAdminClient().request<{ campusUpdateRiderCompliance: RiderComplianceResult }>(
    `mutation CampusUpdateRiderCompliance($customerId: ID!, $input: RiderComplianceInput!) {
      campusUpdateRiderCompliance(customerId: $customerId, input: $input) { ${COMPLIANCE_FIELDS} }
    }`,
    { customerId, input },
  );
  return campusUpdateRiderCompliance;
}
