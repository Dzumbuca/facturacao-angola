import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('./tenant-db', () => ({ runWithTenant: vi.fn() }));

import { decrementStockForInvoice, registerStockEntry } from './stock-service';
import { runWithTenant } from './tenant-db';

/**
 * FASE 173 F4 — defesa em profundidade: decrementStockForInvoice deve ignorar
 * artigos sem controlo de stock (trackStock=false) mesmo que o caller falhe
 * o filtro, e continuar a movimentar artigos com controlo normalmente.
 */
function txFor(product: any) {
  return {
    product: {
      findFirst: vi.fn().mockResolvedValue(product),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    productWarehouseStock: {
      findMany: vi.fn().mockResolvedValue([{ id: 'pws1', quantity: 10, lotId: null }]),
      update: vi.fn().mockResolvedValue({ id: 'pws1', quantity: 8 }),
    },
    stockMovement: {
      create: vi.fn().mockResolvedValue({ id: 'm1' }),
    },
  } as any;
}

describe('decrementStockForInvoice — guarda trackStock (F4)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('ignora artigo com trackStock=false: sem movimentos nem baixa', async () => {
    const tx = txFor({ id: 'svc1', stock: 0, trackStock: false });
    await decrementStockForInvoice('t1', 'inv1', 'w1', [{ productId: 'svc1', quantity: 3 }], tx);
    expect(tx.productWarehouseStock.findMany).not.toHaveBeenCalled();
    expect(tx.product.updateMany).not.toHaveBeenCalled();
    expect(tx.stockMovement.create).not.toHaveBeenCalled();
  });

  it('movimenta artigo com trackStock=true normalmente', async () => {
    const tx = txFor({ id: 'p1', stock: 10, trackStock: true });
    await decrementStockForInvoice('t1', 'inv2', 'w1', [{ productId: 'p1', quantity: 2 }], tx);
    expect(tx.product.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 'p1', tenantId: 't1' }),
      data: { stock: { decrement: 2 } },
    }));
    expect(tx.stockMovement.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        tenantId: 't1', productId: 'p1', warehouseId: 'w1', type: 'OUT',
        quantity: 2, quantitySigned: -2, reference: 'INV-inv2',
      }),
    }));
  });

  it('misto: ignora serviço e baixa apenas o produto controlado', async () => {
    const tx = txFor(null);
    tx.product.findFirst = vi.fn(async ({ where }: any) =>
      where.id === 'svc1' ? { id: 'svc1', stock: 0, trackStock: false } : { id: 'p1', stock: 10, trackStock: true });
    await decrementStockForInvoice('t1', 'inv3', 'w1', [
      { productId: 'svc1', quantity: 5 },
      { productId: 'p1', quantity: 1 },
    ], tx);
    expect(tx.stockMovement.create).toHaveBeenCalledTimes(1);
    expect(tx.stockMovement.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ productId: 'p1', quantity: 1 }),
    }));
    expect(tx.product.updateMany).toHaveBeenCalledTimes(1);
  });
});

/**
 * FASE 175 — registerStockEntry é o choke point de entradas por compra e de
 * devoluções físicas (registerPhysicalReturn delega aqui). Deve rejeitar
 * artigos sem controlo de stock dentro da transacção.
 */
describe('registerStockEntry — guarda trackStock (Fase 175)', () => {
  beforeEach(() => vi.resetAllMocks());

  function entryTx(trackStock: boolean) {
    return {
      $executeRaw: vi.fn().mockResolvedValue(1),
      stockMovement: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'm1' }),
      },
      product: {
        findFirst: vi.fn().mockResolvedValue({ id: 'px', tenantId: 't1', trackStock }),
        update: vi.fn().mockResolvedValue({ id: 'px', stock: 5 }),
      },
      warehouse: { findFirst: vi.fn().mockResolvedValue({ id: 'w1', isActive: true }) },
      productWarehouseStock: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'pws1', quantity: 5, reservedQuantity: 0 }),
        update: vi.fn().mockResolvedValue({ id: 'pws1' }),
      },
    } as any;
  }

  it('rejeita SERVICE (trackStock=false) sem movimento nem incremento', async () => {
    const tx = entryTx(false);
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    await expect(registerStockEntry('t1', 'svc1', 'w1', 5, 'Compra')).rejects.toThrow('Artigo sem controlo de stock');
    expect(tx.stockMovement.create).not.toHaveBeenCalled();
    expect(tx.product.update).not.toHaveBeenCalled();
  });

  it('PRODUCT controlado regista entrada normalmente', async () => {
    const tx = entryTx(true);
    vi.mocked(runWithTenant).mockImplementation(async (_t, fn) => fn(tx));
    const res = await registerStockEntry('t1', 'p1', 'w1', 5, 'Compra');
    expect(tx.stockMovement.create).toHaveBeenCalledTimes(1);
    expect((res as any).movement.id).toBe('m1');
  });
});
