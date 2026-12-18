/** A ring that rolls while a page loads. The text is for screen readers. */
export function Spinner() {
  return (
    <div role="status" className="flex min-h-[50vh] items-center justify-center">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">Loading…</span>
    </div>
  )
}
