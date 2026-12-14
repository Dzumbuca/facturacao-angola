-- Classificação de clientes (Pessoa Singular / Pessoa Colectiva) e de artigos
-- (Produto / Serviço). Aditivo e retrocompatível: colunas nullable, sem
-- preenchimento nem alteração de dados existentes. Registos legados ficam com
-- customerType/articleType NULL ("não classificado") até serem editados.
CREATE TYPE "CustomerType" AS ENUM ('INDIVIDUAL', 'COMPANY');

CREATE TYPE "ArticleType" AS ENUM ('PRODUCT', 'SERVICE');

ALTER TABLE "Customer" ADD COLUMN "customerType" "CustomerType";

ALTER TABLE "Customer" ADD COLUMN "phone" TEXT;

ALTER TABLE "Customer" ADD COLUMN "representativeName" TEXT;

ALTER TABLE "Product" ADD COLUMN "articleType" "ArticleType";
