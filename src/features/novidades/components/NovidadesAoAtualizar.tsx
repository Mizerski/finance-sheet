import { useEffect, useState } from 'react'
import { useModoExemplo } from '@/features/boas-vindas/context/exemplo-context'
import { semNadaCadastrado } from '@/features/boas-vindas/utils/boas-vindas'
import { VERSAO_APP } from '@/shared/lib/versao'
import { useFinancas } from '@/store/context/financas-context'
import { NOVIDADES } from '../constants/novidades'
import { marcarVersaoVista, novidadesParaMostrar, versaoVista } from '../utils/novidades'
import { DialogNovidades } from './DialogNovidades'

/**
 * Na primeira abertura depois de atualizar, mostra o que mudou desde a última versão vista neste aparelho.
 * Quem ainda não cadastrou nada não vê (para essa pessoa tudo é novo, e as boas-vindas já ocupam a tela);
 * nos dados de exemplo, também não. Fechar marca a versão como vista.
 */
export function NovidadesAoAtualizar() {
  const { estado } = useFinancas()
  const exemplo = useModoExemplo()
  const [versoes] = useState(() =>
    exemplo.ativo || semNadaCadastrado(estado) ? [] : novidadesParaMostrar(NOVIDADES, versaoVista(), VERSAO_APP),
  )
  const [aberto, setAberto] = useState(versoes.length > 0)

  useEffect(() => {
    if (versoes.length === 0 && !exemplo.ativo) marcarVersaoVista(VERSAO_APP)
  }, [versoes, exemplo.ativo])

  function mudar(novo: boolean) {
    if (!novo) marcarVersaoVista(VERSAO_APP)
    setAberto(novo)
  }

  if (versoes.length === 0) return null
  return (
    <DialogNovidades
      aberto={aberto}
      onOpenChange={mudar}
      versoes={versoes}
      descricao={`O app foi atualizado para a versão ${VERSAO_APP}. Veja o que mudou.`}
    />
  )
}
