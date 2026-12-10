// Dias da semana como o banco guarda: 0 = domingo ... 6 = sábado.

export const DIAS_DA_SEMANA = [
  { valor: 0, curto: "Dom" },
  { valor: 1, curto: "Seg" },
  { valor: 2, curto: "Ter" },
  { valor: 3, curto: "Qua" },
  { valor: 4, curto: "Qui" },
  { valor: 5, curto: "Sex" },
  { valor: 6, curto: "Sáb" },
] as const;

/** "Seg a Sex, 07:00–18:00" ou "Sem restrição". O banco devolve horas como "07:00:00". */
export function descreverHorario(dias: number[] | null, inicio: string | null, fim: string | null): string {
  if (!dias || dias.length === 0 || !inicio || !fim) return "Sem restrição";
  const ordenados = [...dias].sort((a, b) => a - b);
  const seguidos = ordenados.every((d, i) => i === 0 || d === ordenados[i - 1] + 1);
  const nome = (d: number) => DIAS_DA_SEMANA[d].curto;
  const textoDias =
    seguidos && ordenados.length > 2
      ? `${nome(ordenados[0])} a ${nome(ordenados[ordenados.length - 1])}`
      : ordenados.map(nome).join(", ");
  return `${textoDias}, ${inicio.slice(0, 5)}–${fim.slice(0, 5)}`;
}
