import type { DataISO } from '@/shared/lib/datas'

const DOIS = (n: number) => String(n).padStart(2, '0')

function dataValida(ano: number, mes: number, dia: number): DataISO | null {
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31 || ano < 1990 || ano > 2100) return null
  const data = new Date(ano, mes - 1, dia)
  return data.getMonth() === mes - 1 ? `${ano}-${DOIS(mes)}-${DOIS(dia)}` : null
}

/**
 * Lê uma data de extrato: "05/12/2026", "05/12/26", "05-12-2026", "2026-12-05" ou "20261205", com hora depois ou não.
 * Com barra, o dia vem primeiro (padrão brasileiro).
 */
export function lerData(texto: string): DataISO | null {
  const t = texto.trim()
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t)
  if (iso) return dataValida(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?!\d)/.exec(t)
  if (br) return dataValida(br[3].length === 2 ? 2000 + Number(br[3]) : Number(br[3]), Number(br[2]), Number(br[1]))
  const junto = /^(\d{4})(\d{2})(\d{2})/.exec(t)
  if (junto) return dataValida(Number(junto[1]), Number(junto[2]), Number(junto[3]))
  return null
}

/**
 * Lê dinheiro de extrato em centavos, com sinal: "R$ 1.234,56", "-1234.56", "(89,90)", "89,90 D".
 * O separador decimal é o último ponto ou vírgula seguido de um ou dois algarismos; o resto é separador de milhar.
 */
export function lerDinheiro(texto: string): number | null {
  const t = texto.trim().replace(/\s|R\$|"/gi, '').replace(/−/g, '-')
  if (!/\d/.test(t) || /[a-z]/i.test(t.replace(/[dc]$/i, ''))) return null
  const negativo = /^[-(]|-$|d$/i.test(t)
  const numero = t.replace(/[^\d.,]/g, '')
  const decimal = /[.,](\d{1,2})$/.exec(numero)
  const inteiro = (decimal ? numero.slice(0, decimal.index) : numero).replace(/[.,]/g, '')
  const centavos = Number(inteiro || '0') * 100 + (decimal ? Number(decimal[1].padEnd(2, '0')) : 0)
  if (!Number.isFinite(centavos)) return null
  return negativo ? -centavos : centavos
}

/** Descrição do banco sem espaços repetidos e num tamanho que cabe na lista. */
export function limparDescricao(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim().slice(0, 80)
}
