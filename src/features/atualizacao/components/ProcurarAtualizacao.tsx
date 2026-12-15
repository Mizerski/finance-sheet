import { BOTAO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Check, Download, RefreshCw } from '@/shared/ui/icones'
import { useProcurarAtualizacao } from '../hooks/useProcurarAtualizacao'

/** Botão "Procurar atualização" do Sobre, com a resposta ao lado: em dia, versão nova (com "Atualizar") ou a falha. */
export function ProcurarAtualizacao() {
  const { estado, procurar, instalar } = useProcurarAtualizacao()
  const ocupado = estado.etapa === 'procurando' || estado.etapa === 'baixando'
  const temNova = estado.etapa === 'disponivel'

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Button
        type="button"
        variant={temNova ? 'default' : 'outline'}
        className={cn(BOTAO, 'h-8')}
        disabled={ocupado}
        onClick={temNova ? instalar : procurar}
      >
        {temNova ? <Download /> : <RefreshCw />}
        {temNova ? 'Atualizar' : 'Procurar atualização'}
      </Button>
      <p role="status" className="min-w-0 flex-1 basis-40 text-sm">
        {estado.etapa === 'procurando' && <span className="text-muted-foreground">Procurando…</span>}
        {estado.etapa === 'em-dia' && (
          <span className="inline-flex items-center gap-1.5">
            <Check className="size-3" />
            Você já tem a versão mais nova.
          </span>
        )}
        {estado.etapa === 'disponivel' && (
          <>
            <strong className="font-semibold">Saiu a versão {estado.versao}.</strong>{' '}
            <span className="text-muted-foreground">O app fecha e abre de novo sozinho.</span>
          </>
        )}
        {estado.etapa === 'baixando' && (
          <span className="text-muted-foreground tabular-nums">
            {estado.progresso === null ? 'Baixando…' : estado.progresso >= 1 ? 'Instalando…' : `Baixando… ${Math.round(estado.progresso * 100)}%`}
          </span>
        )}
        {estado.etapa === 'erro' && <span className="text-negativo">Não deu para conferir. Verifique a internet e tente de novo.</span>}
      </p>
    </div>
  )
}
