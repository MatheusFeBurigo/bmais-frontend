// Hook de estado de servidor do domínio "kanban" (tarefas do analista).
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { opcoesAutoRefresh } from '../lib/autoRefresh'
import { queryKeys, queryRoots } from '../lib/queryKeys'
import {
  anotarCenso, decidirDesfazerCenso, desfazerAtualizado, desfazerCobranca, fetchKanban,
  fetchPedidosDesfazerCenso, fetchTimelineCenso, marcarAtualizado, marcarCobrado,
  type CensoAlvo, type MovimentoCenso, type PedidoQuadro,
} from '../services/kanban.service'
import {
  aprovarRelatorio, editarRelatorio, fetchCatalogosProrrogacao, recusarRelatorio,
  marcarNegociacao, pausarProrrogacao, type RelatorioRapido,
} from '../services/internacao.service'
import { invalidarPorEvento } from '../lib/invalidation'
import type { EstadoCenso, KanbanPayload, KanbanTarefa, NegociacaoOcorrencia } from '../types/api'

// O quadro reflete pendências, status de relatório e o fluxo de censos: dado que
// muda ao importar censos ou registrar relatórios. O envio feito NESTA aba já
// invalida o quadro (evento dadosAlterados); o polling cobre o censo que chega
// por outra pessoa ou outra aba, para o card andar de coluna sem F5.
// Filtro novo ou "Ver mais": o quadro em tela fica até o próximo chegar.
export function useKanban(pedido: PedidoQuadro) {
  return useQuery({
    queryKey: queryKeys.kanbanQuadro(pedido),
    queryFn: () => fetchKanban(pedido),
    placeholderData: keepPreviousData,
    ...opcoesAutoRefresh,
  })
}

// Move o card de um hospital entre duas colunas de censo no cache, na hora
// (otimista). O invalidate logo depois traz a coluna de verdade do backend.
function moverCenso(
  atual: KanbanPayload | undefined, alvo: CensoAlvo,
  de: EstadoCenso, para: EstadoCenso, extra: Partial<KanbanTarefa>,
): KanbanPayload | undefined {
  if (!atual?.tarefas) return atual
  const origem = atual.tarefas[de] ?? []
  // Hospital E operadora: o mesmo hospital tem um card por operadora.
  const eh = (t: KanbanTarefa) =>
    t.hospital_key === alvo.hospitalKey && (t.operadora_key ?? '') === alvo.operadoraKey
  const card = origem.find(eh)
  if (!card) return atual
  const mover = (n: Record<string, number>) => ({ ...n, [de]: n[de] - 1, [para]: (n[para] ?? 0) + 1 })
  return {
    ...atual,
    totais: mover(atual.totais),
    gerais: mover(atual.gerais),
    tarefas: {
      ...atual.tarefas,
      [de]: origem.filter((t) => !eh(t)),
      [para]: [...(atual.tarefas[para] ?? []), { ...card, ...extra, coluna: para, estado_censo: para }],
    },
  }
}

// Em todo quadro guardado: cada filtro usado tem o seu.
function moverNosQuadros(qc: QueryClient, mover: (q: KanbanPayload | undefined) => KanbanPayload | undefined) {
  qc.setQueriesData<KanbanPayload>({ queryKey: [...queryKeys.kanban(), 'quadro'] }, mover)
  qc.invalidateQueries({ queryKey: queryKeys.kanban() })
}

// Marcar cobrado: "Censos atrasados" → "Aguardando retorno".
export function useMarcarCobrado() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (m: MovimentoCenso) => marcarCobrado(m),
    onSuccess: (_res, alvo) => {
      moverNosQuadros(qc, (atual) => moverCenso(
        atual, alvo, 'censos_atrasados', 'aguardando_retorno',
        { cobrado_em: new Date().toISOString() }))
    },
  })
}

// Desfazer: "Aguardando retorno" → "Censos atrasados", sem autor da cobrança.
export function useDesfazerCobranca() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (m: MovimentoCenso) => desfazerCobranca(m),
    onSuccess: (_res, alvo) => {
      moverNosQuadros(qc, (atual) => moverCenso(
        atual, alvo, 'aguardando_retorno', 'censos_atrasados',
        { cobrado_em: null, cobrado_por: null }))
    },
  })
}

// Marcar atualizado: "Aguardando retorno" ou "Aguardando censo" → "Censos
// atualizados", sem censo novo. O card está em uma só das duas: a outra não muda.
export function useMarcarAtualizado() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (m: MovimentoCenso) => marcarAtualizado(m),
    onSuccess: (_res, alvo) => {
      const extra = { atualizado_em: new Date().toISOString() }
      moverNosQuadros(qc, (atual) => moverCenso(
        moverCenso(atual, alvo, 'aguardando_retorno', 'censos_processados', extra),
        alvo, 'aguardando_censo', 'censos_processados', extra))
    },
  })
}

// Desfazer o "atualizado", sem anotação: quem aprova desfaz e o card volta
// para onde estava (o backend decide); os demais só abrem o pedido.
export function useDesfazerAtualizado() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (a: CensoAlvo) => desfazerAtualizado(a),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.kanban() }),
  })
}

// Pedidos para desfazer a atualização (Distribuição de tarefas). Com polling:
// o pedido nasce na tela de outra pessoa.
export function usePedidosDesfazerCenso() {
  return useQuery({
    queryKey: queryKeys.pedidosDesfazerCenso(),
    queryFn: fetchPedidosDesfazerCenso,
    ...opcoesAutoRefresh,
  })
}

// Aprovar move o card e pode mudar a carga do operacional (o censo volta a
// ser pendente): renova o quadro, a lista e a Distribuição.
export function useDecidirDesfazerCenso() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ aprovar, ...alvo }: CensoAlvo & { aprovar: boolean }) =>
      decidirDesfazerCenso(alvo, aprovar),
    onSuccess: (_r, { aprovar }) => {
      qc.invalidateQueries({ queryKey: queryKeys.kanban() })
      if (aprovar) qc.invalidateQueries({ queryKey: queryKeys.volumetria() })
    },
  })
}

// Anotação avulsa no card de censo: não move nada, só renova a timeline dele.
export function useAnotarCenso() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (m: MovimentoCenso) => anotarCenso(m),
    onSuccess: (_r, m) => qc.invalidateQueries({
      queryKey: queryKeys.censoTimeline(m.hospitalKey, m.operadoraKey),
    }),
  })
}

// Timeline do card de censo, buscada só com o drawer aberto. Os movimentos
// invalidam ['kanban'] e, por prefixo, ela junto.
export function useTimelineCenso(alvo: CensoAlvo | null) {
  return useQuery({
    queryKey: queryKeys.censoTimeline(alvo?.hospitalKey ?? '', alvo?.operadoraKey ?? ''),
    queryFn: () => fetchTimelineCenso(alvo as CensoAlvo),
    enabled: alvo != null,
  })
}

// ── Aprovação de relatório (colunas do quadro de pacientes) ──────────────────
// Aprovar muda o status do paciente (o relatório passa a contar como visita), então
// recompõe tudo que conta status, como registrar um relatório. Só salvar a
// correção mexe na fila e na ficha. A ficha do paciente é invalidada pelo prefixo.
function aoMudarAprovacao(qc: ReturnType<typeof useQueryClient>, internacaoId: number | null | undefined) {
  invalidarPorEvento(qc, 'relatorioAdicionado')
  if (internacaoId != null) {
    qc.invalidateQueries({ queryKey: queryKeys.internacaoRelatorios(internacaoId) })
    qc.invalidateQueries({ queryKey: queryKeys.internacaoTimeline(internacaoId) })
    qc.invalidateQueries({ queryKey: queryKeys.internacaoDados(internacaoId) })
  }
}

export function useAprovarRelatorio() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { relatorioId: number; internacaoId?: number | null }) => aprovarRelatorio(v.relatorioId),
    onSuccess: (_r, v) => aoMudarAprovacao(qc, v.internacaoId),
  })
}

/** Quem aprova recusa o relatório pendente, com motivo (26/11/2026). */
export function useRecusarRelatorio() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { relatorioId: number; internacaoId?: number | null; motivo: string }) =>
      recusarRelatorio(v.relatorioId, v.motivo),
    onSuccess: (_r, v) => aoMudarAprovacao(qc, v.internacaoId),
  })
}

/** Quem aprova corrige o relatório pendente: salva e aprova no mesmo passo, ou
 *  só salva (`aprovar` false) e ele segue aguardando aprovação. */
export function useEditarRelatorio() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { relatorioId: number; internacaoId?: number | null; aprovar: boolean; rel: RelatorioRapido }) =>
      editarRelatorio(v.relatorioId, v.rel, v.aprovar),
    onSuccess: (_r, v) => aoMudarAprovacao(qc, v.internacaoId),
  })
}

// ── Prorrogação ───────────────────────────────────────────────────────────────
// Catálogos estáticos (acomodação e justificativa): uma busca por sessão. Vazio
// (banco sem a migration) não fica guardado: a próxima abertura busca de novo.
export function useCatalogosProrrogacao(ativo = true) {
  return useQuery({
    queryKey: queryKeys.prorrogacaoCatalogos(),
    queryFn: fetchCatalogosProrrogacao,
    staleTime: (q) => (q.state.data?.acomodacoes.length ? Infinity : 0),
    enabled: ativo,
  })
}

// A negociação finalizada muda a ficha, a timeline e a lista da Visão Geral (17/12/2026).
export function useMarcarNegociacao(internacaoId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { ocorrencia: NegociacaoOcorrencia['ocorrencia']; finalizada: boolean }) =>
      marcarNegociacao(internacaoId, v.ocorrencia, v.finalizada),
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.internacaoDados(internacaoId) }),
      qc.invalidateQueries({ queryKey: queryKeys.internacaoTimeline(internacaoId) }),
      qc.invalidateQueries({ queryKey: queryRoots.dashboard }),
    ]),
  })
}

// Pausar/retomar muda a etiqueta do card em Tarefas e a ficha do paciente.
export function usePausarProrrogacao() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { internacaoId: number; pausada: boolean; data?: string }) =>
      pausarProrrogacao(v.internacaoId, v.pausada, v.data),
    onSuccess: (_r, v) => {
      qc.invalidateQueries({ queryKey: queryKeys.kanban() })
      qc.invalidateQueries({ queryKey: queryKeys.internacaoDados(v.internacaoId) })
      // A pausa e a retomada entram na timeline do paciente (03/12/2026).
      qc.invalidateQueries({ queryKey: queryKeys.internacaoTimeline(v.internacaoId) })
    },
  })
}
