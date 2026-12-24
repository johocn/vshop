import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../stores/tenant', () => ({ useTenantStore: () => ({ token: 'tok-test' }) }));
vi.mock('../stores/auth', () => ({ useAuthStore: () => ({ token: '', logout: vi.fn() }) }));
vi.mock('../i18n', () => ({ i18n: { global: { t: (k: string) => k } } }));

import { waitTenantGate, openTenantGate, requireTenantToken } from './client';

describe('租户请求闸门与空 token 禁止放行', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('未就绪超时返回 false，不回落默认渠道', async () => {
        vi.useFakeTimers();
        const p = waitTenantGate();
        await vi.advanceTimersByTimeAsync(8000);
        await expect(p).resolves.toBe(false);
    });

    it('openTenantGate 后返回 true', async () => {
        openTenantGate();
        await expect(waitTenantGate()).resolves.toBe(true);
    });

    it('requireTenantToken 对未就绪/空 token 抛错，正常 token 返回', () => {
        expect(() => requireTenantToken(false, 'tok')).toThrow();
        expect(() => requireTenantToken(true, '')).toThrow();
        expect(() => requireTenantToken(true, '   ')).toThrow();
        expect(requireTenantToken(true, ' tok-1 ')).toBe('tok-1');
    });
});
