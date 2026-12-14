import { describe, expect, it, vi, beforeEach } from 'vitest';
import { PATCH } from './route';
import { getTenantWriteAccess } from '@/lib/tenant-api-access';
import { runWithTenant } from '@/lib/tenant-db';
import { isApplicationEnabled } from '@/lib/platform-apps';

vi.mock('@/lib/tenant-api-access', () => ({ getTenantWriteAccess: vi.fn() }));
vi.mock('@/lib/tenant-db', () => ({ runWithTenant: vi.fn() }));
vi.mock('@/lib/platform-apps', () => ({ isApplicationEnabled: vi.fn() }));

const ACCESS = { ok: true, access: { userId: 'u1', tenantId: 't1' } } as any;
const ctx = { params: Promise.resolve({ id: 'p1' }) };
const mkReq = (body: unknown) => new Request('http://x', { method: 'PATCH', body: JSON.stringify(body) }) as any;

const TX = () => ({
  product: {
    findFirst: vi.fn().mockResolvedValue({ id: 'p1' }),
    update: vi.fn().mockResolvedValue({ id: 'p1', price: 100 }),
  },
} as any);

describe('PATCH /api/produtos/[id] classificação', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getTenantWriteAccess).mockResolvedValue(ACCESS);
    vi.mocked(isApplicationEnabled).mockResolvedValue(false as any);
  });

  it('SERVICE força stock zero e sem preço de compra', async () => {
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await PATCH(mkReq({ articleType: 'SERVICE', stock: 7, minStock: 1, purchasePrice: '300' }), ctx);
    expect(res.status).toBe(200);
    expect(tx.product.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ articleType: 'SERVICE', stock: 0, minStock: 0, trackStock: false, purchasePrice: null }),
    }));
  });

  it('FASE173 F1: transição PRODUCT→SERVICE limpa campos exclusivos de produto', async () => {
    const tx = TX();
    // 1.ª chamada: existência do artigo; 2.ª: choque de código de barras (sem choque)
    tx.product.findFirst = vi.fn().mockResolvedValueOnce({ id: 'p1' }).mockResolvedValue(null);
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await PATCH(mkReq({
      articleType: 'SERVICE', barcode: '1234567890123', marca: 'MarcaX', modelo: 'ModeloY',
      purchasePrice: '300', stock: 7, minStock: 1,
    }), ctx);
    expect(res.status).toBe(200);
    expect(tx.product.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        articleType: 'SERVICE', barcode: null, marca: null, modelo: null,
        purchasePrice: null, stock: 0, minStock: 0, trackStock: false,
      }),
    }));
  });

  it('FASE173: SERVICE→PRODUCT repõe gestão de stock quando WMS activo', async () => {
    vi.mocked(isApplicationEnabled).mockResolvedValue(true as any);
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await PATCH(mkReq({ articleType: 'PRODUCT', stock: 5, minStock: 1 }), ctx);
    expect(res.status).toBe(200);
    expect(tx.product.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ articleType: 'PRODUCT', stock: 5, minStock: 1, trackStock: true }),
    }));
  });

  it('400 quando articleType inválido', async () => {
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await PATCH(mkReq({ articleType: 'THING' }), ctx);
    expect(res.status).toBe(400);
    expect(tx.product.update).not.toHaveBeenCalled();
  });
});
