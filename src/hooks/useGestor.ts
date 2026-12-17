// Hook de estado de servidor do domínio "gestor".
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { queryKeys } from '../lib/queryKeys'
import { opcoesAutoRefresh } from '../lib/autoRefresh'
import { fetchGestor, fetchGestorPacientes, type GestorParams, type RecorteLista } from '../services/gestor.service'

/** `ativo` falso (aba Senhas do Gestor, que tem as próprias consultas): não busca nem repete a busca a cada
 *  intervalo; ao voltar para as abas de pacientes, o cache aparece na hora e se atualiza se estiver velho. */
export function useGestor(params: GestorParams, ativo = true) {
  return useQuery({
    enabled: ativo,
    queryKey: queryKeys.gestor(
      params.data ?? '', params.operadora ?? '', params.hospital ?? '', params.regiao ?? '',
      params.janela ?? '30d', params.inicio ?? '', params.fim ?? '',
    ),
    queryFn: () => fetchGestor(params),
    // Ao trocar o dia/filtros a queryKey muda; sem isto o react-query zera `data`
    // e a tela "recarrega" (pisca o loading). keepPreviousData mantém o painel
    // anterior visível durante o refetch — a troca vira uma transição suave.
    placeholderData: keepPreviousData,
    // 18/11/2026: o painel ficava parado quando outra pessoa aprovava um
    // relatório com home care, prorrogação ou folha rosa (a invalidação por
    // evento só cobre esta aba). Agora segue a mesma política da Visão Geral.
    ...opcoesAutoRefresh,
  })
}

/** A lista de pacientes do painel. Separada dos números: escolher uma faixa ou pedir
 *  mais linhas busca só ela, e os gráficos ficam como estão. */
export function useGestorPacientes(params: GestorParams, recorte: RecorteLista, ativo: boolean) {
  return useQuery({
    enabled: ativo,
    queryKey: queryKeys.gestorPacientes(
      params.data ?? '', params.operadora ?? '', params.hospital ?? '', params.regiao ?? '',
      params.inicio ?? '', params.fim ?? '', recorte.faixa, recorte.situacao, recorte.limite,
    ),
    queryFn: () => fetchGestorPacientes(params, recorte),
    placeholderData: keepPreviousData,
    ...opcoesAutoRefresh,
  })
}
