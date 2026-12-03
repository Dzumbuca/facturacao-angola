-- Fix: Replace CHECK constraint with NOT VALID approach and fix immutability trigger
-- PostgreSQL 12+ supports CHECK constraints with NOT VALID
-- This allows creating the constraint without validating existing data,
-- then validating it after backfill is complete.

-- Drop the existing CHECK constraint (created by A1 as VALID)
ALTER TABLE "Invoice"
  DROP CONSTRAINT IF EXISTS "invoice_issued_requires_chain_sequence";

-- Drop the DEFERRABLE CONSTRAINT TRIGGER if it exists
DROP TRIGGER IF EXISTS invoice_issued_requires_chain_sequence ON "Invoice";
DROP FUNCTION IF EXISTS validate_invoice_chain_sequence();

-- Recreate CHECK constraint as NOT VALID (doesn't check existing rows)
ALTER TABLE "Invoice"
  ADD CONSTRAINT "invoice_issued_requires_chain_sequence"
  CHECK ("status" <> 'ISSUED' OR "chainSequence" IS NOT NULL)
  NOT VALID;

-- Run backfill for any historical ISSUED invoices that might have been inserted
-- after the original A1 migration (idempotent: only affects rows with NULL chainSequence)
WITH bases AS (
  SELECT "tenantId", COALESCE(MAX("chainSequence"), 0) AS base
  FROM "Invoice"
  WHERE "chainSequence" IS NOT NULL
  GROUP BY "tenantId"
),
ordenado AS (
  SELECT
    i.id,
    COALESCE(b.base, 0) + ROW_NUMBER() OVER (
      PARTITION BY i."tenantId"
      ORDER BY i."issuedAt" ASC, i."createdAt" ASC, i.id ASC
    ) AS sequencia
  FROM "Invoice" i
  LEFT JOIN bases b ON b."tenantId" = i."tenantId"
  WHERE i."status" = 'ISSUED'
    AND i."chainSequence" IS NULL
)
UPDATE "Invoice" AS alvo
SET "chainSequence" = ordenado.sequencia
FROM ordenado
WHERE alvo.id = ordenado.id
  AND alvo."chainSequence" IS NULL;

-- Align InvoiceChainState with the maximum chainSequence assigned
INSERT INTO "InvoiceChainState" ("tenantId", "lastHash", "lastSequence", "lastInvoiceId")
SELECT
  distinto."tenantId",
  ultima."hash",
  distinto."maxSequence",
  ultima."id"
FROM (
  SELECT "tenantId", MAX("chainSequence") AS "maxSequence"
  FROM "Invoice"
  WHERE "chainSequence" IS NOT NULL
  GROUP BY "tenantId"
) AS distinto
JOIN LATERAL (
  SELECT "hash", "id"
  FROM "Invoice"
  WHERE "tenantId" = distinto."tenantId"
    AND "chainSequence" = distinto."maxSequence"
  ORDER BY "issuedAt" ASC, "createdAt" ASC, "id" ASC
  LIMIT 1
) AS ultima ON TRUE
ON CONFLICT ("tenantId") DO UPDATE
  SET "lastSequence"  = GREATEST("InvoiceChainState"."lastSequence", EXCLUDED."lastSequence"),
      "lastHash"      = COALESCE("InvoiceChainState"."lastHash", EXCLUDED."lastHash"),
      "lastInvoiceId" = COALESCE("InvoiceChainState"."lastInvoiceId", EXCLUDED."lastInvoiceId");

-- Now validate the constraint (checks all rows, should pass after backfill)
ALTER TABLE "Invoice"
  VALIDATE CONSTRAINT "invoice_issued_requires_chain_sequence";

-- Fix: Update immutability trigger to allow chainSequence backfill (NULL -> value)
-- Also fixes typo: NEW."taxTotal" IS DISTINCT FROM OLD."taxTotal" (was OLD."total")
CREATE OR REPLACE FUNCTION enforce_invoice_immutability()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IN ('ISSUED', 'ANULADA') THEN
    -- Allow chainSequence to be set from NULL to a value (backfill), but not changed after set
    IF NEW."tenantId"      IS DISTINCT FROM OLD."tenantId"
       OR NEW."type"         IS DISTINCT FROM OLD."type"
       OR NEW."number"       IS DISTINCT FROM OLD."number"
       OR NEW."seriesCode"   IS DISTINCT FROM OLD."seriesCode"
       OR NEW."year"         IS DISTINCT FROM OLD."year"
       OR NEW."documentType" IS DISTINCT FROM OLD."documentType"
       OR NEW."customerId"   IS DISTINCT FROM OLD."customerId"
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
       OR NEW."hashVersion"  IS DISTINCT FROM OLD."hashVersion"
       OR (OLD."chainSequence" IS NOT NULL AND NEW."chainSequence" IS DISTINCT FROM OLD."chainSequence")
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