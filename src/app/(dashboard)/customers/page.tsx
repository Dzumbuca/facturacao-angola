import { auth } from "@/lib/auth";
import { getSessionTenantId } from "@/lib/session";
import { runWithTenant } from "@/lib/tenant-db";
import { aggregateOutstandingByCustomer } from '@/lib/outstanding';
import { CustomerManagement } from "./customer-management";

export default async function CustomersPage() {
  const tenantId = getSessionTenantId(await auth());
  if (!tenantId) return <p>Empresa não configurada.</p>;
  const [customers, balances] = await runWithTenant(tenantId, async (tx) => Promise.all([
    tx.customer.findMany({ where: { tenantId } }),
    tx.invoice.findMany({
      where: { tenantId, type: 'FT', status: 'ISSUED' },
      select: { customerId: true, total: true, payments: { select: { amount: true, status: true } } },
    }),
  ]));
  const balanceByCustomer = aggregateOutstandingByCustomer(balances);
  const initialCustomers = customers.map((customer: { id: string; name: string; customerType: 'INDIVIDUAL' | 'COMPANY' | null; phone: string | null; representativeName: string | null; nif: string | null; email: string | null; address: string | null }) => ({ id: customer.id, name: customer.name, customerType: customer.customerType, phone: customer.phone, representativeName: customer.representativeName, nif: customer.nif, email: customer.email, address: customer.address, outstanding: balanceByCustomer.get(customer.id) ?? 0 }));

  return <CustomerManagement initialCustomers={initialCustomers} />;
}
