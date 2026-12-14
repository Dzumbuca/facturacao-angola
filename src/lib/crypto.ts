import crypto from 'crypto';

export const getInvoiceSigningKey = (environment?: { PRIVATE_KEY?: string }) => {
  const value = (environment?.PRIVATE_KEY ?? process.env.PRIVATE_KEY)?.replace(/\\n/g, '\n').trim();
  if (!value) {
    throw new Error('PRIVATE_KEY não está configurada. Configure uma chave RSA privada estável no ambiente.');
  }
  return crypto.createPrivateKey(value);
};

export const generateInvoiceHash = (data: any, previousHash: string | null, dateOverride?: Date): string => {
  const payload = JSON.stringify({
    customerName: data.customerName,
    customerNif: data.customerNif,
    items: data.items,
    applyVat: data.applyVat !== false,
    discountAmount: Number(data.discountAmount || 0),
    discountType: data.discountType || 'amount',
    discountValue: Number(data.discountValue || 0),
    observations: data.observations || null,
    includeCompanyProfile: data.includeCompanyProfile === true,
    companyProfileSnapshot: data.companyProfileSnapshot ?? null,
    companyLogoId: data.companyLogoId ?? null,
    subTotal: Number(data.subTotal || 0),
    taxTotal: Number(data.taxTotal || 0),
    total: data.total,
    date: (dateOverride || new Date()).toISOString(),
    previousHash: previousHash || 'ROOT'
  });

  return crypto.createHash('sha256').update(payload).digest('hex');
};

export const verifyInvoiceSignature = (
  hash: string,
  signature: string,
  publicKey: string | crypto.KeyObject
): boolean => {
  if (!hash || typeof hash !== 'string' || hash.length === 0) return false;
  if (!signature || typeof signature !== 'string' || signature.length === 0) return false;
  if (!publicKey) return false;

  try {
    const verifier = crypto.createVerify('SHA256');
    verifier.update(hash);
    verifier.end();
    return verifier.verify(publicKey, signature, 'base64');
  } catch {
    return false;
  }
};

export const getInvoiceVerificationKey = (
  environment?: { PRIVATE_KEY?: string; PUBLIC_KEY?: string }
): crypto.KeyObject | null => {
  // 1. Prefer dedicated public key when available (not secret).
  const publicKeyPem = environment?.PUBLIC_KEY ?? process.env.PUBLIC_KEY;
  if (publicKeyPem) {
    try {
      return crypto.createPublicKey(publicKeyPem.replace(/\\n/g, '\n').trim());
    } catch {
      return null;
    }
  }

  // 2. Caso contrário, derivar a chave pública directamente da PRIVATE_KEY.
  //    crypto.createPublicKey aceita uma KeyObject privada e devolve a
  //    chave pública correspondente, sem expor material privado.
  const privateKeyPem = environment?.PRIVATE_KEY ?? process.env.PRIVATE_KEY;
  if (!privateKeyPem) return null;

  try {
    const privateKey = crypto.createPrivateKey(privateKeyPem.replace(/\\n/g, '\n').trim());
    return crypto.createPublicKey(privateKey);
  } catch {
    return null;
  }
};
