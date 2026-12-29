import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Download, SlidersHorizontal, Upload } from "lucide-react";
import useDebounce from "../../hooks/useDebounce";
import {
  bulkUpdateProducts,
  downloadProductsCsv,
  getProductsPage,
  importProductsCsv,
} from "../../services/api";
import type { PaginationMeta, Product } from "../../types";
import PaginationBar from "./PaginationBar";
import ProductBulkPanel from "./ProductBulkPanel";
import ProductTable from "./ProductTable";
import { getErrorMessage } from "./adminHelpers";

const PAGE_LIMIT = 10;

export interface ProductsSectionProps {
  categories?: string[];
  refreshKey?: number;
  canWrite?: boolean;
  canDelete?: boolean;
  canBatch?: boolean;
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onManageVariants?: (product: Product) => void;
  onReload: () => Promise<void> | void;
  showToast: (message: string) => void;
}

/**
 * Upgraded Products tab with server-side pagination, search/stock filters, CSV batch I/O, and RBAC actions.
 */
export default function ProductsSection({
  categories = [],
  refreshKey = 0,
  canWrite = true,
  canDelete = true,
  canBatch = true,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onManageVariants,
  onReload,
  showToast,
}: ProductsSectionProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    pages: 1,
    limit: PAGE_LIMIT,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim(), 250);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [stockFilter, setStockFilter] = useState("all");
  const [showBulkPanel, setShowBulkPanel] = useState(false);

  const [bulkCategory, setBulkCategory] = useState("All");
  const [priceMultiplier, setPriceMultiplier] = useState("");
  const [stockIncrement, setStockIncrement] = useState("");
  const [batchBusy, setBatchBusy] = useState(false);
  const [localRefresh, setLocalRefresh] = useState(0);

  const csvInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function loadProductsPage() {
      try {
        setLoading(true);
        setError("");

        const { products: pageItems, pagination: meta } = await getProductsPage({
          page,
          limit: PAGE_LIMIT,
          category: categoryFilter === "All" ? "" : categoryFilter,
          search: debouncedSearch,
          stockStatus: stockFilter === "all" ? "" : stockFilter,
        });

        if (isCancelled) return;
        setProducts(Array.isArray(pageItems) ? pageItems : []);
        setPagination(
          meta || {
            total: pageItems.length,
            page,
            pages: 1,
            limit: PAGE_LIMIT,
          },
        );
      } catch (err) {
        if (isCancelled) return;
        setError(getErrorMessage(err, "Could not load products."));
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadProductsPage();

    return () => {
      isCancelled = true;
    };
  }, [page, categoryFilter, debouncedSearch, stockFilter, refreshKey, localRefresh]);

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleCategoryChange(value: string) {
    setCategoryFilter(value);
    setPage(1);
  }

  async function handleExportCsv() {
    try {
      setBatchBusy(true);
      await downloadProductsCsv();
      showToast("Catalog CSV exported.");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not export catalog CSV."));
    } finally {
      setBatchBusy(false);
    }
  }

  async function handleImportCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      setBatchBusy(true);
      const result = await importProductsCsv(file);
      showToast(result?.message || "CSV catalog imported.");
      setLocalRefresh((k) => k + 1);
      await onReload();
    } catch (err) {
      showToast(getErrorMessage(err, "Could not import CSV."));
    } finally {
      setBatchBusy(false);
    }
  }

  async function handleBulkUpdate(event: FormEvent) {
    event.preventDefault();

    const payload: Record<string, unknown> = { category: bulkCategory };
    if (priceMultiplier !== "") {
      payload.priceMultiplier = Number(priceMultiplier);
    }
    if (stockIncrement !== "") {
      payload.stockIncrement = Number(stockIncrement);
    }

    if (
      payload.priceMultiplier === undefined &&
      payload.stockIncrement === undefined
    ) {
      showToast("Enter a price multiplier or stock adjustment.");
      return;
    }

    try {
      setBatchBusy(true);
      const result = await bulkUpdateProducts(payload);
      showToast(result?.message || "Bulk update applied.");
      setPriceMultiplier("");
      setStockIncrement("");
      setShowBulkPanel(false);
      setLocalRefresh((k) => k + 1);
      await onReload();
    } catch (err) {
      showToast(getErrorMessage(err, "Bulk update failed."));
    } finally {
      setBatchBusy(false);
    }
  }

  return (
    <section className="admin-panel">
      <div className="section-heading">
        <div>
          <h2>Product Catalogue</h2>
          <p>
            Showing {products.length} of {pagination.total} products.
          </p>
        </div>

        <div className="toolbar-actions">
          {canBatch && (
            <>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                className="sr-only-input"
                onChange={handleImportCsv}
              />

              <button
                type="button"
                className="secondary-button"
                disabled={batchBusy}
                onClick={() => csvInputRef.current?.click()}
              >
                <Upload size={15} />
                Import CSV
              </button>

              <button
                type="button"
                className="secondary-button"
                disabled={batchBusy}
                onClick={handleExportCsv}
              >
                <Download size={15} />
                Export CSV
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowBulkPanel((open) => !open)}
              >
                <SlidersHorizontal size={15} />
                Bulk Update
              </button>
            </>
          )}

          {canWrite && (
            <button
              type="button"
              className="primary-button"
              onClick={onAddProduct}
            >
              + Add Product
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="table-message">
          {error}
        </p>
      )}

      {canBatch && showBulkPanel && (
        <ProductBulkPanel
          categories={categories}
          bulkCategory={bulkCategory}
          onBulkCategoryChange={setBulkCategory}
          priceMultiplier={priceMultiplier}
          onPriceMultiplierChange={setPriceMultiplier}
          stockIncrement={stockIncrement}
          onStockIncrementChange={setStockIncrement}
          busy={batchBusy}
          onSubmit={handleBulkUpdate}
        />
      )}

      <div className="filter-bar">
        <input
          type="search"
          value={search}
          onChange={(event) => handleSearchChange(event.target.value)}
          placeholder="Search products by name or description..."
          aria-label="Search products"
        />

        <select
          value={categoryFilter}
          onChange={(event) => handleCategoryChange(event.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All Categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <select
          value={stockFilter}
          onChange={(event) => {
            setStockFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by stock status"
        >
          <option value="all">All Stock Levels</option>
          <option value="in">In Stock</option>
          <option value="low">Low Stock (≤ 5)</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      <ProductTable
        products={products}
        loading={loading}
        canEdit={canWrite}
        canDelete={canDelete}
        onEdit={onEditProduct}
        onDelete={onDeleteProduct}
        onManageVariants={canWrite ? onManageVariants : null}
      />

      <PaginationBar
        page={pagination.page}
        pages={pagination.pages}
        total={pagination.total}
        limit={pagination.limit}
        loading={loading}
        onPageChange={setPage}
      />
    </section>
  );
}
