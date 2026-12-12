export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="flex min-h-[60vh] items-center justify-center"
    >
      <span className="loading loading-spinner loading-lg text-base-content/60" />
    </div>
  );
}
