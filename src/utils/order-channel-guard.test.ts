import { describe, expect, it } from 'vitest';
import { isActiveOrderConsistent } from './order-channel-guard';

describe('提交前订单/渠道一致性', () => {
    it('订单 id 一致才允许提交', () => {
        expect(isActiveOrderConsistent('o-1', { id: 'o-1' })).toBe(true);
        expect(isActiveOrderConsistent('o-1', { id: 'o-2' })).toBe(false);
        expect(isActiveOrderConsistent('o-1', null)).toBe(false);
        expect(isActiveOrderConsistent('', { id: 'o-1' })).toBe(false);
    });
});
