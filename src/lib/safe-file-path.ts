/**
 * Validação de caminho de ficheiro dentro de um tenant.
 *
 * Garante que um utilizador autenticado só possa aceder ao ficheiro
 * cujo path começa pelo tenantId canónico `${tenantId}/`.
 * Rejeita qualquer manipulação de path (traversal, backslashes,
 * slashes iniciais, urls externas, caracteres não permitidos).
 *
 * Função pura e testável sem dependências do Next/server-only.
 */

/** Padrão de nome de ficheiro: aceita UUIDs, etcid. Letras, dígitos, hífens, pontos, slashes intercalados. */
const SAFE_FILE_NAME_PATTERN = /^[A-Za-z0-9._\-\/]+$/;

/**
 * Verifica se `path` é seguro e pertence ao `tenantId`.
 *
 * Regras:
 *  - path e tenantId devem ser strings não vazias;
 *  - tenantId é canonicamente trimmed; caminho nunca pode ter mais de 1024 chars;
 *  - o path deve começar exatamente por `${tenantId.trim()}/`;
 *  - não pode conter `..` (traversal) nem `\` (backslashes);
 *  - não pode começar com `/` (caminho absoluto);
 *  - não pode parecer uma URL (`http://` / `https://`);
 *  - segmentos depois do prefixo só aceitam `[A-Za-z0-9._\-/]+`;
 *  - após normalização, o caminho tem de ter pelo menos um segmento.
 */
export function isSafeTenantPath(path: unknown, tenantId: unknown): boolean {
  if (typeof path !== 'string') return false;
  if (typeof tenantId !== 'string') return false;

  const trimmedTenant = tenantId.trim();
  const trimmedPath = path.trim();
  if (!trimmedTenant || !trimmedPath) return false;
  if (trimmedPath.length > 1024) return false;
  if (trimmedPath.includes('..')) return false;
  if (trimmedPath.includes('\\')) return false;
  if (trimmedPath.startsWith('/')) return false;
  if (/^(https?:)?\/\//i.test(trimmedPath)) return false;
  if (!trimmedPath.startsWith(`${trimmedTenant}/`)) return false;

  const rest = trimmedPath.slice(trimmedTenant.length + 1);
  if (!rest) return false; // exato "tenantId/" sem nome de ficheiro
  if (/\.\.(\/|\\|$)/.test(rest)) return false; // defesa extra contra '..' remanescente
  if (!SAFE_FILE_NAME_PATTERN.test(rest)) return false;

  return true;
}

/** Normaliza `${tenantId}/${name}` removendo slashes intercalados; devolve null se inválido. */
export function toTenantScopedPath(tenantId: string, fileName: string): string | null {
  const safeName = (fileName ?? '').trim().replace(/^\/+/, '').replace(/\/+/g, '/');
  if (!safeName) return null;
  if (safeName.includes('..')) return null;
  if (!SAFE_FILE_NAME_PATTERN.test(safeName)) return null;
  const tenant = tenantId.trim();
  if (!tenant) return null;
  return `${tenant}/${safeName}`;
}
