export type ProdutoBusca = { id: string; name: string; sale_unit: string };

/** Máximo de opções mostradas de uma vez na busca. */
export const LIMITE_BUSCA = 8;

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Filtra por parte do nome, sem acento nem maiúscula; quem começa com o texto vem primeiro. */
export function filtrarProdutos(
  produtos: ProdutoBusca[],
  texto: string,
): { itens: ProdutoBusca[]; total: number } {
  const busca = normalizar(texto);
  if (!busca) return { itens: [], total: 0 };

  const achados = produtos
    .map((produto) => ({ produto, nome: normalizar(produto.name) }))
    .filter((x) => x.nome.includes(busca))
    .sort((a, b) => {
      const ia = a.nome.startsWith(busca) ? 0 : 1;
      const ib = b.nome.startsWith(busca) ? 0 : 1;
      return ia - ib || a.nome.localeCompare(b.nome, "pt-BR");
    })
    .map((x) => x.produto);

  return { itens: achados.slice(0, LIMITE_BUSCA), total: achados.length };
}
