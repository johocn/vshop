import { wxRequestPayment, redirectPayment, getPlatform } from "../utils/platform";
import { i18n } from "../i18n";
import { getApiBase } from "../api/client";

export type PaymentMethod =
    | "wechatpay" | "wechatpay-mp" | "wechatpay-h5" | "wechatpay-jsapi"
    | "wechatpay-yourbao-h5" | "wechatpay-yourbao-mweb"
    | "alipay" | "cod" | "cash-on-delivery" | "balance-pay" | "aggregate-pay";

/** 是否微信内置浏览器（H5）：公众号 JSAPI 只能在微信内调起 */
export function isWechatBrowser(): boolean {
    // #ifdef H5
    return typeof navigator !== 'undefined' && /MicroMessenger/i.test(navigator.userAgent || '');
    // #endif
    // #ifndef H5
    return false;
    // #endif
}

/**
 * 微信支付兜底候选顺序（按运行环境）：
 * - 小程序：wechatpay-mp（小程序 JSAPI）→ wechatpay
 * - 微信内 H5：wechatpay-jsapi（公众号 JSAPI）→ wechatpay-h5（H5 支付）→ wechatpay
 * - 微信外 H5：wechatpay-h5 → wechatpay → wechatpay-jsapi（仅微信内可用，放最后兜底并给出提示）
 * - APP：wechatpay
 */
export function resolveWechatMethodCandidates(): string[] {
    // #ifdef MP-WEIXIN
    return ["wechatpay-mp", "wechatpay"];
    // #endif
    // #ifdef H5
    return isWechatBrowser()
        ? ["wechatpay-jsapi", "wechatpay-h5", "wechatpay"]
        : ["wechatpay-h5", "wechatpay", "wechatpay-jsapi"];
    // #endif
    // #ifdef APP-PLUS
    return ["wechatpay"];
    // #endif
}

/** 按端/场景解析当前首选的微信支付方法 code（兼容旧调用） */
export function resolveWechatMethodCode(): PaymentMethod {
    return resolveWechatMethodCandidates()[0] as PaymentMethod;
}

/** 在可用 code 列表中按兜底顺序选出唯一微信支付方式 code；无命中返回空串 */
export function pickWechatMethodCode(codes: string[]): string {
    return resolveWechatMethodCandidates().find((c) => codes.includes(c)) || "";
}

/** 过滤 code 列表：非微信支付方式保留；微信支付系只保留当前端兜底链命中的那一个 */
export function filterWechatCodesForRuntime(codes: string[]): string[] {
    const picked = pickWechatMethodCode(codes);
    return codes.filter((c) => !isWechatpayMethod(c) || c === picked);
}

/** 过滤支付方式列表：非微信支付方式保留；微信支付系只保留当前端兜底链命中的那一个 */
export function filterWechatMethodsForRuntime<T extends { code: string }>(list: T[]): T[] {
    const picked = pickWechatMethodCode(list.map((m) => m.code));
    return list.filter((m) => !isWechatpayMethod(m.code) || m.code === picked);
}

/** 是否微信支付系方法（wechatpay / wechatpay-yourbao-h5 / wechatpay-yourbao-mweb） */
export function isWechatpayMethod(method: string): boolean {
    return method === 'wechatpay' || method.startsWith('wechatpay-');
}

/** 是否货到付款/门店收银类支付方式（含租户自建 cashier-* / cod-* 实例） */
export function isCodPaymentMethod(method: string): boolean {
    const m = String(method || '');
    return m === 'cod' || m === 'cash-on-delivery' || m === 'cod-payment-template' || m.startsWith('cashier');
}

/**
 * 公众号 JSAPI 支付：通过 WeixinJSBridge 调起微信收银台。
 * 仅在微信内置浏览器中可用；未注入 bridge 时等待 WeixinJSBridgeReady（3s 超时兜底）。
 * err_msg: get_brand_wcpay_request:ok / :cancel / :fail
 */
function jsapiPay(m: any): Promise<PaymentResult> {
    return new Promise((resolve) => {
        let settled = false;
        const done = (r: PaymentResult) => { if (!settled) { settled = true; resolve(r); } };
        const invoke = () => {
            const bridge = (window as any).WeixinJSBridge;
            if (!bridge) { done({ success: false, message: i18n.global.t('payment.wxH5Submitted') }); return; }
            bridge.invoke("getBrandWCPayRequest", {
                appId: m.appId,
                timeStamp: m.timeStamp,
                nonceStr: m.nonceStr,
                package: m.package,
                signType: m.signType || "RSA",
                paySign: m.paySign,
            }, (res: any) => {
                const msg = String(res?.err_msg || "");
                if (msg === "get_brand_wcpay_request:ok") {
                    done({ success: true });
                } else if (msg === "get_brand_wcpay_request:cancel") {
                    done({ success: false, message: i18n.global.t('payment.payCancelled') });
                } else {
                    done({ success: false, message: i18n.global.t('payment.payFailed') + (msg ? `: ${msg}` : "") });
                }
            });
        };
        if (typeof window !== "undefined" && (window as any).WeixinJSBridge) {
            invoke();
        } else if (typeof document !== "undefined") {
            document.addEventListener("WeixinJSBridgeReady", invoke, { once: true });
            setTimeout(() => {
                if (!(window as any).WeixinJSBridge) done({ success: false, message: i18n.global.t('payment.wxH5Submitted') });
            }, 3000);
        } else {
            done({ success: false, message: i18n.global.t('payment.wxH5Submitted') });
        }
    });
}

export interface PaymentResult {
    success: boolean;
    message?: string;
    orderCode?: string;
}

/**
 * Handle payment based on method and response from server.
 * - wechatpay: JSAPI in mini-program, H5 redirect in browser, Dev Bypass redirect in dev
 * - alipay: redirect to payment URL
 * - cod: immediate success
 * - balance-pay: immediate success (deducted server-side)
 */
export async function handlePayment(
    method: PaymentMethod,
    paymentData: any,
): Promise<PaymentResult> {
    const platform = getPlatform();

    // 微信支付系（wechatpay / wechatpay-yourbao-h5 / wechatpay-youshop-jsapi）统一走此分支
    if (isWechatpayMethod(method)) {
            if (platform === "mp-weixin") {
                // WeChat JSAPI payment in mini-program: 后端返回完整签名参数
                // Shop API 的 Payment.metadata 只暴露 metadata.public 字段
                try {
                    const m = paymentData.metadata?.public || paymentData.metadata || paymentData;
                    await wxRequestPayment({
                        timeStamp: m.timeStamp,
                        nonceStr: m.nonceStr,
                        package: m.package,
                        signType: m.signType,
                        paySign: m.paySign,
                    });
                    return { success: true, orderCode: paymentData.orderCode };
                } catch (e: any) {
                    return { success: false, message: e.errMsg || i18n.global.t('payment.payCancelled') };
                }
            } else if (platform === "h5") {
                // Shop API 的 Payment.metadata 只暴露 metadata.public 字段；充值/券包等接口直接返回扁平 pay 对象
                const pub = paymentData.metadata?.public || paymentData.metadata || paymentData || {};
                // 公众号 JSAPI：后端返回完整签名参数，须用 WeixinJSBridge 调起收银台
                if (pub.payType === "jsapi" || method === "wechatpay-jsapi") {
                    return await jsapiPay(pub);
                }
                // H5: Dev Bypass 返回相对 URL /wechatpay/dev-pay?orderCode=xxx
                // 生产 H5 返回完整 h5_url
                const rawUrl =
                    paymentData.h5Url ||
                    pub.h5Url ||
                    pub.payUrl ||
                    paymentData.payUrl;
                if (rawUrl) {
                    const baseUrl = getApiBase();
                    const fullUrl = rawUrl.startsWith('http')
                        ? rawUrl
                        : `${baseUrl}${rawUrl}`;
                    redirectPayment(fullUrl);
                    return { success: true, message: i18n.global.t('payment.wxH5Submitted') };
                }
                return { success: false, message: i18n.global.t('payment.noPayUrl') };
            } else {
                // APP - native WeChat SDK
                // #ifdef APP-PLUS
                return new Promise((resolve) => {
                    uni.requestPayment({
                        provider: "wxpay",
                        orderInfo: paymentData,
                        success: () => resolve({ success: true, orderCode: paymentData.orderCode }),
                        fail: (err: any) => resolve({ success: false, message: err.errMsg }),
                    });
                });
                // #endif
                return { success: false, message: i18n.global.t('payment.methodUnsupported') };
            }
    }

    if (isCodPaymentMethod(String(method))) {
        return { success: true, message: i18n.global.t('payment.codHint') };
    }

    switch (method) {
        case "alipay":
            if (paymentData.payUrl || paymentData.metadata?.payUrl) {
                redirectPayment(paymentData.payUrl || paymentData.metadata.payUrl);
                return { success: true, message: i18n.global.t('payment.alipaySubmitted') };
            }
            // #ifdef APP-PLUS
            return new Promise((resolve) => {
                uni.requestPayment({
                    provider: "alipay",
                    orderInfo: paymentData.orderString || paymentData.metadata?.orderString,
                    success: () => resolve({ success: true, orderCode: paymentData.orderCode }),
                    fail: (err: any) => resolve({ success: false, message: err.errMsg }),
                });
            });
            // #endif
            return { success: false, message: i18n.global.t('payment.alipayParamsMissing') };

        case "aggregate-pay":
            return { success: true, message: i18n.global.t('payment.aggregatePayHint') };

        case "balance-pay":
            return { success: true, message: i18n.global.t('payment.balancePaid') };

        default:
            return { success: false, message: i18n.global.t('payment.unknownMethod', { method }) };
    }
}

