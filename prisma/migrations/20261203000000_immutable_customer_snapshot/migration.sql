-- Migration: 20261203000000_immutable_customer_snapshot
-- Fase 6.2.14.35 — Adicionar snapshot imutável de customerName e customerNif ao modelo Invoice.
-- 
-- Esta migration ADICIONA duas colunas opcionais à tabela Invoice:
--   - customerName (String?, nullable)
--   - customerNif  (String?, nullable)
--
-- Os registos existentes (FT 2026/0001 a FT 2026/0005) não são preenchidos
-- com valores artificiais. As facturas históricas continuam a ser verificadas
-- através do fallback para a relação Customer (invoice.customer?.name).
--
-- Não executar esta migration sem autorização expressa. A aplicação da migration
-- depende de decisão de gestão/arquitetura.
ALTER TABLE "Invoice" ADD COLUMN "customerName" TEXT;
ALTER TABLE "Invoice" ADD COLUMN "customerNif" TEXT;
