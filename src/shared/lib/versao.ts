/** A versão instalada, a mesma do `package.json` (o Vite a injeta ao montar o app). */
export const VERSAO_APP: string = __VERSAO_APP__

/** Compara "0.9.0" com "0.10.0" parte por parte: negativo se `a` é mais antiga, positivo se é mais nova, 0 se iguais. */
export function compararVersoes(a: string, b: string): number {
  const partes = (v: string) => v.split('.').map((p) => parseInt(p, 10) || 0)
  const [pa, pb] = [partes(a), partes(b)]
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diferenca = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diferenca !== 0) return diferenca
  }
  return 0
}
