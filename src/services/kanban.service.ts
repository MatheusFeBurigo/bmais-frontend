// Serviço de dados do domínio "kanban" (quadro de tarefas do analista).
// Um único GET traz as colunas já separadas. Isola o contrato HTTP — a UI só
// fala com o hook.
import { apiFetch } from '../api/client'
import { emPartes, type Recorte } from '../components/kanban/prioridade'
import type { CensoTimeline, ConcluirAnalisePayload, KanbanPayload, PedidoDesfazerCenso } from '../types/api'

/** Cards por coluna ao abrir o quadro, e quantos cada "Ver mais" acrescenta. */
export const CARDS_POR_COLUNA = 20

export interface PedidoQuadro {
  recorte: Recorte
  /** Quantos cards trazer das colunas em que já clicaram em "Ver mais". */
  mais: Record<string, number>
}

/** Tarefas do kanban agrupadas por coluna, com os filtros da barra aplicados. O
 *  quadro já vem recortado ao escopo de hospitais/operadoras pelo backend. */
export async function fetchKanban({ recorte: r, mais }: PedidoQuadro): Promise<KanbanPayload> {
  const qs = new URLSearchParams({ limite: String(CARDS_POR_COLUNA) })
  const por = (chave: string, valor?: string) => { if (valor) qs.set(chave, valor) }
  por('mais', Object.entries(mais).map(([coluna, n]) => `${coluna}:${n}`).join(','))
  por('busca', r.busca)
  por('chips', r.chips.join(','))
  por('no_hospital', r.hospital)
  por('ordem', r.ordem)
  por('da_operadora', r.operadora)
  por('atraso', r.atraso)
  por('ordem_censo', r.ordemCenso)
  const d = await apiFetch<KanbanPayload>(`/kanban?${qs.toString()}`)
  return d.tarefas && !d.totais ? emPartes(d, r, CARDS_POR_COLUNA, mais) : d
}

/** O censo de UMA operadora num hospital: é a unidade do fluxo de censos. */
export interface CensoAlvo { hospitalKey: string; operadoraKey: string }

/** Movimento manual do card de censo: sempre com a anotação do que aconteceu
 *  ("Falei com a Maria da recepção"). O backend recusa sem ela (422). */
export interface MovimentoCenso extends CensoAlvo { anotacao: string }

const urlCenso = (a: CensoAlvo) => encodeURIComponent(a.hospitalKey)
const qsOperadora = (a: CensoAlvo) => new URLSearchParams({ operadora: a.operadoraKey }).toString()

function postCenso(m: MovimentoCenso, acao: string): Promise<{ ok: boolean }> {
  return apiFetch(`/kanban/censo/${urlCenso(m)}/${acao}?${qsOperadora(m)}`, {
    method: 'POST', body: { anotacao: m.anotacao },
  })
}

/** "Marcar como cobrado": o censo sai de "Censos atrasados" e vai para
 *  "Aguardando retorno". Cobra todos os dias em aberto de uma vez. */
export function marcarCobrado(m: MovimentoCenso): Promise<{ ok: boolean }> {
  return postCenso(m, 'cobrado')
}

/** Desfaz "Marcar como cobrado": o hospital volta para "Censos atrasados". */
export function desfazerCobranca(m: MovimentoCenso): Promise<{ ok: boolean }> {
  return postCenso(m, 'desfazer-cobranca')
}

/** "Marcar como atualizado": o hospital avisou que não há censo novo a gerar.
 *  O censo vai de "Aguardando retorno" ou "Aguardando censo" para "Censos
 *  atualizados". */
export function marcarAtualizado(m: MovimentoCenso): Promise<{ ok: boolean }> {
  return postCenso(m, 'atualizado')
}

/** Desfaz "Marcar como atualizado" de hoje, sem anotação. Gestor, Coordenador
 *  e Administrador desfazem na hora; os demais só pedem (`solicitado`), e o
 *  pedido espera aprovação na Distribuição de tarefas. */
export function desfazerAtualizado(a: CensoAlvo): Promise<{ ok: boolean; solicitado: boolean }> {
  return apiFetch(`/kanban/censo/${urlCenso(a)}/desfazer-atualizado?${qsOperadora(a)}`, { method: 'POST' })
}

/** Pedidos para desfazer a atualização esperando decisão. */
export function fetchPedidosDesfazerCenso(): Promise<{ pedidos: PedidoDesfazerCenso[] }> {
  return apiFetch('/kanban/censo/pedidos-desfazer')
}

/** Aprova (desfaz a atualização) ou recusa o pedido. */
export function decidirDesfazerCenso(a: CensoAlvo, aprovar: boolean): Promise<{ ok: boolean }> {
  const acao = aprovar ? 'aprovar' : 'recusar'
  return apiFetch(`/kanban/censo/${urlCenso(a)}/desfazer-atualizado/${acao}?${qsOperadora(a)}`, { method: 'POST' })
}

/** Anotação avulsa no card, sem mover (ligou e ninguém atendeu). */
export function anotarCenso(m: MovimentoCenso): Promise<{ ok: boolean }> {
  return postCenso(m, 'anotacao')
}

/** Timeline do card de censo: anotações e censos recebidos nos últimos dias. */
export function fetchTimelineCenso(alvo: CensoAlvo): Promise<CensoTimeline> {
  return apiFetch<CensoTimeline>(`/kanban/censo/${urlCenso(alvo)}/timeline?${qsOperadora(alvo)}`)
}

/** Conclui uma análise técnica: grava o parecer interno (2º relatório) e fecha a tarefa. */
export function concluirAnalise(
  analiseId: number, payload: ConcluirAnalisePayload,
): Promise<{ ok: boolean; internacao_id: number }> {
  return apiFetch(`/kanban/analise/${analiseId}/concluir`, { method: 'POST', body: payload })
}

/** URL assinada temporária do documento de um relatório (auditor externo). Baixar/abrir
 *  direto dessa URL evita o redirect cross-origin que corrompe o download. `nome` traz
 *  a extensão real do arquivo (.docx/.pdf/…) — o cliente não deve fixar uma extensão. */
export function urlArquivoRelatorio(
  relatorioId: number,
): Promise<{ url: string | null; nome: string | null }> {
  return apiFetch(`/relatorio/${relatorioId}/arquivo-url`)
}
