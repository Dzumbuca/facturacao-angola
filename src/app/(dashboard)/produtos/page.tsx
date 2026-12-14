import { auth } from "@/lib/auth";
import { getSessionTenantId } from "@/lib/session";
import { runWithTenant } from "@/lib/tenant-db";
import { isApplicationEnabled } from "@/lib/platform-apps";
import { ProductManagement } from "./product-management";

export default async function ProdutosPage() {
  const tenantId = getSessionTenantId(await auth());
  if (!tenantId) return <p>Empresa não configurada.</p>;
  const [produtos, wmsEnabled] = await Promise.all([
    runWithTenant(tenantId, async (tx) => tx.product.findMany({ where: { tenantId } })) as Promise<any[]>,
    isApplicationEnabled(tenantId, "wms"),
  ]);

  const initialProducts = produtos.map((product) => ({
    id: product.id,
    codigo: product.codigo,
    barcode: product.barcode,
    name: product.name,
    articleType: product.articleType,
    price: Number(product.price),
    stock: Number(product.stock),
    minStock: Number(product.minStock ?? 0),
    trackStock: Boolean(product.trackStock),
    categoria: product.categoria,
    subcategoria: product.subcategoria,
    marca: product.marca,
    modelo: product.modelo,
    unidade: product.unidade,
    purchasePrice: product.purchasePrice === null || product.purchasePrice === undefined ? null : Number(product.purchasePrice),
    description: product.description,
    imageUrl: product.imageUrl,
  }));
  return <ProductManagement initialProducts={initialProducts} wmsEnabled={wmsEnabled} />;
}
