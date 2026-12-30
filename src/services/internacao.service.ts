// Serviço de dados do domínio "internação" (detalhe do paciente no drawer).
import { apiDownload, apiFetch } from '../api/client'
import type { FolhaPortoValores } from '../components/porto/folhaPorto.model'
import type { MotivoAlta } from '../lib/motivoAlta'
import type {
  CatalogosProrrogacao, Cid, FolhaRosa, HomecareRelatorio, InternacaoCids, InternacaoDados,
  InternacaoRelatorios, InternacaoTimeline, NegociacaoOcorrencia, PedidoProrrogacao, ProcedimentoTuss, ResultadoEvento, SugestaoPessoa,
} from '../types/api'

export interface RelatorioRapido {
  data_visita: string
  medico: string
  descricao: string
  /** Códigos dos CIDs DO PACIENTE que o relatório trata. O backend recusa
   *  código que o paciente não tem. */
  cids?: string[]
  autor?: string
  /** Pedido de prorrogação: só a ficha "Detalhes" envia. */
  prorrogacao?: PedidoProrrogacao
  /** Folha rosa: só a ficha "Detalhes" envia. */
  folha_rosa?: FolhaRosa
  /** Relatório completo (0054): só a modal da ficha "Detalhes" envia. */
  detalhes?: PedidoDetalhes
}

/** O que a modal manda do relatório completo. Quantidades em texto, como no
 *  campo; o nome do procedimento o backend tira do catálogo TUSS. */
export interface PedidoDetalhes {
  carater: string
  tipo_internacao: string
  acomodacoes: { acomodacao: string; data_entrada: string; data_saida: string }[]
  enfermeiro: string
  analise: string
  cid_principal: string
  procedimentos: { codigo: string; qtde: string; data: string }[]
  alto_custo: { tipo: string; medicacao: string; dose: string; data_inicio: string; data_fim: string }[]
  evento_adverso: { data: string; descricao: string } | null
  glosas: { acomodacao: string; diarias: string; data_inicio: string; data_fim: string }[]
  medicacoes_negadas: { nome: string; qtde: string; unidade: string; data_inicio: string; data_fim: string }[]
  procedimentos_negados: { codigo: string; qtde: string; data: string }[]
  trocas_procedimento: { codigo_de: string; codigo_para: string; data: string }[]
  /** Home care (13/11/2026): só quando marcado; sem ele, ausente. */
  homecare?: HomecareRelatorio
}

/** Dados completos de uma internação (histórico, relatórios, eventos). */
export function fetchInternacaoDados(id: number): Promise<InternacaoDados> {
  return apiFetch<InternacaoDados>(`/internacao/${id}/dados`)
}

/** Timeline cronológica da internação (admissão, relatórios, alta, pendências). */
export function fetchInternacaoTimeline(id: number): Promise<InternacaoTimeline> {
  return apiFetch<InternacaoTimeline>(`/internacao/${id}/timeline`)
}

/** Internações que podem ser do mesmo paciente (só o nome bate). */
export function fetchSugestoesPessoa(id: number): Promise<{ sugestoes: SugestaoPessoa[] }> {
  return apiFetch(`/internacao/${id}/pessoa/sugestoes`)
}

/** "É o mesmo paciente" junta as internações na ficha; "Não é" só encerra. */
export function responderSugestaoPessoa(id: number, sugestaoId: number, confirmar: boolean) {
  return apiFetch(`/internacao/${id}/pessoa/sugestoes/${sugestaoId}`, {
    method: 'POST', body: { confirmar },
  })
}

/** Tira outra internação da ficha deste paciente (o vínculo juntou gente diferente). */
export function desvincularPessoa(id: number, outraId: number) {
  return apiFetch(`/internacao/${id}/pessoa/desvincular`, {
    method: 'POST', body: { internacao_id: outraId },
  })
}

/** Relatórios da internação (com anexo, autoria e data/hora do anexo). */
export function fetchInternacaoRelatorios(id: number): Promise<InternacaoRelatorios> {
  return apiFetch<InternacaoRelatorios>(`/internacao/${id}/relatorios`)
}

/** Baixa o documento anexado a um relatório. O backend redireciona (307) para uma
 *  signed URL de vida curta no Storage; o fetch autenticado segue o redirect. */
export function baixarAnexoRelatorio(relatorioId: number, nomeArquivo: string): Promise<void> {
  return apiDownload(`/relatorio/${relatorioId}/arquivo`, nomeArquivo)
}

// Campos que o backend aceita editar (espelha CAMPOS_EDITAVEIS no repositório).
// Mantê-los tipados evita enviar chaves que o backend descartaria silenciosamente.
export interface InternacaoEdicao {
  nome?: string
  /** Senha de autorização: identifica o paciente nos censos sem coluna de nome. */
  senha?: string
  atendimento?: string
  /** Número do paciente na operadora, lido do censo (migration 0028). */
  carteirinha?: string
  data_entrada?: string
  hora_entrada?: string
  data_alta?: string
  hora_alta?: string
  tipo_leito?: string
  leito_codigo?: string
  especialidade?: string
  convenio?: string
  /** Operadora que rege o paciente. Corrigir só o `convenio` troca o texto e
   *  deixa o paciente na operadora errada: as regras de avaliação (dias_uti,
   *  prazo de relatório) saem daqui. É a key do cadastro, não o nome. */
  operadora_key?: string
  categoria?: string
  diagnostico?: string
  medico?: string
  idade?: string
  sexo?: string
  rn?: string
  status?: string
  obs?: string
}

/** Edita os dados de uma internação. Autoria é derivada do usuário logado no backend.
 *  `conferencia`: a edição vem da conferência do envio de censo, aberta a quem envia. */
export function editarInternacao(id: number, mudancas: InternacaoEdicao, conferencia = false): Promise<{
  atualizado?: boolean
  campos_alterados?: string[]
  mensagem?: string
}> {
  return apiFetch(`/internacao/${id}/editar${conferencia ? '?conferencia=true' : ''}`, { method: 'POST', body: mudancas })
}

/** Apaga uma internação de vez. IRREVERSÍVEL — leva junto relatórios, eventos e
 *  análises daquele paciente (cascata no banco). Só admin; fora do escopo de
 *  hospitais do usuário responde 404. */
export function excluirInternacao(id: number): Promise<{
  ok?: boolean
  nome?: string | null
  atendimento?: string | null
  /** A ficha que foi apagada, para a tela poder DESFAZER (recria o paciente).
   *  Sem `id`/carimbos de censo: recriar gera um registro novo. */
  ficha?: Record<string, unknown>
}> {
  return apiFetch(`/internacao/${id}`, { method: 'DELETE' })
}

/** Tira um paciente da lista de UM censo, sem apagá-lo do sistema.
 *
 *  É o X da conferência do envio. O backend decide o que fazer pela origem do
 *  registro: se o censo CRIOU a internação, ela é apagada (sem o envio não
 *  existiria); se ela já existia, FICA — com relatórios e histórico intactos — e
 *  só a presença dela naquele censo sai.
 *
 *  `apagado` diz qual dos dois aconteceu, e é o que decide se a tela oferece
 *  desfazer (só o caminho que apagou devolve `ficha`). */
export function removerPacienteDoCenso(censoId: number, internacaoId: number): Promise<{
  ok?: boolean
  /** `true` = a ficha saiu do sistema; `false` = só saiu da lista deste censo. */
  apagado?: boolean
  nome?: string | null
  atendimento?: string | null
  mensagem?: string
  /** Só quando `apagado`: a ficha para recriar o paciente. */
  ficha?: Record<string, unknown>
}> {
  return apiFetch(`/censo/${censoId}/paciente/${internacaoId}`, { method: 'DELETE' })
}

/** Recria um paciente apagado há pouco — o desfazer da exclusão. Recebe a `ficha`
 *  que `excluirInternacao` devolveu. Ganha id NOVO; relatórios e histórico não
 *  voltam (caíram por cascata). Só admin. */
export function restaurarInternacao(ficha: Record<string, unknown>): Promise<{
  ok?: boolean
  internacao_id?: number
  ja_existia?: boolean
}> {
  return apiFetch('/internacoes/restaurar', { method: 'POST', body: ficha })
}

/** `removerPacienteDoCenso` para vários pacientes do mesmo censo: o "descartar
 *  por convênio" da conferência do envio. Mesma regra por paciente (quem nasceu
 *  deste censo e só consta nele sai do sistema; o resto só sai da lista). Os
 *  `convenios` só vão para a trilha de auditoria. Só admin. */
export function removerPacientesDoCenso(censoId: number, internacoes: number[],
                                        convenios: string[] = []): Promise<{
  ok?: boolean
  /** Saíram do sistema; a `ficha` é o que o desfazer recria. */
  apagados?: { internacao_id: number; nome?: string | null; atendimento?: string | null
               ficha: Record<string, unknown> }[]
  /** Só saíram da lista. `origem` é como constavam no censo (o desfazer religa
   *  assim); null = não constavam nele. */
  desvinculados?: { internacao_id: number; nome?: string | null; atendimento?: string | null
                    origem?: 'novo' | 'atualizado' | null }[]
  /** Não puderam sair (inexistentes ou fora do escopo). */
  falhas?: { internacao_id: number; erro: string }[]
}> {
  return apiFetch(`/censo/${censoId}/pacientes/remover`, {
    method: 'POST', body: { internacoes, convenios },
  })
}

/** O desfazer do descarte: devolve os pacientes à lista do censo. As fichas
 *  excluídas voltam antes, por `restaurarInternacao` (id novo, `origem: 'novo'`).
 *  Só admin. */
export function religarPacientesAoCenso(censoId: number, internacoes: {
  internacao_id: number; origem: 'novo' | 'atualizado'
}[]): Promise<{ ok?: boolean; religados?: number; falhas?: number[] }> {
  return apiFetch(`/censo/${censoId}/pacientes/religar`, {
    method: 'POST', body: { internacoes },
  })
}

/** Registra um relatório rápido a partir do drawer do paciente. */
export function registrarRelatorioRapido(id: number, rel: RelatorioRapido): Promise<unknown> {
  return apiFetch(`/internacao/${id}/relatorio-rapido`, {
    method: 'POST',
    body: { autor: 'operador', ...rel },
  })
}

/** O mesmo registro com um documento anexado (07/12/2026): foto ou PDF, até
 *  25 MB. A rota é multipart: o corpo JSON vai no campo `dados`. */
export function registrarRelatorioComAnexo(id: number, rel: RelatorioRapido, arquivo: File): Promise<unknown> {
  const fd = new FormData()
  fd.append('dados', JSON.stringify({ autor: 'operador', ...rel }))
  fd.append('arquivo', arquivo)
  return apiFetch(`/internacao/${id}/relatorio-com-anexo`, {
    method: 'POST',
    body: fd,
  })
}

/** Quem aprova corrige o relatório pendente: com `aprovar`, aprova no mesmo
 *  passo; sem, só salva e ele segue pendente (21/10/2026). O conteúdo inteiro
 *  vai, como no registro. A rota é multipart (o corpo JSON no campo `dados`);
 *  o documento que o relatório já tem continua com ele. */
export function editarRelatorio(relatorioId: number, rel: RelatorioRapido, aprovar: boolean): Promise<unknown> {
  const fd = new FormData()
  fd.append('dados', JSON.stringify(rel))
  return apiFetch(`/relatorio/${relatorioId}/${aprovar ? 'editar-aprovar' : 'editar'}`, {
    method: 'POST',
    body: fd,
  })
}

/** O formulário de prorrogação da Porto em PDF, no formato do modelo dela, com
 *  os valores da folha (22/10/2026: o formulário sai do sistema, não entra). */
export function exportarFormularioPorto(folha: FolhaPortoValores, nomeArquivo: string): Promise<void> {
  return apiDownload('/formulario-porto', nomeArquivo, folha)
}

/** Acomodações e justificativas da prorrogação (catálogos estáticos). */
export function fetchCatalogosProrrogacao(): Promise<CatalogosProrrogacao> {
  return apiFetch<CatalogosProrrogacao>('/prorrogacao/catalogos')
}

/** Procedimentos TUSS do relatório completo: por código ou nome, mais usados primeiro. */
export function buscarTuss(q: string): Promise<{ itens: ProcedimentoTuss[] }> {
  return apiFetch<{ itens: ProcedimentoTuss[] }>(`/tuss?${new URLSearchParams({ q })}`)
}

/** Pausa ou retoma a prorrogação vigente do paciente (tabela em Tarefas). */
/** Pausar a partir de `data` ou retomar (volta a contar em `data`); sem data, hoje. */
export function pausarProrrogacao(internacaoId: number, pausada: boolean, data?: string): Promise<unknown> {
  return apiFetch(`/internacao/${internacaoId}/prorrogacao/pausa`, {
    method: 'POST', body: { pausada, ...(data ? { data } : {}) },
  })
}

/** Finaliza ou reabre a negociação do evento adverso ou da prorrogação pausada. */
export function marcarNegociacao(
  internacaoId: number, ocorrencia: NegociacaoOcorrencia['ocorrencia'], finalizada: boolean,
  resultado?: ResultadoEvento, valor?: number | null,
): Promise<unknown> {
  return apiFetch(`/internacao/${internacaoId}/negociacao`, {
    method: 'POST', body: { ocorrencia, finalizada, ...(resultado ? { resultado } : {}), ...(valor ? { valor } : {}) },
  })
}

/** Comentário na ficha (22/12/2026): vai para a timeline, que só a equipe interna lê. */
export function registrarComentario(internacaoId: number, texto: string): Promise<unknown> {
  return apiFetch(`/internacao/${internacaoId}/comentario`, { method: 'POST', body: { texto } })
}

/** A mesma anotação com um documento, foto ou PDF (29/12/2026). */
export function registrarComentarioComAnexo(internacaoId: number, texto: string, arquivo: File): Promise<unknown> {
  const fd = new FormData()
  fd.append('texto', texto)
  fd.append('arquivo', arquivo)
  return apiFetch(`/internacao/${internacaoId}/comentario-com-anexo`, { method: 'POST', body: fd })
}

/** Exclui uma anotação (pelo evento) ou um relatório duplicado, com o motivo. */
export function excluirRegistro(tipo: 'anotacao' | 'relatorio', id: number, motivo: string): Promise<unknown> {
  return apiFetch(`/${tipo === 'anotacao' ? 'comentario' : 'relatorio'}/${id}/excluir`, {
    method: 'POST', body: { motivo },
  })
}

/** Baixa o documento de uma anotação da timeline. */
export function baixarAnexoComentario(eventoId: number, nomeArquivo: string): Promise<void> {
  return apiDownload(`/comentario/${eventoId}/arquivo`, nomeArquivo)
}

/** O técnico aprova o relatório pendente: ele passa a valer como visita. */
export function aprovarRelatorio(relatorioId: number): Promise<unknown> {
  return apiFetch(`/relatorio/${relatorioId}/aprovar`, { method: 'POST' })
}

/**
 * Agenda a visita. `data` é ISO (AAAA-MM-DD) e precisa ser hoje ou futura: para
 * uma visita que já aconteceu o caminho é `registrarRelatorioRapido`. `medico`
 * (de QUEM é a visita) e `hora` ("HH:MM") são obrigatórios — o backend recusa
 * sem os dois. Move o card do paciente para a coluna "Aguardando visita".
 */
export function agendarVisita(id: number, data: string, medico: string, hora: string): Promise<unknown> {
  return apiFetch(`/internacao/${id}/visita-agendada`, {
    method: 'POST',
    body: { data, medico, hora },
  })
}

/** Desfaz o agendamento: o card volta para a fila de "Sem relatório". */
export function desmarcarVisita(id: number): Promise<unknown> {
  return apiFetch(`/internacao/${id}/visita-agendada`, { method: 'DELETE' })
}

/** Dá alta ao paciente. `data` é ISO, entre a internação e hoje; `hora`
 *  ("HH:MM") é opcional. Cancela a visita agendada, se houver. */
export function darAlta(id: number, data: string, hora: string, motivo: MotivoAlta): Promise<unknown> {
  // O home care não vai mais na alta (13/11/2026): é registrado no relatório.
  return apiFetch(`/internacao/${id}/alta`, { method: 'POST', body: { data, hora, motivo } })
}

/** Devolve o paciente ao leito. Só vale para alta manual ou inferida: a que veio
 *  do censo do hospital o backend recusa (409). */
export function desfazerAlta(id: number): Promise<unknown> {
  return apiFetch(`/internacao/${id}/alta`, { method: 'DELETE' })
}

/** Uma página do catálogo CID-10, em ordem de código. */
export interface PaginaCid {
  itens: Cid[]
  /** Há página seguinte: peça de novo com `inicio` somado do que já veio. */
  tem_mais: boolean
}

// Itens por página da lista de CIDs. É também o teto que o backend aceita.
const PAGINA_CID = 50

/** Busca no catálogo CID-10: código ("J18.9", "j189", "J") ou palavras da
 *  descrição. Sem `q`, devolve o catálogo inteiro, do começo. `inicio` é quantos
 *  itens pular. */
export function buscarCid(q: string, inicio = 0): Promise<PaginaCid> {
  const params = new URLSearchParams({ q, inicio: String(inicio), limite: String(PAGINA_CID) })
  return apiFetch<PaginaCid>(`/cid?${params}`)
}

/** CIDs vinculados ao paciente, cada um com categoria, grupo e capítulo. */
export function fetchInternacaoCids(id: number): Promise<InternacaoCids> {
  return apiFetch<InternacaoCids>(`/internacao/${id}/cids`)
}

/** Vincula um CID ao paciente. O backend confere o código no catálogo e recusa
 *  o que o paciente já tem. Só o técnico (403 aos demais). */
export function adicionarCid(id: number, codigo: string): Promise<unknown> {
  return apiFetch(`/internacao/${id}/cids`, { method: 'POST', body: { codigo } })
}

/** Tira um CID do paciente. `cidId` é o id do vínculo, que vem da listagem. */
export function removerCid(id: number, cidId: number): Promise<unknown> {
  return apiFetch(`/internacao/${id}/cids/${cidId}`, { method: 'DELETE' })
}

/** Um convênio que a tela pode oferecer. Vem de duas fontes (ver `listarConvenios`). */
export interface ConvenioVisto {
  /** O texto que identifica o convênio: a grafia do cadastro quando existe,
   *  senão a que veio do PDF — é por ele que o usuário reconhece a linha. */
  convenio: string
  /** Quantas internações trouxeram este convênio. 0 = cadastrado e ainda não
   *  visto em censo nenhum. */
  total: number
  /** A operadora do cadastro; na falta dele, a mais frequente do histórico.
   *  `null` = nunca casou com nenhuma; a tela mostra a opção e o usuário escolhe
   *  a operadora à mão. */
  operadora_key?: string | null
  operadora_nome?: string | null
  /** Veio do cadastro de convênios, não só do histórico: o vínculo com a
   *  operadora foi DECIDIDO por alguém, não inferido pela frequência. */
  cadastrado?: boolean
}

/** Os convênios que a tela pode oferecer, com a operadora de cada um.
 *
 *  Duas fontes: o CADASTRO de convênios (migration 0026, o que alguém decidiu
 *  que existe) e o HISTÓRICO do que os censos trouxeram (`internacoes.convenio`
 *  é texto livre lido do PDF). Onde as duas falam do mesmo nome, o cadastro
 *  vence — ele é decisão, o histórico é estatística. */
export function listarConvenios(): Promise<{
  convenios: ConvenioVisto[]
  operadoras: { key: string; nome: string }[]
}> {
  return apiFetch('/convenios')
}

/** Cadastra um convênio novo, já vinculado a uma operadora.
 *
 *  Só diretor e admin (o backend responde 403 aos demais): decidir que um nome
 *  de convênio existe e a quem ele pertence muda o que todas as telas oferecem.
 *  Não altera paciente nenhum — o convênio passa a existir na LISTA, e a
 *  correção do paciente é o passo seguinte.
 *
 *  Erros vêm como `ApiError`: 400 (operadora fora do cadastro) e 409 (nome já
 *  cadastrado — a mensagem diz em qual operadora ele está). */
export function criarConvenio(nome: string, operadoraKey: string): Promise<{
  ok?: boolean
  convenio: ConvenioVisto
}> {
  return apiFetch('/convenios', {
    method: 'POST',
    body: { nome, operadora_key: operadoraKey },
  })
}
