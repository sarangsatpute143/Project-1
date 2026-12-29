import type { FormEvent } from "react";

export interface ProductBulkPanelProps {
  categories?: string[];
  bulkCategory: string;
  onBulkCategoryChange: (value: string) => void;
  priceMultiplier: string;
  onPriceMultiplierChange: (value: string) => void;
  stockIncrement: string;
  onStockIncrementChange: (value: string) => void;
  busy?: boolean;
  onSubmit: (event: FormEvent) => void;
}

/**
 * Inline bulk price and stock adjustment panel used inside Admin ProductsSection.
 */
export default function ProductBulkPanel({
  categories = [],
  bulkCategory,
  onBulkCategoryChange,
  priceMultiplier,
  onPriceMultiplierChange,
  stockIncrement,
  onStockIncrementChange,
  busy = false,
  onSubmit,
}: ProductBulkPanelProps) {
  return (
    <form className="inline-panel-form" onSubmit={onSubmit}>
      <label>
        Target Category
        <select
          value={bulkCategory}
          onChange={(event) => onBulkCategoryChange(event.target.value)}
        >
          <option value="All">All Categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </label>

      <label>
        Price Multiplier (e.g. 0.9)
        <input
          type="number"
          step="0.01"
          min="0.01"
          value={priceMultiplier}
          onChange={(event) => onPriceMultiplierChange(event.target.value)}
          placeholder="Leave blank to skip"
        />
      </label>

      <label>
        Stock Adjustment (e.g. +10 or -5)
        <input
          type="number"
          step="1"
          value={stockIncrement}
          onChange={(event) => onStockIncrementChange(event.target.value)}
          placeholder="Leave blank to skip"
        />
      </label>

      <button type="submit" className="primary-button" disabled={busy}>
        {busy ? "Applying..." : "Apply Update"}
      </button>
    </form>
  );
}
