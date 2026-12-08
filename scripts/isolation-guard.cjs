// scripts/isolation-guard.cjs
// Guard de isolamento compatível com CommonJS para scripts autónomos.
// Impede ligações acidentais ao projeto Supabase/PostgreSQL de Production
// a partir de ambiente local, testes ou Preview.
// Comportamento fail-closed: URLs Supabase cujo projecto não pode ser identificado
// (shared pooler sem project ref no username) são bloqueadas em contextos de isolamento.

const productionSupabaseHost = 'dodoplzkmazdlrwqdmpp.supabase.co';
const productionSupabasePoolerHost = 'dodoplzkmazdlrwqdmpp.pooler.supabase.co';
const productionSupabasePoolerHostCom = 'dodoplzkmazdlrwqdmpp.pooler.supabase.com';
const productionSupabaseProjectRef = 'dodoplzkmazdlrwqdmpp';

// Project ref de Preview explicitamente aceite (fail-open apenas para este ref).
const previewSupabaseProjectRef = 'wzeidypqpcjicwndyvxi';

const productionHosts = new Set([
  productionSupabaseHost.toLowerCase(),
  productionSupabasePoolerHost.toLowerCase(),
  productionSupabasePoolerHostCom.toLowerCase(),
]);

const previewProjectRefs = new Set([previewSupabaseProjectRef.toLowerCase()]);

// Hosts partilhados do Supabase (shared pooler). O project ref não está no hostname,
// mas sim no username (postgres.PROJECTREF).
const sharedPoolerSuffixes = [
  '.pooler.supabase.com',
  '.pooler.supabase.co',
];

function extractHostname(url) {
  if (!url || typeof url !== 'string') return null;
  try {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return new URL(url).hostname.toLowerCase();
    }
    if (url.startsWith('postgresql://') || url.startsWith('postgres://')) {
      const afterProtocol = url.split('://')[1];
      const afterAuth = afterProtocol.split('@')[1] ?? afterProtocol;
      const hostPort = afterAuth.split('/')[0];
      const hostname = hostPort.split(':')[0];
      return hostname.toLowerCase();
    }
    return url.toLowerCase();
  } catch {
    return null;
  }
}

// Extrai o project ref do username em connection strings do Supabase Shared Pooler.
// Formato: postgresql://postgres.[PROJECT-REF]:pass@aws-0-...pooler.supabase.com:6543/postgres
function extractProjectRefFromUsername(url) {
  if (!url || typeof url !== 'string') return null;
  try {
    if (!url.startsWith('postgresql://') && !url.startsWith('postgres://')) return null;
    const afterProtocol = url.split('://')[1];
    const beforeAt = afterProtocol.split('@')[0];
    const username = beforeAt.split(':')[0];
    const dotIdx = username.indexOf('.');
    if (dotIdx < 0 || dotIdx === username.length - 1) return null;
    return username.slice(dotIdx + 1).toLowerCase();
  } catch {
    return null;
  }
}

// Extrai o project ref do hostname em URLs direct/dedicated do Supabase.
// Formato: db.[PROJECT-REF].supabase.co ou [PROJECT-REF].supabase.co
function extractProjectRefFromHostname(hostname) {
  const host = hostname.toLowerCase();
  const match = host.match(/^(?:db\.)?([a-z0-9]+)\.supabase\.co$/);
  if (match) return match[1];
  return null;
}

// Verifica se um hostname pertence ao Supabase (direct, dedicated ou shared pooler).
function isSupabaseHostname(hostname) {
  const host = hostname.toLowerCase();
  if (host.endsWith('.supabase.co') || host.endsWith('.supabase.com')) return true;
  for (const suffix of sharedPoolerSuffixes) {
    if (host.endsWith(suffix)) return true;
  }
  return false;
}

// Veredicto fail-closed para URLs Supabase.
// - Production (host ou project ref) → isProduction: true
// - Preview ref explícito → isProduction: false (aceite)
// - Host Supabase sem project ref identificável → reason: 'unidentified-supabase'
// - Host Supabase com project ref não autorizado → reason: 'unauthorized-supabase'
// - Não-Supabase (local, etc.) → reason: 'local'/'non-supabase'
function classifySupabaseUrl(url) {
  const hostname = extractHostname(url);
  if (!hostname) return { isProduction: false, reason: 'non-supabase' };

  // 1. Host Production explícito
  if (productionHosts.has(hostname)) return { isProduction: true, reason: 'production-host' };
  for (const host of productionHosts) {
    if (hostname.endsWith('.' + host)) return { isProduction: true, reason: 'production-host' };
  }

  // 2. Project ref no username (shared pooler)
  const userRef = extractProjectRefFromUsername(url);
  if (userRef === productionSupabaseProjectRef) return { isProduction: true, reason: 'production-ref' };
  if (userRef && previewProjectRefs.has(userRef)) return { isProduction: false, reason: 'preview-ref' };

  // 3. Project ref no hostname (direct/dedicated)
  const hostRef = extractProjectRefFromHostname(hostname);
  if (hostRef === productionSupabaseProjectRef) return { isProduction: true, reason: 'production-ref' };
  if (hostRef && previewProjectRefs.has(hostRef)) return { isProduction: false, reason: 'preview-ref' };

  // 4. Host Supabase sem project ref identificável → fail-closed
  if (isSupabaseHostname(hostname)) {
    if (userRef || hostRef) {
      return { isProduction: false, reason: 'unauthorized-supabase' };
    }
    return { isProduction: false, reason: 'unidentified-supabase' };
  }

  // 5. Não-Supabase (local, externo)
  return { isProduction: false, reason: 'non-supabase' };
}

function isProductionSupabaseHost(url) {
  return classifySupabaseUrl(url).isProduction;
}

// Retorna true se a URL é Supabase mas o project ref não pode ser identificado ou não autorizado.
function isUnidentifiedSupabaseUrl(url) {
  const reason = classifySupabaseUrl(url).reason;
  return reason === 'unidentified-supabase' || reason === 'unauthorized-supabase';
}

function assertLocalDevelopmentSafety(context) {
  // Não actuar em Preview/Production (Vercel) nem durante o build de produção.
  if (process.env.VERCEL_ENV === 'preview' || process.env.VERCEL_ENV === 'production') return;
  if (process.env.NODE_ENV === 'production') return;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '';
  const databaseUrl = process.env.DATABASE_URL ?? '';
  for (const [name, url] of [['NEXT_PUBLIC_SUPABASE_URL/SUPABASE_URL', supabaseUrl], ['DATABASE_URL', databaseUrl]]) {
    if (isProductionSupabaseHost(url)) {
      throw new Error(
        'ISOLACAO_LOCAL: ' + context + ' — ' + name + ' utiliza credenciais de Production ' +
        productionSupabaseHost + ' em ambiente local sem VERCEL_ENV=preview. ' +
        'Configure DATABASE_URL para uma base de dados local/disposable antes de continuar.'
      );
    }
    if (isUnidentifiedSupabaseUrl(url)) {
      throw new Error(
        'ISOLACAO_LOCAL: ' + context + ' — ' + name + ' é uma URL Supabase cujo projecto não pode ser identificado ' +
        '(shared pooler sem project ref no username). Configure uma base local/disposable ou um projecto Supabase identificável.'
      );
    }
  }
}

// Variante estrita para scripts autónomos (CLI/QA): NÃO tolera NODE_ENV=production.
function assertLocalScriptSafety(context) {
  if (process.env.VERCEL_ENV === 'preview' || process.env.VERCEL_ENV === 'production') return;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '';
  const databaseUrl = process.env.DATABASE_URL ?? '';
  for (const [name, url] of [['NEXT_PUBLIC_SUPABASE_URL/SUPABASE_URL', supabaseUrl], ['DATABASE_URL', databaseUrl]]) {
    if (isProductionSupabaseHost(url)) {
      throw new Error(
        'ISOLACAO_LOCAL: ' + context + ' — ' + name + ' utiliza credenciais de Production ' +
        productionSupabaseHost + ' em ambiente local sem VERCEL_ENV=preview. ' +
        'Configure DATABASE_URL para uma base de dados local/disposable antes de continuar.'
      );
    }
    if (isUnidentifiedSupabaseUrl(url)) {
      throw new Error(
        'ISOLACAO_LOCAL: ' + context + ' — ' + name + ' é uma URL Supabase cujo projecto não pode ser identificado ' +
        '(shared pooler sem project ref no username). Configure uma base local/disposable ou um projecto Supabase identificável.'
      );
    }
  }
}

function assertPreviewSupabaseIsolation(context) {
  if (process.env.VERCEL_ENV !== 'preview') return;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '';
  const databaseUrl = process.env.DATABASE_URL ?? '';
  for (const [name, url] of [['NEXT_PUBLIC_SUPABASE_URL/SUPABASE_URL', supabaseUrl], ['DATABASE_URL', databaseUrl]]) {
    if (isProductionSupabaseHost(url)) {
      throw new Error(
        'ISOLACAO_PREVIEW: ' + context + ' — ' + name + ' aponta para o projeto Supabase de Production ' +
        productionSupabaseHost + ' enquanto VERCEL_ENV=preview. Configure um projeto Supabase separado para Preview.'
      );
    }
    if (isUnidentifiedSupabaseUrl(url)) {
      throw new Error(
        'ISOLACAO_PREVIEW: ' + context + ' — ' + name + ' é uma URL Supabase cujo projecto não pode ser identificado ' +
        '(shared pooler sem project ref no username). Configure um projeto Supabase de Preview identificável.'
      );
    }
  }
}

function assertTestEnvironmentSafety(context) {
  const databaseUrl = process.env.DATABASE_URL ?? '';
  const databaseUrlA1 = process.env.DATABASE_URL_A1 ?? '';
  const databaseUrlA2 = process.env.DATABASE_URL_A2 ?? '';
  const databaseUrlA3 = process.env.DATABASE_URL_A3 ?? '';
  const databaseUrlA4 = process.env.DATABASE_URL_A4 ?? '';
  for (const [name, url] of [
    ['DATABASE_URL', databaseUrl],
    ['DATABASE_URL_A1', databaseUrlA1],
    ['DATABASE_URL_A2', databaseUrlA2],
    ['DATABASE_URL_A3', databaseUrlA3],
    ['DATABASE_URL_A4', databaseUrlA4],
  ]) {
    if (url && isProductionSupabaseHost(url)) {
      throw new Error(
        'ISOLACAO_TESTE: ' + context + ' — ' + name + ' aponta para o projeto Supabase de Production ' +
        productionSupabaseHost + '. Testes devem usar exclusivamente base de dados local/disposable.'
      );
    }
    if (url && isUnidentifiedSupabaseUrl(url)) {
      throw new Error(
        'ISOLACAO_TESTE: ' + context + ' — ' + name + ' é uma URL Supabase cujo projecto não pode ser identificado ' +
        '(shared pooler sem project ref no username). Testes devem usar exclusivamente base de dados local/disposable.'
      );
    }
  }
}

module.exports = {
  assertLocalDevelopmentSafety,
  assertLocalScriptSafety,
  assertTestEnvironmentSafety,
  assertPreviewSupabaseIsolation,
  isProductionSupabaseHost,
  isUnidentifiedSupabaseUrl,
  classifySupabaseUrl,
  productionSupabaseHost,
  productionSupabaseProjectRef,
  previewSupabaseProjectRef,
};