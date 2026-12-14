import { runWithTenant } from './tenant-db';
import { XMLBuilder } from 'fast-xml-parser';
import { getSAFTDocumentType } from './saft-period';
import { isCryptographicallyValid, verifyInvoiceIntegrity } from './invoice-verify';

export const generateSAFTAO = async (tenantId: string, month: number, year: number): Promise<string> => {
  return runWithTenant(tenantId, async (tx) => {
    const tenant = await tx.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant não encontrado');

    const invoices = await tx.invoice.findMany({
      where: {
        tenantId,
        status: { in: ['ISSUED', 'ANULADA'] },
        issuedAt: {
          gte: new Date(year, month - 1, 1),
          lt: new Date(year, month, 1)
        }
      },
      include: {
        customer: true,
        items: { orderBy: { position: 'asc' } }
      }
    });

    // Integridade fiscal: apenas facturas criptograficamente válidas entram no SAF-T.
    const validInvoices = invoices.filter((invoice: any) => {
      const verification = verifyInvoiceIntegrity({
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
      if (!isCryptographicallyValid(verification)) {
        console.warn(`SAF-T: factura ${invoice.number} excluída (${verification.status})`);
        return false;
      }
      return true;
    });

    const builder = new XMLBuilder({
      format: true,
      ignoreAttributes: false,
      attributeNamePrefix: "@",
      suppressEmptyNode: true
    });

    const saftData = {
      'AuditFile': {
        '@xmlns': 'urn:OEBS:SAF-T:PT:1.04:01',
        'Header': {
          'AuditFileVersion': '1.04_01',
          'CompanyID': tenant.nif || '5000000000',
          'TaxRegistrationNumber': tenant.nif || '5000000000',
          'TaxAccountingBasis': 'F',
          'CompanyName': tenant.name,
          'BusinessName': tenant.name,
          'CompanyAddress': {
            'AddressDetail': tenant.address || 'Luanda, Angola'
          },
          'FiscalYear': year,
          'StartDate': `${year}-${month.toString().padStart(2, '0')}-01`,
          'EndDate': `${year}-${month.toString().padStart(2, '0')}-${new Date(year, month, 0).getDate()}`,
          'CurrencyCode': 'AOA',
          'DateCreated': new Date().toISOString(),
          'TaxEntity': 'Global',
          'ProductCompanyTaxID': '5000000000',
          'SoftwareCertificateNumber': '000/AGT/2026',
          'ProductID': 'FacturacaoAngola',
          'ProductVersion': '1.0'
        },
        'SourceDocuments': {
          'SalesInvoices': {
            'Invoice': validInvoices.map((invoice: any) => ({
              '@InvoiceNo': invoice.number,
              '@InvoiceDate': invoice.issuedAt.toISOString().split('T')[0],
              'InvoiceType': getSAFTDocumentType(invoice.type),
              'CustomerID': invoice.customer.nif || '999999999',
              'Line': invoice.items.map((item: any) => ({
                'ProductCode': item.productId || 'SEM-COD',
                'ProductDescription': item.description,
                'Quantity': item.quantity.toString(),
                'UnitPrice': item.unitPrice.toString(),
                'TaxPointDate': invoice.issuedAt.toISOString().split('T')[0],
                'Tax': {
                  'TaxType': 'IVA',
                  'TaxCountryRegion': 'AO',
                  'TaxPercentage': item.taxRate.toString()
                }
              }))
            }))
          }
        }
      }
    };

    return builder.build(saftData);
  });
};