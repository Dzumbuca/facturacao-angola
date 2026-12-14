import { describe, expect, it, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { getTenantWriteAccess } from '@/lib/tenant-api-access';
import { runWithTenant } from '@/lib/tenant-db';
import { isApplicationEnabled } from '@/lib/platform-apps';
import { getCountLimitStatus } from '@/lib/entitlements';

vi.mock('@/lib/tenant-api-access', () => ({ getTenantWriteAccess: vi.fn() }));
vi.mock('@/lib/tenant-db', () => ({ runWithTenant: vi.fn() }));
vi.mock('@/lib/platform-apps', () => ({ isApplicationEnabled: vi.fn() }));
vi.mock('@/lib/entitlements', () => ({ getCountLimitStatus: vi.fn() }));

const mkReq = (body: unknown) => new Request('http://x', { method: 'POST', body: JSON.stringify(body) });
const ACCESS = { ok: true, access: { userId: 'u1', tenantId: 't1' } } as any;

const TX = () => ({
  $executeRaw: vi.fn().mockResolvedValue([]),
  product: {
    count: vi.fn().mockResolvedValue(3),
    findFirst: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockImplementation(async ({ data }: any) => ({ id: 'p1', ...data, price: data.price })),
  },
} as any);

describe('POST /api/produtos classificação', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getTenantWriteAccess).mockResolvedValue(ACCESS);
    vi.mocked(getCountLimitStatus).mockResolvedValue({ allowed: true, limit: 100, used: 3 } as any);
    vi.mocked(isApplicationEnabled).mockResolvedValue(false as any);
  });

  it('SERVICO ignora stock e grava artigo de serviço sem gestão de stock', async () => {
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await POST(mkReq({ nome: 'Consultoria', preco: '5000', articleType: 'SERVICE', stock: '9', minStock: '2' }));
    expect(res.status).toBe(200);
    expect(tx.product.create).toHaveBeenCalledWith({ data: expect.objectContaining({ articleType: 'SERVICE', stock: 0, minStock: 0, trackStock: false }) });
  });

  it('FASE173 F1: POST SERVICE não grava campos exclusivos de produto', async () => {
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await POST(mkReq({
      nome: 'Instalação', preco: '7500', articleType: 'SERVICE',
      barcode: '1234567890123', marca: 'MarcaX', modelo: 'ModeloY', purchasePrice: '300',
      stock: '9', minStock: '2',
    }));
    expect(res.status).toBe(200);
    expect(tx.product.create).toHaveBeenCalledWith({ data: expect.objectContaining({
      articleType: 'SERVICE', barcode: null, marca: null, modelo: null, purchasePrice: null,
      stock: 0, minStock: 0, trackStock: false,
    }) });
  });

  it('PRODUTO sem tipo mantém comportamento legado', async () => {
    const tx = TX();
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await POST(mkReq({ nome: 'Arroz', preco: '1000' }));
    expect(res.status).toBe(200);
    expect(tx.product.create).toHaveBeenCalledWith({ data: expect.objectContaining({ name: 'Arroz' }) });
  });

  it('400 quando articleType inválido', async () => {
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(TX()));
    const res = await POST(mkReq({ nome: 'X', preco: '10', articleType: 'THING' }));
    expect(res.status).toBe(400);
  });
});
