import { Fragment } from "react";
import { TabelGulir } from "@/components/tabel-gulir";
import { uraiMarkdown, type Inline } from "@/lib/tampilan/markdown";

function RenderInline({ isi }: { isi: Inline[] }) {
  return isi.map((n, i) => {
    switch (n.t) {
      case "teks":
        return <Fragment key={i}>{n.v}</Fragment>;
      case "kode":
        return <code key={i}>{n.v}</code>;
      case "tebal":
        return (
          <strong key={i}>
            <RenderInline isi={n.isi} />
          </strong>
        );
      case "miring":
        return (
          <em key={i}>
            <RenderInline isi={n.isi} />
          </em>
        );
    }
  });
}

/**
 * Merender Markdown konten sebagai elemen React (tanpa dangerouslySetInnerHTML), jadi HTML mentah
 * di dalam teks tampil sebagai teks biasa. `judulMulai` menggeser tingkat judul (## → h{judulMulai}).
 */
export function Markdown({
  md,
  judulMulai = 2,
  labelTabel = "Tabel",
}: {
  md: string;
  judulMulai?: 2 | 3;
  labelTabel?: string;
}) {
  const blok = uraiMarkdown(md);
  let nomorTabel = 0;
  return (
    <div className="prosa">
      {blok.map((b, i) => {
        switch (b.t) {
          case "judul": {
            const Tag = (b.level === 2 ? `h${judulMulai}` : `h${judulMulai + 1}`) as
              "h2" | "h3" | "h4";
            return (
              <Tag key={i}>
                <RenderInline isi={b.isi} />
              </Tag>
            );
          }
          case "paragraf":
            return (
              <p key={i}>
                <RenderInline isi={b.isi} />
              </p>
            );
          case "kutipan":
            return (
              <blockquote key={i}>
                <RenderInline isi={b.isi} />
              </blockquote>
            );
          case "daftar": {
            const Tag = b.urut ? "ol" : "ul";
            return (
              <Tag key={i}>
                {b.butir.map((isi, j) => (
                  <li key={j}>
                    <RenderInline isi={isi} />
                  </li>
                ))}
              </Tag>
            );
          }
          case "tabel":
            nomorTabel++;
            return (
              <TabelGulir key={i} label={`${labelTabel} ${nomorTabel}`}>
                <table>
                  <thead>
                    <tr>
                      {b.kepala.map((isi, j) => (
                        <th key={j} scope="col">
                          <RenderInline isi={isi} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.baris.map((sel, j) => (
                      <tr key={j}>
                        {sel.map((isi, k) => (
                          <td key={k}>
                            <RenderInline isi={isi} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TabelGulir>
            );
        }
      })}
    </div>
  );
}
