"use client";

import { useState } from "react";

export function TombolSalin({ teks, label = "Salin" }: { teks: string; label?: string }) {
  const [tersalin, setTersalin] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(teks);
        setTersalin(true);
        setTimeout(() => setTersalin(false), 2000);
      }}
      className="border-garis bg-permukaan hover:bg-permukaan-2 inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-medium"
    >
      <span aria-live="polite">{tersalin ? "Tersalin ✓" : label}</span>
    </button>
  );
}
