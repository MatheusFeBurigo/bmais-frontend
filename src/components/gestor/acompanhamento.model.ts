// Contas da aba "Acompanhamento" do Painel do Gestor (13/11/2026, pedido do
// usuário: "uma parte gráfica somente para os pacientes de prorrogação, home
// care e etc."). Tudo sai de `pacientes_dia`, que já traz a prorrogação, a
// negociação (folha rosa) e a desospitalização de cada paciente: nada novo no backend.
// Funções puras; a tela só desenha.
import type { PacienteDia } from '../../types/api'
import { SITUACOES, type SituacaoFiltro } from './gestor.model'
import { MOTIVOS_SOLICITACAO, TIPOS_SOLICITACAO, tipoSolicitacao } from '../../lib/altaHomecare'

/** Cores das três situações nos gráficos. Validadas juntas (luminosidade,
 *  croma, daltonismo e contraste no branco): azul, rosa e verde. O rosa é o da
 *  folha rosa. O verde é o mesmo `--success` do KPI de desospitalização. */
export const COR_SITUACAO = {
  prorrogacao: '#1A5DA8',
  negociacao: '#D04A7E',
  homecare: '#0E7A53',
} as const

const aplica = (key: Exclude<SituacaoFiltro, ''>) => SITUACOES.find((s) => s.key === key)!.aplica
export const ehProrrogado = aplica('prorrogados')
export const temNegociacao = aplica('negociacao')
export const ehHomecare = aplica('homecare')

/** Está em alguma situação de acompanhamento (a aba só mostra esses). */
export const emAcompanhamento = (p: PacienteDia) => SITUACOES.some((s) => s.aplica(p))

const diasEntre = (de: string, ate: string) =>
  Math.round((Date.parse(`${ate.slice(0, 10)}T00:00:00Z`) - Date.parse(`${de.slice(0, 10)}T00:00:00Z`)) / 864e5)

// ── Prorrogação ──────────────────────────────────────────────────────────
/** Quanto falta para a prorrogação terminar, contado do dia analisado no
 *  painel (o mesmo dia em que o backend decide quem está prorrogado). */
export const FAIXAS_VENCIMENTO = [
  { key: 'hoje', label: 'Termina hoje' },
  { key: '1_3', label: '1 a 3 dias' },
  { key: '4_7', label: '4 a 7 dias' },
  { key: '8_15', label: '8 a 15 dias' },
  { key: '16p', label: '16+ dias' },
  { key: 'pausada', label: 'Pausada' },
] as const

export type FaixaVencimento = (typeof FAIXAS_VENCIMENTO)[number]['key']

export function faixaVencimento(p: PacienteDia, dia: string): FaixaVencimento | null {
  const pr = p.prorrogacao
  if (!pr) return null
  if (pr.pausada) return 'pausada'
  // Sem data de fim não acontece (o backend só marca com data); se vier,
  // conta como a mais distante, para não sumir do total.
  if (!pr.ate) return '16p'
  const n = diasEntre(dia, pr.ate)
  if (n <= 0) return 'hoje'
  if (n <= 3) return '1_3'
  if (n <= 7) return '4_7'
  if (n <= 15) return '8_15'
  return '16p'
}

export function vencimentos(lista: PacienteDia[], dia: string): Record<FaixaVencimento, number> {
  const out = Object.fromEntries(FAIXAS_VENCIMENTO.map((f) => [f.key, 0])) as Record<FaixaVencimento, number>
  for (const p of lista) {
    const f = faixaVencimento(p, dia)
    if (f) out[f] += 1
  }
  return out
}

// ── Por hospital ─────────────────────────────────────────────────────────
export interface HospitalAcompanhamento {
  key: string
  nome: string
  prorrogacao: number
  negociacao: number
  homecare: number
  /** Pacientes distintos (um paciente pode estar em mais de uma situação). */
  pacientes: number
}

export function porHospital(lista: PacienteDia[]): HospitalAcompanhamento[] {
  const mapa = new Map<string, HospitalAcompanhamento>()
  for (const p of lista) {
    const pr = ehProrrogado(p), ng = temNegociacao(p), hc = ehHomecare(p)
    if (!pr && !ng && !hc) continue
    const key = p.hospital_key ?? ''
    const h = mapa.get(key) ?? { key, nome: p.hospital_nome || 'Sem hospital', prorrogacao: 0, negociacao: 0, homecare: 0, pacientes: 0 }
    h.prorrogacao += pr ? 1 : 0
    h.negociacao += ng ? 1 : 0
    h.homecare += hc ? 1 : 0
    h.pacientes += 1
    mapa.set(key, h)
  }
  const total = (h: HospitalAcompanhamento) => h.prorrogacao + h.negociacao + h.homecare
  return [...mapa.values()].sort((a, b) => total(b) - total(a) || a.nome.localeCompare(b.nome, 'pt-BR'))
}

// ── Negociação (folha rosa) ──────────────────────────────────────────────
export interface ResumoNegociacao {
  total: number
  diarias: number
  aceite: { sim: number; nao: number; aguardando: number; sem_resposta: number }
  /** Dias desde o início da negociação mais antiga que ainda espera o aceite. */
  esperaMaisLonga: number | null
  /** Troca de acomodação negociada (de → para), a mais frequente primeiro. */
  trocas: Array<{ de: string; para: string; pacientes: number; diarias: number }>
}

export function resumoNegociacao(lista: PacienteDia[], dia: string): ResumoNegociacao {
  const r: ResumoNegociacao = {
    total: 0, diarias: 0,
    aceite: { sim: 0, nao: 0, aguardando: 0, sem_resposta: 0 },
    esperaMaisLonga: null, trocas: [],
  }
  const trocas = new Map<string, ResumoNegociacao['trocas'][number]>()
  for (const p of lista) {
    const n = p.negociacao
    if (!n) continue
    r.total += 1
    r.diarias += n.diarias ?? 0
    if (n.aceite === 'sim' || n.aceite === 'nao' || n.aceite === 'aguardando') r.aceite[n.aceite] += 1
    else r.aceite.sem_resposta += 1
    if (n.aceite === 'aguardando' && n.data_inicio) {
      const espera = Math.max(diasEntre(n.data_inicio, dia), 0)
      r.esperaMaisLonga = Math.max(r.esperaMaisLonga ?? 0, espera)
    }
    const de = (n.de ?? '').trim() || '?'
    const para = (n.para ?? '').trim() || '?'
    const k = `${de.toLowerCase()}→${para.toLowerCase()}`
    const t = trocas.get(k) ?? { de, para, pacientes: 0, diarias: 0 }
    t.pacientes += 1
    t.diarias += n.diarias ?? 0
    trocas.set(k, t)
  }
  r.trocas = [...trocas.values()].sort((a, b) => b.pacientes - a.pacientes || b.diarias - a.diarias)
  return r
}

// ── Desospitalização ─────────────────────────────────────────────────────
export interface ItemSolicitacao {
  key: string
  label: string
  total: number
}

export interface ResumoDesospitalizacao {
  /** Todos os pacientes da situação (inclui quem saiu com alta para internação domiciliar). */
  total: number
  /** Os que têm a solicitação num relatório: a base das porcentagens. */
  comSolicitacao: number
  tipos: ItemSolicitacao[]
  motivos: ItemSolicitacao[]
}

/** Quantos pacientes em cada opção, na ordem da lista do relatório. Quem não
 *  informou aparece no fim, para as linhas somarem o total. */
function contar(chaves: (string | null)[], opcoes: readonly { key: string; label: string }[]): ItemSolicitacao[] {
  const total = (k: string | null) => chaves.filter((c) => c === k).length
  const sem = total(null)
  return [
    ...opcoes.map((o) => ({ ...o, total: total(o.key) })),
    ...(sem > 0 ? [{ key: 'sem', label: 'Não informado', total: sem }] : []),
  ]
}

/** O tipo e o motivo das solicitações de desospitalização (29/12/2026, no lugar do
 *  que os pacientes em home care precisavam). */
export function resumoDesospitalizacao(lista: PacienteDia[]): ResumoDesospitalizacao {
  const todos = lista.filter(ehHomecare)
  const com = todos.map((p) => p.homecare).filter((h): h is NonNullable<PacienteDia['homecare']> => h != null)
  return {
    total: todos.length,
    comSolicitacao: com.length,
    tipos: contar(com.map(tipoSolicitacao), TIPOS_SOLICITACAO),
    motivos: contar(com.map((h) => h.motivo ?? null), MOTIVOS_SOLICITACAO),
  }
}

// ── Permanência ──────────────────────────────────────────────────────────
/** Média de dias de internação de quem está na situação (null sem ninguém). */
export function mediaDias(lista: PacienteDia[], filtro: (p: PacienteDia) => boolean): number | null {
  const sel = lista.filter(filtro)
  if (!sel.length) return null
  return Math.round(sel.reduce((s, p) => s + p.dias, 0) / sel.length)
}
