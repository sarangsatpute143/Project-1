import { Layers, Package, Pencil, Trash2 } from "lucide-react";
import type { Product } from "../../types";
import { getOptimizedImageUrl } from "../../utils/cloudinary";
import { money } from "../../utils/format";
import { getRecordId } from "./adminHelpers";

export interface ProductTableProps {
  products?: Product[];
  loading?: boolean;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  onManageVariants?: ((product: Product) => void) | null;
  canEdit?: boolean;
  canDelete?: boolean;
}

/**
 * Admin table listing paginated products with pricing, stock badges, and RBAC action buttons.
 */
export default function ProductTable({
  products = [],
  loading = false,
  onEdit,
  onDelete,
  onManageVariants = null,
  canEdit = true,
  canDelete = true,
}: ProductTableProps) {
  const showActions = canEdit || canDelete || Boolean(onManageVariants);
  if (loading) {
    return <p className="table-message">Loading products...</p>;
  }

  if (products.length === 0) {
    return (
      <div className="empty-state">
        <Package size={35} />
        <p>No matching products found.</p>
        <small>Add a product or adjust your search and filters.</small>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Category</th>
            <th>Price</th>
            <th>Stock</th>
            {showActions && <th>Actions</th>}
          </tr>
        </thead>

        <tbody>
          {products.map((product) => {
            const productImage = getOptimizedImageUrl(
              product.images?.[0] || product.image || product.imageUrl,
              { width: 96, height: 96, crop: "fill" },
            );
            const price = Number(product.price) || 0;
            const compareAt = Number(product.compareAt) || 0;
            const hasCompareDiscount = compareAt > price;
            const compareDiscountPercent = hasCompareDiscount
              ? Math.round((1 - price / compareAt) * 100)
              : 0;
            const productId = getRecordId(product);
            const variantCount = Array.isArray(product.variants)
              ? product.variants.length
              : 0;

            return (
              <tr key={productId || product.name}>
                <td>
                  <div className="table-product">
                    {productImage ? (
                      <img src={productImage} alt={product.name} />
                    ) : (
                      <span className="product-placeholder">
                        <Package size={20} />
                      </span>
                    )}

                    <div>
                      <strong>{product.name}</strong>
                      <small>
                        {product.badge || "Standard listing"}
                        {product.sku ? ` • ${product.sku}` : ""}
                      </small>
                    </div>
                  </div>
                </td>

                <td>{product.category}</td>

                <td>
                  {hasCompareDiscount ? (
                    <div>
                      <strong>{money(price)}</strong>
                      <small>
                        <del>{money(compareAt)}</del> {compareDiscountPercent}% OFF
                      </small>
                    </div>
                  ) : (
                    <strong>{money(price)}</strong>
                  )}
                </td>

                <td>
                  <span
                    className={`stock-pill ${
                      Number(product.stock ?? 0) <= 0
                        ? "stock-out"
                        : Number(product.stock ?? 0) <= 5
                          ? "stock-low"
                          : "stock-ok"
                    }`}
                  >
                    {product.stock ?? 0}
                  </span>
                </td>

                {showActions && (
                  <td>
                    <div className="table-actions">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(product)}
                          aria-label={`Edit ${product.name}`}
                          title="Edit product"
                        >
                          <Pencil size={17} />
                        </button>
                      )}

                      {onManageVariants && canEdit && (
                        <button
                          type="button"
                          onClick={() => onManageVariants(product)}
                          aria-label={`Manage variants for ${product.name}`}
                          title={`Variants (${variantCount})`}
                        >
                          <Layers size={17} />
                        </button>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(product)}
                          aria-label={`Delete ${product.name}`}
                          title="Delete product"
                        >
                          <Trash2 size={17} />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
