import { useMemo, useState, type FormEvent } from 'react'
import type { TipoMovimento } from '@/features/lancamentos/model/lancamento'
import { useProjecoesDosCaixas } from '@/features/projecao/hooks/useProjecoesDosCaixas'
import { diasNoPeriodo } from '@/features/projecao/utils/projecao'
import { CaixaSugestao } from '@/shared/components/CaixaSugestao'
import { CampoDinheiro } from '@/shared/components/CampoDinheiro'
import { ControleSegmentado } from '@/shared/components/ControleSegmentado'
import { paraDataISO } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { deslocar, periodoDe } from '@/shared/lib/periodo'
import { BOTAO, CAMPO, RODAPE_DIALOG } from '@/shared/lib/estilos'
import { Button } from '@/shared/ui/button'
import { DialogClose, DialogFooter } from '@/shared/ui/dialog'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { useFinancas } from '@/store/context/financas-context'
import type { Categoria } from '../model/categoria'
import { proximaCorLivre } from '../constants/cores'
import { mediaMensalDaCategoria } from '../utils/orcamento'
import { SeletorCor } from './SeletorCor'
import { COR_ATIVA_TIPO } from '@/features/lancamentos/constants/cores'

interface FormularioCategoriaProps {
  /** Ausente = nova categoria. */
  categoria?: Categoria
  /** Tipo sugerido ao criar. */
  tipoInicial?: TipoMovimento
  /** Recebe a categoria salva. */
  onConcluir: (categoria: Categoria) => void
}

const OPCOES_TIPO = [
  { valor: 'saida' as const, rotulo: 'Saída', corAtiva: COR_ATIVA_TIPO.saida },
  { valor: 'entrada' as const, rotulo: 'Entrada', corAtiva: COR_ATIVA_TIPO.entrada },
]

/** Quantos meses fechados entram na média que sugere o limite. */
const MESES_DA_MEDIA = 3

/** Média por mês do que saiu na categoria nos últimos meses fechados (contas no total); 0 sem gastos ou em categoria nova. */
function useMediaDaCategoria(categoriaId: string | undefined): number {
  const { todos } = useProjecoesDosCaixas()
  const [hoje] = useState(() => paraDataISO(new Date()))
  return useMemo(() => {
    if (!categoriaId) return 0
    const ultimo = deslocar(periodoDe('mes', hoje), -1)
    let primeiro = ultimo
    for (let i = 1; i < MESES_DA_MEDIA; i++) primeiro = deslocar(primeiro, -1)
    const dias = diasNoPeriodo(todos, { de: primeiro.de, ate: ultimo.ate }).filter((d) => d.noCalculo)
    const meses = new Set(dias.map((d) => d.data.slice(0, 7))).size
    return mediaMensalDaCategoria(dias, categoriaId, meses)
  }, [todos, categoriaId, hoje])
}

/**
 * O tipo não muda com a categoria em uso. O submit não sobe para o formulário de lançamento, de onde o dialog pode
 * abrir. O limite por mês só existe em categoria de saída; zero = sem limite.
 */
export function FormularioCategoria({ categoria, tipoInicial = 'saida', onConcluir }: FormularioCategoriaProps) {
  const { estado, dispatch } = useFinancas()
  const [nome, setNome] = useState(categoria?.nome ?? '')
  const [tipo, setTipo] = useState<TipoMovimento>(categoria?.tipo ?? tipoInicial)
  const [cor, setCor] = useState(() => categoria?.cor ?? proximaCorLivre(estado.categorias.map((c) => c.cor)))
  const [limite, setLimite] = useState(categoria?.orcamentoCentavos ?? 0)
  const [tentouSalvar, setTentouSalvar] = useState(false)
  const media = useMediaDaCategoria(categoria?.id)

  const emUso = categoria ? estado.lancamentos.filter((l) => l.categoriaId === categoria.id).length : 0

  function validar(): string | undefined {
    const limpo = nome.trim()
    if (!limpo) return 'Informe um nome.'
    const repetida = estado.categorias.some(
      (c) => c.id !== categoria?.id && c.tipo === tipo && c.nome.toLocaleLowerCase('pt-BR') === limpo.toLocaleLowerCase('pt-BR'),
    )
    if (repetida) return 'Já existe uma categoria com esse nome.'
  }
  const erroNome = tentouSalvar ? validar() : undefined

  function salvar(e: FormEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (validar()) {
      setTentouSalvar(true)
      return
    }
    const salva: Categoria = { id: categoria?.id ?? crypto.randomUUID(), nome: nome.trim(), tipo, cor }
    if (tipo === 'saida' && limite > 0) salva.orcamentoCentavos = limite
    dispatch({ tipo: 'categoria/salvar', categoria: salva })
    onConcluir(salva)
  }

  return (
    <form noValidate onSubmit={salvar} className="flex flex-col gap-4">
      <Field data-invalid={!!erroNome || undefined}>
        <FieldLabel htmlFor="cat-nome">Nome</FieldLabel>
        <Input
          id="cat-nome"
          autoFocus
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Ex.: Transporte"
          aria-invalid={!!erroNome || undefined}
          className={CAMPO}
        />
        <FieldError>{erroNome}</FieldError>
      </Field>

      <Field>
        <FieldLabel htmlFor="cat-tipo">Tipo</FieldLabel>
        <ControleSegmentado
          id="cat-tipo"
          rotulo="Tipo"
          valor={tipo}
          opcoes={OPCOES_TIPO}
          onChange={setTipo}
          desabilitado={emUso > 0}
        />
        {emUso > 0 && (
          <FieldDescription>
            Em uso por {emUso} {emUso === 1 ? 'lançamento' : 'lançamentos'}, por isso o tipo não pode mudar.
          </FieldDescription>
        )}
      </Field>

      <Field>
        <FieldLabel htmlFor="cat-cor">Cor</FieldLabel>
        <SeletorCor id="cat-cor" valor={cor} onChange={setCor} />
      </Field>

      {tipo === 'saida' && (
        <Field>
          <FieldLabel htmlFor="cat-limite">
            Limite por mês <span className="font-normal text-muted-foreground">(opcional)</span>
          </FieldLabel>
          <CampoDinheiro id="cat-limite" centavos={limite} onChange={setLimite} />
          <FieldDescription>O Dashboard mostra quanto do limite já foi e avisa se o mês vai passar dele.</FieldDescription>
          {media > 0 && limite === 0 && (
            <CaixaSugestao titulo="Quanto combinar?" onUsar={() => setLimite(media)}>
              Nos últimos meses saíram em média <strong className="font-semibold">{formatarBRL(media)}</strong> por mês nesta
              categoria.
            </CaixaSugestao>
          )}
        </Field>
      )}

      <DialogFooter className={RODAPE_DIALOG}>
        <DialogClose asChild>
          <Button type="button" variant="outline" className={BOTAO}>
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" className={BOTAO}>
          {categoria ? 'Salvar alterações' : 'Adicionar categoria'}
        </Button>
      </DialogFooter>
    </form>
  )
}
