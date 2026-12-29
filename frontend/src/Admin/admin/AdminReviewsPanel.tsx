import { useEffect, useState } from "react";
import { MessageSquareWarning, RefreshCw, Trash2 } from "lucide-react";
import useDebounce from "../../hooks/useDebounce";
import { deleteProductReview, getAdminReviewsPage } from "../../services/api";
import type { ProductReview } from "../../types";
import { formatDate } from "../../utils/format";
import ConfirmModal from "./ConfirmModal";
import PaginationBar from "./PaginationBar";
import { getErrorMessage, getRecordId } from "./adminHelpers";

const REVIEWS_LIMIT = 10;

interface AdminReviewsPanelProps {
  showToast?: (message: string) => void;
}

/**
 * Admin / Support review moderation panel listing customer product reviews with search & delete.
 */
export default function AdminReviewsPanel({ showToast }: AdminReviewsPanelProps) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim(), 250);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingDelete, setPendingDelete] = useState<ProductReview | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadReviews() {
      try {
        setLoading(true);
        setError("");
        const res = await getAdminReviewsPage({
          page,
          limit: REVIEWS_LIMIT,
          search: debouncedSearch,
        });
        if (isCancelled) return;
        setReviews(
          Array.isArray(res.reviews) ? (res.reviews as ProductReview[]) : [],
        );
        setTotal(res.total ?? 0);
      } catch (err) {
        if (!isCancelled) {
          setError(getErrorMessage(err, "Could not load customer reviews."));
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadReviews();

    return () => {
      isCancelled = true;
    };
  }, [page, debouncedSearch, reloadTick]);

  async function confirmDeleteReview() {
    if (!pendingDelete) return;
    const reviewId = getRecordId(pendingDelete);
    const productId = String(pendingDelete.productId || "");
    if (!reviewId || !productId) return;

    try {
      setDeleting(true);
      await deleteProductReview(productId, reviewId);
      setReviews((current) =>
        current.filter((rev) => getRecordId(rev) !== reviewId),
      );
      setTotal((t) => Math.max(0, t - 1));
      setPendingDelete(null);
      showToast?.("Review deleted and rating recalculated.");
    } catch (err) {
      showToast?.(getErrorMessage(err, "Could not delete review."));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="detail-card">
      <div className="section-heading">
        <div>
          <h3>Customer Review Moderation</h3>
          <p>
            Showing {reviews.length} of {total} product reviews.
          </p>
        </div>

        <div className="toolbar-actions">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search reviews by customer or text..."
            aria-label="Search reviews"
            className="compact-search"
          />

          <button
            type="button"
            className="text-button"
            disabled={loading}
            onClick={() => setReloadTick((t) => t + 1)}
          >
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="table-message">
          {error}
        </p>
      )}

      {loading ? (
        <p className="table-message">Loading product reviews...</p>
      ) : reviews.length === 0 ? (
        <div className="empty-state">
          <MessageSquareWarning size={26} aria-hidden="true" />
          <p>No matching customer reviews found.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Customer</th>
                <th>Rating</th>
                <th>Comment</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((rev) => {
                const reviewId = getRecordId(rev);
                return (
                  <tr key={reviewId}>
                    <td>
                      <strong>{rev.productName || "Product"}</strong>
                    </td>
                    <td>{rev.userName || "Customer"}</td>
                    <td>{"★".repeat(Math.round(rev.rating || 5))}</td>
                    <td>{rev.comment}</td>
                    <td>{rev.createdAt ? formatDate(rev.createdAt) : "—"}</td>
                    <td>
                      <button
                        type="button"
                        className="danger-button"
                        onClick={() => setPendingDelete(rev)}
                        aria-label={`Delete review by ${rev.userName || "Customer"}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Remove
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar
        page={page}
        pages={Math.ceil(total / REVIEWS_LIMIT) || 1}
        total={total}
        limit={REVIEWS_LIMIT}
        loading={loading}
        onPageChange={setPage}
      />

      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        title="Delete Customer Review"
        message={`Remove review by ${pendingDelete?.userName || "this customer"}? The product rating will be recalculated.`}
        confirmLabel="Remove Review"
        busy={deleting}
        onConfirm={confirmDeleteReview}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
