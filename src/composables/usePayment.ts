import { wxRequestPayment, redirectPayment, getPlatform } from "../utils/platform";
import { i18n } from "../i18n";
import { getApiBase } from "../api/client";

export type PaymentMethod =
    | "wechatpay" | "wechatpay-mp" | "wechatpay-h5"
    | "wechatpay-yourbao-h5" | "wechatpay-yourbao-mweb"
    | "alipay" | "cod" | "balance-pay" | "aggregate-pay";

/**
 * 按端/场景解析实际使用的微信支付方法 code：
 * - 小程序 → wechatpay-mp（小程序 appid JSAPI）
 * - H5 → wechatpay-h5（H5 支付）
 * - APP → wechatpay（保留旧值兼容）
 */
export function resolveWechatMethodCode(): PaymentMethod {
    // #ifdef MP-WEIXIN
    return "wechatpay-mp";
    // #endif
    // #ifdef H5
    return "wechatpay-h5";
    // #endif
    // #ifdef APP-PLUS
    return "wechatpay";
    // #endif
}

/** 是否微信支付系方法（wechatpay / wechatpay-yourbao-h5 / wechatpay-yourbao-mweb） */
export function isWechatpayMethod(method: string): boolean {
    return method === 'wechatpay' || method.startsWith('wechatpay-');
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
                // H5: Dev Bypass 返回相对 URL /wechatpay/dev-pay?orderCode=xxx
                // 生产 H5 返回完整 h5_url
                // Shop API 的 Payment.metadata 只暴露 metadata.public 字段
                const pub = paymentData.metadata?.public || paymentData.metadata || {};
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

        case "cod":
            return { success: true, message: i18n.global.t('payment.codHint') };

        case "aggregate-pay":
            return { success: true, message: i18n.global.t('payment.aggregatePayHint') };

        case "balance-pay":
            return { success: true, message: i18n.global.t('payment.balancePaid') };

        default:
            return { success: false, message: i18n.global.t('payment.unknownMethod', { method }) };
    }
}

