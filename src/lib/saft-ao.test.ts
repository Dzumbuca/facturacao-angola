import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import crypto from 'node:crypto';
import { generateInvoiceHashV2 } from './invoice-integrity-core';

const mocks = vi.hoisted(() => ({
  invoices: [] as any[],
  tenant: null as any,
  findManyArgs: null as any,
  runWithTenantArgs: null as any,
}));

vi.mock('./tenant-db', () => ({
  runWithTenant: vi.fn(async (tenantId: string, callback: any) => {
    mocks.runWithTenantArgs = { tenantId };
    return callback({
      tenant: {
        findUnique: vi.fn(async () => mocks.tenant),
      },
      invoice: {
        findMany: vi.fn(async (args: any) => {
          mocks.findManyArgs = args;
          return mocks.invoices;
        }),
      },
    });
  }),
}));

import { generateSAFTAO } from './saft-ao';

function generateTestKeyPair() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  return { privateKeyPem: privateKey.toString(), publicKeyPem: publicKey.toString() };
}

function signHash(hash: string, privateKeyPem: string): string {
  const sign = crypto.createSign('SHA256');
  sign.update(hash);
  sign.end();
  return sign.sign(privateKeyPem, 'base64');
}

// Espelha a reconstrução em invoice-verify.ts.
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

function makeInvoice(number: string, description: string) {
  return {
    id: `id-${number}`,
    number,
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
    issuedAt: new Date('2026-03-15T10:00:00Z'),
    customer: { name: 'Cliente Fixture', nif: '0044640712' },
    items: [
      {
        id: `item-${number}`,
        position: 0,
        description,
        productId: null,
        quantity: 1,
        unitPrice: 10000,
        taxRate: 14,
        total: 10000,
      },
    ],
  } as any;
}

function makeSignedInvoice(number: string, description: string, privateKeyPem: string) {
  const invoice = makeInvoice(number, description);
  invoice.hash = computeHash(invoice);
  invoice.signature = signHash(invoice.hash, privateKeyPem);
  return invoice;
}

describe('generateSAFTAO — verificação de integridade', () => {
  let originalPrivateKey: string | undefined;
  let originalPublicKey: string | undefined;
  let keyPair: ReturnType<typeof generateTestKeyPair>;

  beforeEach(() => {
    originalPrivateKey = process.env.PRIVATE_KEY;
    originalPublicKey = process.env.PUBLIC_KEY;
    keyPair = generateTestKeyPair();
    process.env.PUBLIC_KEY = keyPair.publicKeyPem;
    delete process.env.PRIVATE_KEY;
    mocks.tenant = { id: 'tenant-fixture', nif: '5000123456', name: 'Empresa Fixture Lda', address: 'Luanda' };
    mocks.invoices = [];
    mocks.findManyArgs = null;
    mocks.runWithTenantArgs = null;
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalPrivateKey === undefined) delete process.env.PRIVATE_KEY;
    else process.env.PRIVATE_KEY = originalPrivateKey;
    if (originalPublicKey === undefined) delete process.env.PUBLIC_KEY;
    else process.env.PUBLIC_KEY = originalPublicKey;
  });

  it('todas válidas: todas exportadas, estrutura XML preservada', async () => {
    mocks.invoices = [
      makeSignedInvoice('FT 2026/0001', 'Item válido um', keyPair.privateKeyPem),
      makeSignedInvoice('FT 2026/0002', 'Item válido dois', keyPair.privateKeyPem),
    ];

    const xml = await generateSAFTAO('tenant-fixture', 3, 2026);

    expect(xml).toContain('FT 2026/0001');
    expect(xml).toContain('FT 2026/0002');
    expect(xml).toContain('Item válido um');
    expect(xml).toContain('Item válido dois');
    expect(xml).toContain('urn:OEBS:SAF-T:PT:1.04:01');
    expect(xml).toContain('<CompanyID>5000123456</CompanyID>');
    expect(xml).toContain('<FiscalYear>2026</FiscalYear>');
  });

  it('assinatura inválida: excluída sem impedir as restantes', async () => {
    const valid = makeSignedInvoice('FT 2026/0001', 'Item válido', keyPair.privateKeyPem);
    const invalid = makeSignedInvoice('FT 2026/0002', 'Item inválido', keyPair.privateKeyPem);
    const sig = Buffer.from(invalid.signature, 'base64');
    sig[0] = sig[0] ^ 0x01;
    invalid.signature = sig.toString('base64');
    mocks.invoices = [valid, invalid];

    const xml = await generateSAFTAO('tenant-fixture', 3, 2026);

    expect(xml).toContain('FT 2026/0001');
    expect(xml).not.toContain('FT 2026/0002');
    expect(xml).not.toContain('Item inválido');
  });

  it('hash adulterado: excluída', async () => {
    const invoice = makeSignedInvoice('FT 2026/0003', 'Item hash', keyPair.privateKeyPem);
    invoice.hash = (invoice.hash[0] === 'a' ? 'b' : 'a') + invoice.hash.slice(1);
    mocks.invoices = [invoice];

    const xml = await generateSAFTAO('tenant-fixture', 3, 2026);

    expect(xml).not.toContain('FT 2026/0003');
    expect(xml).not.toContain('Item hash');
  });

  it('sem assinatura: excluída', async () => {
    const invoice = makeSignedInvoice('FT 2026/0004', 'Item sem assinatura', keyPair.privateKeyPem);
    invoice.signature = '';
    mocks.invoices = [invoice];

    const xml = await generateSAFTAO('tenant-fixture', 3, 2026);

    expect(xml).not.toContain('FT 2026/0004');
  });

  it('chave pública indisponível: nenhuma factura exportada', async () => {
    delete process.env.PUBLIC_KEY;
    delete process.env.PRIVATE_KEY;
    mocks.invoices = [
      makeSignedInvoice('FT 2026/0005', 'Item um', keyPair.privateKeyPem),
      makeSignedInvoice('FT 2026/0006', 'Item dois', keyPair.privateKeyPem),
    ];

    const xml = await generateSAFTAO('tenant-fixture', 3, 2026);

    expect(xml).not.toContain('FT 2026/0005');
    expect(xml).not.toContain('FT 2026/0006');
    expect(xml).toContain('urn:OEBS:SAF-T:PT:1.04:01');
  });

  it('isolamento tenant e filtro de período preservados na consulta', async () => {
    mocks.invoices = [makeSignedInvoice('FT 2026/0007', 'Item período', keyPair.privateKeyPem)];

    await generateSAFTAO('tenant-fixture', 3, 2026);

    expect(mocks.runWithTenantArgs.tenantId).toBe('tenant-fixture');
    expect(mocks.findManyArgs.where.tenantId).toBe('tenant-fixture');
    expect(mocks.findManyArgs.where.status).toEqual({ in: ['ISSUED', 'ANULADA'] });
    expect(mocks.findManyArgs.where.issuedAt.gte).toEqual(new Date(2026, 2, 1));
    expect(mocks.findManyArgs.where.issuedAt.lt).toEqual(new Date(2026, 3, 1));
  });
});

// Testes unit-level pré-existentes (commitados) — query shape do gerador.
describe('SAF-T integration — query shape', () => {
  it('exports only ISSUED and ANULADA documents', async () => {
    const fs = await import('fs');
    const path = await import('path');
    const saft = fs.readFileSync(path.join(process.cwd(), 'src/lib/saft-ao.ts'), 'utf8');
    expect(saft).toMatch(/status:\s*\{\s*in:\s*\['ISSUED',\s*'ANULADA'\]/);
  });

  it('orders items by position', async () => {
    const fs = await import('fs');
    const saft = fs.readFileSync('src/lib/saft-ao.ts', 'utf8');
    expect(saft).toMatch(/orderBy:\s*\{\s*position:\s*'asc'/);
  });

  it('contains SoftwareCertificateNumber placeholder', async () => {
    const fs = await import('fs');
    const saft = fs.readFileSync('src/lib/saft-ao.ts', 'utf8');
    expect(saft).toMatch(/SoftwareCertificateNumber/);
  });
});
