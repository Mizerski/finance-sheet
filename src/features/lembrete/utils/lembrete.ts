import { format } from 'date-fns'
import { paraDataISO, type DataISO } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'

/** Preferências do lembrete diário (só no desktop, fora dos dados financeiros e dos backups). */
export interface PreferenciasLembrete {
  ativo: boolean
  /** Fechar a janela só a esconde na bandeja, e o lembrete continua funcionando. */
  bandeja: boolean
  /** "HH:mm": a partir de quando o lembrete pode aparecer. */
  horario: string
  /** Dia do último lembrete mostrado: no máximo um por dia. */
  ultimoAviso?: DataISO
  /** Dia em que o usuário salvou um lançamento pela última vez: aí o lembrete do dia não é necessário. */
  ultimoRegistro?: DataISO
  /** Também avisa das contas da lista "A pagar" atrasadas ou que vencem hoje (mesmo com lançamento salvo no dia). */
  contas: boolean
  /** Dia do último aviso de contas: no máximo um por dia. */
  ultimoAvisoContas?: DataISO
}

export const PREFERENCIAS_PADRAO: PreferenciasLembrete = { ativo: true, bandeja: true, horario: '20:00', contas: true }

/**
 * Se o lembrete deve aparecer agora: ligado, depois do horário, ainda não mostrado hoje,
 * sem lançamento salvo hoje e com o app fora de foco (se o usuário está olhando o app, o aviso não ajuda).
 */
export function deveAvisar(prefs: PreferenciasLembrete, agora: Date, appEmFoco: boolean): boolean {
  const hoje = paraDataISO(agora)
  return (
    prefs.ativo &&
    format(agora, 'HH:mm') >= prefs.horario &&
    prefs.ultimoAviso !== hoje &&
    prefs.ultimoRegistro !== hoje &&
    !appEmFoco
  )
}

/** Se o aviso das contas deve aparecer agora: as mesmas regras do lembrete, mas vale com lançamento salvo hoje. */
export function deveAvisarContas(prefs: PreferenciasLembrete, agora: Date, appEmFoco: boolean, pendentes: number): boolean {
  return (
    prefs.ativo &&
    prefs.contas &&
    pendentes > 0 &&
    format(agora, 'HH:mm') >= prefs.horario &&
    prefs.ultimoAvisoContas !== paraDataISO(agora) &&
    !appEmFoco
  )
}

/** As contas citadas no aviso: as atrasadas e as de hoje, ainda sem o check. */
export interface ContasDoLembrete {
  nomes: string[]
  atrasadas: number
  totalCentavos: number
}

/** "Aluguel", "Aluguel e Luz", "Aluguel, Luz e mais 2". */
function citarContas(nomes: string[]): string {
  if (nomes.length <= 2) return nomes.join(' e ')
  if (nomes.length === 3) return `${nomes[0]}, ${nomes[1]} e ${nomes[2]}`
  return `${nomes[0]}, ${nomes[1]} e mais ${nomes.length - 2}`
}

/** O aviso das contas, com o pedido de registrar os gastos no fim se o lembrete do dia também vale. */
export function textoDasContas(contas: ContasDoLembrete, registrar: boolean): { titulo: string; corpo: string } {
  const quantas = contas.nomes.length
  const todasAtrasadas = contas.atrasadas === quantas
  const vencem = todasAtrasadas
    ? quantas > 1 ? 'já venceram' : 'já venceu'
    : quantas > 1 ? 'vencem hoje ou já venceram' : 'vence hoje'
  return {
    titulo: quantas > 1 ? `${quantas} contas para pagar` : 'Conta para pagar',
    corpo: `${citarContas(contas.nomes)} ${vencem} (${formatarBRL(contas.totalCentavos)}). Já pagou? Marque na lista A pagar.${
      registrar ? ' E registre os gastos de hoje.' : ''
    }`,
  }
}

/** A meta citada no lembrete: lembrar do objetivo ajuda mais do que só pedir o registro. */
export interface MetaDoLembrete {
  nome: string
  faltaCentavos: number
}

export function textoDoLembrete(meta: MetaDoLembrete | null): { titulo: string; corpo: string } {
  return {
    titulo: 'Registre os gastos de hoje',
    corpo: meta
      ? `Faltam ${formatarBRL(meta.faltaCentavos)} para ${meta.nome}. Leva menos de um minuto.`
      : 'Leva menos de um minuto e deixa a projeção em dia.',
  }
}
