import { describe, expect, it, vi, beforeEach } from 'vitest';
import { PATCH } from './route';
import { getTenantWriteAccess } from '@/lib/tenant-api-access';
import { runWithTenant } from '@/lib/tenant-db';

vi.mock('@/lib/tenant-api-access', () => ({ getTenantWriteAccess: vi.fn() }));
vi.mock('@/lib/tenant-db', () => ({ runWithTenant: vi.fn() }));

const ACCESS = { ok: true, access: { userId: 'u1', tenantId: 't1' } } as any;
const ctx = { params: Promise.resolve({ id: 'c1' }) };
const mkReq = (body: unknown) => new Request('http://x', { method: 'PATCH', body: JSON.stringify(body) }) as any;

const TX = () => ({
  customer: {
    findFirst: vi.fn().mockResolvedValue({ id: 'c1' }),
    update: vi.fn().mockResolvedValue({ id: 'c1' }),
  },
} as any);

describe('PATCH /api/customers/[id] classificação', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getTenantWriteAccess).mockResolvedValue(ACCESS);
  });

  it('COMPANY grava representante e telefone', async () => {
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await PATCH(mkReq({ customerType: 'COMPANY', representativeName: 'Ana', phone: '923000000' }), ctx);
    expect(res.status).toBe(200);
    expect(tx.customer.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ customerType: 'COMPANY', representativeName: 'Ana', phone: '923000000' }),
    }));
  });

  it('INDIVIDUAL limpa representante', async () => {
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await PATCH(mkReq({ customerType: 'INDIVIDUAL', representativeName: 'Ignorar' }), ctx);
    expect(res.status).toBe(200);
    expect(tx.customer.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ customerType: 'INDIVIDUAL', representativeName: null }),
    }));
  });

  it('FASE173 F2: customerType null explícito preserva classificação legada (null)', async () => {
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await PATCH(mkReq({ customerType: null, phone: '923000000' }), ctx);
    expect(res.status).toBe(200);
    expect(tx.customer.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ customerType: null, representativeName: null, phone: '923000000' }),
    }));
  });

  it('FASE173 F2: PATCH sem customerType não altera a classificação', async () => {
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await PATCH(mkReq({ phone: '923111111' }), ctx);
    expect(res.status).toBe(200);
    const data = tx.customer.update.mock.calls[0][0].data;
    expect(data).not.toHaveProperty('customerType');
    expect(data).not.toHaveProperty('representativeName');
    expect(data.phone).toBe('923111111');
  });

  it('400 quando customerType inválido', async () => {
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await PATCH(mkReq({ customerType: 'ALIEN' }), ctx);
    expect(res.status).toBe(400);
    expect(tx.customer.update).not.toHaveBeenCalled();
  });
});
