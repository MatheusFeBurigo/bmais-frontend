// Hooks de estado de servidor do domínio "dashboard".
//
// Casam a queryKey canônica (lib/queryKeys) com o serviço (services/dashboard).
// A tela consome useDashboard/useSidebar e recebe o resultado do React Query já
// pronto — sem montar queryKey, sem chamar apiFetch, sem conhecer o endpoint.

import { useCallback } from 'react'
import { useIntencao } from './useIntencao'
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { queryKeys, queryRoots } from '../lib/queryKeys'
import { opcoesAutoRefresh } from '../lib/autoRefresh'
import {
  fetchDashboard,
  fetchDashboardOverview,
  fetchIdsDaLista,
  fetchSidebar,
  getSidebarCache,
  SEM_FILTROS,
  type DashboardParams,
  type EscopoPacientes,
} from '../services/dashboard.service'

/**
 * Panorama de TODAS as operadoras num único disparo (stats + hospitais). Alimenta
 * os KPIs e o seletor de qualquer operadora sem 1 request por operadora.
 * Revalida sozinho (polling com a aba visível + foco/reconexão — lib/autoRefresh)
 * para refletir ajustes feitos FORA desta aba: upload de outro analista, relatório
 * do técnico, cron. Mutações locais seguem pela invalidação por evento.
 */
export function useDashboardOverview(escopo: EscopoPacientes = '') {
  return useQuery({
    queryKey: queryKeys.dashboardOverview(escopo),
    queryFn: () => fetchDashboardOverview(escopo),
    // Trocar "Minha área" ↔ "Todos os pacientes" mantém o panorama anterior na
    // tela até o novo chegar, como a troca de operadora faz com a lista.
    placeholderData: keepPreviousData,
    ...opcoesAutoRefresh,
  })
}

const chaveDaLista = ({ operadora, filtro, hospital = '', escopo = '', filtros = SEM_FILTROS, pagina = 1 }: DashboardParams) =>
  queryKeys.dashboard(operadora, filtro, hospital, escopo, { ...filtros, pagina })

/** Uma página da lista do Painel, com os filtros aplicados no servidor. */
export function useDashboard(params: DashboardParams) {
  return useQuery({
    queryKey: chaveDaLista(params),
    queryFn: () => fetchDashboard(params),
    // Ao trocar de operadora, mantém os dados da anterior visíveis enquanto a
    // nova carrega — evita o "flash" de tela vazia na navegação por operadora.
    placeholderData: keepPreviousData,
    // Mesma política de revalidação automática do panorama (staleTime incluído):
    // renavegar dentro do intervalo serve o cache na hora; o polling e o foco da
    // aba trazem ajustes feitos por fora; a invalidação por evento (dadosAlterados,
    // relatorioAdicionado…) segue refazendo o fetch nas mutações desta aba.
    ...opcoesAutoRefresh,
    // Busca é uma consulta pontual: procura uma vez, sem se repetir sozinha.
    refetchInterval: params.filtros?.busca.trim() ? false : opcoesAutoRefresh.refetchInterval,
  })
}

/** Todos os pacientes da lista filtrada, para a exportação (só com `ativo`). */
export function useIdsDaLista(params: DashboardParams, ativo: boolean) {
  return useQuery({
    queryKey: [...chaveDaLista(params), 'ids'],
    queryFn: () => fetchIdsDaLista(params),
    enabled: ativo,
  })
}

/**
 * Pré-carrega em segundo plano a lista de uma operadora, com a mesma chave de
 * useDashboard: quem para o mouse nela no menu já encontra a lista pronta ao
 * clicar.
 */
export function usePrefetchDashboard() {
  const qc = useQueryClient()
  return useIntencao(useCallback((params: DashboardParams) => {
    qc.prefetchQuery({
      queryKey: chaveDaLista(params),
      queryFn: () => fetchDashboard(params),
      staleTime: opcoesAutoRefresh.staleTime,
    })
  }, [qc]))
}

export function useSidebar() {
  // Hidrata da persistência (localStorage) para a Sidebar já pintar operadoras e
  // badge na 1ª renderização após um reload — sem o "flash vazio". initialData
  // fica disponível de imediato; initialDataUpdatedAt=0 marca-o como velho para
  // o React Query revalidar em background (o /sidebar continua a fonte de verdade).
  return useQuery({
    queryKey: queryKeys.sidebar(),
    queryFn: fetchSidebar,
    // A Sidebar fica montada em todas as telas: o polling daqui mantém as
    // contagens/alertas por operadora acompanhando o backend no app inteiro
    // (é o payload mais barato — cacheado globalmente no servidor).
    ...opcoesAutoRefresh,
    initialData: getSidebarCache() ?? undefined,
    initialDataUpdatedAt: 0,
  })
}

/**
 * Atualiza a Visão Geral inteira: invalida (e refaz) as TRÊS queries que a
 * compõem — o detalhe (`dashboard`), o panorama de KPIs/hospitais
 * (`dashboard-overview`) e a sidebar (`sidebar`). O botão "Atualizar" antes só
 * refazia o detalhe (`refetch` da lista), deixando KPIs e "N internados" com o
 * valor cacheado. `refetchType: 'active'` refaz na hora só o que está montado.
 * Devolve a Promise para a UI marcar "Atualizando…" até tudo voltar.
 */
export function useAtualizarVisaoGeral() {
  const qc = useQueryClient()
  return useCallback(() => {
    return Promise.all([
      qc.invalidateQueries({ queryKey: queryRoots.dashboard }),
      qc.invalidateQueries({ queryKey: queryRoots.dashboardOverview }),
      qc.invalidateQueries({ queryKey: queryRoots.sidebar }),
    ])
  }, [qc])
}
