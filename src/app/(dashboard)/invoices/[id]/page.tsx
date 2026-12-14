import Link from 'next/link';
import { notFound } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getSessionTenantId } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import { getInvoiceState } from '@/lib/invoice-state';
import { verifyInvoiceIntegrity } from '@/lib/invoice-verify';
import { PaymentPanel } from './payment-panel';
import { SendInvoiceEmail } from './send-invoice-email';
import { ShareInvoiceButton } from '@/components/invoice-share-button';

type Props = { params: Promise<{ id: string }> };
const money = (value: number) => new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(value);
const states = { DRAFT: 'Rascunho', CANCELLED: 'Anulada', PAID: 'Paga', PARTIALLY_PAID: 'Parcialmente paga', OVERDUE: 'Vencida', ISSUED: 'Emitida' };

export default async function InvoiceDetailPage({ params }: Props) {
  const tenantId = getSessionTenantId(await auth());
  if (!tenantId) return <p>Empresa não configurada.</p>;
  const { id } = await params;
  const invoice = await prisma.invoice.findFirst({ where: { id, tenantId }, include: { customer: true, items: true, tenant: { select: { defaultPaymentMethod: true } }, payments: { orderBy: { createdAt: 'desc' }, include: { events: { orderBy: { createdAt: 'asc' } } } } } });
  if (!invoice) notFound();
  const confirmed = invoice.payments.filter((payment: any) => payment.status === 'CONFIRMED').reduce((sum: number, payment: any) => sum + Number(payment.amount), 0);
  const state = getInvoiceState(invoice, confirmed);
  const cryptoVerification = verifyInvoiceIntegrity({
    id: invoice.id,
    number: invoice.number,
    type: invoice.type,
    status: invoice.status,
    seriesCode: invoice.seriesCode,
    documentType: invoice.documentType,
    year: invoice.year,
    tenantId: invoice.tenantId,
    customerId: invoice.customerId,
    customerName: invoice.customerName ?? invoice.customer?.name,
    customerNif: invoice.customerNif ?? invoice.customer?.nif,
    currency: invoice.currency,
    subTotal: Number(invoice.subTotal ?? 0),
    taxTotal: Number(invoice.taxTotal ?? 0),
    total: Number(invoice.total ?? 0),
    discountAmount: invoice.discountAmount ? Number(invoice.discountAmount) : null,
    discountType: invoice.discountType,
    discountValue: invoice.discountValue ? Number(invoice.discountValue) : null,
    observations: invoice.observations,
    applyVat: invoice.applyVat,
    includeCompanyProfile: invoice.includeCompanyProfile,
    companyProfileSnapshot: invoice.companyProfileSnapshot,
    companyLogoId: invoice.companyLogoId,
    hash: invoice.hash,
    previousHash: invoice.previousHash,
    signature: invoice.signature,
    hashVersion: invoice.hashVersion,
    chainSequence: invoice.chainSequence,
    issuedAt: invoice.issuedAt,
    items: invoice.items.map((item: any) => ({
      position: item.position,
      description: item.description,
      productId: item.productId,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      taxRate: Number(item.taxRate),
      total: Number(item.total),
    })),
  });
  const paymentList = invoice.payments.map((payment: any) => ({ id: payment.id, amount: Number(payment.amount), method: payment.method, status: payment.status, paymentDate: payment.paymentDate.toISOString(), reference: payment.reference, notes: payment.notes, events: payment.events.map((event: any) => ({ ...event, createdAt: event.createdAt.toISOString() })) }));
  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><Link href="/invoices" className="text-sm font-semibold text-[#2878d0]">← Facturas</Link><h2 className="mt-2 text-2xl font-bold text-[#1c2d3f]">{invoice.number}</h2><p className="mt-1 text-sm text-[#708195]">{invoice.type} · {invoice.customer.name} · {states[state]} · Criptografia: {cryptoVerification.status === 'VALID' ? 'Válida' : cryptoVerification.status === 'INVALID_HASH' ? 'Hash inválido' : cryptoVerification.status === 'INVALID_SIGNATURE' ? 'Assinatura inválida' : cryptoVerification.status === 'MISSING_SIGNATURE' ? 'Sem assinatura' : cryptoVerification.status === 'UNSUPPORTED_VERSION' ? 'Versão não suportada' : cryptoVerification.status === 'KEY_UNAVAILABLE' ? 'Chave indisponível' : cryptoVerification.status === 'INCOMPLETE_DATA' ? 'Dados incompletos' : '—'}</p></div><div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center"><ShareInvoiceButton invoiceId={invoice.id} waBase={`Factura ${invoice.number} — total ${money(Number(invoice.total))}. Consulta aqui:`} /><a href={`/api/invoices/${invoice.id}/pdf`} className="inline-flex min-h-10 items-center rounded-lg border border-[#cdddeb] bg-white px-4 text-sm font-semibold text-[#2878d0]">Descarregar PDF</a></div></div>
    <section className="rounded-2xl border border-[#e2e9f1] bg-white p-5 md:p-6"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><div><p className="text-xs text-[#708195]">Adquirente</p><p className="mt-1 font-semibold text-[#263c52]">{invoice.customer.name}</p><p className="text-xs text-[#708195]">{invoice.customer.nif ? `NIF ${invoice.customer.nif}` : 'Sem NIF'}</p></div><div><p className="text-xs text-[#708195]">Emissão</p><p className="mt-1 font-semibold text-[#263c52]">{invoice.issuedAt.toLocaleDateString('pt-AO')}</p></div><div><p className="text-xs text-[#708195]">Vencimento</p><p className="mt-1 font-semibold text-[#263c52]">{invoice.dueAt?.toLocaleDateString('pt-AO') ?? 'Não indicado'}</p></div><div><p className="text-xs text-[#708195]">Total</p><p className="mt-1 tabular-nums text-xl font-bold text-[#1c2d3f]">{money(Number(invoice.total))}</p></div></div></section>
    <section className="overflow-x-auto rounded-2xl border border-[#e2e9f1] bg-white"><table className="min-w-[620px] w-full text-left text-sm"><thead className="bg-[#f7f9fc] text-xs uppercase tracking-wide text-[#708195]"><tr><th className="px-4 py-3">Artigo</th><th className="px-4 py-3 text-right">Quantidade</th><th className="px-4 py-3 text-right">Preço unitário</th><th className="px-4 py-3 text-right">Total</th></tr></thead><tbody className="divide-y divide-[#edf1f5]">{invoice.items.map((item: any) => <tr key={item.id}><td className="px-4 py-3 font-medium text-[#263c52]">{item.description}</td><td className="px-4 py-3 text-right tabular-nums">{Number(item.quantity)}</td><td className="px-4 py-3 text-right tabular-nums">{money(Number(item.unitPrice))}</td><td className="px-4 py-3 text-right tabular-nums font-semibold">{money(Number(item.total))}</td></tr>)}</tbody></table><div className="space-y-2 border-t border-[#edf1f5] p-4 text-right text-sm"><p className="text-[#607286]">Subtotal: {money(Number(invoice.subTotal))}</p>{Number(invoice.discountAmount) > 0 && <p className="text-[#607286]">Desconto: −{money(Number(invoice.discountAmount))}</p>}<p className="text-[#607286]">IVA: {money(Number(invoice.taxTotal))}</p><p className="text-base font-bold text-[#1c2d3f]">Total: {money(Number(invoice.total))}</p></div>{invoice.observations && <p className="border-t border-[#edf1f5] px-4 py-3 text-sm text-[#607286]"><strong>Observações:</strong> {invoice.observations}</p>}</section>
    {invoice.type === 'FT' && invoice.status === 'ISSUED' && <PaymentPanel invoiceId={invoice.id} invoiceStatus={invoice.status} total={Number(invoice.total)} initialPayments={paymentList} defaultMethod={invoice.tenant.defaultPaymentMethod ?? undefined} />}
    {invoice.type === 'FT' && invoice.status === 'ISSUED' && <SendInvoiceEmail invoiceId={invoice.id} customerEmail={invoice.customer.email} />}
  </div>;
}
