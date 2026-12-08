/**
 * Guardas de autorização para informação salarial.
 *
 * Funções puras — não dependem de Next, request, tenant ou base de dados.
 * Implementam a matriz «negação por defeito» aplicada pelo Machine RH às
 * operações que podem criar/alterar/ler salary data: qualquer operação que
 * forneça um valor salarial exige `salaries:read`, ainda que o utilizador
 * possua outras permissões (escrita, leitura, payroll, etc.).
 *
 * Ver `rh-policy.ts` para a origem das permissões por perfil.
 */

import { hasRhPermission, type RhPermission } from './rh-policy';

export type SalaryGuardDecision =
  | 'ALLOW'
  | 'FORBID';

/** Para criadores: somente permite atribuir salário se o utilizador tiver `salaries:read`. */
export function canProvideSalary(canReadSalary: boolean, salaryProvided: boolean): SalaryGuardDecision {
  if (!salaryProvided) return 'ALLOW';
  if (!canReadSalary) return 'FORBID';
  return 'ALLOW';
}

/** Para actualização: somente permite alterar salário se o utilizador tiver `salaries:read`. */
export function canUpdateSalary(canReadSalary: boolean): SalaryGuardDecision {
  if (!canReadSalary) return 'FORBID';
  return 'ALLOW';
}

/** Utilitário: autoriza leitura de salary array/snapshot em qualquer caminho code-base. */
export function canReadSalaryField(permissions: RhPermission[]): boolean {
  return hasRhPermission(permissions, 'salaries:read');
}
