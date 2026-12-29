import { ArrowRight, Package } from "lucide-react";
import type { Product } from "../../types";
import { getOptimizedImageUrl } from "../../utils/cloudinary";
import { money } from "../../utils/format";
import IntegrationStatusCard from "./IntegrationStatusCard";

export interface AdminOverviewProps {
  products?: Product[];
  onViewAll: () => void;
  onEditProduct: (product: Product) => void;
}

/**
 * Admin Overview tab displaying recent products, live integration status, and launch checklist.
 */
export default function AdminOverview({
  products = [],
  onViewAll,
  onEditProduct,
}: AdminOverviewProps) {
  const hasProducts = products.length > 0;
  const latestProducts = products.slice(0, 5);

  return (
    <div className="dashboard-overview">
      <section className="overview-products">
        <div>
          <h2>Products to Keep an Eye On</h2>
          <p>Your Current Store Catalogue</p>
        </div>

        <button type="button" onClick={onViewAll}>
          View All
          <ArrowRight size={16} />
        </button>

        {!hasProducts ? (
          <div>
            <Package size={35} />
            <p>No products have been added yet.</p>
          </div>
        ) : (
          <div>
            {latestProducts.map((product) => {
              const image = getOptimizedImageUrl(
                product.images?.[0] || product.image || product.imageUrl,
                { width: 96, height: 96, crop: "fill" },
              );

              return (
                <button
                  type="button"
                  key={product._id || product.id}
                  onClick={() => onEditProduct(product)}
                >
                  {image ? (
                    <img src={image} alt={product.name} />
                  ) : (
                    <span>
                      <Package size={20} />
                    </span>
                  )}

                  <span>
                    <strong>{product.name}</strong>
                    <small>{product.category}</small>
                  </span>

                  <strong>{money(product.price || 0)}</strong>
                  <small>{product.stock ?? 0} in Stock</small>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <IntegrationStatusCard />

      <section className="overview-checklist">
        <h2>Before Going Live</h2>
        <p>
          Configure a strong admin password, connect your production database,
          and test order and payment updates from the backend.
        </p>
      </section>
    </div>
  );
}
