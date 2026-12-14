import { describe, expect, it, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { getTenantReadAccess, getTenantWriteAccess } from '@/lib/tenant-api-access';
import { runWithTenant } from '@/lib/tenant-db';
import { getCountLimitStatus } from '@/lib/entitlements';

vi.mock('@/lib/tenant-api-access', () => ({
  getTenantReadAccess: vi.fn(),
  getTenantWriteAccess: vi.fn(),
}));
vi.mock('@/lib/tenant-db', () => ({ runWithTenant: vi.fn() }));
vi.mock('@/lib/entitlements', () => ({ getCountLimitStatus: vi.fn() }));

const mkReq = (body: unknown) => new Request('http://x', { method: 'POST', body: JSON.stringify(body) });

const ACCESS = { ok: true, access: { userId: 'u1', tenantId: 't1' } } as any;

const TX = () => ({
  $executeRaw: vi.fn().mockResolvedValue([]),
  customer: {
    count: vi.fn().mockResolvedValue(5),
    create: vi.fn().mockResolvedValue({ id: 'c1', name: 'Cliente A', nif: '5000000001', email: null, address: null }),
  },
} as any);

describe('POST /api/customers', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getTenantWriteAccess).mockResolvedValue(ACCESS);
  });

  it('401 quando não autenticado', async () => {
    vi.mocked(getTenantWriteAccess).mockResolvedValue({ ok: false, status: 401, body: { error: 'Não autenticado' } } as any);
    const res = await POST(mkReq({ name: 'Cliente A' }));
    expect(res.status).toBe(401);
  });

  it('400 quando nome ausente', async () => {
    const res = await POST(mkReq({}));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('Nome');
  });

  it('403 quando limite de clientes atingido', async () => {
    vi.mocked(getCountLimitStatus).mockResolvedValue({ allowed: false, limit: 30, used: 30 } as any);
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(TX()));
    const res = await POST(mkReq({ name: 'Cliente A' }));
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe('LIMIT_REACHED');
  });

  it('200 cria cliente quando abaixo do limite', async () => {
    vi.mocked(getCountLimitStatus).mockResolvedValue({ allowed: true, limit: 30, used: 5 } as any);
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await POST(mkReq({ name: 'Cliente A', nif: '5000000001', email: 'a@example.com' }));
    expect(res.status).toBe(200);
    expect(tx.customer.create).toHaveBeenCalledWith({ data: expect.objectContaining({ name: 'Cliente A', tenantId: 't1' }) });
  });

  it('500 não expõe credenciais nem dados sensíveis', async () => {
    vi.mocked(runWithTenant).mockRejectedValue(new Error('DB connection failed'));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await POST(mkReq({ name: 'Cliente A' }));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe('Erro ao criar cliente');
    expect(JSON.stringify(body)).not.toMatch(/password|secret|supabase|postgres|connection|DB connection/i);
    spy.mockRestore();
  });

  it('guarda tipo EMPRESA com telefone e representante', async () => {
    vi.mocked(getCountLimitStatus).mockResolvedValue({ allowed: true, limit: 30, used: 5 } as any);
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await POST(mkReq({ name: 'Empresa Lda', customerType: 'COMPANY', phone: '923000000', representativeName: 'Ana Representante' }));
    expect(res.status).toBe(200);
    expect(tx.customer.create).toHaveBeenCalledWith({ data: expect.objectContaining({ customerType: 'COMPANY', phone: '923000000', representativeName: 'Ana Representante' }) });
  });

  it('cliente PARTICULAR não guarda representante', async () => {
    vi.mocked(getCountLimitStatus).mockResolvedValue({ allowed: true, limit: 30, used: 5 } as any);
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await POST(mkReq({ name: 'Particular', customerType: 'INDIVIDUAL', phone: '911000000', representativeName: 'Não deve gravar' }));
    expect(res.status).toBe(200);
    expect(tx.customer.create).toHaveBeenCalledWith({ data: expect.objectContaining({ customerType: 'INDIVIDUAL', phone: '911000000', representativeName: null }) });
  });

  it('400 quando customerType inválido', async () => {
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(TX()));
    const res = await POST(mkReq({ name: 'Cliente A', customerType: 'ALIEN' }));
    expect(res.status).toBe(400);
  });
});