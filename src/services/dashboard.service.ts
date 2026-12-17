// Serviço de dados do domínio "dashboard" (Visão Geral + Sidebar).
//
// Encapsula o transporte HTTP: monta as URLs, chama o apiFetch e devolve tipos de
// domínio. A UI e os hooks consomem estas funções — não conhecem endpoints,
// querystrings nem o cliente HTTP. Trocar o transporte (ou mockar em teste) fica
// contido aqui, sem tocar em componente nenhum.

import { apiFetch, apiDownload } from '../api/client'
import { filtrarLista, paginarAqui, type FiltrosLista } from '../lib/listaPainel'
import type {
  DashboardPayload, DashboardOverview, SidebarData, PacienteNovo, CriarInternacaoResponse,
} from '../types/api'

export interface DashboardParams {
  operadora: string
  filtro: string
  hospital?: string
  /** 'todos' = filtro "Todos os pacientes" (a rede inteira, não só a área).
   *  O backend só atende o técnico e o coordenador técnico; os demais seguem
   *  na área. Vazio = a área, como sempre. */
  escopo?: EscopoPacientes
  /** Os filtros da barra. Ausente = nenhum. */
  filtros?: FiltrosLista
  /** Página da lista (a partir de 1). */
  pagina?: number
}

/** Linhas por página da lista do Painel. Cada página é um pedido (17/12/2026). */
export const PACIENTES_POR_PAGINA = 50

export const SEM_FILTROS: FiltrosLista = {
  busca: '', uti: false, prorrogados: false, pausadas: false, evento: false, negociacao: '', aprovacao: false,
  diasMin: null, ordenar: '', de: '', ate: '',
}

/** Recorte da lista de pacientes: '' = a área da pessoa, 'todos' = a rede. */
export type EscopoPacientes = '' | 'todos'

/** Sentinel de operadora: TODAS as operadoras (mesmo valor que o backend usa).
 *  Na Visão Geral, operadora vazia ('') também significa "todas": o parâmetro é
 *  omitido e o backend devolve o consolidado. */
export const OPERADORA_TODAS = '__todas__'
export const NOME_TODAS = 'Todas as operadoras'

function qsDaLista({ operadora, filtro, hospital, escopo, filtros: f = SEM_FILTROS }: DashboardParams): URLSearchParams {
  const qs = new URLSearchParams({ filtro })
  const por = (chave: string, valor: string | number | boolean | null | undefined) => {
    if (valor || valor === 0) qs.set(chave, valor === true ? '1' : String(valor))
  }
  por('operadora', operadora)
  por('hospital', hospital)
  por('escopo', escopo)
  por('q', f.busca.trim())
  por('uti', f.uti)
  por('prorrogados', f.prorrogados)
  por('pausadas', f.pausadas)
  por('evento', f.evento)
  por('negociacao', f.negociacao)
  por('aprovacao', f.aprovacao)
  por('dias_min', f.diasMin)
  por('ordenar', f.ordenar)
  por('de', f.de)
  por('ate', f.ate)
  return qs
}

/** Uma página da lista do Painel, já filtrada e na ordem pedida.
 *  `operadora` vazia → todas as operadoras do escopo do usuário. */
export async function fetchDashboard(params: DashboardParams): Promise<DashboardPayload> {
  const { filtros = SEM_FILTROS, pagina = 1 } = params
  const qs = qsDaLista(params)
  qs.set('pagina', String(pagina))
  qs.set('por_pagina', String(PACIENTES_POR_PAGINA))
  const d = await apiFetch<DashboardPayload>(`/dashboard?${qs.toString()}`)
  return d.paginada ? d : paginarAqui(d, filtros, pagina, PACIENTES_POR_PAGINA)
}

/** Os ids da lista filtrada inteira, de todas as páginas: o que a exportação com
 *  os filtros da tela manda. */
export async function fetchIdsDaLista(params: DashboardParams): Promise<number[]> {
  const qs = qsDaLista(params)
  qs.set('pagina', '1')
  qs.set('so_ids', '1')
  const d = await apiFetch<DashboardPayload & { ids?: number[] }>(`/dashboard?${qs.toString()}`)
  return d.ids ?? filtrarLista(d.internacoes, params.filtros ?? SEM_FILTROS, params.filtro === 'altas').map((p) => p.id)
}

/** Panorama de TODAS as operadoras (stats + hospitais) num único disparo. */
export function fetchDashboardOverview(escopo: EscopoPacientes = ''): Promise<DashboardOverview> {
  return apiFetch<DashboardOverview>(escopo ? `/dashboard/overview?escopo=${escopo}` : '/dashboard/overview')
}

// Cache PERSISTENTE do sidebar. O cache do React Query é em memória e morre no
// reload — por isso, após um refresh, a Sidebar refazia o fetch e mostrava as
// operadoras/badge vazios até voltar. Espelhamos o último snapshot no
// localStorage para hidratar a Sidebar na 1ª pintura (revalida em background).
const SIDEBAR_CACHE_KEY = 'bmais_sidebar_cache'

/** Último SidebarData salvo (para `initialData` do useSidebar). null se ausente/corrompido. */
export function getSidebarCache(): SidebarData | null {
  try {
    const raw = localStorage.getItem(SIDEBAR_CACHE_KEY)
    return raw ? (JSON.parse(raw) as SidebarData) : null
  } catch {
    return null
  }
}

/** Limpa o snapshot (chamado no logout — não vazar o recorte de um usuário ao próximo). */
export function clearSidebarCache() {
  localStorage.removeItem(SIDEBAR_CACHE_KEY)
}

/** Contadores por operadora + data de referência (sidebar, reusado no Dashboard). */
export async function fetchSidebar(): Promise<SidebarData> {
  const data = await apiFetch<SidebarData>('/sidebar')
  // Espelha o snapshot fresco para o próximo boot hidratar a Sidebar na hora.
  try {
    localStorage.setItem(SIDEBAR_CACHE_KEY, JSON.stringify(data))
  } catch {
    // storage cheio/indisponível: segue sem persistir (não quebra o fetch).
  }
  return data
}

/** Adiciona um paciente/internação manualmente (ação "Adicionar paciente" da Visão Geral).
 *  Dedupe por (hospital_key, atendimento) no backend: `ja_existia` avisa se casou num já existente. */
export function criarPacienteManual(paciente: PacienteNovo): Promise<CriarInternacaoResponse> {
  return apiFetch<CriarInternacaoResponse>('/internacoes', { method: 'POST', body: paciente })
}

/** Sentinel de operadora: exporta TODAS as operadoras num único arquivo. */
export const EXPORTAR_TODAS = OPERADORA_TODAS

/** Exporta a planilha de controle de auditoria (download).
 *  `operadora` = EXPORTAR_TODAS gera um único xlsx com todas as operadoras. */
export function exportarRvm(operadora: string): Promise<void> {
  const nome = operadora === EXPORTAR_TODAS ? 'TODAS' : operadora
  return apiDownload(
    `/export-rvm?operadora=${encodeURIComponent(operadora)}`,
    `CONTROLE_AUDITORIA_${nome}.xlsx`,
  )
}

/** A mesma planilha com os filtros do Painel Operacional: só as internações
 *  que a lista filtrada mostra. Os filtros moram na tela (vários nem chegam ao
 *  backend), então ela manda o resultado deles; o servidor só recorta a coleta
 *  de sempre, e o escopo do usuário continua valendo.
 *  `operadora` vazia ou EXPORTAR_TODAS = visão consolidada. */
export function exportarRvmFiltrado(operadora: string, internacoes: number[]): Promise<void> {
  const op = operadora || EXPORTAR_TODAS
  const nome = op === EXPORTAR_TODAS ? 'TODAS' : op
  return apiDownload(
    '/export-rvm/selecao',
    `CONTROLE_AUDITORIA_${nome}_FILTRADO.xlsx`,
    { operadora: op, internacoes },
  )
}
