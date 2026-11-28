// P4-4 系统监控：埋点 KPI / 明细 / 错误报告（admin-api）
// schema 以 vendure/packages/campus-delivery-plugin/src/campus-delivery.plugin.ts adminApiExtensions 为准
import { getAdminClient } from './client';

export interface TrendPoint {
  date: string;
  events: number;
  errors: number;
}

export interface EventCount {
  name: string;
  count: number;
}

export interface TrackEventStats {
  todayEvents: number;
  totalEvents: number;
  todayErrors: number;
  totalErrors: number;
  /** 今日去重顾客数（游客不计） */
  affectedUsers: number;
  trend: TrendPoint[];
  topEvents: EventCount[];
}

export interface TrackEventRow {
  id: string;
  eventName: string;
  page?: string | null;
  sessionId?: string | null;
  customerId?: string | null;
  props?: string | null;
  createdAt: string;
}

export interface ErrorReportRow {
  id: string;
  source: string;
  level: string;
  message: string;
  stack?: string | null;
  page?: string | null;
  url?: string | null;
  customerId?: string | null;
  createdAt: string;
}

/** 平台投放统计：单频道卡分组 */
export interface PlatformAdGroupStat {
  group: string;
  impressions: number;
  clicks: number;
}

/** 平台投放统计：Banner 曝光与点击 */
export interface PlatformAdBannerStat {
  title: string;
  impressions: number;
  clicks: number;
}

/** 平台投放统计：神券位点击（title 为券面标题） */
export interface PlatformAdCouponStat {
  title: string;
  clicks: number;
}

/** 平台首页推荐商品曝光/点击/下单（module = nearby / likes / hot，revenue 单位分） */
export interface PlatformAdRecommendStat {
  module: string;
  impressions: number;
  clicks: number;
  orders: number;
  revenue: number;
}

/** 平台首页广告位投放：单个投放的曝光/点击（id 为投放维度） */
export interface PlatformAdItemStat {
  id: string;
  title: string;
  impressions: number;
  clicks: number;
}

export interface PlatformAdStats {
  totalImpressions: number;
  totalClicks: number;
  groups: PlatformAdGroupStat[];
  banners: PlatformAdBannerStat[];
  coupons: PlatformAdCouponStat[];
  recommends: PlatformAdRecommendStat[];
  ads: PlatformAdItemStat[];
  /** 搜索词分析：搜索次数 / 无结果次数（服务端按搜索次数降序限前 50） */
  searches: PlatformAdSearchStat[];
}

/** 搜索词分析：关键词的搜索次数与无结果次数 */
export interface PlatformAdSearchStat {
  keyword: string;
  count: number;
  zeroCount: number;
}

export async function fetchTrackStats(): Promise<TrackEventStats> {
  const { campusTrackEventStats } = await getAdminClient().request<{ campusTrackEventStats: TrackEventStats }>(
    `query MonitorStats {
      campusTrackEventStats {
        todayEvents totalEvents todayErrors totalErrors affectedUsers
        trend { date events errors }
        topEvents { name count }
      }
    }`,
  );
  return campusTrackEventStats;
}

export async function fetchTrackEvents(eventName?: string, skip = 0, take = 20) {
  const { campusTrackEventList } = await getAdminClient().request<{
    campusTrackEventList: { items: TrackEventRow[]; totalItems: number };
  }>(
    `query MonitorEvents($eventName: String, $skip: Int, $take: Int) {
      campusTrackEventList(eventName: $eventName, skip: $skip, take: $take) {
        items { id eventName page sessionId customerId props createdAt }
        totalItems
      }
    }`,
    { eventName: eventName || null, skip, take },
  );
  return campusTrackEventList;
}

export async function fetchErrorReports(level?: string, skip = 0, take = 20) {
  const { campusErrorReportList } = await getAdminClient().request<{
    campusErrorReportList: { items: ErrorReportRow[]; totalItems: number };
  }>(
    `query MonitorErrors($level: String, $skip: Int, $take: Int) {
      campusErrorReportList(level: $level, skip: $skip, take: $take) {
        items { id source level message stack page url customerId createdAt }
        totalItems
      }
    }`,
    { level: level || null, skip, take },
  );
  return campusErrorReportList;
}

/** 平台首页投放统计：跨渠道聚合（服务端只聚合平台三类事件，不受当前店铺渠道影响） */
export async function fetchPlatformAdStats(take = 5000): Promise<PlatformAdStats> {
  const { campusPlatformAdStats } = await getAdminClient().request<{ campusPlatformAdStats: PlatformAdStats }>(
    `query PlatformAdStats($take: Int) {
      campusPlatformAdStats(take: $take) {
        totalImpressions totalClicks
        groups { group impressions clicks }
        banners { title impressions clicks }
        coupons { title clicks }
        recommends { module impressions clicks orders revenue }
        ads { id title impressions clicks }
        searches { keyword count zeroCount }
      }
    }`,
    { take },
  );
  return campusPlatformAdStats;
}
