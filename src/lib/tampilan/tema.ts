export const PILIHAN_TEMA = ["sistem", "terang", "gelap"] as const;
export type Tema = (typeof PILIHAN_TEMA)[number];
export const COOKIE_TEMA = "smartens-tema";

export function bacaTema(nilai: string | undefined): Tema {
  return (PILIHAN_TEMA as readonly string[]).includes(nilai ?? "") ? (nilai as Tema) : "sistem";
}

export const LABEL_TEMA: Record<Tema, string> = {
  sistem: "Ikuti sistem",
  terang: "Terang",
  gelap: "Gelap",
};
