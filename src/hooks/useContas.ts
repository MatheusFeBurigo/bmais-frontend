// Contas: por enquanto só o Controle de Alto Fluxo (29/12/2026, chamado #43).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys, queryRoots } from '../lib/queryKeys'
import { fetchAltoFluxo, marcarAltoFluxo } from '../services/contas.service'

const RECARGA_MS = 60_000

/** As contas de alto fluxo do Técnico 2 (Contas). */
export function useAltoFluxo(ativo = true) {
  return useQuery({
    queryKey: queryKeys.contasAltoFluxo(), queryFn: fetchAltoFluxo, enabled: ativo,
    staleTime: RECARGA_MS, refetchInterval: 2 * RECARGA_MS, refetchOnWindowFocus: true,
  })
}

export function useMarcarAltoFluxo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { contaId: number; concluida: boolean }) => marcarAltoFluxo(v.contaId, v.concluida),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryRoots.contas }),
  })
}
