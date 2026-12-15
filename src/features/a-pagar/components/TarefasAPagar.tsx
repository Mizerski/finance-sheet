import { useState, type FormEvent } from 'react'
import { MaisDetalhes } from '@/shared/components/MaisDetalhes'
import { SeletorData } from '@/shared/components/SeletorData'
import { formatarDiaMes, type DataISO } from '@/shared/lib/datas'
import { BOTAO, CAMPO, ROTULO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Plus, Trash2 } from '@/shared/ui/icones'
import { Input } from '@/shared/ui/input'
import { useFinancas } from '@/store/context/financas-context'
import { MAX_TAREFA, tarefaFeita, type ListaDeTarefas, type Tarefa } from '../model/tarefa'

/** "para hoje", "para amanhã", "era para ontem", "atrasada há 3 dias", "para 05/12" ou "sem dia marcado". */
function quandoFazer(data: DataISO | undefined, hoje: DataISO): string {
  if (!data) return 'sem dia marcado'
  const dias = Math.round((Date.parse(data) - Date.parse(hoje)) / 86_400_000)
  if (dias === 0) return 'para hoje'
  if (dias === 1) return 'para amanhã'
  if (dias === -1) return 'era para ontem'
  if (dias < 0) return `atrasada há ${-dias} dias`
  return `para ${formatarDiaMes(data)}`
}

/** Anota uma tarefa solta: o texto e, se quiser, o dia. Enter salva e o campo fica pronto para a próxima. */
export function NovaTarefa({ hoje }: { hoje: DataISO }) {
  const { dispatch } = useFinancas()
  const [texto, setTexto] = useState('')
  const [data, setData] = useState<DataISO | undefined>()

  function anotar(e: FormEvent) {
    e.preventDefault()
    const limpo = texto.trim()
    if (!limpo) return
    dispatch({ tipo: 'tarefa/salvar', tarefa: { id: crypto.randomUUID(), texto: limpo, criadaEm: hoje, ...(data ? { data } : {}) } })
    setTexto('')
    setData(undefined)
  }

  return (
    <form onSubmit={anotar} className="flex flex-col gap-2 border-b-2 border-contorno px-4 py-3">
      <label htmlFor="nova-tarefa" className={cn(ROTULO, 'text-muted-foreground')}>
        Anotar uma tarefa
      </label>
      <div className="flex gap-2">
        <Input
          id="nova-tarefa"
          value={texto}
          maxLength={MAX_TAREFA}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: ligar para o banco"
          autoComplete="off"
          className={cn(CAMPO, 'min-w-0 flex-1')}
        />
        <Button type="submit" className={cn(BOTAO, 'px-3')} disabled={!texto.trim()}>
          <Plus />
          Anotar
        </Button>
      </div>
      {texto.trim() && <SeletorData valor={data} onChange={setData} opcional placeholder="Sem dia marcado" mesInicial={hoje} />}
    </form>
  )
}

function LinhaTarefa({ tarefa, hoje }: { tarefa: Tarefa; hoje: DataISO }) {
  const { dispatch } = useFinancas()
  const id = `tarefa-${tarefa.id}`
  const feita = !!tarefa.feitaEm
  const atrasada = !feita && !!tarefa.data && tarefa.data < hoje
  return (
    <li className="flex items-center border-b border-border last:border-b-0">
      <label
        htmlFor={id}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3 pr-1 pl-4 transition-colors duration-100 hover:bg-foreground/6"
      >
        <Checkbox
          id={id}
          checked={feita}
          onCheckedChange={(v) => dispatch({ tipo: 'tarefa/salvar', tarefa: tarefaFeita(tarefa, v === true, hoje) })}
          className="size-6"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn('text-sm font-semibold [overflow-wrap:anywhere]', feita && 'font-normal text-muted-foreground line-through')}>
            {tarefa.texto}
          </span>
          <span className={cn('text-xs text-muted-foreground', atrasada && 'font-semibold text-negativo')}>
            {feita ? `feita em ${formatarDiaMes(tarefa.feitaEm!)}` : quandoFazer(tarefa.data, hoje)}
          </span>
        </span>
      </label>
      <Button
        variant="ghost"
        size="icon"
        className="mr-1 shrink-0 rounded-full text-muted-foreground hover:text-destructive"
        onClick={() => dispatch({ tipo: 'tarefa/excluir', id: tarefa.id })}
        aria-label={`Apagar a tarefa ${tarefa.texto}`}
      >
        <Trash2 />
      </Button>
    </li>
  )
}

/** As tarefas soltas no painel: as a fazer num grupo como o das contas e as feitas há pouco recolhidas. */
export function GrupoTarefas({ tarefas, hoje }: { tarefas: ListaDeTarefas; hoje: DataISO }) {
  if (!tarefas.aFazer.length && !tarefas.feitas.length) return null
  return (
    <>
      {tarefas.aFazer.length > 0 && (
        <section className="border-2 border-contorno bg-card shadow-bloco-sm">
          <h3 className={cn(ROTULO, 'border-b-2 border-contorno bg-muted px-4 py-2')}>Tarefas · {tarefas.aFazer.length}</h3>
          <ul>
            {tarefas.aFazer.map((t) => (
              <LinhaTarefa key={t.id} tarefa={t} hoje={hoje} />
            ))}
          </ul>
        </section>
      )}
      {tarefas.feitas.length > 0 && (
        <MaisDetalhes rotulo={`Ver as tarefas feitas (${tarefas.feitas.length})`} rotuloAberto="Esconder as tarefas feitas">
          <section className="border-2 border-contorno bg-card shadow-bloco-sm">
            <h3 className={cn(ROTULO, 'border-b-2 border-contorno bg-muted px-4 py-2')}>Feitas</h3>
            <ul>
              {tarefas.feitas.map((t) => (
                <LinhaTarefa key={t.id} tarefa={t} hoje={hoje} />
              ))}
            </ul>
          </section>
        </MaisDetalhes>
      )}
    </>
  )
}
