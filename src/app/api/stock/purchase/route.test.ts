import { describe, expect, it, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { getTenantWriteAccess } from '@/lib/tenant-api-access';
import { runWithTenant } from '@/lib/tenant-db';

vi.mock('@/lib/tenant-api-access', () => ({ getTenantWriteAccess: vi.fn() }));
vi.mock('@/lib/tenant-db', () => ({ runWithTenant: vi.fn() }));

const mkReq = (b: any) => new Request('http://x', { method: 'POST', body: JSON.stringify(b) });
const ACCESS = { ok: true, access: { tenantId: 't1', userId: 'u1' } } as any;

function txFor(trackStock: boolean) {
  return {
    $executeRaw: vi.fn().mockResolvedValue(1),
    stockMovement: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(async ({ data }: any) => ({ id: 'm1', ...data })),
    },
    product: {
      findFirst: vi.fn().mockResolvedValue({ id: 'px', tenantId: 't1', trackStock }),
      update: vi.fn().mockImplementation(async ({ data }: any) => ({ id: 'px', stock: data.stock.increment })),
    },
    warehouse: { findFirst: vi.fn().mockResolvedValue({ id: 'w1', isActive: true }) },
    productWarehouseStock: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'pws1', quantity: 5, reservedQuantity: 0 }),
      update: vi.fn().mockResolvedValue({ id: 'pws1' }),
    },
  } as any;
}

describe('FASE175 POST /api/stock/purchase (registerStockEntry) guarda trackStock', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getTenantWriteAccess).mockResolvedValue(ACCESS);
  });

  it('SERVICE rejeitado com 400 e sem movimento', async () => {
    const tx = txFor(false);
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await POST(mkReq({ productId: 'svc1', warehouseId: 'w1', quantity: 5 }));
    expect(res.status).toBe(400);
    expect(tx.stockMovement.create).not.toHaveBeenCalled();
    expect(tx.product.update).not.toHaveBeenCalled();
  });

  it('PRODUCT controlado entra stock normalmente (201)', async () => {
    const tx = txFor(true);
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await POST(mkReq({ productId: 'p1', warehouseId: 'w1', quantity: 5 }));
    expect(res.status).toBe(201);
    expect(tx.stockMovement.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ type: 'IN', quantity: 5, quantitySigned: 5 }),
    }));
  });
});
