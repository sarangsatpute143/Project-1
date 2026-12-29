import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { hasAdminPermission } from "../../Admin/admin/adminPermissions";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { createProductReview, deleteProductReview } from "../../services/api";
import type { ProductReview } from "../../types";
import { formatDate } from "../../utils/format";

const PAGE_SIZE = 5;

export interface ProductReviewsProps {
  productId: string;
  routeId: string;
  reviews?: ProductReview[];
  onReviewAdded?: (review: ProductReview) => void;
  onReviewDeleted?: (reviewId: string) => void;
}

/**
 * Customer product reviews list with sorting, pagination, submission, and delete support.
 */
export default function ProductReviews({
  productId,
  routeId,
  reviews = [],
  onReviewAdded,
  onReviewDeleted,
}: ProductReviewsProps) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const canModerate = hasAdminPermission(user, "reviews:manage");
  const currentUserId = String(user?._id || user?.id || "");

  const sortedReviews = useMemo(() => {
    const copy = [...reviews];
    if (sortBy === "highest") {
      return copy.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    }
    if (sortBy === "lowest") {
      return copy.sort((a, b) => Number(a.rating || 0) - Number(b.rating || 0));
    }
    return copy.sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime(),
    );
  }, [reviews, sortBy]);

  const displayedReviews = sortedReviews.slice(0, visibleCount);

  async function handleReviewSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!comment.trim()) return;

    try {
      setSubmitting(true);
      const res = (await createProductReview(productId, {
        rating: Number(rating),
        comment: comment.trim(),
      })) as { review?: ProductReview; message?: string };
      if (res?.review) {
        onReviewAdded?.(res.review);
      }
      setComment("");
      setRating(5);
      showToast(res?.message || "Review submitted.");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not submit review.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(reviewId: string) {
    if (!reviewId || !productId) return;
    try {
      setDeletingId(reviewId);
      await deleteProductReview(productId, reviewId);
      onReviewDeleted?.(reviewId);
      showToast("Review deleted.");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not delete review.",
      );
    } finally {
      setDeletingId("");
    }
  }

  return (
    <section className="sf-card sf-reviews-section">
      <div className="sf-reviews-head">
        <h2>Customer Reviews ({reviews.length})</h2>

        {reviews.length > 1 && (
          <label className="sf-reviews-sort">
            <span className="sr-only">Sort reviews</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort reviews"
            >
              <option value="newest">Newest First</option>
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
            </select>
          </label>
        )}
      </div>

      {isAuthenticated ? (
        <form className="sf-review-form" onSubmit={handleReviewSubmit}>
          <div className="sf-review-row">
            <label>
              Rating
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              >
                <option value={5}>5 — Excellent</option>
                <option value={4}>4 — Very Good</option>
                <option value={3}>3 — Good</option>
                <option value={2}>2 — Fair</option>
                <option value={1}>1 — Poor</option>
              </select>
            </label>

            <label className="sf-flex-label">
              Your Review
              <input
                type="text"
                minLength={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with this product..."
                required
              />
            </label>

            <button
              type="submit"
              className="sf-btn sf-btn-primary"
              disabled={submitting}
            >
              {submitting ? "Posting..." : "Post Review"}
            </button>
          </div>
        </form>
      ) : (
        <p className="sf-muted">
          <Link
            to={`/login?redirect=/products/${encodeURIComponent(routeId)}`}
          >
            Sign in
          </Link>{" "}
          to write a review.
        </p>
      )}

      {reviews.length === 0 ? (
        <p className="sf-muted">No reviews yet. Be the first to review!</p>
      ) : (
        <>
          <ul className="sf-review-list">
            {displayedReviews.map((rev, idx) => {
              const revId = String(rev._id || "");
              const canDelete =
                Boolean(revId) &&
                (canModerate ||
                  (currentUserId && String(rev.userId || "") === currentUserId));

              return (
                <li key={revId || idx} className="sf-review-item">
                  <div className="sf-review-meta">
                    <strong>{rev.userName || "Customer"}</strong>
                    <span className="sf-review-stars">
                      {"★".repeat(Math.round(rev.rating || 5))}
                    </span>
                    <small className="sf-muted">
                      {rev.createdAt ? formatDate(rev.createdAt) : ""}
                    </small>

                    {canDelete && (
                      <button
                        type="button"
                        className="sf-review-delete-btn"
                        disabled={deletingId === revId}
                        onClick={() => handleDelete(revId)}
                        aria-label={`Delete review by ${rev.userName || "Customer"}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Delete
                      </button>
                    )}
                  </div>
                  <p>{rev.comment}</p>
                </li>
              );
            })}
          </ul>

          {sortedReviews.length > visibleCount && (
            <button
              type="button"
              className="sf-btn sf-btn-secondary"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            >
              Show More Reviews ({sortedReviews.length - visibleCount} remaining)
            </button>
          )}
        </>
      )}
    </section>
  );
}
