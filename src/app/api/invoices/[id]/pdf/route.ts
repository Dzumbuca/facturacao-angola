import { NextRequest, NextResponse } from 'next/server';
import { getTenantReadAccess } from '@/lib/tenant-api-access';
import { runWithTenant } from '@/lib/tenant-db';
import { generateInvoicePDF } from '@/lib/pdf-generator';
import { verifyInvoiceIntegrity, isCryptographicallyValid } from '@/lib/invoice-verify';

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Context) {
  const access = await getTenantReadAccess();
  if (!access.ok) return NextResponse.json(access.body, { status: access.status });
  const { tenantId, userId } = access.access;
  const { id } = await params;
  const invoice = await runWithTenant(tenantId, (tx) => tx.invoice.findFirst({
    where: { id, tenantId },
    include: {
      customer: true,
      items: true,
      companyLogo: true,
      payments: { orderBy: { paymentDate: 'asc' } },
    },
  }), { userId }) as any;
  if (!invoice) return NextResponse.json({ error: 'Factura não encontrada.' }, { status: 404 });

  const verifyInput = {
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
  };
  const verification = verifyInvoiceIntegrity(verifyInput);
  if (!isCryptographicallyValid(verification)) {
    return NextResponse.json({
      error: 'A integridade criptográfica da factura não pôde ser confirmada.',
      verificationStatus: verification.status,
    }, { status: 403 });
  }
  try {
    const pdf = await generateInvoicePDF({
      ...invoice,
      customer: invoice.customer,
      createdAt: invoice.issuedAt,
      items: invoice.items.map((item: any) => ({
        desc: item.description,
        qty: Number(item.quantity),
        rate: Number(item.unitPrice),
        total: Number(item.total),
        taxRate: Number(item.taxRate),
      })),
    });
    return new NextResponse(pdf as any, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${invoice.number.replace(/[^A-Za-z0-9._-]/g, '_')}.pdf"` } });
  } catch (error) {
    console.error('Erro ao reconstruir PDF da factura:', error);
    return NextResponse.json({ error: 'Não foi possível gerar o PDF.' }, { status: 500 });
  }
}