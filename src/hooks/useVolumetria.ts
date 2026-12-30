// Hooks do painel de Volumetria (carga de trabalho por pessoa, coordenadores).
// Toda mutation invalida a query inteira: a carga de UMA pessoa depende de
// parâmetros e vínculos que afetam as outras, então recalcular tudo é o certo.
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { opcoesAutoRefresh } from '../lib/autoRefresh'
import { queryKeys } from '../lib/queryKeys'
import type {
  VolumetriaCompartilharCorpo, VolumetriaDividirCorpo, VolumetriaParametrosCorpo, VolumetriaPayload,
} from '../types/api'
import {
  cancelarDivisao, compartilharHospitais, desvincularOperadora, desvincularPessoa, dividirCarga, fetchAtividade,
  fetchVolumetria, restaurarParametros, salvarParametros, vincularOperadora, vincularPessoa,
  type FiltrosAtividade, type GrupoVolumetria,
} from '../services/volumetria.service'
import { aplicarDivisao } from '../components/volumetria/volumetria.model'

export function useVolumetria() {
  return useQuery({
    queryKey: queryKeys.volumetria(),
    queryFn: fetchVolumetria,
    staleTime: 30_000,
  })
}

function useInvalidarVolumetria() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: queryKeys.volumetria() })
}

/** Otimista: o hospital sai de "sem cobertura" e soma no cartão da pessoa na
 *  hora. Esperar o refetch deixava a linha parada por segundos (o payload
 *  recalcula a fila da rede inteira). O refetch continua, para acertar horas,
 *  nível e regiões, que dependem de conta que só o backend faz. */
function atribuirNoCache(
  dados: VolumetriaPayload, hospitalKey: string, userId: string,
): VolumetriaPayload {
  return {
    ...dados,
    grupos: dados.grupos.map((g) => {
      const pessoa = g.pessoas.find((p) => p.user_id === userId)
      // O Técnico 2 (Contas) cobre as contas do hospital; os demais, os relatórios.
      const lista = pessoa?.demanda === 'contas' ? 'contas_sem_cobertura' : 'sem_cobertura'
      const hosp = g[lista]?.find((h) => h.hospital_key === hospitalKey)
      if (!hosp || !pessoa) return g
      return {
        ...g,
        [lista]: g[lista]?.filter((h) => h.hospital_key !== hospitalKey),
        pessoas: g.pessoas.map((p) => p.user_id !== userId ? p : {
          ...p,
          hospitais_n: p.hospitais_n + 1,
          total_pendencias: (p.total_pendencias ?? 0) + hosp.pendencias,
        }),
      }
    }),
  }
}

export function useVincularVolumetria() {
  const qc = useQueryClient()
  const invalidar = useInvalidarVolumetria()
  return useMutation({
    mutationFn: ({ hospitalKey, userId }: { hospitalKey: string; userId: string }) =>
      vincularPessoa(hospitalKey, userId),
    onMutate: async ({ hospitalKey, userId }) => {
      // Um refetch em voo traria o retrato de antes e desfaria a mudança.
      await qc.cancelQueries({ queryKey: queryKeys.volumetria() })
      const antes = qc.getQueryData<VolumetriaPayload>(queryKeys.volumetria())
      if (antes) qc.setQueryData(queryKeys.volumetria(), atribuirNoCache(antes, hospitalKey, userId))
      return { antes }
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.antes) qc.setQueryData(queryKeys.volumetria(), ctx.antes)
    },
    onSettled: invalidar,
  })
}

export function useDesvincularVolumetria() {
  const invalidar = useInvalidarVolumetria()
  return useMutation({
    mutationFn: ({ hospitalKey, userId }: { hospitalKey: string; userId: string }) =>
      desvincularPessoa(hospitalKey, userId),
    onSuccess: invalidar,
  })
}

/** Otimista como `atribuirNoCache`: a operadora sai de "sem cobertura" (com os
 *  hospitais dela) e entra no cartão da pessoa na hora. Os hospitais e a carga
 *  que ela traz o refetch acerta: dependem do cadastro, que só o backend tem. */
function darOperadoraNoCache(
  dados: VolumetriaPayload, operadoraKey: string, userId: string,
): VolumetriaPayload {
  return {
    ...dados,
    grupos: dados.grupos.map((g) => {
      const pessoa = g.pessoas.find((p) => p.user_id === userId)
      if (!pessoa?.por_operadora) return g
      const sai = g.operadoras_sem_cobertura?.find((o) => o.operadora_key === operadoraKey)
      const cobertos = new Set(sai?.hospitais.map((h) => h.hospital_key) ?? [])
      return {
        ...g,
        sem_cobertura: g.sem_cobertura.filter((h) => !cobertos.has(h.hospital_key)),
        operadoras_sem_cobertura: g.operadoras_sem_cobertura?.filter((o) => o.operadora_key !== operadoraKey),
        operadoras: g.operadoras?.map((o) => o.operadora_key !== operadoraKey
          || o.responsaveis.some((r) => r.user_id === userId) ? o
          : { ...o, responsaveis: [...o.responsaveis, { user_id: userId, nome: pessoa.nome }] }),
        pessoas: g.pessoas.map((p) => p.user_id !== userId ? p : {
          ...p,
          sem_vinculo: false,
          operadoras: [...new Set([...(p.operadoras ?? []), operadoraKey])],
        }),
      }
    }),
  }
}

export function useVincularOperadoraVolumetria() {
  const qc = useQueryClient()
  const invalidar = useInvalidarVolumetria()
  return useMutation({
    mutationFn: ({ operadoraKey, userId }: { operadoraKey: string; userId: string }) =>
      vincularOperadora(operadoraKey, userId),
    onMutate: async ({ operadoraKey, userId }) => {
      await qc.cancelQueries({ queryKey: queryKeys.volumetria() })
      const antes = qc.getQueryData<VolumetriaPayload>(queryKeys.volumetria())
      if (antes) qc.setQueryData(queryKeys.volumetria(), darOperadoraNoCache(antes, operadoraKey, userId))
      return { antes }
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.antes) qc.setQueryData(queryKeys.volumetria(), ctx.antes)
    },
    onSettled: invalidar,
  })
}

export function useDesvincularOperadoraVolumetria() {
  const invalidar = useInvalidarVolumetria()
  return useMutation({
    mutationFn: ({ operadoraKey, userId }: { operadoraKey: string; userId: string }) =>
      desvincularOperadora(operadoraKey, userId),
    onSuccess: invalidar,
  })
}

export function useSalvarParametrosVolumetria() {
  const invalidar = useInvalidarVolumetria()
  return useMutation({
    mutationFn: ({ grupo, corpo }: { grupo: GrupoVolumetria; corpo: VolumetriaParametrosCorpo }) =>
      salvarParametros(grupo, corpo),
    onSuccess: invalidar,
  })
}

export function useRestaurarParametrosVolumetria() {
  const invalidar = useInvalidarVolumetria()
  return useMutation({
    mutationFn: (grupo: GrupoVolumetria) => restaurarParametros(grupo),
    onSuccess: invalidar,
  })
}

/** Otimista pelo mesmo motivo do vínculo: a tela mostra a carga já dividida no
 *  clique, e o refetch depois acerta o que só o backend calcula (pressão). */
export function useDividirCarga() {
  const qc = useQueryClient()
  const invalidar = useInvalidarVolumetria()
  return useMutation({
    mutationFn: (corpo: VolumetriaDividirCorpo) => dividirCarga(corpo),
    onMutate: async (corpo) => {
      await qc.cancelQueries({ queryKey: queryKeys.volumetria() })
      const antes = qc.getQueryData<VolumetriaPayload>(queryKeys.volumetria())
      if (antes) {
        qc.setQueryData<VolumetriaPayload>(queryKeys.volumetria(), {
          ...antes,
          grupos: antes.grupos.map((g) => aplicarDivisao(g, corpo)),
        })
      }
      return { antes }
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.antes) qc.setQueryData(queryKeys.volumetria(), ctx.antes)
    },
    onSettled: invalidar,
  })
}

export function useCancelarDivisao() {
  const invalidar = useInvalidarVolumetria()
  return useMutation({
    mutationFn: (lote: string) => cancelarDivisao(lote),
    onSuccess: invalidar,
  })
}

/** Sem otimismo: o hospital dado conta para quem recebe e para quem já o tinha,
 *  e a conta das duas é do backend. O refetch traz o painel já com o período. */
export function useCompartilharHospitais() {
  const invalidar = useInvalidarVolumetria()
  return useMutation({
    mutationFn: (corpo: VolumetriaCompartilharCorpo) => compartilharHospitais(corpo),
    onSuccess: invalidar,
  })
}

/** Aba "Acontecendo agora": páginas de 50, relidas pelo polling da tela
 *  (lib/autoRefresh). "Carregar mais" pede a página anterior à última linha. */
export function useAtividade(filtros: FiltrosAtividade, ativo: boolean) {
  return useInfiniteQuery({
    queryKey: queryKeys.volumetriaAtividade(filtros),
    queryFn: ({ pageParam }) => fetchAtividade(filtros, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (ultima) => (ultima.mais ? ultima.itens.at(-1)?.id : undefined),
    enabled: ativo,
    ...opcoesAutoRefresh,
    // A lista anterior fica na tela enquanto o filtro novo carrega.
    placeholderData: keepPreviousData,
  })
}
