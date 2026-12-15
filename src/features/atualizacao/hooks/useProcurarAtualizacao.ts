import { useRef, useState } from 'react'
import { traduzirErro } from '@/shared/lib/erros'
import { instalarAtualizacao, procurarAtualizacao, type Atualizacao } from '../api/atualizador'

export type EstadoDaProcura =
  | { etapa: 'parado' }
  | { etapa: 'procurando' }
  | { etapa: 'em-dia' }
  | { etapa: 'disponivel'; versao: string }
  | { etapa: 'baixando'; versao: string; progresso: number | null }
  | { etapa: 'erro'; mensagem: string }

/** Procurar versão nova a pedido da pessoa (botão do Sobre) e instalar a que achar. */
export function useProcurarAtualizacao() {
  const [estado, setEstado] = useState<EstadoDaProcura>({ etapa: 'parado' })
  const atualizacao = useRef<Atualizacao | null>(null)

  async function procurar() {
    setEstado({ etapa: 'procurando' })
    try {
      const encontrada = await procurarAtualizacao()
      atualizacao.current = encontrada
      setEstado(encontrada ? { etapa: 'disponivel', versao: encontrada.version } : { etapa: 'em-dia' })
    } catch (erro) {
      setEstado({ etapa: 'erro', mensagem: traduzirErro(erro) })
    }
  }

  async function instalar() {
    const encontrada = atualizacao.current
    if (!encontrada) return
    const versao = encontrada.version
    setEstado({ etapa: 'baixando', versao, progresso: null })
    try {
      await instalarAtualizacao(encontrada, (progresso) => setEstado({ etapa: 'baixando', versao, progresso }))
    } catch (erro) {
      setEstado({ etapa: 'erro', mensagem: traduzirErro(erro) })
    }
  }

  return { estado, procurar, instalar }
}
