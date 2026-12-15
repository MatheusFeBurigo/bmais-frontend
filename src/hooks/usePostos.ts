// Hooks dos postos de cada auditor (0066): a ficha do auditor e a aba "Agenda por
// hospital" de Operações, e a leitura da tela Auditores.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys, queryRoots } from '../lib/queryKeys'
import {
  adicionarAoAuditor, ajustarNoHospital, desfazerPosto, encerrarNoHospital, encerrarPosto, fetchAgendaDoAuditor,
  fetchPostos, fetchPostosDaFicha, fetchServicosDosAuditores, lancarPosto, trocarNoHospital, trocarPosto,
  type ItemPosto, type NovoPosto, type NovosPostos, type TipoDia,
} from '../services/postos.service'

const LISTA_MS = 30_000

export function usePostos() {
  return useQuery({
    queryKey: queryKeys.postos(),
    queryFn: fetchPostos,
    staleTime: LISTA_MS,
    refetchOnWindowFocus: true,
  })
}

/** Os serviços de cada auditor, para a lista de Auditores (coluna Serviços). */
export function useServicosDosAuditores() {
  return useQuery({
    queryKey: queryKeys.postosServicos(),
    queryFn: fetchServicosDosAuditores,
    staleTime: LISTA_MS,
  })
}

/** A agenda de um auditor na ficha: serviços, produção do mês e hospitais. */
export function useAgendaDoAuditor(id: number) {
  return useQuery({
    queryKey: queryKeys.postosDoAuditor(id),
    queryFn: () => fetchAgendaDoAuditor(id),
    staleTime: LISTA_MS,
    enabled: id > 0,
  })
}

/** Os postos do auditor na ficha de Operações (valendo, vão começar, encerrados). */
export function usePostosDaFicha(id: number | null) {
  return useQuery({
    queryKey: queryKeys.postosDaFicha(id ?? 0),
    queryFn: () => fetchPostosDaFicha(id ?? 0),
    staleTime: LISTA_MS,
    enabled: !!id && id > 0,
  })
}

// O posto muda o que Fechamentos sugere (o médico e o enfermeiro do posto P), a
// escala que Operações mostra (lista e ficha) e o que a tela Auditores lê: invalida
// as raízes de todas.
function useEscrita<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryRoots.postos })
      qc.invalidateQueries({ queryKey: queryRoots.fechamentos })
      qc.invalidateQueries({ queryKey: queryRoots.equipe })
      qc.invalidateQueries({ queryKey: ['prof'] })
    },
  })
}

export function useLancarPosto() {
  return useEscrita((body: NovoPosto) => lancarPosto(body))
}

export function useTrocarPosto() {
  return useEscrita((v: { id: number; profissional_id: number; a_partir_de: string; motivo: string | null }) =>
    trocarPosto(v.id, { profissional_id: v.profissional_id, a_partir_de: v.a_partir_de, motivo: v.motivo }))
}

export function useEncerrarPosto() {
  return useEscrita((v: { id: number; ultimo_dia: string; motivo: string | null }) =>
    encerrarPosto(v.id, { ultimo_dia: v.ultimo_dia, motivo: v.motivo }))
}

export function useDesfazerPosto() {
  return useEscrita((id: number) => desfazerPosto(id))
}

// ── A ficha do auditor em Operações (01/12/2026) ──

export function useAdicionarAoAuditor(id: number) {
  return useEscrita((body: NovosPostos) => adicionarAoAuditor(id, body))
}

export function useAjustarNoHospital(id: number) {
  return useEscrita((body: { ids: number[]; desejados: (ItemPosto & { servico: string })[]; a_partir_de: string;
    tipo_dia: TipoDia | null; mudar_tipo_dia?: boolean }) => ajustarNoHospital(id, body))
}

export function useTrocarNoHospital(id: number) {
  return useEscrita((body: { ids: number[]; profissional_id: number; a_partir_de: string; motivo: string | null }) =>
    trocarNoHospital(id, body))
}

export function useEncerrarNoHospital(id: number) {
  return useEscrita((body: { ids: number[]; ultimo_dia: string; motivo: string | null }) => encerrarNoHospital(id, body))
}
