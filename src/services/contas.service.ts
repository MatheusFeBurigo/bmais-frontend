// Contas: por enquanto só o Controle de Alto Fluxo (29/12/2026, chamado #43). Backend: routes/contas.py.
import { apiFetch } from '../api/client'

/** A conta acima do valor definido, na fila do Técnico 2 (Contas). */
export interface ContaAltoFluxo {
  id: number
  data: string
  hospital_nome: string
  operadora_nome: string
  senha: string
  paciente: string | null
  /** Em reais. */
  apresentado: number | null
  concluida_em: string | null
  concluida_por: string | null
  pode_reabrir: boolean
}

export interface AltoFluxo {
  disponivel: boolean
  /** Falso para quem não é o Técnico 2 (Contas): as listas vêm vazias. */
  pode: boolean
  /** null = a gestão ainda não definiu o valor, e nada é direcionado. */
  valor: number | null
  dias_concluidas: number
  abertas: ContaAltoFluxo[]
  concluidas: ContaAltoFluxo[]
}

export function fetchAltoFluxo(): Promise<AltoFluxo> {
  return apiFetch('/contas/alto-fluxo')
}

export function marcarAltoFluxo(contaId: number, concluida: boolean): Promise<{ texto: string }> {
  return apiFetch(`/contas/${contaId}/alto-fluxo`, { method: 'POST', body: { concluida } })
}
