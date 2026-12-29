import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Reusable pagination bar for both storefront catalog and admin tables.
 */
export default function PaginationBar({
  page = 1,
  pages = 1,
  total = 0,
  limit = 10,
  loading = false,
  onPageChange,
}) {
  const safePages = Math.max(1, pages || Math.ceil(total / limit) || 1);
  if (safePages <= 1 && total <= limit) {
    return null;
  }

  return (
    <nav className="pagination-bar" aria-label="Pagination">
      <span className="pagination-summary">
        Page {page} of {safePages} ({total} total)
      </span>

      <div className="toolbar-actions">
        <button
          type="button"
          className="sf-btn sf-btn-secondary secondary-button"
          disabled={loading || page <= 1}
          onClick={() => onPageChange?.(page - 1)}
        >
          <ChevronLeft size={15} aria-hidden="true" />
          Previous
        </button>

        <button
          type="button"
          className="sf-btn sf-btn-secondary secondary-button"
          disabled={loading || page >= safePages}
          onClick={() => onPageChange?.(page + 1)}
        >
          Next
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
