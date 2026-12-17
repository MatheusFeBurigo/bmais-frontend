// Serviço de dados do domínio "chamados" (dúvidas ao suporte, abertas pela Ajuda).
//
// O servidor já devolve cada chamado do ponto de vista de quem pede: `meu`,
// `nao_lido` e `minha` (em cada mensagem) vêm resolvidos. A tela não conhece o
// id do usuário nem decide quem é suporte: lê `atende` da listagem.
import { apiBlob, apiFetch, apiUpload } from '../api/client'
import type { UserRole } from '../types/api'

/** `aberto` aguarda o suporte; `respondido` aguarda quem abriu. A conversa
 *  termina como `encerrado` (o suporte a deu por concluída) ou `cancelado`
 *  (quem abriu desistiu). */
export type StatusChamado = 'aberto' | 'respondido' | 'encerrado' | 'cancelado'

export interface Chamado {
  id: number
  assunto: string
  status: StatusChamado
  autor_nome: string | null
  autor_email: string | null
  autor_role: UserRole | null
  criado_em: string
  atualizado_em: string
  encerrado_em: string | null
  /** Começo da última mensagem da conversa. */
  previa: string | null
  /** Aberto por quem está lendo. */
  meu: boolean
  /** Há mensagem do outro lado que quem está lendo ainda não abriu. */
  nao_lido: boolean
  /** O que quem está lendo pode fazer com este chamado agora. Encerrar é só do
   *  suporte; cancelar é de quem abriu (e do suporte). */
  pode_encerrar: boolean
  pode_cancelar: boolean
  pode_reabrir: boolean
  /** Em que ponto está o trabalho. Quem abriu vê; só quem atende muda. Ausente
   *  enquanto o servidor for o de antes do quadro. */
  etapa?: EtapaChamado
  etapa_em?: string | null
  /** Só para quem atende: quantos arquivos a conversa tem, a nota de atualização
   *  que saiu dela e se é uma tarefa do quadro, e não o chamado de alguém. */
  n_anexos?: number
  nota_id?: number | null
  interno?: boolean
}

/** As colunas do quadro, na ordem do trabalho (ETAPAS no servidor). */
export type EtapaChamado = 'recebido' | 'em_andamento' | 'feito' | 'liberado'

export interface AnexoChamado {
  id: number
  nome: string
  tamanho: number
  /** O navegador mostra sozinho: vira miniatura. */
  imagem: boolean
}

export interface MensagemChamado {
  id: number
  texto: string
  autor_nome: string | null
  autor_role: UserRole | null
  do_suporte: boolean
  /** Escrita por quem está lendo. */
  minha: boolean
  criado_em: string
  /** Ausente enquanto o servidor for o de antes dos anexos. */
  anexos?: AnexoChamado[]
}

export interface ListaChamados {
  /** Quem lê faz parte do suporte (vê os chamados de todos). */
  atende: boolean
  chamados: Chamado[]
}

export interface ConversaChamado {
  chamado: Chamado
  mensagens: MensagemChamado[]
  /** A nota publicada que saiu deste chamado. */
  nota?: NotaPublicada | null
}

/** O que todos leem de uma nota de atualização. */
export interface NotaPublicada {
  id: number
  titulo: string
  texto: string
  publicada_em: string
}

export function fetchChamados(): Promise<ListaChamados> {
  return apiFetch<ListaChamados>('/chamados')
}

export function fetchChamadosNaoLidos(): Promise<{ nao_lidos: number }> {
  return apiFetch<{ nao_lidos: number }>('/chamados/nao-lidos')
}

/** A conversa inteira. Buscar já marca como lida no servidor. */
export function fetchConversa(id: number): Promise<ConversaChamado> {
  return apiFetch<ConversaChamado>(`/chamados/${id}`)
}

export function abrirChamado(
  assunto: string, mensagem: string, anexos: number[],
): Promise<{ chamado: Chamado }> {
  return apiFetch('/chamados', { method: 'POST', body: { assunto, mensagem, anexos } })
}

export function responderChamado(
  id: number, texto: string, anexos: number[],
): Promise<{ chamado: Chamado; mensagem: MensagemChamado }> {
  return apiFetch(`/chamados/${id}/mensagens`, { method: 'POST', body: { texto, anexos } })
}

/** Sobe um arquivo, que fica solto até a mensagem que leva o id dele. */
export function enviarAnexo(arquivo: File): Promise<{ anexo: AnexoChamado }> {
  const form = new FormData()
  form.append('arquivo', arquivo)
  return apiUpload('/chamados/anexos', form)
}

export const caminhoDoAnexo = (id: number) => `/chamados/anexos/${id}`

export function fetchImagemAnexo(id: number): Promise<Blob> {
  return apiBlob(caminhoDoAnexo(id))
}

/** Tarefa de quem atende, direto no quadro. */
export function criarTarefa(
  titulo: string, detalhes: string, anexos: number[],
): Promise<{ chamado: Chamado }> {
  return apiFetch('/chamados/tarefas', { method: 'POST', body: { titulo, detalhes, anexos } })
}

export function editarTarefa(id: number, titulo: string, detalhes: string): Promise<{ chamado: Chamado }> {
  return apiFetch(`/chamados/tarefas/${id}`, { method: 'PUT', body: { titulo, detalhes } })
}

/** Muda o chamado de coluna no quadro de quem atende. */
export function moverChamado(id: number, etapa: EtapaChamado): Promise<{ chamado: Chamado }> {
  return apiFetch(`/chamados/${id}/etapa`, { method: 'POST', body: { etapa } })
}

export function encerrarChamado(id: number): Promise<{ chamado: Chamado }> {
  return apiFetch(`/chamados/${id}/encerrar`, { method: 'POST' })
}

export function cancelarChamado(id: number): Promise<{ chamado: Chamado }> {
  return apiFetch(`/chamados/${id}/cancelar`, { method: 'POST' })
}

export function reabrirChamado(id: number): Promise<{ chamado: Chamado }> {
  return apiFetch(`/chamados/${id}/reabrir`, { method: 'POST' })
}
