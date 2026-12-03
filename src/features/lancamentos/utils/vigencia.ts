import { somarDias, type DataISO } from '@/shared/lib/datas'
import { mesmaRecorrencia, valorNoDia, type Lancamento } from '../model/lancamento'

/** Recorrente que já aconteceu antes de `hoje` e ainda não terminou. */
export function recorrenteEmAndamento(l: Lancamento, hoje: DataISO): boolean {
  return l.recorrencia.tipo !== 'unica' && (!l.inicio || l.inicio < hoje) && (!l.fim || l.fim >= hoje)
}

/** A edição muda o valor, as datas, as contas ou a classificação das ocorrências (não só o nome ou a pasta). */
export function mudaOcorrencias(original: Lancamento, editado: Lancamento): boolean {
  return (
    original.tipo !== editado.tipo ||
    original.caixaId !== editado.caixaId ||
    (original.caixaDestinoId ?? '') !== (editado.caixaDestinoId ?? '') ||
    original.valorCentavos !== editado.valorCentavos ||
    original.categoriaId !== editado.categoriaId ||
    (original.tagId ?? '') !== (editado.tagId ?? '') ||
    original.natureza !== editado.natureza ||
    !mesmaRecorrencia(original.recorrencia, editado.recorrencia)
  )
}

/** Erro de uma data de vigência que cai depois do fim do lançamento original. */
export function validarVigencia(original: Lancamento, aPartirDe: DataISO): string | undefined {
  if (original.fim && aPartirDe > original.fim) return 'Escolha uma data até o fim deste lançamento.'
}

/**
 * Edição só a partir de `aPartirDe`: o original termina na véspera e a versão editada (`novoId`) começa nesse dia.
 * Se a data não passa do início do original, vale a edição inteira. A vez de depois que foi levada para antes de
 * `aPartirDe` (paga adiantada) já aconteceu: fica na versão nova, que esconde o dia original, mas com o valor antigo.
 */
export function dividirEm(original: Lancamento, editado: Lancamento, aPartirDe: DataISO, novoId: string): Lancamento[] {
  if (original.inicio && aPartirDe <= original.inicio) return [editado]
  const antes = (data: DataISO) => data < aPartirDe
  const depois = (data: DataISO) => data >= aPartirDe
  const antigo = comMovidas(comExcecoes({ ...original, fim: somarDias(aPartirDe, -1) }, antes), antes)
  if (editado.recorrencia.tipo === 'unica') return [antigo, { ...editado, id: novoId }]
  const novo = comMovidas(comExcecoes({ ...editado, id: novoId, inicio: aPartirDe }, depois), depois)
  const adiantadas = Object.entries(novo.movidas ?? {}).filter(([, para]) => para < aPartirDe)
  if (adiantadas.length === 0) return [antigo, novo]
  const excecoes = { ...novo.excecoes }
  for (const [de] of adiantadas) {
    const valor = valorNoDia(original, de)
    if (valor === novo.valorCentavos) delete excecoes[de]
    else excecoes[de] = valor
  }
  return [antigo, comExcecoes({ ...novo, excecoes }, () => true)]
}

/** Só as mudanças de dia cuja data original passa no filtro; sem nenhuma, sem o campo. */
export function comMovidas(l: Lancamento, manter: (data: DataISO) => boolean): Lancamento {
  const movidas = Object.fromEntries(Object.entries(l.movidas ?? {}).filter(([data]) => manter(data)))
  const copia = { ...l }
  delete copia.movidas
  return Object.keys(movidas).length ? { ...copia, movidas } : copia
}

/** Só as exceções (dias com outro valor) cujas datas passam no filtro; sem nenhuma, sem o campo. */
export function comExcecoes(l: Lancamento, manter: (data: DataISO) => boolean): Lancamento {
  const excecoes = Object.fromEntries(Object.entries(l.excecoes ?? {}).filter(([data]) => manter(data)))
  const copia = { ...l }
  delete copia.excecoes
  return Object.keys(excecoes).length ? { ...copia, excecoes } : copia
}

/** Para de acontecer a partir de `hoje`, mantendo as ocorrências que já passaram. */
export function encerrar(l: Lancamento, hoje: DataISO): Lancamento {
  return { ...l, fim: somarDias(hoje, -1) }
}
