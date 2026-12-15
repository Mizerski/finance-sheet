import type { ComponentType } from 'react'
import { FORMA_PAGINA, type FormaDaPagina } from '@/shared/lib/formas'
import { ChartColumn, Folder, List, PiggyBank, Table2 } from '@/shared/ui/icones'

export type RotaMenu = '/' | '/lancamentos' | '/organizacao' | '/economias' | '/dashboard'

/**
 * Telas do menu, na ordem dos atalhos 1 a 5. A forma é a mesma do título de cada página (barra de baixo do celular);
 * o menu lateral usa o ícone, que se entende sem o nome quando está recolhido.
 */
export const ITENS_MENU: { to: RotaMenu; rotulo: string; forma: FormaDaPagina; icone: ComponentType<{ className?: string }> }[] = [
  { to: '/', rotulo: 'Planilha', forma: FORMA_PAGINA.planilha, icone: Table2 },
  { to: '/lancamentos', rotulo: 'Lançamentos', forma: FORMA_PAGINA.lancamentos, icone: List },
  { to: '/organizacao', rotulo: 'Organização', forma: FORMA_PAGINA.organizacao, icone: Folder },
  { to: '/economias', rotulo: 'Economias', forma: FORMA_PAGINA.economias, icone: PiggyBank },
  { to: '/dashboard', rotulo: 'Dashboard', forma: FORMA_PAGINA.dashboard, icone: ChartColumn },
]
