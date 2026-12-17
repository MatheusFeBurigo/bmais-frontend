// Hooks das notas de atualização.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { invalidarPorEvento } from '../lib/invalidation'
import { queryKeys } from '../lib/queryKeys'
import {
  apagarNota, criarNota, fetchNotasPublicadas, fetchNotasTodas, salvarNota, tirarNotaDoAr,
  type SalvarNota,
} from '../services/notas.service'

// O aviso de nota nova é consultado de toda tela. Publicação é coisa de algumas
// por semana: cinco minutos bastam para ela chegar a quem já está com a tela aberta.
const PUBLICADAS_MS = 5 * 60_000

/** As notas que todos leem, da mais nova para a mais antiga. */
export function useNotasPublicadas(ativo = true) {
  return useQuery({
    queryKey: queryKeys.notasPublicadas(),
    queryFn: fetchNotasPublicadas,
    enabled: ativo,
    refetchInterval: PUBLICADAS_MS,
    staleTime: PUBLICADAS_MS,
    // Acessório, como o aviso de chamado: falhou, a tela segue sem ele.
    retry: false,
  })
}

/** Rascunhos e publicadas: só para quem atende. */
export function useNotasTodas(ativo: boolean) {
  return useQuery({ queryKey: queryKeys.notasTodas(), queryFn: fetchNotasTodas, enabled: ativo })
}

/** Grava a nota: cria (sem `id`) ou corrige, e publica se pedido. */
export function useSalvarNota() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...dados }: SalvarNota & { id: number | null }) =>
      (id == null ? criarNota(dados) : salvarNota(id, dados)),
    onSuccess: () => invalidarPorEvento(qc, 'notaAlterada'),
  })
}

export function useTirarNotaDoAr() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: tirarNotaDoAr, onSuccess: () => invalidarPorEvento(qc, 'notaAlterada') })
}

export function useApagarNota() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: apagarNota, onSuccess: () => invalidarPorEvento(qc, 'notaAlterada') })
}
