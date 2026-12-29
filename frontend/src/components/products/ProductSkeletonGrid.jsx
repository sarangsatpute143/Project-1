/**
 * Responsive skeleton placeholder grid displayed while catalog products load.
 */
export default function ProductSkeletonGrid({ count = 8 }) {
  return (
    <div
      className="product-grid"
      aria-busy="true"
      aria-label="Loading products"
    >
      {Array.from({ length: count }, (_, idx) => (
        <div key={idx} className="sf-skeleton-card" aria-hidden="true">
          <div className="sf-skeleton-block sf-skeleton-media" />
          <div className="sf-skeleton-block sf-skeleton-line is-short" />
          <div className="sf-skeleton-block sf-skeleton-line" />
          <div className="sf-skeleton-block sf-skeleton-line is-medium" />
          <div className="sf-skeleton-block sf-skeleton-btn" />
        </div>
      ))}
    </div>
  );
}
