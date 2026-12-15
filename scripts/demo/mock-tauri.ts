/*
 * Simula o Tauri no navegador para tirar os prints do app desktop com os dados de demonstração.
 * Carregado antes do src/main.tsx (entrada.ts, por scripts/demo/vite.config.ts). Nada é gravado em disco.
 */
import { mockIPC, mockWindows } from '@tauri-apps/api/mocks'
import { VERSAO_DADOS } from '@/store/model/dados'
import { dadosDemo } from './dados-demo'

/** Com `localStorage['demo-vazio']`, o app abre sem dados, como na primeira vez (para ver as boas-vindas). */
const vazio = localStorage.getItem('demo-vazio') !== null

const arquivos = new Map<string, Map<string, unknown>>([
  ['financas.json', new Map<string, unknown>(vazio ? [] : [['versao', VERSAO_DADOS], ['dados', dadosDemo()]])],
  ['preferencias.json', new Map<string, unknown>([['lembrete', { ativo: true, horario: '20:00', bandeja: true }]])],
])
const porRid = new Map<number, Map<string, unknown>>()
let proximoRid = 1

mockWindows('main')
mockIPC((cmd, args) => {
  const a = (args ?? {}) as Record<string, unknown>
  switch (cmd) {
    case 'plugin:store|load': {
      const path = String(a.path)
      if (!arquivos.has(path)) arquivos.set(path, new Map())
      const rid = proximoRid++
      porRid.set(rid, arquivos.get(path)!)
      return rid
    }
    case 'plugin:store|get': {
      const store = porRid.get(Number(a.rid))!
      return [store.get(String(a.key)), store.has(String(a.key))]
    }
    case 'plugin:store|set':
      porRid.get(Number(a.rid))!.set(String(a.key), a.value)
      return null
    case 'plugin:dialog|save':
      return `C:\\demo\\${String((a.options as { defaultPath?: string } | undefined)?.defaultPath ?? 'arquivo')}`
    case 'plugin:fs|write_text_file': {
      const salvos = ((window as unknown as { arquivosSalvos?: unknown[] }).arquivosSalvos ??= [])
      salvos.push(args instanceof Uint8Array ? new TextDecoder().decode(args) : args)
      return null
    }
    case 'plugin:updater|check':
      return null
    case 'plugin:autostart|is_enabled':
      return true
    case 'plugin:notification|is_permission_granted':
      return true
    case 'espaco_dos_dados':
      return { arquivoBytes: 3_400_000, livreBytes: 182_000_000_000, totalBytes: 512_000_000_000 }
    case 'assistente_estado':
      return { motor: true, modelos: [], ligado: null }
    default:
      return null
  }
})
