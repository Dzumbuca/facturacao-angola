-- Fase 6.2.14.39 — Consolidar triggers de imutabilidade documental.
--
-- Esta migration garante que:
-- 1. A função enforce_invoice_immutability() protege todos os campos canónicos,
--    incluindo customerName e customerNif.
-- 2. O trigger invoice_immutability está anexado à tabela Invoice (BEFORE UPDATE).
-- 3. A função enforce_invoice_item_immutability() protege itens de factura
--    contra INSERT, UPDATE e DELETE quando a factura está ISSUED ou ANULADA.
-- 4. Os triggers de InvoiceItem estão anexados à tabela InvoiceItem.
--
-- A migration é idempotente: utiliza DROP TRIGGER IF EXISTS + CREATE TRIGGER
-- e CREATE OR REPLACE FUNCTION, pelo que pode ser executada sobre um estado
-- em que funções e triggers já existam sem duplicar estruturas.
--
-- Não modifica documentos existentes. Não altera hashes nem assinaturas.
-- Não elimina dados.

-- ============================================================================
-- 1. Função enforce_invoice_immutability() — proteção da tabela Invoice
-- ============================================================================
CREATE OR REPLACE FUNCTION enforce_invoice_immutability()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IN ('ISSUED', 'ANULADA') THEN
    IF NEW."tenantId"      IS DISTINCT FROM OLD."tenantId"
       OR NEW."type"         IS DISTINCT FROM OLD."type"
       OR NEW."number"       IS DISTINCT FROM OLD."number"
       OR NEW."seriesCode"   IS DISTINCT FROM OLD."seriesCode"
       OR NEW."year"         IS DISTINCT FROM OLD."year"
       OR NEW."documentType" IS DISTINCT FROM OLD."documentType"
       OR NEW."customerId"   IS DISTINCT FROM OLD."customerId"
       OR NEW."customerName" IS DISTINCT FROM OLD."customerName"
       OR NEW."customerNif"  IS DISTINCT FROM OLD."customerNif"
       OR NEW."subTotal"     IS DISTINCT FROM OLD."subTotal"
       OR NEW."total"        IS DISTINCT FROM OLD."total"
       OR NEW."taxTotal"     IS DISTINCT FROM OLD."taxTotal"
       OR NEW."discountAmount" IS DISTINCT FROM OLD."discountAmount"
       OR NEW."discountType" IS DISTINCT FROM OLD."discountType"
       OR NEW."discountValue" IS DISTINCT FROM OLD."discountValue"
       OR NEW."applyVat"     IS DISTINCT FROM OLD."applyVat"
       OR NEW."issuedAt"     IS DISTINCT FROM OLD."issuedAt"
       OR NEW."previousHash" IS DISTINCT FROM OLD."previousHash"
       OR NEW."hash"         IS DISTINCT FROM OLD."hash"
       OR NEW."signature"    IS DISTINCT FROM OLD."signature"
       OR NEW."hashVersion"  IS DISTINCT FROM OLD."hashVersion"
       OR NEW."chainSequence" IS DISTINCT FROM OLD."chainSequence"
       OR NEW."sourceDraftId" IS DISTINCT FROM OLD."sourceDraftId"
    THEN
      RAISE EXCEPTION 'Documento emitido não pode ser alterado'
        USING ERRCODE = 'P0002';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'ISSUED' AND NEW.status = 'ANULADA' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'ISSUED' AND NEW.status <> 'ISSUED' THEN
    RAISE EXCEPTION 'ISSUED só pode transitar para ANULADA'
      USING ERRCODE = 'P0005';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'ANULADA' AND NEW.status <> 'ANULADA' THEN
    RAISE EXCEPTION 'Documento anulado não pode regressar a estado anterior'
      USING ERRCODE = 'P0006';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Anexo do trigger invoice_immutability à tabela Invoice (idempotente)
DROP TRIGGER IF EXISTS invoice_immutability ON "Invoice";
CREATE TRIGGER invoice_immutability
  BEFORE UPDATE ON "Invoice"
  FOR EACH ROW
  EXECUTE FUNCTION enforce_invoice_immutability();

-- ============================================================================
-- 2. Função enforce_invoice_item_immutability() — proteção da tabela InvoiceItem
-- ============================================================================
CREATE OR REPLACE FUNCTION enforce_invoice_item_immutability()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF EXISTS (SELECT 1 FROM "Invoice" WHERE "id" = NEW."invoiceId" AND "status" IN ('ISSUED','ANULADA')) THEN
      RAISE EXCEPTION 'Não pode inserir item em factura emitida/anulada'
        USING ERRCODE = 'P0011';
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF EXISTS (SELECT 1 FROM "Invoice" WHERE "id" = OLD."invoiceId" AND "status" IN ('ISSUED','ANULADA')) THEN
      RAISE EXCEPTION 'Não pode alterar item de factura emitida/anulada'
        USING ERRCODE = 'P0012';
    END IF;
    IF EXISTS (SELECT 1 FROM "Invoice" WHERE "id" = NEW."invoiceId" AND "status" IN ('ISSUED','ANULADA')) THEN
      RAISE EXCEPTION 'Não pode transferir item para factura emitida/anulada'
        USING ERRCODE = 'P0013';
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    IF EXISTS (SELECT 1 FROM "Invoice" WHERE "id" = OLD."invoiceId" AND "status" IN ('ISSUED','ANULADA')) THEN
      RAISE EXCEPTION 'Não pode apagar item de factura emitida/anulada'
        USING ERRCODE = 'P0014';
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Anexos de triggers à tabela InvoiceItem (idempotentes)
DROP TRIGGER IF EXISTS invoice_item_immutability_insert ON "InvoiceItem";
CREATE TRIGGER invoice_item_immutability_insert
  BEFORE INSERT ON "InvoiceItem"
  FOR EACH ROW
  EXECUTE FUNCTION enforce_invoice_item_immutability();

DROP TRIGGER IF EXISTS invoice_item_immutability_update ON "InvoiceItem";
CREATE TRIGGER invoice_item_immutability_update
  BEFORE UPDATE ON "InvoiceItem"
  FOR EACH ROW
  EXECUTE FUNCTION enforce_invoice_item_immutability();

DROP TRIGGER IF EXISTS invoice_item_immutability_delete ON "InvoiceItem";
CREATE TRIGGER invoice_item_immutability_delete
  BEFORE DELETE ON "InvoiceItem"
  FOR EACH ROW
  EXECUTE FUNCTION enforce_invoice_item_immutability();
