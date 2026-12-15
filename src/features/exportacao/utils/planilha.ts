import { colunasDoDia } from '@/features/planilha/utils/colunas'
import type { DiaProjetado } from '@/features/projecao/utils/projecao'
import { formatarData, nomeDoDiaDaSemana } from '@/shared/lib/datas'
import { dinheiro, montarCsv, type Celula } from './csv'

/**
 * A planilha de um período, um dia por linha, com as mesmas colunas da tela (Economia só se houver metas).
 * Dias de antes do começo da conta ficam de fora: não têm saldo.
 */
export function csvDaPlanilha(dias: readonly DiaProjetado[], comEconomia: boolean): string {
  const cabecalho: Celula[] = ['Data', 'Dia', 'Entradas', 'Saídas fixas', 'Diário', ...(comEconomia ? ['Economia'] : []), 'Saldo']
  const linhas = dias
    .filter((d) => d.noCalculo)
    .map((d): Celula[] => {
      const colunas = colunasDoDia(d)
      return [
        formatarData(d.data),
        nomeDoDiaDaSemana(d.diaDaSemana),
        dinheiro(colunas.entradasCentavos),
        dinheiro(colunas.saidasFixasCentavos),
        dinheiro(colunas.saidasVariaveisCentavos),
        ...(comEconomia ? [dinheiro(d.economiaCentavos)] : []),
        dinheiro(d.saldoCentavos, true),
      ]
    })
  return montarCsv([cabecalho, ...linhas])
}
