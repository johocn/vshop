import { getGraphQLClient } from '../client';

// 说明：getJsapiSignature 已弃用——微信 JS-SDK 签名改由 zhao-sso REST 接口提供（见 src/utils/wechat.ts），
// 不再依赖 Vendure 的 wechatJsapiSignature 字段（e.joho.cn 上未暴露）。

export async function getWxacode(scene: string, path?: string): Promise<{ contentType: string; base64: string }> {
    const client = getGraphQLClient();
    const res: any = await client.request(`query WechatWxacode($scene: String!, $path: String, $width: Int) {
        wechatWxacode(scene: $scene, path: $path, width: $width) {
            contentType base64
        }
    }`, { scene, path, width: 430 });
    return res.wechatWxacode;
}

/**
 * 生成公众号一次性订阅消息授权链接（需登录）。
 * redirectUrl 由前端传入当前站点地址，后端校验同域后拼进微信授权链接。
 */
export async function createWechatSubscribeAuthUrl(redirectUrl?: string): Promise<{ scene: number; url: string }> {
    const client = getGraphQLClient();
    const res: any = await client.request(`mutation CreateWechatSubscribeAuthUrl($redirectUrl: String) {
        createWechatSubscribeAuthUrl(redirectUrl: $redirectUrl) { scene url }
    }`, { redirectUrl });
    return res.createWechatSubscribeAuthUrl;
}

/** 微信授权回跳确认（公开接口，凭 reserved 随机串匹配授权记录） */
export async function confirmWechatSubscribeAuth(input: {
    reserved: string;
    openid?: string;
    templateId?: string;
    action: string;
    scene?: number;
}): Promise<boolean> {
    const client = getGraphQLClient();
    const res: any = await client.request(`mutation ConfirmWechatSubscribeAuth($input: ConfirmWechatSubscribeAuthInput!) {
        confirmWechatSubscribeAuth(input: $input)
    }`, { input });
    return !!res.confirmWechatSubscribeAuth;
}
