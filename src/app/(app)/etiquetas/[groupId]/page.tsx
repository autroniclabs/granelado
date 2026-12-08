import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { renderLabelSvg } from "@/lib/label";
import ImprimirBotao from "../ImprimirBotao";
import "../print.css";

export const metadata = { title: "Etiquetas — Granelado" };

type Props = {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ copies?: string; formato?: string; corte?: string; reimpressao?: string }>;
};

export default function EtiquetasPage(props: Props) {
  return (
    <Suspense fallback={<main style={{ margin: "2rem auto", maxWidth: 720, padding: "0 1rem" }}><p>Carregando…</p></main>}>
      <Etiquetas {...props} />
    </Suspense>
  );
}

async function Etiquetas({ params, searchParams }: Props) {
  const { groupId } = await params;
  const q = await searchParams;
  const copias = Math.min(Math.max(parseInt(q.copies ?? "1", 10) || 1, 1), 60);
  const termica = q.formato === "termica";
  const corte = q.corte === "1";
  const reimpressao = q.reimpressao === "1";

  const supabase = await createServerClient();
  // O banco (RLS) só entrega grupos da loja de quem está logado.
  const { data: grupo } = await supabase
    .from("groups")
    .select("code, status, products(name)")
    .eq("id", groupId)
    .maybeSingle();

  if (!grupo || grupo.status !== "active") {
    return (
      <main style={{ margin: "2rem auto", maxWidth: 720, padding: "0 1rem" }}>
        <h1>Etiquetas</h1>
        <p>Etiqueta não encontrada.</p>
      </main>
    );
  }

  const produto = grupo.products as unknown as { name: string } | null;
  const nomeDoProduto = produto?.name ?? "";
  const svg = await renderLabelSvg(grupo.code);
  const classes = ["etiquetas", termica ? "termica" : "", corte ? "com-corte" : ""].join(" ").trim();

  return (
    <main style={{ margin: "1rem auto", maxWidth: 720, padding: "0 1rem" }}>
      <div className="nao-imprimir">
        <h1>Etiquetas do grupo {grupo.code}</h1>
        <form method="get">
          {reimpressao && <input type="hidden" name="reimpressao" value="1" />}
          <label>
            Cópias
            <input name="copies" type="number" min={1} max={60} defaultValue={copias} />
          </label>
          <label>
            Papel
            <select name="formato" defaultValue={termica ? "termica" : "comum"}>
              <option value="comum">Folha comum</option>
              <option value="termica">Impressora térmica</option>
            </select>
          </label>
          <label>
            <input type="checkbox" name="corte" value="1" defaultChecked={corte} /> Traço de corte
          </label>
          <button type="submit">Atualizar</button>
        </form>
        <ImprimirBotao groupId={groupId} reimpressao={reimpressao} />
      </div>
      {termica ? (
        // Térmica: cada etiqueta é uma página, então o nome vai acima de cada uma.
        <div className={classes}>
          {Array.from({ length: copias }, (_, i) => (
            <div key={i} className="folha">
              <p className="nome-produto">{nomeDoProduto}</p>
              {/* SVG gerado por nós a partir de um número: não há texto de usuário nele. */}
              <div className="etiqueta" dangerouslySetInnerHTML={{ __html: svg }} />
            </div>
          ))}
        </div>
      ) : (
        // Folha comum: o nome fica no topo e se repete no topo de cada página impressa (thead).
        <table className="folha-comum">
          <thead>
            <tr>
              <th className="nome-produto">{nomeDoProduto}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div className={classes}>
                  {Array.from({ length: copias }, (_, i) => (
                    <div key={i} className="etiqueta" dangerouslySetInnerHTML={{ __html: svg }} />
                  ))}
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      )}
    </main>
  );
}
