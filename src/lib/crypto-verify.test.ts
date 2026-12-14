import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import {
  verifyInvoiceSignature,
  getInvoiceVerificationKey,
  getInvoiceSigningKey,
} from './crypto';

const signHash = (hash: string, privateKeyPem: string): string => {
  const sign = crypto.createSign('SHA256');
  sign.update(hash);
  sign.end();
  return sign.sign(privateKeyPem, 'base64');
};

const generateTestKeyPair = () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const privateKeyPem = typeof privateKey === 'string' ? privateKey : privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const publicKeyPem = typeof publicKey === 'string' ? publicKey : publicKey.export({ type: 'spki', format: 'pem' }).toString();
  return {
    privateKeyPem,
    publicKeyPem,
  };
};

describe('verifyInvoiceSignature (RSA-SHA256)', () => {
  const testHash = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2';

  it('T01 — aceita hash e assinatura correspondentes', () => {
    const { privateKeyPem, publicKeyPem } = generateTestKeyPair();
    const signature = signHash(testHash, privateKeyPem);
    expect(verifyInvoiceSignature(testHash, signature, publicKeyPem)).toBe(true);
  });

  it('T02 — rejeita hash alterado', () => {
    const { privateKeyPem, publicKeyPem } = generateTestKeyPair();
    const signature = signHash(testHash, privateKeyPem);
    expect(verifyInvoiceSignature('0000000000000000000000000000000000000000000000000000000000000000', signature, publicKeyPem)).toBe(false);
  });

  it('T03 — rejeita assinatura adulterada', () => {
    const { privateKeyPem, publicKeyPem } = generateTestKeyPair();
    const signature = signHash(testHash, privateKeyPem);
    // Decodifica Base64, altera um byte e re-codifica
    const sigBytes = Buffer.from(signature, 'base64');
    sigBytes[0] = sigBytes[0] ^ 0x01;
    const tampered = sigBytes.toString('base64');
    expect(verifyInvoiceSignature(testHash, tampered, publicKeyPem)).toBe(false);
  });

  it('T04 — rejeita chave pública incorrecta', () => {
    const keyPairA = generateTestKeyPair();
    const keyPairB = generateTestKeyPair();
    const signature = signHash(testHash, keyPairA.privateKeyPem);
    expect(verifyInvoiceSignature(testHash, signature, keyPairB.publicKeyPem)).toBe(false);
  });

  it('T05 — rejeita assinatura vazia', () => {
    const { publicKeyPem } = generateTestKeyPair();
    expect(verifyInvoiceSignature(testHash, '', publicKeyPem)).toBe(false);
  });

  it('T06 — rejeita hash vazio', () => {
    const { publicKeyPem } = generateTestKeyPair();
    expect(verifyInvoiceSignature('', 'somebasessignature', publicKeyPem)).toBe(false);
  });

  it('T07 — trata chave pública inválida de forma segura', () => {
    expect(() => verifyInvoiceSignature(testHash, 'signature', 'not-a-valid-key')).not.toThrow();
    expect(verifyInvoiceSignature(testHash, 'signature', 'not-a-valid-key')).toBe(false);
  });

  it('T08 — rejeita assinatura Base64 malformada', () => {
    const { publicKeyPem } = generateTestKeyPair();
    expect(verifyInvoiceSignature(testHash, '!!!not-base64!!!', publicKeyPem)).toBe(false);
  });

  it('T09 — rejeita hash com conteúdo diferente mesmo que o formato seja igual', () => {
    const { privateKeyPem, publicKeyPem } = generateTestKeyPair();
    const signature1 = signHash('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', privateKeyPem);
    const signature2 = signHash('bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', privateKeyPem);
    expect(verifyInvoiceSignature('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', signature2, publicKeyPem)).toBe(false);
    expect(verifyInvoiceSignature('bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', signature1, publicKeyPem)).toBe(false);
  });

  it('T10 — assinatura válida com chave pública dedicada', () => {
    const { privateKeyPem, publicKeyPem } = generateTestKeyPair();
    const signature = signHash(testHash, privateKeyPem);
    const derivedPublicKey = getInvoiceVerificationKey({ PUBLIC_KEY: publicKeyPem });
    expect(derivedPublicKey).not.toBeNull();
    expect(verifyInvoiceSignature(testHash, signature, derivedPublicKey!)).toBe(true);
  });

  it('não aceita assinatura de outro documento com a mesma chave', () => {
    const { privateKeyPem, publicKeyPem } = generateTestKeyPair();
    const sigDocA = signHash('hash-do-documento-a', privateKeyPem);
    const sigDocB = signHash('hash-do-documento-b', privateKeyPem);
    expect(verifyInvoiceSignature('hash-do-documento-a', sigDocB, publicKeyPem)).toBe(false);
    expect(verifyInvoiceSignature('hash-do-documento-b', sigDocA, publicKeyPem)).toBe(false);
  });

  it('não aceita assinatura produzida por outra chave privada', () => {
    const { publicKeyPem: pubA } = generateTestKeyPair();
    const { privateKeyPem: privB } = generateTestKeyPair();
    const signatureFromB = signHash(testHash, privB);
    expect(verifyInvoiceSignature(testHash, signatureFromB, pubA)).toBe(false);
  });

  it('não lança erros não tratados para entradas inválidas', () => {
    const { publicKeyPem } = generateTestKeyPair();
    expect(() => verifyInvoiceSignature(null as any, 'sig', publicKeyPem)).not.toThrow();
    expect(() => verifyInvoiceSignature('hash', null as any, publicKeyPem)).not.toThrow();
    expect(() => verifyInvoiceSignature('hash', 'sig', null as any)).not.toThrow();
    expect(verifyInvoiceSignature(null as any, 'sig', publicKeyPem)).toBe(false);
    expect(verifyInvoiceSignature('hash', null as any, publicKeyPem)).toBe(false);
    expect(verifyInvoiceSignature('hash', 'sig', null as any)).toBe(false);
  });

  it('não modifica os argumentos recebidos', () => {
    const { privateKeyPem, publicKeyPem } = generateTestKeyPair();
    const hashBefore = testHash;
    const sig = signHash(testHash, privateKeyPem);
    const sigBefore = sig;
    verifyInvoiceSignature(hashBefore, sig, publicKeyPem);
    expect(hashBefore).toBe(testHash);
    expect(sig).toBe(sigBefore);
  });

  it('não revela informações secretas — a chave pública exportada não contém PRIVATE KEY', () => {
    const { publicKeyPem } = generateTestKeyPair();
    const keyObj = getInvoiceVerificationKey({ PUBLIC_KEY: publicKeyPem });
    expect(keyObj).not.toBeNull();
    const exported = keyObj!.export({ type: 'spki', format: 'pem' }).toString();
    expect(exported).not.toContain('PRIVATE KEY');
    expect(exported).toContain('PUBLIC KEY');
  });
});

describe('getInvoiceVerificationKey', () => {
  it('retorna null quando nenhuma chave está configurada', () => {
    const result = getInvoiceVerificationKey({});
    expect(result).toBeNull();
  });

  it('retorna a chave pública a partir de PUBLIC_KEY', () => {
    const { publicKeyPem } = generateTestKeyPair();
    const key = getInvoiceVerificationKey({ PUBLIC_KEY: publicKeyPem });
    expect(key).not.toBeNull();
    expect(key!.asymmetricKeyType).toBe('rsa');
  });

  it('deriva a chave pública a partir de PRIVATE_KEY válida', () => {
    const { privateKeyPem, publicKeyPem } = generateTestKeyPair();
    const derived = getInvoiceVerificationKey({ PRIVATE_KEY: privateKeyPem });
    expect(derived).not.toBeNull();
    expect(derived!.asymmetricKeyType).toBe('rsa');
    const exported = derived!.export({ type: 'spki', format: 'pem' }).toString();
    expect(exported).toBe(publicKeyPem);
  });

  const localTestHash = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2';

  it('verifica assinatura usando chave derivada de PRIVATE_KEY', () => {
    const { privateKeyPem } = generateTestKeyPair();
    const signature = signHash(localTestHash, privateKeyPem);
    const derived = getInvoiceVerificationKey({ PRIVATE_KEY: privateKeyPem });
    expect(derived).not.toBeNull();
    expect(verifyInvoiceSignature(localTestHash, signature, derived!)).toBe(true);
  });

  it('PUBLIC_KEY tem prioridade sobre PRIVATE_KEY', () => {
    const { privateKeyPem: privA, publicKeyPem: pubA } = generateTestKeyPair();
    const { privateKeyPem: privB } = generateTestKeyPair();
    const signature = signHash(localTestHash, privA);
    const derived = getInvoiceVerificationKey({ PUBLIC_KEY: pubA, PRIVATE_KEY: privB });
    expect(derived).not.toBeNull();
    expect(verifyInvoiceSignature(localTestHash, signature, derived!)).toBe(true);
    expect(verifyInvoiceSignature(localTestHash, signHash(localTestHash, privB), derived!)).toBe(false);
  });

  it('retorna null quando nenhuma chave está configurada', () => {
    const result = getInvoiceVerificationKey({});
    expect(result).toBeNull();
  });

  it('retorna null para PRIVATE_KEY inválida (PEM malformada)', () => {
    const result = getInvoiceVerificationKey({ PRIVATE_KEY: 'not-a-valid-private-key' });
    expect(result).toBeNull();
  });

  it('não lança exceção para PRIVATE_KEY inválida', () => {
    expect(() => getInvoiceVerificationKey({ PRIVATE_KEY: 'not-a-valid-private-key' })).not.toThrow();
  });

  it('não expõe material privado na chave derivada', () => {
    const { privateKeyPem } = generateTestKeyPair();
    const derived = getInvoiceVerificationKey({ PRIVATE_KEY: privateKeyPem });
    expect(derived).not.toBeNull();
    const exported = derived!.export({ type: 'spki', format: 'pem' }).toString();
    expect(exported).toContain('PUBLIC KEY');
    expect(exported).not.toContain('PRIVATE KEY');
  });
});

describe('getInvoiceSigningKey compatibilidade', () => {
  it('aceita a mesma PEM privada usada para gerar a assinatura verificada', () => {
    const { privateKeyPem } = generateTestKeyPair();
    const signingKey = getInvoiceSigningKey({ PRIVATE_KEY: privateKeyPem });
    expect(signingKey.asymmetricKeyType).toBe('rsa');
  });
});
