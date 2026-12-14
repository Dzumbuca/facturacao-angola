import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import crypto from 'node:crypto';
import { NextRequest } from 'next/server';
import { generateInvoiceHashV2 } from '@/lib/invoice-integrity-core';

const mocks = vi.hoisted(() => ({
  invoice: null as any,
  generateInvoicePDF: vi.fn(async () => Buffer.from('%PDF-fixture')),
}));

vi.mock('@/lib/tenant-api-access', () => ({
  getTenantReadAccess: vi.fn(async () => ({
    ok: true,
    access: { tenantId: 'tenant-fixture', userId: 'user-fixture' },
  })),
}));

vi.mock('@/lib/tenant-db', () => ({
  runWithTenant: vi.fn(async (_tenantId: string, callback: any) =>
    callback({
      invoice: {
        findFirst: vi.fn(async () => mocks.invoice),
      },
    }),
  ),
}));

vi.mock('@/lib/pdf-generator', () => ({
  generateInvoicePDF: mocks.generateInvoicePDF,
}));

import { GET } from './route';

function generateTestKeyPair() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  return {
    privateKeyPem: privateKey.toString(),
    publicKeyPem: publicKey.toString(),
  };
}

function signHash(hash: string, privateKeyPem: string): string {
  const sign = crypto.createSign('SHA256');
  sign.update(hash);
  sign.end();
  return sign.sign(privateKeyPem, 'base64');
}

function baseStoredInvoice() {
  return {
    id: 'invoice-fixture-1',
    number: 'FT 2026/0001',
    type: 'FT',
    status: 'ISSUED',
    seriesCode: 'A',
    documentType: 'FT',
    year: 2026,
    tenantId: 'tenant-fixture',
    customerId: 'customer-fixture',
    customerName: 'Cliente Fixture',
    customerNif: '0044640712',
    currency: 'AOA',
    subTotal: 10000,
    taxTotal: 1400,
    total: 11400,
    discountAmount: null,
    discountType: null,
    discountValue: null,
    observations: null,
    applyVat: true,
    includeCompanyProfile: false,
    companyProfileSnapshot: null,
    companyLogoId: null,
    hash: '',
    previousHash: null,
    signature: '',
    hashVersion: 2,
    chainSequence: 1,
    issuedAt: new Date('2026-01-15T10:00:00Z'),
    customer: { name: 'Cliente Fixture', nif: '0044640712' },
    items: [
      {
        id: 'item-1',
        position: 0,
        description: 'Serviço fixture',
        productId: null,
        quantity: 1,
        unitPrice: 10000,
        taxRate: 14,
        total: 10000,
      },
    ],
    payments: [],
    companyLogo: null,
  } as any;
}

// Espelha a reconstrução em invoice-verify.ts (mesma canonicalização do assinante).
function computeHash(invoice: any): string {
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
      items: invoice.items.map((item: any) => ({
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
}

function makeSignedInvoice(privateKeyPem: string) {
  const invoice = baseStoredInvoice();
  invoice.hash = computeHash(invoice);
  invoice.signature = signHash(invoice.hash, privateKeyPem);
  return invoice;
}

async function callGet() {
  const request = new NextRequest('http://localhost/api/invoices/invoice-fixture-1/pdf');
  return GET(request, { params: Promise.resolve({ id: 'invoice-fixture-1' }) });
}

describe('GET /api/invoices/[id]/pdf — verificação criptográfica', () => {
  let originalPrivateKey: string | undefined;
  let originalPublicKey: string | undefined;
  let keyPair: ReturnType<typeof generateTestKeyPair>;

  beforeEach(() => {
    originalPrivateKey = process.env.PRIVATE_KEY;
    originalPublicKey = process.env.PUBLIC_KEY;
    keyPair = generateTestKeyPair();
    process.env.PUBLIC_KEY = keyPair.publicKeyPem;
    delete process.env.PRIVATE_KEY;
    mocks.generateInvoicePDF.mockClear();
    mocks.invoice = makeSignedInvoice(keyPair.privateKeyPem);
  });

  afterEach(() => {
    if (originalPrivateKey === undefined) delete process.env.PRIVATE_KEY;
    else process.env.PRIVATE_KEY = originalPrivateKey;
    if (originalPublicKey === undefined) delete process.env.PUBLIC_KEY;
    else process.env.PUBLIC_KEY = originalPublicKey;
  });

  it('1 — assinatura válida: gera PDF (200)', async () => {
    const response = await callGet();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/pdf');
    expect(mocks.generateInvoicePDF).toHaveBeenCalledTimes(1);
  });

  it('2 — assinatura adulterada: 403 INVALID_SIGNATURE, sem PDF nem material sensível', async () => {
    const sig = Buffer.from(mocks.invoice.signature, 'base64');
    sig[0] = sig[0] ^ 0x01;
    mocks.invoice.signature = sig.toString('base64');

    const response = await callGet();
    expect(response.status).toBe(403);
    const body = await response.text();
    expect(body).toContain('INVALID_SIGNATURE');
    expect(body).not.toContain(mocks.invoice.signature);
    expect(body).not.toContain('PRIVATE KEY');
    expect(mocks.generateInvoicePDF).not.toHaveBeenCalled();
  });

  it('3 — hash persistido adulterado: 403 INVALID_HASH, sem PDF', async () => {
    mocks.invoice.hash = (mocks.invoice.hash[0] === 'a' ? 'b' : 'a') + mocks.invoice.hash.slice(1);

    const response = await callGet();
    expect(response.status).toBe(403);
    const body = await response.text();
    expect(body).toContain('INVALID_HASH');
    expect(mocks.generateInvoicePDF).not.toHaveBeenCalled();
  });

  it('4 — assinatura ausente: 403 MISSING_SIGNATURE, sem PDF', async () => {
    mocks.invoice.signature = '';

    const response = await callGet();
    expect(response.status).toBe(403);
    const body = await response.text();
    expect(body).toContain('MISSING_SIGNATURE');
    expect(mocks.generateInvoicePDF).not.toHaveBeenCalled();
  });

  it('5 — chave pública indisponível: 403 KEY_UNAVAILABLE, sem PDF', async () => {
    delete process.env.PUBLIC_KEY;
    delete process.env.PRIVATE_KEY;

    const response = await callGet();
    expect(response.status).toBe(403);
    const body = await response.text();
    expect(body).toContain('KEY_UNAVAILABLE');
    expect(mocks.generateInvoicePDF).not.toHaveBeenCalled();
  });
});
