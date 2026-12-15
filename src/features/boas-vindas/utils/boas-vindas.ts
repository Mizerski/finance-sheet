import type { DadosFinancas } from '@/store/model/dados'

/** Preferência do aparelho, como o tema: quem já viu (ou dispensou) as boas-vindas não vê de novo. */
const CHAVE = 'boas-vindas'

export function boasVindasVistas(): boolean {
  try {
    return localStorage.getItem(CHAVE) === 'vistas'
  } catch {
    return true
  }
}

export function marcarBoasVindasVistas() {
  try {
    localStorage.setItem(CHAVE, 'vistas')
  } catch {}
}

/** Nada cadastrado ainda: só a conta criada sozinha, sem saldo informado. */
export function semNadaCadastrado(dados: DadosFinancas): boolean {
  return (
    dados.lancamentos.length === 0 &&
    dados.categorias.length === 0 &&
    dados.metas.length === 0 &&
    dados.caixas.length <= 1 &&
    dados.caixas.every((c) => !c.saldoDefinido)
  )
}
