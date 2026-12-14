import { auth } from '@/lib/auth';
import { getSessionTenantId } from '@/lib/session';
import { runWithTenant } from '@/lib/tenant-db';
import { getInvoiceQuota } from '@/lib/invoice-quota';
import { InvoiceForm } from './invoice-form';

export default async function NewInvoicePage() {
  const tenantId = getSessionTenantId(await auth());
  if (!tenantId) return <p>Empresa não configurada.</p>;

  const [[customers, products, tenant, bankAccounts], quota] = await Promise.all([
    runWithTenant(tenantId, async (tx) => Promise.all([
      tx.customer.findMany({ where: { tenantId }, orderBy: { name: 'asc' } }),
      tx.product.findMany({ where: { tenantId }, orderBy: { name: 'asc' } }),
      tx.tenant.findUnique({
        where: { id: tenantId },
        select: {
          nif: true,
          address: true,
          phone: true,
          email: true,
          website: true,
          bankName: true,
          bankAccountName: true,
          iban: true,
          currentLogoId: true,
          defaultPaymentDays: true,
          defaultObservations: true,
          defaultMessage: true,
        },
      }),
      tx.companyBankAccount.findMany({ where: { tenantId, isActive: true }, orderBy: [{ isPrimary: 'desc' }, { bankName: 'asc' }], select: { id: true, bankName: true, label: true } }),
    ])),
    getInvoiceQuota(tenantId),
  ]);
  const hasCompanyProfile = Boolean(tenant && (
    tenant.currentLogoId || [
      tenant.nif,
      tenant.address,
      tenant.phone,
      tenant.email,
      tenant.website,
      tenant.bankName,
      tenant.bankAccountName,
      tenant.iban,
    ].some((value) => value?.trim())
  ));
  const initialDueAt = tenant?.defaultPaymentDays !== null && tenant?.defaultPaymentDays !== undefined
    ? new Date(Date.now() + tenant.defaultPaymentDays * 86400000).toLocaleDateString('en-CA', { timeZone: 'Africa/Luanda' })
    : '';

  return <InvoiceForm
    initialCustomers={customers.map((customer: { id: string; name: string; nif: string | null }) => ({ id: customer.id, name: customer.name, nif: customer.nif }))}
    initialProducts={products.map((product: { id: string; codigo: string | null; name: string; price: unknown; stock: number; categoria: string; articleType: 'PRODUCT' | 'SERVICE' | null }) => ({
      id: product.id,
      codigo: product.codigo,
      name: product.name,
      price: Number(product.price),
      stock: product.stock,
      categoria: product.categoria,
      articleType: product.articleType,
    }))}
    hasCompanyProfile={hasCompanyProfile}
    bankAccounts={bankAccounts}
    initialDueAt={initialDueAt}
    defaultObservations={tenant?.defaultObservations || tenant?.defaultMessage || ''}
    quota={quota}
  />;
}
