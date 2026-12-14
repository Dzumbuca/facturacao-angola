import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import crypto from 'node:crypto';
import { generateInvoiceHashV2 } from './invoice-integrity-core';
import {
  verifyInvoiceIntegrity,
  isCryptographicallyValid,
} from './invoice-verify';

const TEST_TENANT_ID = '00000000-0000-0000-0000-000000000001';
const TEST_CUSTOMER_ID = '00000000-0000-0000-0000-000000000002';

function generateTestKeyPair() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const privateKeyPem = typeof privateKey === 'string' ? privateKey : privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const publicKeyPem = typeof publicKey === 'string' ? publicKey : publicKey.export({ type: 'spki', format: 'pem' }).toString();
  return { privateKeyPem, publicKeyPem };
}

function signHash(hash: string, privateKeyPem: string): string {
  const sign = crypto.createSign('SHA256');
  sign.update(hash);
  sign.end();
  return sign.sign(privateKeyPem, 'base64');
}

function makeBaseInvoice(overrides: Record<string, any> = {}): any {
  return {
    id: '00000000-0000-0000-0000-000000000100',
    number: 'FT 2026/0001',
    type: 'FT',
    status: 'ISSUED',
    seriesCode: 'A',
    documentType: 'FT',
    year: 2026,
    tenantId: TEST_TENANT_ID,
    customerId: TEST_CUSTOMER_ID,
    customerName: 'Cliente Teste',
    customerNif: '0044640712',
    currency: 'AOA',
    subTotal: 10000,
    taxTotal: 1400,
    total: 11400,
    discountAmount: 0,
    discountType: 'amount',
    discountValue: 0,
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
    items: [
      {
        position: 0,
        description: 'Serviço de consultoria',
        productId: null,
        quantity: 1,
        unitPrice: 10000,
        taxRate: 14,
        total: 10000,
      },
    ],
    ...overrides,
  };
}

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

describe('verifyInvoiceIntegrity', () => {
  let originalPrivateKey: string | undefined;
  let originalPublicKey: string | undefined;

  beforeEach(() => {
    originalPrivateKey = process.env.PRIVATE_KEY;
    originalPublicKey = process.env.PUBLIC_KEY;
  });

  afterEach(() => {
    if (originalPrivateKey === undefined) {
      delete process.env.PRIVATE_KEY;
    } else {
      process.env.PRIVATE_KEY = originalPrivateKey;
    }
    if (originalPublicKey === undefined) {
      delete process.env.PUBLIC_KEY;
    } else {
      process.env.PUBLIC_KEY = originalPublicKey;
    }
  });

  it('retorna VALID quando hash e assinatura estão corretos', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice();
    const hash = computeHash(invoice);
    const signature = signHash(hash, privateKeyPem);

    const result = verifyInvoiceIntegrity({ ...invoice, hash, signature });

    expect(result.status).toBe('VALID');
    expect(result.hashMatches).toBe(true);
    expect(result.signatureValid).toBe(true);
    expect(result.hashVersion).toBe(2);
    expect(isCryptographicallyValid(result)).toBe(true);
  });

  it('retorna INVALID_HASH quando hash reconstruído difere do persistido', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice();
    const hash = computeHash(invoice);
    const signature = signHash(hash, privateKeyPem);

    const result = verifyInvoiceIntegrity({ ...invoice, hash: '0'.repeat(64), signature });

    expect(result.status).toBe('INVALID_HASH');
    expect(result.hashMatches).toBe(false);
    expect(result.signatureValid).toBe(null);
    expect(isCryptographicallyValid(result)).toBe(false);
  });

  it('retorna INVALID_SIGNATURE quando assinatura é adulterada', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice();
    const hash = computeHash(invoice);
    const signature = signHash(hash, privateKeyPem);
    const sigBytes = Buffer.from(signature, 'base64');
    sigBytes[0] = sigBytes[0] ^ 0x01;
    const tamperedSig = sigBytes.toString('base64');

    const result = verifyInvoiceIntegrity({ ...invoice, hash, signature: tamperedSig });

    expect(result.status).toBe('INVALID_SIGNATURE');
    expect(result.hashMatches).toBe(true);
    expect(result.signatureValid).toBe(false);
    expect(isCryptographicallyValid(result)).toBe(false);
  });

  it('retorna MISSING_SIGNATURE quando assinatura não existe', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice();
    const hash = computeHash(invoice);

    const result = verifyInvoiceIntegrity({ ...invoice, hash, signature: '' });

    expect(result.status).toBe('MISSING_SIGNATURE');
    expect(result.hashMatches).toBe(true);
    expect(result.signatureValid).toBe(null);
    expect(isCryptographicallyValid(result)).toBe(false);
  });

  it('retorna KEY_UNAVAILABLE quando nenhuma chave está configurada', () => {
    delete process.env.PRIVATE_KEY;
    delete process.env.PUBLIC_KEY;

    const invoice = makeBaseInvoice();
    const hash = computeHash(invoice);

    const result = verifyInvoiceIntegrity({ ...invoice, hash, signature: 'fakessignature' });

    expect(result.status).toBe('KEY_UNAVAILABLE');
    expect(result.hashMatches).toBe(true);
    expect(result.signatureValid).toBe(null);
    expect(isCryptographicallyValid(result)).toBe(false);
  });

  it('retorna INCOMPLETE_DATA quando hash não existe', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice();

    const result = verifyInvoiceIntegrity({ ...invoice, hash: '', signature: 'somesig' });

    expect(result.status).toBe('INCOMPLETE_DATA');
    expect(result.hashMatches).toBe(null);
    expect(result.signatureValid).toBe(null);
    expect(isCryptographicallyValid(result)).toBe(false);
  });

  it('retorna UNSUPPORTED_VERSION quando versão do hash não é suportada', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice();
    const hash = computeHash(invoice);
    const signature = signHash(hash, privateKeyPem);

    const result = verifyInvoiceIntegrity({ ...invoice, hash, signature, hashVersion: 1 });

    expect(result.status).toBe('UNSUPPORTED_VERSION');
    expect(result.hashVersion).toBe(1);
    expect(isCryptographicallyValid(result)).toBe(false);
  });

  it('retorna INCOMPLETE_DATA quando dados obrigatórios estão ausentes', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice({ number: '', tenantId: '' });
    const hash = computeHash(invoice);
    const signature = signHash(hash, privateKeyPem);

    const result = verifyInvoiceIntegrity({ ...invoice, hash, signature });

    expect(result.status).toBe('INCOMPLETE_DATA');
    expect(isCryptographicallyValid(result)).toBe(false);
  });

  it('aceita chave pública dedicada quando PRIVATE_KEY não está definida', () => {
    delete process.env.PRIVATE_KEY;
    const { privateKeyPem, publicKeyPem } = generateTestKeyPair();
    process.env.PUBLIC_KEY = publicKeyPem;

    const invoice = makeBaseInvoice();
    const hash = computeHash(invoice);
    const signature = signHash(hash, privateKeyPem);

    const result = verifyInvoiceIntegrity({ ...invoice, hash, signature });

    expect(result.status).toBe('VALID');
    expect(isCryptographicallyValid(result)).toBe(true);
  });

  it('PUBLIC_KEY tem prioridade sobre PRIVATE_KEY', () => {
    const { privateKeyPem: privA, publicKeyPem: pubA } = generateTestKeyPair();
    const { privateKeyPem: privB } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privB;
    process.env.PUBLIC_KEY = pubA;

    const invoice = makeBaseInvoice();
    const hash = computeHash(invoice);
    const signature = signHash(hash, privA);

    const result = verifyInvoiceIntegrity({ ...invoice, hash, signature });

    expect(result.status).toBe('VALID');
  });

  it('usa snapshot customerName quando presente, ignorando dados actuais do cliente', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice({ customerName: 'Nome Original', customerNif: '0044640712' });
    const hash = computeHash(invoice);
    const signature = signHash(hash, privateKeyPem);

    const result = verifyInvoiceIntegrity({
      ...invoice,
      hash,
      signature,
      customer: { name: 'Nome Alterado', nif: '999999999' },
    });

    expect(result.status).toBe('VALID');
    expect(result.hashMatches).toBe(true);
    expect(result.signatureValid).toBe(true);
  });

  it('continua VALID quando nome e NIF do cliente são alterados na relação, se snapshot existe', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice({ customerName: 'Nome Original', customerNif: '0044640712' });
    const hash = computeHash(invoice);
    const signature = signHash(hash, privateKeyPem);

    const result = verifyInvoiceIntegrity({
      ...invoice,
      hash,
      signature,
      customer: { name: 'Nome Alterado Posteriormente', nif: '111111111' },
    });

    expect(result.status).toBe('VALID');
    expect(result.hashMatches).toBe(true);
    expect(result.signatureValid).toBe(true);
  });

  it('usa fallback para customer?.name quando snapshot está ausente', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice({ customerName: null, customerNif: null });
    const hash = computeHash({
      ...invoice,
      customerName: 'Nome Via Fallback',
      customerNif: '0044640712',
    });
    const signature = signHash(hash, privateKeyPem);

    const result = verifyInvoiceIntegrity({
      ...invoice,
      hash,
      signature,
      customerName: 'Nome Via Fallback',
      customerNif: '0044640712',
    });

    expect(result.status).toBe('VALID');
    expect(result.hashMatches).toBe(true);
    expect(result.signatureValid).toBe(true);
  });

  it('falha quando snapshot está ausente e dados de fallback não correspondem', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice({ customerName: null, customerNif: null });
    const hash = computeHash({
      ...invoice,
      customerName: 'Nome Via Fallback',
      customerNif: '0044640712',
    });
    const signature = signHash(hash, privateKeyPem);

    const result = verifyInvoiceIntegrity({
      ...invoice,
      hash,
      signature,
      customerName: 'Nome Diferente',
      customerNif: '999999999',
    });

    expect(result.status).toBe('INVALID_HASH');
    expect(result.hashMatches).toBe(false);
  });

  it('deteta adulteração de campo canónico e não regenera assinatura', () => {
    const { privateKeyPem } = generateTestKeyPair();
    process.env.PRIVATE_KEY = privateKeyPem;

    const invoice = makeBaseInvoice({ customerName: 'Nome Original', customerNif: '0044640712' });
    const hash = computeHash(invoice);
    const signature = signHash(hash, privateKeyPem);

    const tamperedInvoice = { ...invoice, total: invoice.total + 1 };
    computeHash(tamperedInvoice);

    const result = verifyInvoiceIntegrity({ ...tamperedInvoice, hash, signature });

    expect(result.status).toBe('INVALID_HASH');
    expect(result.hashMatches).toBe(false);
    expect(result.signatureValid).toBe(null);
  });
});
