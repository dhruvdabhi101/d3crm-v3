"use client";

import "./ui.css";
import "./globals.css";

/** The last resort, when even the page frame failed. It cannot rely on anything else. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="alone">
          <h1>d3CRM did not load</h1>
          <p>Nothing you saved is lost. Try again in a minute.</p>
          <div className="actions"><button type="button" className="btn primary" onClick={reset}>Try again</button></div>
        </main>
      </body>
    </html>
  );
}
