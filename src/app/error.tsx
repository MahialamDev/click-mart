"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("Application route failed:", error);
    }
  }, [error]);

  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4">
      <div role="alert" className="max-w-md space-y-4 text-center">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="text-sm text-base-content/70">
          This page could not be loaded. Please try again.
        </p>
        {process.env.NODE_ENV !== "production" && (
          <pre className="overflow-auto rounded bg-base-200 p-3 text-left text-xs">
            {error.message}
          </pre>
        )}
        <button type="button" className="btn btn-primary" onClick={retry}>
          Try again
        </button>
      </div>
    </main>
  );
}
