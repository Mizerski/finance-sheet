import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { useAPagar } from '@/features/a-pagar/hooks/useAPagar'
import type { ListaAPagar } from '@/features/a-pagar/utils/a-pagar'
import { useModoExemplo } from '@/features/boas-vindas/context/exemplo-context'
import { resumirMeta } from '@/features/economias/utils/aportes'
import { metaPrincipal } from '@/features/economias/utils/marcos'
import { paraDataISO } from '@/shared/lib/datas'
import { traduzirErro } from '@/shared/lib/erros'
import { useFinancas } from '@/store/context/financas-context'
import type { EstadoFinancas } from '@/store/reducer/financas-reducer'
import {
  deveAvisar,
  deveAvisarContas,
  textoDasContas,
  textoDoLembrete,
  type ContasDoLembrete,
  type MetaDoLembrete,
  type PreferenciasLembrete,
} from '../utils/lembrete'
import { notificar } from '../api/notificacao'
import { carregarPreferencias, salvarPreferencias } from '../api/preferencias'

/** A cada minuto confere se é hora do lembrete. */
const INTERVALO_MS = 60_000

function metaDoLembrete(estado: EstadoFinancas, hoje: string): MetaDoLembrete | null {
  const resumos = new Map(estado.metas.map((m) => [m.id, resumirMeta(m, hoje)]))
  const meta = metaPrincipal(estado.metas, resumos)
  return meta ? { nome: meta.nome, faltaCentavos: resumos.get(meta.id)!.faltaCentavos } : null
}

function contasDoLembrete(lista: ListaAPagar): ContasDoLembrete | null {
  const contas = [...lista.atrasadas, ...lista.hoje]
  if (!contas.length) return null
  return {
    nomes: contas.map((c) => c.descricao),
    atrasadas: lista.atrasadas.length,
    totalCentavos: contas.reduce((t, c) => t + c.valorCentavos, 0),
  }
}

/**
 * Lembrete diário de registrar os gastos (desktop, com o app aberto ou na bandeja).
 * Salvar um lançamento marca o dia como registrado. Com contas da lista "A pagar" atrasadas ou de hoje, o aviso
 * do dia fala delas primeiro (uma vez por dia, mesmo se algum lançamento já foi salvo).
 */
export function useLembrete() {
  const { estado } = useFinancas()
  const { lista } = useAPagar()
  const { ativo: nosDadosDeExemplo } = useModoExemplo()
  const [prefs, setPrefs] = useState<PreferenciasLembrete | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const atual = useRef({ prefs, estado, lista })
  useEffect(() => {
    atual.current = { prefs, estado, lista }
  })

  useEffect(() => {
    carregarPreferencias().then(setPrefs, (e) => setErro(traduzirErro(e)))
  }, [])

  const alterar = useCallback((mudanca: Partial<PreferenciasLembrete>) => {
    const base = atual.current.prefs
    if (!base) return
    const novas = { ...base, ...mudanca }
    atual.current.prefs = novas
    setPrefs(novas)
    salvarPreferencias(novas).catch((e) => setErro(traduzirErro(e)))
  }, [])

  const assinatura = useMemo(() => JSON.stringify(estado.lancamentos), [estado.lancamentos])
  const assinaturaInicial = useRef(assinatura)
  useEffect(() => {
    if (!prefs || nosDadosDeExemplo || assinatura === assinaturaInicial.current) return
    assinaturaInicial.current = assinatura
    alterar({ ultimoRegistro: paraDataISO(new Date()) })
  }, [assinatura, alterar, prefs, nosDadosDeExemplo])

  const bandeja = prefs?.bandeja
  useEffect(() => {
    if (bandeja === undefined) return
    invoke('definir_bandeja', { ativa: bandeja }).catch((e) => setErro(traduzirErro(e)))
  }, [bandeja])

  const ativo = prefs?.ativo ?? false
  useEffect(() => {
    if (!ativo) return
    async function conferir() {
      const { prefs: p, estado: e, lista: l } = atual.current
      if (!p || nosDadosDeExemplo) return
      const agora = new Date()
      const foco = document.hasFocus()
      const contas = contasDoLembrete(l)
      const registrar = deveAvisar(p, agora, foco)
      const avisarContas = !!contas && deveAvisarContas(p, agora, foco, contas.nomes.length)
      if (!registrar && !avisarContas) return
      const hoje = paraDataISO(agora)
      const { titulo, corpo } = contas && avisarContas ? textoDasContas(contas, registrar) : textoDoLembrete(metaDoLembrete(e, hoje))
      if (await notificar(titulo, corpo)) {
        alterar({ ...(registrar && { ultimoAviso: hoje }), ...(avisarContas && { ultimoAvisoContas: hoje }) })
      } else setErro('As notificações deste app estão bloqueadas nas configurações do sistema.')
    }
    conferir()
    const id = setInterval(conferir, INTERVALO_MS)
    return () => clearInterval(id)
  }, [ativo, alterar, nosDadosDeExemplo])

  /** Mostra o lembrete agora, sem contar como o aviso do dia. */
  async function testar() {
    setErro(null)
    try {
      const contas = prefs?.contas ? contasDoLembrete(lista) : null
      const { titulo, corpo } = contas
        ? textoDasContas(contas, true)
        : textoDoLembrete(metaDoLembrete(estado, paraDataISO(new Date())))
      if (!(await notificar(titulo, corpo))) {
        setErro('As notificações deste app estão bloqueadas nas configurações do sistema.')
      }
    } catch (e) {
      setErro(traduzirErro(e))
    }
  }

  return { prefs, alterar, testar, erro }
}
