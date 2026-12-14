import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

const captured = vi.hoisted(() => ({ props: null as any }));

vi.mock('@/lib/auth', () => ({ auth: vi.fn().mockResolvedValue({}) }));
vi.mock('@/lib/session', () => ({ getSessionTenantId: vi.fn().mockReturnValue('t1') }));
vi.mock('@/lib/tenant-db', () => ({ runWithTenant: vi.fn() }));
vi.mock('next/navigation', () => ({ notFound: vi.fn() }));
vi.mock('@/app/(dashboard)/invoices/new/invoice-form', () => ({
  InvoiceForm: (props: any) => { captured.props = props; return null; },
}));

import EditInvoiceDraftPage from '@/app/(dashboard)/invoices/drafts/[id]/edit/page';
import { runWithTenant } from '@/lib/tenant-db';
import { auth } from '@/lib/auth';
import { getSessionTenantId } from '@/lib/session';

const TX = () => ({
  invoiceDraft: {
    findFirst: vi.fn().mockResolvedValue({
      id: 'd1', items: [{ desc: 'Servico X', qty: 2, rate: 500, productId: 'p1' }],
      customerName: 'Legado', customerNif: null, applyVat: true, discountType: 'amount',
      discountValue: 0, observations: '', includeCompanyProfile: false, dueAt: null, companyBankAccountId: null,
    }),
  },
  customer: {
    findMany: vi.fn().mockResolvedValue([
      { id: 'c1', name: 'Cliente Legado', nif: null, customerType: null, phone: '923000000' },
      { id: 'c2', name: 'Empresa Lda', nif: '5000000173', customerType: 'COMPANY', phone: null },
    ]),
  },
  product: {
    findMany: vi.fn().mockResolvedValue([
      { id: 'p1', codigo: 'SVC1', name: 'Servico X', price: 500, stock: 0, categoria: 'GERAL', articleType: 'SERVICE' },
    ]),
  },
  tenant: { findUnique: vi.fn().mockResolvedValue(null) },
  companyBankAccount: { findMany: vi.fn().mockResolvedValue([]) },
} as any);

describe('FASE173 F3 — edição de rascunho preserva classificação', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    captured.props = null;
    vi.mocked(auth).mockResolvedValue({} as any);
    vi.mocked(getSessionTenantId).mockReturnValue('t1' as any);
    vi.mocked(runWithTenant).mockImplementation(async (_t: any, fn: any) => fn(TX()));
  });

  it('mapeia clientes com customerType e phone (legado null preservado)', async () => {
    const element = await EditInvoiceDraftPage({ params: Promise.resolve({ id: 'd1' }) });
    renderToStaticMarkup(element as any);
    expect(captured.props).not.toBeNull();
    expect(captured.props.initialCustomers).toEqual([
      { id: 'c1', name: 'Cliente Legado', nif: null, customerType: null, phone: '923000000' },
      { id: 'c2', name: 'Empresa Lda', nif: '5000000173', customerType: 'COMPANY', phone: null },
    ]);
    expect(captured.props.initialProducts[0].articleType).toBe('SERVICE');
    expect(captured.props.initialDraft.items).toEqual([{ desc: 'Servico X', qty: 2, rate: 500, productId: 'p1' }]);
  });
});
