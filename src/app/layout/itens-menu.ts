import type { ComponentType } from 'react'
import { FORMA_PAGINA, type FormaDaPagina } from '@/shared/lib/formas'
import { ChartColumn, Folder, List, PiggyBank, Sun, Table2 } from '@/shared/ui/icones'

export type RotaMenu = '/' | '/planilha' | '/lancamentos' | '/organizacao' | '/economias' | '/dashboard'

export interface ItemMenu {
  to: RotaMenu
  rotulo: string
  /** Nome na barra de baixo do celular, quando o inteiro não cabe em seis colunas. */
  curto?: string
  /** Tecla do atalho: H para Hoje e 1 a 5 para as outras, que já tinham esses números antes de a Hoje existir. */
  tecla: string
  forma: FormaDaPagina
  icone: ComponentType<{ className?: string }>
}

/**
 * Telas do menu. A forma é a mesma do título de cada página (barra de baixo do celular); o menu lateral usa o
 * ícone, que se entende sem o nome quando está recolhido.
 */
export const ITENS_MENU: ItemMenu[] = [
  { to: '/', rotulo: 'Hoje', tecla: 'H', forma: FORMA_PAGINA.hoje, icone: Sun },
  { to: '/planilha', rotulo: 'Planilha', tecla: '1', forma: FORMA_PAGINA.planilha, icone: Table2 },
  { to: '/lancamentos', rotulo: 'Lançamentos', curto: 'Lançam.', tecla: '2', forma: FORMA_PAGINA.lancamentos, icone: List },
  { to: '/organizacao', rotulo: 'Organização', curto: 'Organiz.', tecla: '3', forma: FORMA_PAGINA.organizacao, icone: Folder },
  { to: '/economias', rotulo: 'Economias', curto: 'Econom.', tecla: '4', forma: FORMA_PAGINA.economias, icone: PiggyBank },
  { to: '/dashboard', rotulo: 'Dashboard', curto: 'Dashb.', tecla: '5', forma: FORMA_PAGINA.dashboard, icone: ChartColumn },
]
