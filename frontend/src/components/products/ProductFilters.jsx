import { Search } from "lucide-react";
import { categories } from "../../data/catalog";

/**
 * Search box, sort dropdown, price/rating/stock controls, and category pills.
 */
export default function ProductFilters({
  query = "",
  onQueryChange,
  sort = "featured",
  onSortChange,
  category = "All products",
  onCategoryChange,
  minPrice = "",
  onMinPriceChange,
  maxPrice = "",
  onMaxPriceChange,
  minRating = "",
  onMinRatingChange,
  inStock = false,
  onInStockChange,
  resultCount = 0,
}) {
  return (
    <section className="sf-card sf-filters-card">
      <div className="sf-filters-top">
        <div className="sf-filter-field sf-filter-search">
          <label htmlFor="product-search">Search Product</label>
          <div className="sf-filter-input-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              id="product-search"
              name="search"
              type="search"
              value={query}
              onChange={(e) => onQueryChange?.(e.target.value)}
              placeholder="Search by name, description, or category..."
            />
          </div>
        </div>

        <div className="sf-filter-field sf-filter-sort">
          <label htmlFor="product-sort">Sort By</label>
          <select
            id="product-sort"
            name="sort"
            value={sort}
            onChange={(e) => onSortChange?.(e.target.value)}
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest First</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      <div className="sf-filters-advanced">
        <div className="sf-filter-field">
          <label htmlFor="filter-min-price">Min Price (₹)</label>
          <input
            id="filter-min-price"
            name="minPrice"
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => onMinPriceChange?.(e.target.value)}
            placeholder="0"
          />
        </div>

        <div className="sf-filter-field">
          <label htmlFor="filter-max-price">Max Price (₹)</label>
          <input
            id="filter-max-price"
            name="maxPrice"
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => onMaxPriceChange?.(e.target.value)}
            placeholder="Any"
          />
        </div>

        <div className="sf-filter-field">
          <label htmlFor="filter-min-rating">Customer Rating</label>
          <select
            id="filter-min-rating"
            name="minRating"
            value={minRating}
            onChange={(e) => onMinRatingChange?.(e.target.value)}
          >
            <option value="">Any Rating</option>
            <option value="4">4★ &amp; above</option>
            <option value="4.5">4.5★ &amp; above</option>
          </select>
        </div>

        <label className="sf-filter-checkbox" htmlFor="filter-in-stock">
          <input
            id="filter-in-stock"
            name="inStock"
            type="checkbox"
            checked={Boolean(inStock)}
            onChange={(e) => onInStockChange?.(e.target.checked)}
          />
          <span>In stock only</span>
        </label>
      </div>

      <div
        className="sf-filter-categories"
        role="group"
        aria-label="Filter by category"
      >
        {categories.map((item) => {
          const isSelected = category === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => onCategoryChange?.(item)}
              aria-pressed={isSelected}
              className={isSelected ? "sf-tab is-active" : "sf-tab"}
            >
              {item}
            </button>
          );
        })}
      </div>

      <p className="sf-muted">
        {resultCount} {resultCount === 1 ? "product" : "products"} found
      </p>
    </section>
  );
}
