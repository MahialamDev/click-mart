export default function ProductDetailsLoading() {
  return (
    <main className="min-h-screen bg-base-100 py-10" aria-busy="true">
      <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        <div
          aria-hidden="true"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12"
        >
          <section className="space-y-4 lg:col-span-6">
            <div className="skeleton h-[380px] w-full rounded-2xl sm:h-[450px]" />
            <div className="grid grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="skeleton h-20 rounded-xl"
                />
              ))}
            </div>
          </section>

          <section className="space-y-6 lg:col-span-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="skeleton h-4 w-32" />
                <div className="skeleton h-4 w-28" />
              </div>
              <div className="skeleton h-8 w-full max-w-xl" />
              <div className="skeleton h-8 w-3/4 max-w-lg" />
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="skeleton h-8 w-36 rounded-lg" />
              <div className="skeleton h-8 w-20 rounded-full" />
              <div className="skeleton h-8 w-28 rounded-full" />
            </div>

            <div className="flex items-baseline gap-3 rounded-2xl border border-base-200 bg-base-200/40 p-4">
              <div className="skeleton h-9 w-36" />
              <div className="skeleton h-5 w-24" />
            </div>

            <div className="space-y-5 pt-2">
              <div className="space-y-3">
                <div className="skeleton h-4 w-28" />
                <div className="flex gap-3">
                  {[1, 2, 3, 4].map((item) => (
                    <div
                      key={item}
                      className="skeleton h-8 w-8 rounded-full"
                    />
                  ))}
                </div>
              </div>
              <div className="flex gap-3">
                <div className="skeleton h-10 w-28 rounded-xl" />
                <div className="skeleton h-10 flex-1 rounded-xl" />
                <div className="skeleton h-10 w-10 rounded-xl" />
              </div>
              <div className="flex gap-3">
                <div className="skeleton h-11 flex-1 rounded-xl" />
                <div className="skeleton h-11 w-10 rounded-xl" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-base-200 pt-4">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="space-y-2 rounded-xl bg-base-200/30 p-3"
                >
                  <div className="skeleton mx-auto h-5 w-5 rounded-full" />
                  <div className="skeleton mx-auto h-3 w-20 max-w-full" />
                </div>
              ))}
            </div>
          </section>
        </div>

        <section
          aria-hidden="true"
          className="space-y-6 rounded-2xl border border-base-200 bg-base-100 p-6 sm:p-8"
        >
          <div className="flex gap-8 border-b border-base-200 pb-4">
            <div className="skeleton h-5 w-40" />
            <div className="skeleton h-5 w-36" />
          </div>
          <div className="space-y-3">
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-11/12" />
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton mt-6 h-5 w-32" />
            <div className="skeleton h-4 w-2/3" />
            <div className="skeleton h-4 w-3/5" />
          </div>
        </section>

        <p role="status" className="sr-only">
          Loading product details…
        </p>
      </div>
    </main>
  );
}
