// Regras de acesso por papel (role) — fonte única de verdade da UI.
//
// Mapeia cada papel às telas que ele NÃO pode ver. Sidebar e roteamento
// consultam `podeVer(role, screen)` para esconder o menu e bloquear a rota.
// Este gating é de UI/conveniência; a autorização definitiva é do backend.
//
// Para adicionar uma regra: inclua a screen em BLOQUEADAS[role]. Papéis sem
// entrada (ou role null) veem tudo por padrão.
import type { TipoTecnico, UserRole } from '../types/api'

// Identificador estável de cada tela navegável (independe da rota/label).
export type Screen =
  | 'operacional'
  | 'diretoria'
  | 'gestor'
  | 'configuracoes'
  | 'equipe'
  | 'upload'
  | 'kanban'
  | 'logs'
  | 'linhaDoTempo'
  | 'progresso'
  | 'volumetria'
  | 'aprovacoes'
  | 'auditores'
  | 'fechamentos'
  | 'ausencias'
  | 'agendaServicos'
  | 'senhasPortal'

// Telas que cada papel NÃO pode ver. Ausência de entrada = vê tudo.
const BLOQUEADAS: Partial<Record<UserRole, readonly Screen[]>> = {
  // Diretor vê tudo, exceto Equipe.
  diretor: ['equipe'],
  // Gestor: Gestor/Fluxo + Configurações, MAIS as visões do técnico e do
  // administrativo (Visão Geral e Tarefas), para acompanhar quem ele gerencia.
  // Fora Equipe; Diretoria sai pela allowlist EXCLUSIVAS, não daqui. Envia
  // censo desde 02/10/2026 (espelha ROLES_ENVIO_CENSO no backend).
  gestor: ['equipe'],
  // Administrativo: Operacional + Upload + Kanban (suas tarefas). Sem Diretoria, Gestor, Equipe, Configurações.
  administrativo: ['diretoria', 'gestor', 'equipe', 'configuracoes'],
  // Técnico: mesmo recorte do administrativo (segundo papel operacional básico).
  tecnico: ['diretoria', 'gestor', 'equipe', 'configuracoes'],
  // Analista interno: observa o Operacional, o Kanban e as Movimentações, e mantém
  // o cadastro da malha de atendimento em Operações (hospitais e operadoras) —
  // a exceção do papel, espelhada em ROLES_ESCRITA_CADASTRO no backend. Fora:
  // Diretoria e Gestor (decisão do produto), Upload e Configurações — telas cujo
  // conteúdo É a escrita que ele não pode executar (subir censo, regras da operadora).
  analista: ['diretoria', 'gestor', 'upload', 'configuracoes'],
  // Coordenadores: a Operacional, o Envio de censos, a Volumetria (allowlist
  // abaixo) e, desde 21/10/2026, as Tarefas: também são da equipe do grupo
  // ("ela também faz parte da minha equipe e preciso poder gerar uma tarefa
  // para ela"), com as ações do técnico ou do administrativo (ACOES).
  // Envio de censos liberado em 02/10/2026 (ROLES_ENVIO_CENSO no backend).
  // O técnico abre também o Painel do Gestor, com os hospitais dele (29/12/2026).
  coordenador_administrativo: ['diretoria', 'gestor', 'equipe', 'configuracoes', 'logs'],
  coordenador_tecnico: ['diretoria', 'equipe', 'configuracoes', 'logs'],
}

// Módulo 2 (Auditores, Fechamentos, Ausências e Agenda de serviços) e as ações
// dele: só o administrador do sistema, desde 18/11/2026 (pedido do usuário). Os
// comentários de cada tela abaixo contam quem via antes. Espelha os ROLES_* do
// Módulo 2 no backend, que também passaram a ser só do admin.
const SO_ADMIN: readonly UserRole[] = ['admin']

// Telas EXCLUSIVAS de papéis específicos (allowlist). Mais forte que a lista de
// bloqueio: quem não estiver aqui NÃO vê. Use para telas que pertencem à visão de
// papéis específicos — o Kanban é dos papéis operacionais (admin também vê, p/ supervisão).
const EXCLUSIVAS: Partial<Record<Screen, readonly UserRole[]>> = {
  // Diretoria e Gestor: o cargo MAIS o admin, que vê todas as telas (voltou em
  // 27/09/2026, depois de ficar fora desde 23/09). Allowlist, e não BLOQUEADAS,
  // para nenhum papel novo herdar estas telas por omissão. Espelha
  // ROLES_TELA_DIRETORIA/GESTOR no backend. O coordenador técnico entra no Gestor
  // desde 29/12/2026, e o backend recorta os números pelos hospitais dele.
  diretoria: ['diretor', 'admin'],
  gestor: ['gestor', 'diretor', 'admin', 'coordenador_tecnico'],
  kanban: ['administrativo', 'tecnico', 'coordenador_administrativo', 'coordenador_tecnico',
           'admin', 'analista', 'gestor'],
  // Operações (ex-Equipe): administrador e analista interno. Nem o diretor entra
  // — allowlist, para o papel novo não herdar a tela por omissão.
  equipe: ['admin', 'analista'],
  // Movimentações (auditoria): administrador e analista interno. Nem o diretor vê.
  // Espelha ROLES_AUDITORIA do backend (interface/authz.py).
  logs: ['admin', 'analista'],
  // Linha do tempo (24/11/2026): a tela do protótipo do Bloco 2 sobre a mesma
  // trilha, com o mesmo público (no protótipo, toda a B+ vê; abrir aos demais é
  // decisão do usuário). Espelha requer_auditoria em /api/auditoria/linha-do-tempo.
  linhaDoTempo: ['admin', 'analista'],
  // Progresso (avanço da construção do produto): administração e diretoria.
  // É informação sobre o CONTRATO — o que já foi entregue e o que falta —, não
  // sobre a operação, então não chega a quem trabalha na assistência.
  progresso: ['admin', 'diretor'],
  // Volumetria: carga de trabalho por hospital, para os coordenadores decidirem
  // como dividir hospitais entre administrativos/técnicos. Admin vê para supervisão.
  // O gestor entrou em 02/10/2026: vê e divide a carga dos dois grupos.
  volumetria: ['coordenador_administrativo', 'coordenador_tecnico', 'gestor', 'admin'],
  // Aprovações (09/11/2026): os pedidos do técnico para registrar relatório de
  // paciente fora da área. Decidem o coordenador técnico e o gestor (pedido do
  // usuário) e o admin, que supervisiona. Espelha ROLES_DECIDIR_AUTORIZACAO no
  // backend (application/autorizacao_relatorio.py).
  aprovacoes: ['coordenador_tecnico', 'gestor', 'admin'],
  // Módulo 2 > Auditores (16/11/2026, migration 0062): os documentos de cada
  // médico e enfermeiro auditor. Como a tela Prestadores do protótipo: o
  // coordenador operacional mantém, diretoria, gestão e coordenação técnica
  // consultam; o analista observa e o admin supervisiona. Quem pede e recebe
  // está em ACOES.gerirDocumentosAuditor. Espelha ROLES_VER_DOCUMENTOS_AUDITOR
  // no backend (application/documentos_auditores.py).
  // O Operacional (administrativo) consulta e baixa os documentos e, desde 17/11/2026, também pede e recebe.
  // 21/12/2026, decisão do usuário: os hospitais e serviços do auditor saíram de Operações e vieram para cá, e o
  // analista, que os editava lá, entra na tela só para isso. Documentos, ausências, cadastro e contrato seguem só
  // do admin (`podeVerDocumentosAuditor`).
  auditores: ['admin', 'analista'],
  // Módulo 2 > Fechamentos (16/11/2026, migration 0063): a agenda de fechamentos
  // de contas (`pa-agenda` do protótipo do Bloco 2). Operacional e coordenações
  // lançam; técnico e analista consultam. Quem lança, troca e cancela está em
  // ACOES.gerirFechamentos. Espelha ROLES_VER_FECHAMENTOS no backend.
  fechamentos: SO_ADMIN,
  // Módulo 2 > Ausências (17/11/2026, migration 0065): os pedidos de ausência que
  // o médico e o enfermeiro fazem no App (REGRAS 2.1 do Bloco 2). Coordenações e
  // gestão decidem; a diretoria acompanha. Quem decide está em
  // ACOES.decidirAusencias. Espelha ROLES_VER_AUSENCIAS no backend.
  ausencias: SO_ADMIN,
  // Módulo 2 > Agenda de serviços (17/11/2026, migration 0066): os postos de cada
  // auditor (hospital, operadora, serviço, de quando a quando), que o App lê.
  // Monta o coordenador operacional, como no protótipo do Bloco 2, e o admin e o
  // analista (que já montavam a escala em Operações); os demais consultam. Quem
  // monta vem do servidor (`pode_gerir`), porque o analista é somente leitura no
  // resto do portal. Espelha ROLES_VER_AGENDA no backend.
  agendaServicos: SO_ADMIN,
  // Módulo 2 > Senhas (23/11/2026, migration 0070): as senhas do dia que a B+ copia à mão do portal
  // da operadora, para o auditor lançar no App. Só o admin, por ora (próxima fase do App). Espelha
  // senhas_portal.ROLES_GERIR no backend.
  senhasPortal: SO_ADMIN,
}

// Papéis SOMENTE LEITURA: veem as telas, mas nenhuma ação que altera dados.
// Espelha ROLES_SOMENTE_LEITURA do backend, que é quem de fato barra (403) —
// aqui só escondemos os controles para não oferecer o que vai falhar. Os
// coordenadores saíram em 21/10/2026: trabalham como o grupo deles.
const SOMENTE_LEITURA: ReadonlySet<UserRole> = new Set<UserRole>(['analista'])

// Papéis dos PROFISSIONAIS da equipe assistencial (médico, enfermeiro). Não veem
// nenhuma tela interna: o RequireAuth os leva ao portal do profissional, fora do
// AppLayout. Espelha ROLES_PROFISSIONAL do backend, que os deixa fora de todo
// guard (403 em qualquer rota de dados).
const PROFISSIONAL: ReadonlySet<UserRole> = new Set<UserRole>(['medico', 'enfermeiro'])

/** True se a conta é de um médico/enfermeiro (portal próprio, sem telas internas). */
export function ehProfissional(role: UserRole | null): role is 'medico' | 'enfermeiro' {
  return !!role && PROFISSIONAL.has(role)
}

/** True se o papel não pode alterar dado nenhum (perfil de observação). */
export function ehSomenteLeitura(role: UserRole | null): boolean {
  return !!role && SOMENTE_LEITURA.has(role)
}

/** True se o papel pode ver a tela. `role` null/desconhecido não restringe. */
export function podeVer(role: UserRole | null, screen: Screen): boolean {
  if (!role) return true
  // Antes de tudo: as telas sem restrição (BLOQUEADAS vazia) liberariam o
  // profissional por omissão.
  if (PROFISSIONAL.has(role)) return false
  // Telas exclusivas: só os papéis listados veem (allowlist vence tudo).
  const exclusiva = EXCLUSIVAS[screen]
  if (exclusiva) return exclusiva.includes(role)
  const bloqueadas = BLOQUEADAS[role]
  return !bloqueadas?.includes(screen)
}

// Rota de cada tela navegável, para calcular o destino de fallback por papel.
const ROTA_DA_SCREEN: Record<Screen, string> = {
  operacional: '/',
  diretoria: '/diretoria',
  gestor: '/gestor',
  equipe: '/equipe',
  configuracoes: '/configuracoes',
  upload: '/upload',
  kanban: '/tarefas',
  logs: '/logs',
  linhaDoTempo: '/linha-do-tempo',
  progresso: '/progresso',
  volumetria: '/distribuicao',
  aprovacoes: '/aprovacoes',
  auditores: '/auditores',
  fechamentos: '/modulo-2/fechamentos',
  // Dentro de Auditores desde 24/11/2026 (filtro "Decisões pendentes" e a ficha de cada auditor).
  ausencias: '/auditores?filtro=decisoes',
  agendaServicos: '/modulo-2/agenda-de-servicos',
  senhasPortal: '/modulo-2/senhas',
}

// Ordem de preferência ao escolher a "tela inicial" de um papel barrado.
const ORDEM_FALLBACK: readonly Screen[] = [
  'operacional', 'gestor', 'diretoria', 'kanban', 'logs', 'upload', 'configuracoes', 'equipe',
  'volumetria', 'aprovacoes', 'auditores', 'fechamentos', 'ausencias', 'agendaServicos', 'senhasPortal',
  'linhaDoTempo',
  // Progresso fica por último de propósito: é tela de acompanhamento, e cair
  // nela ao ser barrado em outra não ajudaria ninguém a trabalhar.
  'progresso',
]

// Ações do domínio protegidas por papel (não são telas, mas operações dentro de
// uma tela — ex.: um botão/formulário no drawer). Allowlist: só os papéis
// listados podem executar. Este gating é de UI; a autorização final é do backend.
const ACOES: Record<AcaoProtegida, readonly UserRole[]> = {
  // Registrar relatório (drawer e ficha). O administrativo entrou em 01/10/2026,
  // mas o relatório dele nasce PENDENTE e só vale depois que o técnico aprova
  // (`precisaAprovacao`).
  // O gestor entrou em 02/10/2026 com as MESMAS ações do técnico (relatório que
  // vale na hora, aprovar, CID, agendar, alta, vincular pessoa, homecare).
  // Os coordenadores entraram em 21/10/2026, cada um com as ações do grupo dele
  // (o coordenador técnico as do técnico; o administrativo as do administrativo).
  // O operacional e o coordenador dele saíram em 28/12/2026 (pedido da equipe:
  // "o operacional não faz relatórios, apenas os auditores externos ou a equipe
  // técnica"). Espelha ROLES_REGISTRAR_RELATORIO no backend.
  registrarRelatorio: ['tecnico', 'coordenador_tecnico', 'gestor', 'admin'],
  // Aprovar ou editar o relatório do administrativo (a devolução saiu em
  // 21/10/2026). Espelha ROLES_APROVAR_RELATORIO no backend.
  aprovarRelatorio: ['tecnico', 'coordenador_tecnico', 'gestor', 'admin'],
  // Pausar e retomar a prorrogação no topo da ficha: quem administra e, desde
  // 03/12/2026, o técnico (pedido da equipe: "eles que estão lançando o
  // relatório"), com o coordenador técnico e o gestor, que têm as ações dele.
  // Espelha ROLES_CONTROLE_PRORROGACAO no backend.
  controlarProrrogacao: ['admin', 'administrativo', 'coordenador_administrativo', 'tecnico',
                         'coordenador_tecnico', 'gestor'],
  // Cadastrar convênio na modal de edição do paciente, na conferência do envio:
  // o nome passa a existir para TODAS as telas e leva junto a operadora que o
  // cobre. Desde 11/11/2026 é de quem envia censo (todos menos o analista), como
  // o resto do envio; antes era só diretor e admin. Espelha `requer_envio_censo`
  // na rota POST /api/convenios.
  criarConvenio: ['admin', 'diretor', 'gestor', 'administrativo', 'tecnico',
                  'coordenador_administrativo', 'coordenador_tecnico'],
  // Agendar a visita: é o gatilho que move o card para "Aguardando visita", e
  // pertence a quem vai fazer a visita. Mesmo par de `registrarRelatorio`, mas em
  // constante própria — as duas podem divergir (ex.: liberar o agendamento ao
  // administrativo) sem reabrir quem registra relatório.
  agendarVisita: ['tecnico', 'coordenador_tecnico', 'gestor', 'admin'],
  // Adicionar e remover CIDs do paciente, na ficha ("Detalhes"): trabalho do
  // técnico (admin supervisiona). Os demais papéis VEEM os CIDs na ficha, só não
  // os alteram. Espelha ROLES_ATRIBUIR_CID no backend, que recusa com 403.
  atribuirCid: ['tecnico', 'coordenador_tecnico', 'gestor', 'admin'],
  // Dar alta à mão (e desfazer a alta que não veio do hospital): quem acompanha
  // o paciente no dia a dia. Espelha ROLES_DAR_ALTA no backend.
  darAlta: ['tecnico', 'administrativo', 'coordenador_tecnico', 'coordenador_administrativo', 'gestor', 'admin'],
  // Ligar e desligar internações da mesma pessoa na ficha do paciente: os
  // mesmos papéis da alta. Espelha ROLES_VINCULAR_PESSOA no backend.
  vincularPessoa: ['tecnico', 'administrativo', 'coordenador_tecnico', 'coordenador_administrativo',
                   'gestor', 'admin'],
  // Pôr ou tirar o paciente do homecare (tipo de leito na ficha). Em homecare o
  // censo não mexe mais nele e só a alta manual o encerra. Espelha
  // ROLES_LEITO_HOMECARE no backend.
  leitoHomecare: ['tecnico', 'coordenador_tecnico', 'gestor', 'admin'],
  // Pedir pendência avulsa a alguém da equipe (21/10/2026): o gestor e os
  // coordenadores. Quem cada um alcança, o backend decide. Espelha
  // ROLES_CRIAR_PENDENCIA no backend.
  criarPendencia: ['gestor', 'coordenador_tecnico', 'coordenador_administrativo', 'admin'],
  // Pedir autorização para registrar relatório de paciente FORA da área
  // (09/11/2026): quem vê "Todos os pacientes" na Visão Geral. Quem decide está
  // em EXCLUSIVAS.aprovacoes. Espelha ROLES_PEDIR_AUTORIZACAO no backend.
  pedirAutorizacaoRelatorio: ['tecnico', 'coordenador_tecnico'],
  // Excluir uma operadora que tem pacientes apaga todos eles, de vez: destrutivo,
  // como apagar um paciente. A operadora sem paciente segue com quem cuida do
  // cadastro. O backend recusa os demais (403, DELETE /api/configuracoes/operadora).
  excluirPacientesDaOperadora: ['admin'],
  // Pedir documentos a um auditor, inserir outros pelo nome, registrar o arquivo
  // recebido e cancelar um pedido (Módulo 2 > Auditores, 16/11/2026): o
  // coordenador operacional, como no protótipo, o Operacional (17/11/2026) e o
  // admin. Espelha ROLES_GERIR_DOCUMENTOS_AUDITOR no backend.
  gerirDocumentosAuditor: SO_ADMIN,
  // Lançar fechamento, trocar quem vai e cancelar (Módulo 2 > Fechamentos,
  // 16/11/2026): a operação e as coordenações, como `pa-agenda` do protótipo.
  // Espelha ROLES_GERIR_FECHAMENTOS no backend.
  gerirFechamentos: SO_ADMIN,
  // Aprovar ou recusar o pedido de ausência do auditor (Módulo 2 > Ausências,
  // 17/11/2026): coordenador técnico, coordenador operacional e gestor, como
  // REGRAS 2.1 do Bloco 2, e o admin. Espelha ROLES_DECIDIR_AUSENCIAS no backend.
  decidirAusencias: SO_ADMIN,
  // Comentário na ficha, que vai para a timeline (22/12/2026): todo papel do
  // portal que grava. Espelha `requer_escrita` na rota do comentário.
  registrarComentario: ['admin', 'diretor', 'gestor', 'administrativo', 'tecnico',
                        'coordenador_administrativo', 'coordenador_tecnico'],
}

export type AcaoProtegida = 'registrarRelatorio' | 'criarConvenio' | 'agendarVisita' | 'atribuirCid'
  | 'darAlta' | 'aprovarRelatorio' | 'controlarProrrogacao' | 'leitoHomecare' | 'vincularPessoa'
  | 'criarPendencia' | 'excluirPacientesDaOperadora' | 'pedirAutorizacaoRelatorio'
  | 'gerirDocumentosAuditor' | 'gerirFechamentos' | 'decidirAusencias' | 'registrarComentario'

// O que muda a ficha do paciente. O Técnico 2 (Contas) não faz nada disto: nos
// hospitais próprios ele registra apenas anotações (29/12/2026, chamados #40 e
// #41). Bloco 2 e envio de censo não olham o tipo do técnico. Espelha
// `altera_ficha` dos guards no backend (interface/authz.py, domain/tipo_tecnico.py).
const ACOES_DA_FICHA = [
  'registrarRelatorio', 'aprovarRelatorio', 'pedirAutorizacaoRelatorio', 'agendarVisita',
  'atribuirCid', 'darAlta', 'controlarProrrogacao', 'leitoHomecare',
  'vincularPessoa',
] as const satisfies readonly AcaoProtegida[]
export type AcaoDaFicha = typeof ACOES_DA_FICHA[number]

/** True para o Técnico 2 (Contas), que na ficha só registra anotação. */
export function soRegistraAnotacao(role: UserRole | null, tipo: TipoTecnico | null | undefined): boolean {
  return role === 'tecnico' && tipo === 'contas'
}

/** True se o papel pode executar a ação. `role` null/desconhecido NÃO libera:
 *  ação sensível exige papel resolvido (diferente de `podeVer`, que é permissivo).
 *  As ações da ficha pedem também `soAnota` (do `useAuth`). */
export function podeExecutar(role: UserRole | null, acao: AcaoDaFicha, soAnota: boolean): boolean
export function podeExecutar(role: UserRole | null, acao: Exclude<AcaoProtegida, AcaoDaFicha>): boolean
export function podeExecutar(role: UserRole | null, acao: AcaoProtegida, soAnota = false): boolean {
  if (!role || PROFISSIONAL.has(role)) return false
  // Perfil de observação não executa ação alguma — vale para as ações atuais e
  // para as futuras, sem precisar excluí-lo de cada allowlist.
  if (SOMENTE_LEITURA.has(role)) return false
  if (soAnota && (ACOES_DA_FICHA as readonly AcaoProtegida[]).includes(acao)) return false
  return ACOES[acao].includes(role)
}

// Tela Operações completa (profissionais, escala, acesso à plataforma e contas):
// administrador e analista interno. Espelha ROLES_GESTAO_OPERACOES do backend.
// A única parte fora do analista são as contas de ADMINISTRADOR (criar, promover,
// editar, suspender, trocar senha, apagar), que o backend recusa com 403.
const GESTAO_OPERACOES: ReadonlySet<UserRole> = new Set<UserRole>(['admin', 'analista'])

/** Os documentos, as ausências, o cadastro e o contrato do auditor: só o admin. O analista entra em
 *  Auditores só para os hospitais e serviços (21/12/2026). */
export function podeVerDocumentosAuditor(role: UserRole | null): boolean {
  return role === 'admin'
}

/** True se o papel gere a tela Operações inteira (inclusive contas de login). */
export function podeGerirOperacoes(role: UserRole | null): boolean {
  return !!role && GESTAO_OPERACOES.has(role)
}

/** True se o papel desfaz um envio de censo em Movimentações: quem envia censo
 *  e, desde 12/11/2026 (pedido do usuário), o analista, que acompanha a trilha e
 *  precisava reverter um envio sem depender do admin. É exceção dele ao
 *  somente-leitura, como a tela Operações; subir censo continua fechado a ele.
 *  Espelha ROLES_DESFAZER_ENVIO do backend. */
export function podeDesfazerEnvio(role: UserRole | null): boolean {
  if (!role || PROFISSIONAL.has(role)) return false
  return role === 'analista' || podeVer(role, 'upload')
}

/** True se o papel pode criar ou alterar uma conta com o papel informado.
 *  Conta de administrador é só do administrador. */
export function podeGerirConta(role: UserRole | null, alvo: UserRole | null | undefined): boolean {
  if (!podeGerirOperacoes(role)) return false
  return alvo !== 'admin' || role === 'admin'
}

// Atendimento dos chamados (dúvidas ao suporte): só o administrador. É ele quem
// recebe os chamados de todos, responde e encerra. Espelha ROLES_ATENDIMENTO do
// backend (application/chamados.py), que é quem de fato decide o que cada um
// enxerga: aqui a lista só define ONDE cada papel abre a tela.
const ATENDIMENTO_CHAMADOS: ReadonlySet<UserRole> = new Set<UserRole>(['admin'])

/** True se o papel atende os chamados. `role` null/desconhecido NÃO atende: o
 *  item do menu não pode aparecer antes de o papel resolver. */
export function atendeChamados(role: UserRole | null): boolean {
  return !!role && ATENDIMENTO_CHAMADOS.has(role)
}

// Os Chamados têm duas portas, uma para cada lado da conversa (29/09/2026, a
// pedido do usuário). Quem atende entra pelo item "Chamados" do menu Sistema,
// com o menu do sistema em tela. Os demais entram só pela Ajuda, e a barra
// lateral segue no modo Ajuda. A tela é a mesma; muda o endereço.
export const ROTA_CHAMADOS_ATENDIMENTO = '/chamados'
export const ROTA_CHAMADOS_AJUDA = '/ajuda/chamados'

/** Endereço dos Chamados para o papel. */
export function rotaChamados(role: UserRole | null): string {
  return atendeChamados(role) ? ROTA_CHAMADOS_ATENDIMENTO : ROTA_CHAMADOS_AJUDA
}

/** True se o relatório que o papel registra espera a aprovação do técnico: quem
 *  aprova escreve direto; os demais mandam para a fila de aprovação. */
export function precisaAprovacao(role: UserRole | null): boolean {
  return !podeExecutar(role, 'aprovarRelatorio', false)
}

/** True se o papel abre a ficha completa do paciente ("Detalhes"). O analista
 *  interno não abre (espelha ROLES_DETALHE_PACIENTE); o drawer segue aberto a ele. */
export function podeVerFichaPaciente(role: UserRole | null): boolean {
  return role !== 'analista'
}

/** Rota de destino ao barrar o acesso: a 1ª tela que o papel PODE ver.
 *  Ex.: coordenador barrado em "/kanban" cai em "/" (operacional). */
export function rotaFallback(role: UserRole | null): string {
  const primeira = ORDEM_FALLBACK.find((s) => podeVer(role, s))
  return primeira ? ROTA_DA_SCREEN[primeira] : '/'
}

// Rota de fallback padrão (papel sem restrições). Mantida para compatibilidade;
// prefira `rotaFallback(role)` quando o papel puder não ver a Operacional.
export const ROTA_FALLBACK = '/'
