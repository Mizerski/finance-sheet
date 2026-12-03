import { useState } from 'react'
import { ConfirmarExclusao } from '@/shared/components/ConfirmarExclusao'
import { formatarData, paraDataISO, somarDias, type DataISO } from '@/shared/lib/datas'
import { BOTAO, CAMADA, RODAPE_DIALOG } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { useFinancas } from '@/store/context/financas-context'
import type { Lancamento } from '../model/lancamento'
import { comValorNoDia, semMudancaDeDia } from '../utils/excecoes'
import { proximasVezes } from '../utils/parcelas'
import { encerrar, recorrenteEmAndamento } from '../utils/vigencia'

interface ExcluirLancamentoProps {
  aberto: boolean
  onOpenChange: (aberto: boolean) => void
  /** Continua preenchido ao fechar, para o texto não mudar durante a animação de saída. */
  lancamento?: Lancamento
  /** Data original da vez clicada (dia da planilha); sem ela, a próxima vez a partir de hoje. */
  data?: DataISO
}

/**
 * Confirmação de exclusão de um lançamento (Lançamentos e Planilha). No recorrente, a pessoa escolhe: pular só uma
 * vez, encerrar de hoje em diante (mantém os meses que passaram) ou apagar todas.
 */
export function ExcluirLancamento({ aberto, onOpenChange, lancamento, data }: ExcluirLancamentoProps) {
  const { dispatch } = useFinancas()
  const [hoje] = useState(() => paraDataISO(new Date()))
  const recorrente = lancamento && lancamento.recorrencia.tipo !== 'unica' ? lancamento : undefined
  const vez = recorrente && (data ?? proximasVezes(recorrente, hoje, 1)[0])
  const encerravel = recorrente && recorrenteEmAndamento(recorrente, hoje)
  const excluirTudo = () => lancamento && dispatch({ tipo: 'lancamento/excluir', id: lancamento.id })

  if (!recorrente || (!vez && !encerravel)) {
    return (
      <ConfirmarExclusao
        aberto={aberto}
        onOpenChange={onOpenChange}
        titulo="Excluir lançamento?"
        descricao={
          <>
            <span className="font-medium text-foreground">{lancamento?.descricao}</span> sai da planilha e da projeção.
            Não dá para desfazer.
          </>
        }
        onConfirmar={excluirTudo}
      />
    )
  }

  const escolher = (acao: () => void) => () => {
    acao()
    onOpenChange(false)
  }

  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent className={cn(CAMADA, 'sm:max-w-md')}>
        <DialogHeader>
          <DialogTitle className="font-medium">Excluir lançamento?</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{recorrente.descricao}</span> se repete. O que você quer apagar?
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          {vez && (
            <OpcaoExcluir
              titulo={`Só a de ${formatarData(vez)}`}
              detalhe="Pula esta vez. As outras continuam, e dá para voltar pelo dia da planilha."
              onClick={escolher(() =>
                dispatch({ tipo: 'lancamento/salvar', lancamento: comValorNoDia(semMudancaDeDia(recorrente, vez), vez, 0) }),
              )}
            />
          )}
          {encerravel && (
            <OpcaoExcluir
              titulo="De hoje em diante"
              detalhe={`Para de acontecer a partir de hoje. O histórico até ${formatarData(somarDias(hoje, -1))} continua.`}
              onClick={escolher(() => dispatch({ tipo: 'lancamento/salvar', lancamento: encerrar(recorrente, hoje) }))}
            />
          )}
          <OpcaoExcluir
            titulo="Todas, de vez"
            detalhe={encerravel ? 'Apaga também os meses que passaram. Não dá para desfazer.' : 'Sai da planilha e da projeção. Não dá para desfazer.'}
            perigo
            onClick={escolher(excluirTudo)}
          />
        </div>

        <DialogFooter className={RODAPE_DIALOG}>
          <DialogClose asChild>
            <Button variant="outline" className={BOTAO}>
              Cancelar
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Uma saída em bloco: o que apaga em semibold e a consequência embaixo. A que apaga tudo fica vermelha no hover. */
function OpcaoExcluir({
  titulo,
  detalhe,
  perigo = false,
  onClick,
}: {
  titulo: string
  detalhe: string
  perigo?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex min-h-14 flex-col justify-center gap-0.5 border-2 border-contorno bg-card px-3 py-2.5 text-left shadow-bloco-sm transition-[background-color,box-shadow,translate] duration-100 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:shadow-none motion-safe:active:translate-x-[2px] motion-safe:active:translate-y-[2px]',
        perigo ? 'hover:bg-vermelho hover:text-sobre-bloco' : 'hover:bg-amarelo hover:text-tinta',
      )}
    >
      <span className={cn('text-sm font-semibold', perigo && 'text-destructive group-hover:text-sobre-bloco')}>{titulo}</span>
      <span
        className={cn(
          'text-xs text-muted-foreground',
          perigo ? 'group-hover:text-sobre-bloco' : 'group-hover:text-tinta',
        )}
      >
        {detalhe}
      </span>
    </button>
  )
}
