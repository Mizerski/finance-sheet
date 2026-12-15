import { useSyncExternalStore } from 'react'
import {
  assinarMenuLateral,
  CABE_ABERTO,
  escolherMenuRecolhido,
  LARGURA_MENU,
  menuRecolhido,
  TEM_MENU,
} from '../lib/menu-lateral'
import { useMediaQuery } from './useMediaQuery'

/** Se o menu lateral aparece, se está recolhido e quanto da largura da janela ele ocupa (`larguraRem`, 0 sem menu). */
export function useMenuLateral() {
  const temMenu = useMediaQuery(TEM_MENU)
  const podeAbrir = useMediaQuery(CABE_ABERTO)
  const preferencia = useSyncExternalStore(assinarMenuLateral, menuRecolhido)
  const recolhido = !podeAbrir || preferencia
  const larguraRem = !temMenu ? 0 : recolhido ? LARGURA_MENU.recolhido : LARGURA_MENU.aberto

  return { temMenu, podeAbrir, recolhido, larguraRem, alternar: () => escolherMenuRecolhido(!preferencia) }
}
