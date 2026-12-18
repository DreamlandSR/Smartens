"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Pintasan keyboard tinjauan: S setujui, T tolak (fokus ke alasan), E edit, J berikutnya, K sebelumnya.
 * Tidak aktif saat mengetik di kolom isian.
 */
export function PintasanTinjau({
  berikutnya,
  sebelumnya,
  edit,
}: {
  berikutnya?: string;
  sebelumnya?: string;
  edit?: string;
}) {
  const router = useRouter();
  useEffect(() => {
    function tekan(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      const k = e.key.toLowerCase();
      if (k === "s") {
        e.preventDefault();
        (document.getElementById("form-setujui") as HTMLFormElement | null)?.requestSubmit();
      } else if (k === "t") {
        e.preventDefault();
        document.getElementById("alasan-tolak")?.focus();
      } else if (k === "e" && edit) {
        router.push(edit);
      } else if (k === "j" && berikutnya) {
        router.push(berikutnya);
      } else if (k === "k" && sebelumnya) {
        router.push(sebelumnya);
      }
    }
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, [router, berikutnya, sebelumnya, edit]);
  return null;
}
