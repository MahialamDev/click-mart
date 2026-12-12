export default function ProductsLoading() {
  return (
    <main
      role="status"
      aria-label="Loading products"
      aria-busy="true"
      className="min-h-screen bg-base-100 py-10"
    >
      <div className="mx-auto max-w-7xl space-y-8 px-2 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between border-b border-base-200 pb-4">
          <div className="space-y-2">
            <div className="skeleton h-9 w-48" />
            <div className="skeleton h-4 w-64 max-w-full" />
          </div>
          <div className="skeleton h-10 w-24 rounded-btn" />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 md:gap-6 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="flex flex-col justify-between rounded-2xl border border-base-300 bg-base-100 p-4"
            >
              <div>
                <div className="skeleton mb-4 h-48 w-full rounded-xl" />
                <div className="space-y-3">
                  <div className="skeleton h-3 w-2/3" />
                  <div className="skeleton h-5 w-full" />
                  <div className="skeleton h-5 w-4/5" />
                  <div className="skeleton h-4 w-24" />
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-base-200 pt-3">
                <div className="skeleton h-6 w-20" />
                <div className="skeleton h-9 w-9 rounded-full" />
              </div>
            </div>
          ))}
        </div>

        <div
          aria-hidden="true"
          className="flex items-center justify-center gap-2 pt-2"
        >
          <div className="skeleton h-8 w-16 rounded-btn" />
          <div className="skeleton h-8 w-8 rounded-btn" />
          <div className="skeleton h-8 w-8 rounded-btn" />
          <div className="skeleton h-8 w-8 rounded-btn" />
          <div className="skeleton h-8 w-16 rounded-btn" />
        </div>
        <span className="sr-only">Loading product results…</span>
      </div>
    </main>
  );
}
