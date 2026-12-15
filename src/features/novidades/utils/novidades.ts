import { compararVersoes } from '@/shared/lib/versao'
import type { NovidadesDaVersao } from '../constants/novidades'

const CHAVE = 'versao-vista'

/** A versão cujas novidades a pessoa já viu neste aparelho; null se nunca viu nenhuma. */
export function versaoVista(): string | null {
  try {
    return localStorage.getItem(CHAVE)
  } catch {
    return null
  }
}

export function marcarVersaoVista(versao: string): void {
  try {
    localStorage.setItem(CHAVE, versao)
  } catch {
    return
  }
}

/** As versões que já existem para quem está na versão `atual` (a próxima pode estar escrita antes de sair). */
export function novidadesAte(novidades: readonly NovidadesDaVersao[], atual: string): NovidadesDaVersao[] {
  return novidades.filter((n) => compararVersoes(n.versao, atual) <= 0)
}

/**
 * O que mostrar ao abrir o app depois de atualizar: as versões depois da última vista, até a instalada.
 * Quem nunca viu nenhuma (atualizou de uma versão sem esta janela) vê só a mais recente.
 */
export function novidadesParaMostrar(
  novidades: readonly NovidadesDaVersao[],
  vista: string | null,
  atual: string,
): NovidadesDaVersao[] {
  const existentes = novidadesAte(novidades, atual)
  if (vista === null) return existentes.slice(0, 1)
  return existentes.filter((n) => compararVersoes(n.versao, vista) > 0)
}
