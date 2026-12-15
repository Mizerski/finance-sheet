import { useState } from 'react'
import { DialogBackup } from '@/features/backup/components/DialogBackup'
import { EscolhaGrande } from '@/shared/components/EscolhaGrande'
import { Forma } from '@/shared/components/Forma'
import { CAMADA, TITULO_DIALOG } from '@/shared/lib/estilos'
import type { CorForma, TipoForma } from '@/shared/lib/formas'
import { EH_DESKTOP } from '@/shared/lib/plataforma'
import { cn } from '@/shared/lib/utils'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { useFinancas } from '@/store/context/financas-context'
import { useModoExemplo } from '../context/exemplo-context'
import { boasVindasVistas, marcarBoasVindasVistas, semNadaCadastrado } from '../utils/boas-vindas'
import { PassosIniciais } from './PassosIniciais'

type Caminho = 'meus' | 'exemplo'

const O_QUE_FAZ: { forma: TipoForma; cor: CorForma; titulo: string; texto: string }[] = [
  { forma: 'quadrado', cor: 'vermelho', titulo: 'O saldo de cada dia', texto: 'já com o que ainda vai entrar e sair.' },
  { forma: 'triangulo', cor: 'azul', titulo: 'Aviso antes de apertar', texto: 'você vê o dia mais difícil antes de ele chegar.' },
  { forma: 'semicirculo', cor: 'amarelo', titulo: 'Metas que cabem no bolso', texto: 'quanto dá para guardar sem faltar depois.' },
]

const ID_PERGUNTA = 'boas-vindas-como-comecar'
const LINK =
  'self-start px-1 text-xs text-muted-foreground underline underline-offset-4 transition-colors duration-100 outline-none hover:bg-amarelo hover:text-tinta focus-visible:outline-2 focus-visible:outline-ring'

/**
 * A primeira abertura: o que o app faz e como começar (com os próprios dados, em quatro perguntas, ou vendo o app
 * preenchido com dados de exemplo). Só aparece sem nada cadastrado e até a pessoa concluir ou dispensar, neste
 * aparelho; nos dados de exemplo, nunca. Clicar fora não fecha, para não perder o que já foi respondido.
 */
export function BoasVindas() {
  const { estado } = useFinancas()
  const exemplo = useModoExemplo()
  const [aberto, setAberto] = useState(() => !exemplo.ativo && !boasVindasVistas() && semNadaCadastrado(estado))
  const [respondendo, setRespondendo] = useState(false)
  const [backup, setBackup] = useState(false)

  function fechar() {
    marcarBoasVindasVistas()
    setAberto(false)
  }

  function escolher(caminho: Caminho) {
    if (caminho === 'meus') return setRespondendo(true)
    setAberto(false)
    exemplo.entrar()
  }

  const opcoes = [
    { valor: 'meus' as const, rotulo: 'Começar com os meus dados', descricao: 'Quatro perguntas rápidas, uns 2 minutos.' },
    ...(exemplo.disponivel
      ? [{ valor: 'exemplo' as const, rotulo: 'Ver com dados de exemplo', descricao: 'O app já preenchido, para conhecer antes. Nada fica salvo.' }]
      : []),
  ]

  return (
    <>
      <Dialog open={aberto} onOpenChange={(a) => !a && fechar()}>
        <DialogContent
          className={cn(CAMADA, 'max-h-[calc(100svh-2rem)] gap-4 overflow-y-auto sm:max-w-lg')}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className={TITULO_DIALOG}>Boas-vindas</DialogTitle>
            <DialogDescription>
              {respondendo ? 'Nada é salvo antes de você conferir.' : 'Veja quanto dinheiro você vai ter em cada dia, de hoje até o fim do ano.'}
            </DialogDescription>
          </DialogHeader>

          {respondendo ? (
            <PassosIniciais onVoltarAoInicio={() => setRespondendo(false)} onConcluir={fechar} />
          ) : (
            <>
              <ul className="flex flex-col border-2 border-contorno">
                {O_QUE_FAZ.map((item) => (
                  <li key={item.titulo} className="flex items-center gap-3 border-b border-border px-3 py-2.5 text-sm last:border-b-0">
                    <Forma forma={item.forma} cor={item.cor} className="size-4" />
                    <span>
                      <strong className="font-semibold">{item.titulo}:</strong>{' '}
                      <span className="text-muted-foreground">{item.texto}</span>
                    </span>
                  </li>
                ))}
              </ul>

              <h3 id={ID_PERGUNTA} className="font-heading text-xl leading-tight font-bold">
                Como você quer começar?
              </h3>
              <EscolhaGrande rotuloId={ID_PERGUNTA} valor="" opcoes={opcoes} onChange={escolher} />

              <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-contorno pt-3">
                {EH_DESKTOP && (
                  <button
                    type="button"
                    className={LINK}
                    onClick={() => {
                      setAberto(false)
                      setBackup(true)
                    }}
                  >
                    Já usava o app? Trazer um backup
                  </button>
                )}
                <button type="button" className={LINK} onClick={fechar}>
                  Agora não
                </button>
              </div>
              {EH_DESKTOP && <p className="text-xs text-muted-foreground">Seus dados ficam só neste computador.</p>}
            </>
          )}
        </DialogContent>
      </Dialog>

      {EH_DESKTOP && <DialogBackup aberto={backup} onOpenChange={setBackup} />}
    </>
  )
}
