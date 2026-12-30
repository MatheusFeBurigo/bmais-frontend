// Serviço das notas de atualização: o que foi publicado na plataforma. Todos leem
// as publicadas; quem atende os chamados escreve, publica e tira do ar.
import { apiFetch } from '../api/client'
import type { NotaPublicada } from './chamados.service'

/** Um chamado ou uma tarefa do quadro (`interno`) que a nota conta. */
export interface CartaoDaNota {
  id: number
  assunto: string
  autor_nome: string | null
  criado_em: string
  interno?: boolean
}

export interface NotaAtualizacao {
  id: number
  titulo: string
  texto: string
  situacao: 'rascunho' | 'publicada'
  criada_em: string
  atualizada_em: string
  publicada_em: string | null
  /** Os módulos do Progresso em que ela vira atividade, uma em cada (`id` em
   *  progresso/dados.ts). */
  modulo_ids: string[]
  /** Vazio na nota avulsa. */
  chamados: CartaoDaNota[]
}

export interface SalvarNota {
  titulo: string
  texto: string
  publicar: boolean
  /** Ao menos um para publicar. */
  modulo_ids: string[]
  chamado_ids: number[]
}

export function fetchNotasPublicadas(): Promise<{ notas: NotaPublicada[] }> {
  return apiFetch('/notas-atualizacao')
}

export function fetchNotasTodas(): Promise<{ notas: NotaAtualizacao[] }> {
  return apiFetch('/notas-atualizacao/todas')
}

export function criarNota(dados: SalvarNota): Promise<{ nota: NotaAtualizacao }> {
  return apiFetch('/notas-atualizacao', { method: 'POST', body: dados })
}

export function salvarNota(id: number, dados: SalvarNota): Promise<{ nota: NotaAtualizacao }> {
  return apiFetch(`/notas-atualizacao/${id}`, { method: 'PUT', body: dados })
}

export function tirarNotaDoAr(id: number): Promise<{ nota: NotaAtualizacao }> {
  return apiFetch(`/notas-atualizacao/${id}/tirar-do-ar`, { method: 'POST' })
}

export function apagarNota(id: number): Promise<void> {
  return apiFetch(`/notas-atualizacao/${id}`, { method: 'DELETE' })
}
