"use client";

import dynamic from "next/dynamic";
import type { SesiKlien } from "@/server/simulasi";

/** Layar CAT hanya di klien: timer, autosave, dan antrean localStorage butuh JavaScript. */
const LayarCat = dynamic(() => import("./layar-cat").then((m) => m.LayarCat), {
  ssr: false,
  loading: () => (
    <p role="status" className="text-teks-lembut py-10 text-center">
      Memuat simulasi…
    </p>
  ),
});

export function CatKlien({ sesi }: { sesi: SesiKlien }) {
  return <LayarCat sesi={sesi} />;
}
