"use client";

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main
          role="alert"
          style={{
            alignItems: "center",
            display: "flex",
            fontFamily: "Arial, sans-serif",
            justifyContent: "center",
            minHeight: "100vh",
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <div>
            <h1>Something went wrong</h1>
            <p>The application could not be loaded. Please try again.</p>
            {process.env.NODE_ENV !== "production" && (
              <pre style={{ maxWidth: "40rem", overflow: "auto", textAlign: "left" }}>
                {error.message}
              </pre>
            )}
            <button type="button" onClick={retry}>
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
