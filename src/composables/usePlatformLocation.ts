import { ref, computed } from 'vue';
import { getDistricts, reverseGeocode } from '../api/queries/region';
import { getActiveCustomer } from '../api/queries/user';
import { useAuthStore } from '../stores/auth';
import { track } from '../utils/telemetry';

/** 定位基准来源：GPS / 默认收货地址（城市中心近似） / 手动选择城市 / 地图选点 */
export type PlatformLocationSource = 'gps' | 'address' | 'city' | 'map';
export type PlatformLocationStatus = 'idle' | 'locating' | 'ready' | 'failed';
export type PlatformLocationFailReason = 'denied' | 'timeout' | 'unsupported' | 'privacy' | 'error';

export interface PlatformLocationBase {
  lat: number;
  lng: number;
  source: PlatformLocationSource;
  province?: string;
  city?: string;
  district?: string;
  label: string;
  /** 坐标为城市/区中心等近似值时置 true，距离文案需加「约」 */
  approx: boolean;
  at: number;
}

export interface PlatformRegionPick {
  province?: string;
  city?: string;
  district?: string;
  adcode?: string;
  center?: { lat: number; lng: number } | null;
  level?: string;
}

const LOCATION_KEY = 'vshop:platform:location:v1';
const ADDRESS_CENTER_KEY = 'vshop:platform:addr-center:v1';
const GEO_DENIED_KEY = 'vshop:platform:geo-denied-at';
/** H5 拒绝后 24 小时内自动流程不再触发权限弹窗 */
const DENIED_COOLDOWN = 24 * 60 * 60 * 1000;
const ADDRESS_CENTER_TTL = 7 * 24 * 60 * 60 * 1000;

function readJson<T>(key: string): T | null {
  try {
    const raw = uni.getStorageSync(key);
    if (!raw) return null;
    return (typeof raw === 'string' ? JSON.parse(raw) : raw) as T;
  } catch {
    return null;
  }
}

function normName(v: string): string {
  return String(v || '').replace(/[省市区县自治特别行政区划地区]/g, '').trim();
}

function findByName<T extends { name: string }>(list: T[], name: string): T | null {
  const n = normName(name);
  if (!n) return null;
  return (
    list.find((x) => normName(x.name) === n) ||
    list.find((x) => normName(x.name).includes(n) || n.includes(normName(x.name))) ||
    null
  );
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

const PI = Math.PI;
const GCJ_A = 6378245.0;
const GCJ_EE = 0.00669342162296594323;

function outOfChina(lat: number, lng: number): boolean {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
}

function transformLat(x: number, y: number): number {
  let ret = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
  ret += ((20 * Math.sin(y * PI) + 40 * Math.sin((y / 3) * PI)) * 2) / 3;
  ret += ((160 * Math.sin((y / 12) * PI) + 320 * Math.sin((y * PI) / 30)) * 2) / 3;
  return ret;
}

function transformLng(x: number, y: number): number {
  let ret = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  ret += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
  ret += ((20 * Math.sin(x * PI) + 40 * Math.sin((x / 3) * PI)) * 2) / 3;
  ret += ((150 * Math.sin((x / 12) * PI) + 300 * Math.sin((x / 30) * PI)) * 2) / 3;
  return ret;
}

/** 浏览器返回 WGS84，店铺坐标为 GCJ-02；国内需要偏移修正，避免距离偏差数百米 */
function wgs84ToGcj02(lat: number, lng: number): { lat: number; lng: number } {
  if (outOfChina(lat, lng)) return { lat, lng };
  let dLat = transformLat(lng - 105, lat - 35);
  let dLng = transformLng(lng - 105, lat - 35);
  const radLat = (lat / 180) * PI;
  let magic = Math.sin(radLat);
  magic = 1 - GCJ_EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180) / (((GCJ_A * (1 - GCJ_EE)) / (magic * sqrtMagic)) * PI);
  dLng = (dLng * 180) / ((GCJ_A / sqrtMagic) * Math.cos(radLat) * PI);
  return { lat: lat + dLat, lng: lng + dLng };
}

interface ProbeResult {
  coords: { lat: number; lng: number } | null;
  reason?: PlatformLocationFailReason;
}

/** H5：uni.getLocation 在当前构建不可用，直接用浏览器定位；小程序继续用 uni.getLocation */
function probePosition(ms: number): Promise<ProbeResult> {
  // #ifdef H5
  // 微信内优先 JS-SDK getLocation：navigator.geolocation 在微信浏览器里经常直接返回权限拒绝，
  // 这正是首页「重新定位」提示「定位权限未开启」的根因。签名/用户拒绝时再退回浏览器定位。
  return (async (): Promise<ProbeResult> => {
    const { getWxLocation } = await import('../utils/wechat');
    const wxPos = await withTimeout(getWxLocation(), Math.max(ms, 8000)).catch(() => null);
    if (wxPos) return { coords: wxPos };
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return { coords: null, reason: 'unsupported' };
    }
    return new Promise((resolve) => {
      let settled = false;
      const finish = (r: ProbeResult) => {
        if (settled) return;
        settled = true;
        resolve(r);
      };
      navigator.geolocation.getCurrentPosition(
        (p) => {
          const lat = Number(p?.coords?.latitude);
          const lng = Number(p?.coords?.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
            finish({ coords: null, reason: 'error' });
            return;
          }
          finish({ coords: wgs84ToGcj02(lat, lng) });
        },
        (e: any) => {
          const code = Number(e?.code);
          finish({ coords: null, reason: code === 1 ? 'denied' : code === 3 ? 'timeout' : 'error' });
        },
        { enableHighAccuracy: true, timeout: ms, maximumAge: 60000 },
      );
    });
  })();
  // #endif
  // #ifndef H5
  return new Promise((resolve) => {
    let settled = false;
    const finish = (r: ProbeResult) => {
      if (settled) return;
      settled = true;
      resolve(r);
    };
    const timer = setTimeout(() => finish({ coords: null, reason: 'timeout' }), ms);
    try {
      const ret: any = uni.getLocation({
        type: 'gcj02',
        success: (r: any) => {
          clearTimeout(timer);
          const lat = Number(r?.latitude);
          const lng = Number(r?.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
            finish({ coords: null, reason: 'error' });
            return;
          }
          finish({ coords: { lat, lng } });
        },
        fail: (e: any) => {
          clearTimeout(timer);
          const msg = String(e?.errMsg || '');
          finish({ coords: null, reason: /denied|auth|permission|拒绝|授权/i.test(msg) ? 'denied' : 'error' });
        },
      });
      if (ret && typeof ret.catch === 'function') {
        ret.catch(() => {
          clearTimeout(timer);
          finish({ coords: null, reason: 'error' });
        });
      }
    } catch {
      clearTimeout(timer);
      finish({ coords: null, reason: 'unsupported' });
    }
  });
  // #endif
}

/**
 * 平台首页定位：地址（城市中心近似） > GPS > 手动城市/区中心。
 * 基准持久化到本地，刷新首帧即可展示距离。
 */
export function usePlatformLocation() {
  const auth = useAuthStore();
  const base = ref<PlatformLocationBase | null>(null);
  const status = ref<PlatformLocationStatus>('idle');
  const reason = ref<PlatformLocationFailReason | null>(null);
  /** 请求序号：手动选择/重新定位后，旧请求结果作废 */
  let seq = 0;
  let gpsRunning: Promise<PlatformLocationBase | null> | null = null;

  const coords = computed(() => (base.value ? { lat: base.value.lat, lng: base.value.lng } : null));
  const approx = computed(() => !!base.value?.approx);
  const label = computed(() => {
    if (base.value) return base.value.label;
    if (status.value === 'locating') return '定位中…';
    if (status.value === 'failed') return '重新定位';
    return '选择位置';
  });

  function persist(next: PlatformLocationBase) {
    base.value = next;
    status.value = 'ready';
    reason.value = null;
    try {
      uni.setStorageSync(LOCATION_KEY, next);
    } catch {
      /* 存储失败不影响本次会话 */
    }
  }

  /** 同步水合：首帧即拿到上次基准，避免距离闪烁 */
  function hydrate() {
    const saved = readJson<PlatformLocationBase>(LOCATION_KEY);
    if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lng)) {
      base.value = saved;
      status.value = 'ready';
    }
  }

  /** GPS/地图选点成功后异步补全城市/区文案，失败保留「当前位置」 */
  async function enrichLabel(lat: number, lng: number) {
    try {
      const geo: any = await withTimeout(reverseGeocode(lat, lng), 1500);
      const cur = base.value;
      if (!geo || !cur || (cur.source !== 'gps' && cur.source !== 'map') || cur.lat !== lat || cur.lng !== lng) return;
      persist({
        ...cur,
        province: geo.province || cur.province,
        city: geo.city || cur.city,
        district: geo.district || cur.district,
        label: geo.district || geo.city || cur.label || '当前位置',
      });
    } catch {
      /* 逆地理编码失败不阻塞距离展示 */
    }
  }

  function requestGps(force = false): Promise<PlatformLocationBase | null> {
    if (gpsRunning) return gpsRunning;
    if (!force) {
      const deniedAt = Number(uni.getStorageSync(GEO_DENIED_KEY) || 0);
      if (deniedAt && Date.now() - deniedAt < DENIED_COOLDOWN) {
        status.value = 'failed';
        reason.value = 'denied';
        return Promise.resolve(null);
      }
    }
    status.value = 'locating';
    reason.value = null;
    const started = Date.now();
    track('platform_location_request', { trigger: force ? 'manual' : 'auto' });

    const task = (async (): Promise<PlatformLocationBase | null> => {
      const probe = await probePosition(3000);
      if (probe.coords) {
        const next: PlatformLocationBase = {
          lat: probe.coords.lat,
          lng: probe.coords.lng,
          source: 'gps',
          label: '当前位置',
          approx: false,
          at: Date.now(),
        };
        persist(next);
        track('platform_location_success', { source: 'gps', ms: Date.now() - started });
        void enrichLabel(next.lat, next.lng);
        return next;
      }
      if (probe.reason === 'denied') {
        try {
          uni.setStorageSync(GEO_DENIED_KEY, Date.now());
        } catch {
          /* ignore */
        }
      }
      status.value = 'failed';
      reason.value = probe.reason || 'error';
      track('platform_location_fail', { reason: reason.value, ms: Date.now() - started });
      return null;
    })();

    gpsRunning = task.finally(() => {
      gpsRunning = null;
    });
    return gpsRunning;
  }

  async function matchCityCenter(province: string, city: string): Promise<{ lat: number; lng: number } | null> {
    const provinces: any[] = await getDistricts();
    const p = findByName(provinces, province);
    if (!p) return null;
    if (city && normName(city) !== normName(province)) {
      const cities: any[] = await getDistricts(p.adcode);
      const c = findByName(cities, city);
      if (c?.center) return { lat: Number(c.center.lat), lng: Number(c.center.lng) };
    }
    return p.center ? { lat: Number(p.center.lat), lng: Number(p.center.lng) } : null;
  }

  /** 默认收货地址 → 省/市匹配区划中心（地址无经纬度，只能近似） */
  async function resolveAddress(): Promise<PlatformLocationBase | null> {
    if (!auth.isLoggedIn) return null;
    try {
      const customer: any = await withTimeout(getActiveCustomer(), 2500);
      const addresses: any[] = customer?.addresses || [];
      const addr = addresses.find((a) => a.defaultShippingAddress) || addresses.find((a) => a.defaultBillingAddress);
      if (!addr) return null;
      const province = String(addr.province || '');
      const city = String(addr.city || '');
      if (!province && !city) return null;
      const cacheKey = `${customer?.id || ''}|${province}|${city}`;
      const cache = readJson<Record<string, { lat: number; lng: number; label: string; at: number }>>(ADDRESS_CENTER_KEY) || {};
      const hit = cache[cacheKey];
      if (hit && Date.now() - hit.at < ADDRESS_CENTER_TTL) {
        return {
          lat: hit.lat,
          lng: hit.lng,
          source: 'address',
          province,
          city,
          label: hit.label,
          approx: true,
          at: Date.now(),
        };
      }
      const center = await matchCityCenter(province, city);
      if (!center) return null;
      const label = city || province;
      cache[cacheKey] = { ...center, label, at: Date.now() };
      try {
        uni.setStorageSync(ADDRESS_CENTER_KEY, cache);
      } catch {
        /* ignore */
      }
      return { ...center, source: 'address', province, city, label, approx: true, at: Date.now() };
    } catch {
      return null;
    }
  }

  /** 自动解析：尊重手动城市/地图选点；地址命中不请求 GPS，减少权限弹窗 */
  async function autoResolve(): Promise<PlatformLocationBase | null> {
    if (base.value?.source === 'city' || base.value?.source === 'map') return base.value;
    const my = ++seq;
    if (!base.value) status.value = 'locating';
    const addr = await resolveAddress();
    if (my !== seq) return base.value;
    if (addr) {
      persist(addr);
      track('platform_location_success', { source: 'address', ms: 0 });
      return addr;
    }
    return requestGps(false);
  }

  /** 用户主动重新定位：强制 GPS，覆盖手动城市 */
  async function relocate(): Promise<PlatformLocationBase | null> {
    seq++;
    try {
      uni.removeStorageSync(GEO_DENIED_KEY);
    } catch {
      /* ignore */
    }
    return requestGps(true);
  }

  /** 手动选择城市/区：用区域中心坐标作为基准 */
  function applyRegion(region: PlatformRegionPick): boolean {
    const c = region?.center;
    if (!c || !Number.isFinite(c.lat) || !Number.isFinite(c.lng)) return false;
    seq++;
    persist({
      lat: Number(c.lat),
      lng: Number(c.lng),
      source: 'city',
      province: region.province || '',
      city: region.city || '',
      district: region.district || '',
      label: region.district || region.city || region.province || '所选城市',
      approx: true,
      at: Date.now(),
    });
    track('platform_city_switch', {
      province: region.province || '',
      city: region.city || '',
      district: region.district || '',
      adcode: region.adcode || '',
    });
    return true;
  }

  /** 地图选点：使用高德坐标系（GCJ-02）坐标作为定位基准 */
  function applyPoint(lat: number, lng: number): boolean {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
    seq++;
    persist({
      lat,
      lng,
      source: 'map',
      label: '地图选点',
      approx: false,
      at: Date.now(),
    });
    track('platform_map_pick', { lat, lng });
    void enrichLabel(lat, lng);
    return true;
  }

  return {
    base,
    coords,
    approx,
    label,
    status,
    reason,
    hydrate,
    autoResolve,
    relocate,
    applyRegion,
    applyPoint,
  };
}
