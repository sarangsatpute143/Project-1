import PaginationBar from "../components/common/PaginationBar";
import ProductFilters from "../components/products/ProductFilters";
import ProductGrid from "../components/products/ProductGrid";
import ProductSkeletonGrid from "../components/products/ProductSkeletonGrid";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import useCatalogQuery from "../hooks/useCatalogQuery";
import usePageTitle from "../hooks/usePageTitle";
import type { Product } from "../types";
import "../css/StorefrontPages.css";

/**
 * Full Product Catalog & Search Page (/products and /shop) with URL-synced filters & pagination.
 */
export default function ProductsPage() {
  const catalog = useCatalogQuery();
  const { addItem } = useCart();
  const { showToast } = useToast();

  usePageTitle(
    catalog.category !== "All products" ? catalog.category : "All Products",
  );

  function handleAddToCart(product: Product) {
    try {
      addItem(product, 1);
      showToast(`${product.name} added to cart.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not add item to cart.",
      );
    }
  }

  return (
    <main className="sf-page">
      <div className="sf-page-head">
        <div>
          <h1>
            {catalog.category === "All products"
              ? "All Products"
              : catalog.category}
          </h1>
          <p className="sf-muted">
            Browse our catalog, filter by price or rating, or search by keyword.
          </p>
        </div>

        {catalog.hasActiveFilters && (
          <button
            type="button"
            className="sf-btn sf-btn-secondary"
            onClick={catalog.resetFilters}
          >
            Clear Filters
          </button>
        )}
      </div>

      <ProductFilters
        query={catalog.query}
        onQueryChange={(val: string) => catalog.updateFilterParam("search", val)}
        sort={catalog.sort}
        onSortChange={(val: string) =>
          catalog.updateFilterParam("sort", val, "featured")
        }
        category={catalog.category}
        onCategoryChange={(val: string) =>
          catalog.updateFilterParam("category", val, "All products")
        }
        minPrice={catalog.minPrice}
        onMinPriceChange={(val: string) =>
          catalog.updateFilterParam("minPrice", val)
        }
        maxPrice={catalog.maxPrice}
        onMaxPriceChange={(val: string) =>
          catalog.updateFilterParam("maxPrice", val)
        }
        minRating={catalog.minRating}
        onMinRatingChange={(val: string) =>
          catalog.updateFilterParam("minRating", val)
        }
        inStock={catalog.inStock}
        onInStockChange={(checked: boolean) =>
          catalog.updateFilterParam("inStock", checked ? "true" : "")
        }
        resultCount={catalog.pagination.total}
      />

      {catalog.error && (
        <div role="alert" className="sf-alert sf-alert-row">
          <span>{catalog.error}</span>
          <button
            type="button"
            className="sf-btn sf-btn-secondary"
            onClick={catalog.retry}
          >
            Retry
          </button>
        </div>
      )}

      {catalog.loading ? (
        <ProductSkeletonGrid count={8} />
      ) : (
        <>
          <ProductGrid products={catalog.products} onAdd={handleAddToCart} />
          <PaginationBar
            page={catalog.pagination.page}
            pages={catalog.pagination.pages}
            total={catalog.pagination.total}
            limit={catalog.pagination.limit}
            loading={catalog.loading}
            onPageChange={(nextPage: number) =>
              catalog.updateFilterParam("page", nextPage, "1")
            }
          />
        </>
      )}
    </main>
  );
}
