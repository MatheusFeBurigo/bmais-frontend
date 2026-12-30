// Serviço de dados do domínio "gestor" (fluxo diário de internações).
import { apiFetch } from '../api/client'
import type { GestorPacientes, GestorResposta } from '../types/api'

export interface GestorParams {
  data?: string
  operadora?: string
  hospital?: string
  /** Sigla (SP), do clique em Internados por estado. */
  estado?: string
  /** Janela do gráfico de fluxo: '30d' | '90d' | '6m' | '1a'. */
  janela?: string
  /** Intervalo (ambos) — ancora o painel no período do bucket clicado no
   *  gráfico. Tem precedência sobre `data` no backend. */
  inicio?: string
  fim?: string
}

/** O recorte da lista, por cima dos filtros do painel. `limite` nulo = todos. */
export interface RecorteLista {
  faixa: string
  situacao: string
  limite: number | null
}

/** Só os parâmetros preenchidos. */
function consulta(valores: Record<string, string | number | null | undefined>): string {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(valores)) if (v) qs.set(k, String(v))
  return qs.toString()
}

const PARAMS = ({ data, operadora, hospital, estado, inicio, fim }: GestorParams) =>
  ({ data, operadora, hospital, estado, inicio, fim })

/** Métricas de fluxo + opções de filtro num único payload ({ metrics, filtros }), sem a
 *  lista de pacientes: num mês da produção ela sozinha passava de 7 MB. */
export function fetchGestor(params: GestorParams): Promise<GestorResposta> {
  return apiFetch<GestorResposta>(`/gestor?${consulta({ ...PARAMS(params), janela: params.janela, resumo: 'true' })}`)
}

/** Os pacientes do período. A janela do gráfico não muda a lista. */
export function fetchGestorPacientes(params: GestorParams, recorte: RecorteLista): Promise<GestorPacientes> {
  return apiFetch<GestorPacientes>(`/gestor/pacientes?${consulta({ ...PARAMS(params), ...recorte })}`)
}
