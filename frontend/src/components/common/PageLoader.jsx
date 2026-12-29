/**
 * Loading state shown while lazy-loaded route pages download.
 */
export default function PageLoader() {
  return (
    <main className="sf-page">
      <p className="sf-status" role="status" aria-live="polite">
        Loading page...
      </p>
    </main>
  );
}
