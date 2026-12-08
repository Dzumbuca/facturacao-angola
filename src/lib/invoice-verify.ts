import { getInvoiceVerificationKey, verifyInvoiceSignature } from './crypto';
import { generateInvoiceHashV2 } from './invoice-integrity-core';

export type InvoiceVerifyResult = {
  status: 'VALID' | 'INVALID_HASH' | 'INVALID_SIGNATURE' | 'MISSING_SIGNATURE' | 'UNSUPPORTED_VERSION' | 'KEY_UNAVAILABLE' | 'INCOMPLETE_DATA';
  hashReconstructed: string | null;
  hashMatches: boolean | null;
  signatureValid: boolean | null;
  hashVersion: number | null;
};

type StoredItem = {
  position: number;
  description: string | null;
  productId: string | null;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  total: number;
};

type StoredInvoice = {
  id: string;
  number: string;
  type: string;
  status: string;
  seriesCode: string | null;
  documentType: string | null;
  year: number | null;
  tenantId: string;
  customerId: string;
  customerName: string | null;
  customerNif: string | null;
  currency: string | null;
  subTotal: number;
  taxTotal: number;
  total: number;
  discountAmount: number | null;
  discountType: string | null;
  discountValue: number | null;
  observations: string | null;
  applyVat: boolean;
  includeCompanyProfile: boolean;
  companyProfileSnapshot: unknown;
  companyLogoId: string | null;
  hash: string | null;
  previousHash: string | null;
  signature: string | null;
  hashVersion: number;
  chainSequence: number | null;
  issuedAt: Date | string | null;
  items: StoredItem[];
};

function isSupportedHashVersion(version: number | null): boolean {
  return version === 2;
}

function reconstructHash(invoice: StoredInvoice): string | null {
  if (!invoice.number || !invoice.tenantId || !invoice.customerId || !invoice.customerName || !invoice.currency) {
    return null;
  }
  if (invoice.seriesCode == null || invoice.year == null || !invoice.issuedAt) {
    return null;
  }
  try {
    return generateInvoiceHashV2(
      {
        seriesCode: invoice.seriesCode,
        documentType: invoice.documentType ?? 'FT',
        year: invoice.year,
        number: invoice.number,
        tenantId: invoice.tenantId,
        customerId: invoice.customerId,
        customerName: invoice.customerName,
        customerNif: invoice.customerNif ?? null,
        currency: invoice.currency,
        items: invoice.items.map((item) => ({
          position: item.position,
          description: item.description ?? '',
          productCode: item.productId ?? null,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate,
          total: item.total,
        })),
        applyVat: invoice.applyVat,
        discountAmount: invoice.discountAmount ?? null,
        discountType: invoice.discountType ?? null,
        discountValue: invoice.discountValue ?? null,
        observations: invoice.observations ?? null,
        includeCompanyProfile: invoice.includeCompanyProfile,
        companyProfileSnapshot: invoice.companyProfileSnapshot ?? null,
        companyLogoId: invoice.companyLogoId ?? null,
        subTotal: invoice.subTotal,
        taxTotal: invoice.taxTotal,
        total: invoice.total,
        issuedAt: invoice.issuedAt instanceof Date ? invoice.issuedAt : new Date(invoice.issuedAt),
      },
      invoice.previousHash ?? null,
      invoice.chainSequence ?? 0,
    );
  } catch {
    return null;
  }
}

export function verifyInvoiceIntegrity(invoice: StoredInvoice): InvoiceVerifyResult {
  const result: InvoiceVerifyResult = {
    status: 'INCOMPLETE_DATA',
    hashReconstructed: null,
    hashMatches: null,
    signatureValid: null,
    hashVersion: invoice.hashVersion ?? null,
  };

  if (!isSupportedHashVersion(result.hashVersion)) {
    result.status = 'UNSUPPORTED_VERSION';
    return result;
  }

  const hash = reconstructHash(invoice);
  result.hashReconstructed = hash;

  if (!hash) {
    result.status = 'INCOMPLETE_DATA';
    return result;
  }

  if (!invoice.hash) {
    result.status = 'INCOMPLETE_DATA';
    return result;
  }

  result.hashMatches = hash === invoice.hash;

  if (result.hashMatches === false) {
    result.status = 'INVALID_HASH';
    return result;
  }

  if (!invoice.signature) {
    result.status = 'MISSING_SIGNATURE';
    return result;
  }

  const publicKey = getInvoiceVerificationKey();
  if (!publicKey) {
    result.status = 'KEY_UNAVAILABLE';
    return result;
  }

  try {
    result.signatureValid = verifyInvoiceSignature(invoice.hash, invoice.signature, publicKey);
  } catch {
    result.signatureValid = false;
  }

  if (result.signatureValid === false) {
    result.status = 'INVALID_SIGNATURE';
    return result;
  }

  result.status = 'VALID';
  return result;
}

export function isCryptographicallyValid(result: InvoiceVerifyResult): boolean {
  return result.status === 'VALID';
}
