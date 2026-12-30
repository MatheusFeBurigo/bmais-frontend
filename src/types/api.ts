// Tipos espelhando o JSON retornado pela API FastAPI.

export interface Operadora {
  key: string
  nome: string
  ativo?: boolean
}

/** Operadora vinculada a um hospital (vinculo N-N). */
export interface OperadoraVinculo {
  key: string
  nome: string
}

/** Campos cadastrais da ficha do hospital (migration 0015). Todos opcionais. */
export interface HospitalFicha {
  telefone?: string | null
  email?: string | null
  cnpj?: string | null
  endereco?: string | null
  cidade?: string | null
  uf?: string | null
  cep?: string | null
  observacoes?: string | null
}

/** Um hospital no que a exclusão da operadora leva junto. */
export interface DependenteHospital {
  key: string
  nome: string
  /** O cadastro diz que ele atende a operadora. Falso = só tem paciente dela. */
  vinculado: boolean
  /** Só atende esta operadora: é excluído junto. */
  exclusivo: boolean
  pacientes: number
  com_relatorio: number
  /** Pacientes de outras operadoras, num hospital que sai: vão para o Sem hospital. */
  outros_pacientes: number
  /** Os censos que criaram os pacientes dela neste hospital. */
  censos: { id: number; arquivo: string; data: string; pacientes: number }[]
}

/** GET /api/configuracoes/operadora/{key}/dependentes */
export interface DependentesOperadora {
  pacientes: number
  com_relatorio: number
  relatorios: number
  escala: number
  cobrancas: number
  /** Operacionais que só respondem por ela: sem ela, passam a ver todas. */
  operacionais_so_nela: number
  hospitais: DependenteHospital[]
}

/** GET /api/configuracoes/operadora/{key}/pacientes?hospital= */
export interface PacienteDaOperadora {
  id: number
  nome: string | null
  senha: string | null
  atendimento: string | null
  status: string | null
  convenio: string | null
  data_entrada: string | null
  data_alta: string | null
  relatorios: number
}

export interface Hospital extends HospitalFicha {
  key: string
  nome: string
  /** Operadora principal (legado 1:N). Preferir `operadoras`. */
  operadora_key?: string
  operadora_nome?: string | null
  /** Keys de TODAS as operadoras que o hospital atende. */
  operadoras?: string[]
  /** As mesmas, ja com nome amigavel para exibicao. */
  operadoras_nomes?: OperadoraVinculo[]
  regiao?: string | null
  internados: number
  urgente: number
  altas: number
}

export interface Internacao {
  id: number
  /**
   * Vazio nos censos que não têm coluna de paciente: o hospital identifica a
   * internação pela `senha` de autorização. Use `identificacaoPaciente()`
   * (lib/texto) para exibir — nunca `nome` cru.
   */
  nome: string | null
  /** Senha de autorização do convênio; identifica o paciente quando não há nome. */
  senha?: string | null
  atendimento?: string | null
  hospital_key?: string
  hospital_nome?: string
  tipo_leito?: string | null
  leito_codigo?: string | null
  especialidade?: string | null
  diagnostico?: string | null
  medico?: string | null
  idade?: string | null
  sexo?: string | null
  dias?: number | null
  dias_sem_relatorio?: number | null
  dias_ate_vencer?: number | null
  janela_relatorio?: number | null
  gatilho?: number | null
  data_entrada?: string | null
  /** Preenchida quando o paciente ja recebeu alta (lista do filtro "Altas"). */
  data_alta?: string | null
  /** Chave do motivo da alta (`lib/motivoAlta`); só a alta manual tem, por enquanto. */
  motivo_alta?: string | null
  data_ultima_visita?: string | null
  status?: string
  status_relatorio?: string
  status_rvm?: string
  longa_10?: boolean
  longa_30?: boolean
  // Limites reais de longa permanência (em dias), configurados por operadora.
  limite_longa?: number | null
  limite_avancada?: number | null
  // ── Visita agendada ───────────────────────────────────────────────────────
  // O compromisso do técnico de ir ver o paciente num dia. É o que separa a
  // coluna "Aguardando visita" da fila de "Sem relatório". Não é um status:
  // agendar não cumpre a obrigação de relatório.
  visita_agendada?: boolean | null
  /** Dia (ISO) da visita marcada. */
  visita_agendada_em?: string | null
  /** Quem marcou (e-mail do técnico). */
  visita_agendada_por?: string | null
  /** De QUEM é a visita (médico auditor). Diferente de quem marcou. */
  visita_agendada_medico?: string | null
  /** Horário da visita ("HH:MM"), migration 0035. Só exibição — nenhuma regra
   *  de vencimento ou ordenação depende dele, só a data. */
  visita_agendada_hora?: string | null
  /** Dias até a visita; negativo = o dia já passou. */
  dias_ate_visita?: number | null
  /** Há relatório do paciente esperando o técnico (a lista mostra "Aguardando aprovação"). */
  relatorio_em_aprovacao?: boolean | null
  /** Prorrogação vigente (0047): a lista mostra "Prorrogado" no lugar dos dias. */
  prorrogacao_ate?: string | null
  prorrogacao_pausada?: boolean | null
  /** Evento adverso num relatório aprovado da internação (filtro do Painel,
   *  24/11/2026). Ausente = sem evento. */
  evento_adverso?: boolean
  /** Passou do dia e a visita não foi registrada. */
  visita_agendada_vencida?: boolean | null
  alerta_relatorio?: boolean
  em_monitoramento?: boolean
  obs?: string | null
  // Etiqueta da operadora dona do hospital — preenchida na Visão Geral
  // consolidada (todas as operadoras), para a tabela dizer de quem é cada linha.
  operadora_key?: string
  operadora_nome?: string | null
  /** Filtro "Todos os pacientes": o hospital não é da área de quem vê a lista.
   *  Só vem nesse filtro; ausente = da área. */
  fora_da_area?: boolean
}

/** Contagens por hospital dentro de `DashboardStats.por_hospital`.
 *  Espelha `_zero_hosp` em application/internacoes.py. */
export interface StatsPorHospital {
  key: string
  nome: string
  internados: number
  altas: number
  urgente: number
  sem_relatorio: number
  relatorio_vencido: number
  proximo_vencer: number
  relatorio_em_dia: number
  longa_10: number
  longa_30: number
  altas_sem_relatorio: number
  /** Presente só no consolidado (todas as operadoras). */
  operadora_key?: string
}

/** Stats agregados de uma operadora. Espelha `_STATS_ZERADO` +
 *  `dashboard_stats` em application/internacoes.py. */
export interface DashboardStats {
  hoje_efetivo?: string
  total_internados?: number
  sem_relatorio?: number
  relatorio_vencido?: number
  proximo_vencer?: number
  relatorio_em_dia?: number
  em_monitoramento?: number
  total_urgente?: number
  total_atencao?: number
  /** Permanência ≥ 10 e ≥ 30 dias (nomes do backend; não `longa_permanencia`). */
  longa_10?: number
  longa_30?: number
  altas_recentes?: number
  altas_sem_relatorio?: number
  alerta_relatorio?: number
  total_altas?: number
  por_hospital?: StatsPorHospital[]
}

export interface DashboardPayload {
  /** Números e hospitais vêm do panorama; só o servidor antigo os repete aqui. */
  stats?: DashboardStats
  /** As linhas da página pedida. */
  internacoes: Internacao[]
  operadora: string
  op_nome: string
  hospitais?: Hospital[]
  filtro_atual: string
  hospital_atual: string | null
  // Operadora fora do escopo do usuário: payload zerado e sem nome. O front
  // volta à visão consolidada (ver Dashboard.tsx).
  sem_acesso?: boolean
  /** O servidor filtrou e paginou. Ausente = servidor antigo, que manda a lista
   *  inteira (o serviço a recorta, ver lib/listaPainel). */
  paginada?: boolean
  /** Quantos passam pelos filtros, em todas as páginas. */
  total_lista?: number
  /** Quantos a visão aberta tem sem filtro nenhum. */
  total_visao?: number
  /** A busca achou também quem já teve alta. */
  com_altas?: boolean
}

// Panorama de TODAS as operadoras num disparo (stats + hospitais, SEM a lista
// pesada de internados). Alimenta os KPIs e o seletor de qualquer operadora.
export interface DashboardOverviewOperadora {
  operadora: string
  op_nome: string
  stats: DashboardStats
  hospitais: Hospital[]
}

export interface DashboardMedias {
  media_mes: MediaPeriodo
  media_semestre: MediaPeriodo
  media_ano: MediaPeriodo
}

export interface DashboardOverview {
  operadoras: Record<string, DashboardOverviewOperadora>
  lista: Array<{ key: string; nome: string }>
  hoje_efetivo: string
  medias?: DashboardMedias
  /** Filtro "Todos os pacientes": `pode_ver_todos` diz se a pessoa tem o filtro
   *  (técnico e coordenador técnico com área), `todos` se o panorama veio da
   *  rede inteira. Ausente com o backend antigo. */
  visao?: { pode_ver_todos: boolean; todos: boolean }
}

/** Operadora no sidebar. Espelha `sidebar_data` em application/internacoes.py. */
export interface SidebarOp {
  key: string
  nome: string
  internados?: number
  urgente?: number
  alertas?: number
  /** Pacientes internados que ainda não têm nenhum relatório — os "novos".
   *  É o marcador da sidebar; `urgente` soma estes aos de relatório vencido. */
  novos?: number
}

export interface SidebarData {
  operadoras: Operadora[]
  sidebar_ops: SidebarOp[]
  hoje_efetivo: string
  sidebar_prof_count: number
}

// Papel de acesso do usuário (espelha a tabela `profiles` do backend).
export type UserRole =
  | 'admin' | 'diretor' | 'gestor' | 'administrativo' | 'tecnico'
  /** Analista interno: LÊ os dados operacionais e a trilha de Movimentações, sem escrever
   *  nada. Não vê Diretoria nem Gestor. */
  | 'analista'
  /** Coordenador administrativo: vê a Volumetria (cobranças de censo por hospital),
   *  sem recorte de escopo. Somente leitura. */
  | 'coordenador_administrativo'
  /** Coordenador técnico: vê a Volumetria (pacientes sem relatório/aguardando visita
   *  por hospital), sem recorte de escopo. Somente leitura. */
  | 'coordenador_tecnico'
  /** Médico e enfermeiro da equipe assistencial, com conta ligada ao cadastro do
   *  profissional (papel sai do tipo M/E). Não veem nada interno: entram num portal
   *  próprio. Separados desde já porque as visões futuras de cada um vão divergir. */
  | 'medico'
  | 'enfermeiro'

// Payload de GET /api/volumetria (tela Volumetria, coordenadores).
// Centrado na PESSOA: quanto cada técnico/administrativo carrega em TEMPO
// estimado de análise (horas), contra a capacidade dela, e quais hospitais
// ninguém do grupo cobre. As regras vivem em domain/carga.py (backend).
export type VolumetriaNivel = 'normal' | 'atencao' | 'sobrecarga'

export interface VolumetriaLimiares {
  fila_atencao_dias: number
  fila_sobrecarga_dias: number
  pressao_atencao_pct: number
  pressao_sobrecarga_pct: number
}

/** Parâmetros EFETIVOS do grupo (padrões já mesclados com o que foi calibrado).
 *  Os de leito/fatores só existem no grupo técnico; `minutos_cobranca` só no
 *  administrativo. */
export interface VolumetriaParametros {
  minutos_leito?: { UTI: number; APARTAMENTO: number; ENFERMARIA: number }
  fator_longa_10?: number
  fator_longa_30?: number
  fator_reanalise?: number
  /** Controle de Alto Fluxo (chamado #43): conta acima disto é demanda do Técnico 2. null = não definido. */
  alto_fluxo_valor?: number | null
  minutos_conta?: number
  minutos_cobranca?: number
  capacidade_horas_dia: number
  /** user_id → horas/dia próprias (ausente = padrão do grupo). */
  capacidade_por_pessoa: Record<string, number>
  prazo_dias: number
  limiares: VolumetriaLimiares
}

/** Corpo do PUT parcial: chave de topo ausente = não mexeu; dentro dos
 *  sub-objetos, `null` REMOVE a entrada (volta ao padrão). */
export interface VolumetriaParametrosCorpo {
  minutos_leito?: Partial<Record<'UTI' | 'APARTAMENTO' | 'ENFERMARIA', number | null>>
  fator_longa_10?: number
  fator_longa_30?: number
  fator_reanalise?: number
  /** Controle de Alto Fluxo (chamado #43): conta acima disto é demanda do Técnico 2. Zero desliga. */
  alto_fluxo_valor?: number
  minutos_conta?: number
  minutos_cobranca?: number
  capacidade_horas_dia?: number
  capacidade_por_pessoa?: Record<string, number | null>
  prazo_dias?: number
  limiares?: Partial<Record<keyof VolumetriaLimiares, number | null>>
}

export interface VolumetriaParametrosMeta {
  personalizado: boolean
  atualizado_por: string | null
  atualizado_em: string | null
}

/** Quebra das demandas com os MESMOS nomes das colunas de Tarefas (+ o que já
 *  venceu). Técnico: as quatro categorias (sem_relatorio, aguardando_visita,
 *  vencido, proximo_vencer) são exclusivas e somam a fila; `internados` é
 *  todo mundo sob responsabilidade. Administrativo: `sem_censo` (1 por
 *  hospital a cobrar) e `maior_atraso` em dias. */
export interface VolumetriaQuebra {
  internados?: number
  em_monitoramento?: number
  sem_relatorio?: number
  aguardando_visita?: number
  visitas_atrasadas?: number
  vencido?: number
  proximo_vencer?: number
  /** Contas de alto fluxo em aberto: a demanda do Técnico 2 (Contas). */
  alto_fluxo?: number
  sem_censo?: number
  maior_atraso?: number
}

export interface VolumetriaHospitalDaPessoa {
  hospital_key: string
  hospital_nome: string
  operadora_key: string | null
  /** Casos na fila deste hospital. */
  pendencias: number
  /** Tempo estimado desses casos, em horas. */
  horas: number
  /** Internados ativos (só no grupo técnico). */
  internados?: number | null
  /** Só no grupo administrativo: há quantos dias o hospital está sem censo. */
  dias_sem_censo?: number | null
  /** Só no grupo administrativo: operadoras com censo atrasado no hospital. */
  operadoras?: string[]
  quebra: VolumetriaQuebra
  /** Quantas OUTRAS pessoas do grupo também cobrem este hospital. */
  compartilhado_com: number
  /** Região do cadastro do hospital; "Sem região" quando em branco. */
  regiao: string
  /** Minutos estimados por categoria de demanda. Só categorias da FILA. */
  minutos_categoria: VolumetriaMinutosCategoria
  /** Presente quando o hospital chegou por um período: por divisão da carga
   *  (`repasse`, de quem veio) ou dado pela coordenação sem tirar de ninguém
   *  (`compartilhamento`, sem quem cedeu). Some sozinho ao fim do período. */
  temporario?: {
    tipo: VolumetriaTipoPeriodo
    de_user_id: string | null
    de_nome: string | null
    fim: string
    lote: string
  } | null
}

/** Repasse: "Dividir a carga" (o hospital sai de quem cedeu). Compartilhamento:
 *  "Dar hospitais por um período" (0060, o hospital fica também com quem o tinha). */
export type VolumetriaTipoPeriodo = 'repasse' | 'compartilhamento'

/** Um lote com período: a divisão da carga de alguém, ou hospitais dados a
 *  alguém por um período (aí sem quem cedeu). Vigente = o período já começou. */
export interface VolumetriaDivisao {
  lote: string
  tipo: VolumetriaTipoPeriodo
  de_user_id: string | null
  de_nome: string | null
  inicio: string
  fim: string
  vigente: boolean
  criado_por: string | null
  itens: Array<{ hospital_key: string; hospital_nome: string; para_user_id: string; para_nome: string }>
}

/** Corpo de POST /api/volumetria/divisoes. */
export interface VolumetriaDividirCorpo {
  de_user_id: string
  /** hospital_key → user_id de quem recebe. Ausente = fica com a pessoa. */
  distribuicao: Record<string, string>
  inicio: string
  fim: string
}

/** Corpo de POST /api/volumetria/compartilhamentos (0060). */
export interface VolumetriaCompartilharCorpo {
  para_user_id: string
  hospitais: string[]
  inicio: string
  fim: string
}

/** Grupo da aba "Acontecendo agora": pelo papel de quem agiu. */
export type AtividadeGrupo = 'tecnico' | 'administrativo' | 'todos'

/** Uma linha da aba "Acontecendo agora" (GET /api/volumetria/atividade). */
export interface AtividadeItem {
  id: number
  quando: string | null
  /** Nome de quem agiu, já resolvido pelo cadastro. */
  quem: string
  user_id: string | null
  papel: UserRole | null
  acao: string
  /** Família da ação: relatorio, paciente, censo, kanban, pendencia, usuario. */
  tipo: string
  /** A frase da linha, com nomes (nunca id ou chave). */
  texto: string
  paciente: string | null
  /** Abre a ficha do paciente, quando a linha é de um. */
  internacao_id: number | null
  hospitais: Array<{ hospital_key: string; hospital_nome: string }>
}

export interface AtividadeResposta {
  grupo: AtividadeGrupo
  itens: AtividadeItem[]
  /** Há linhas mais antigas: a próxima página vem com `antes_de` = id da última. */
  mais: boolean
}

/** Uma região coberta por uma pessoa: a parte DELA naquela região. */
/** Minutos estimados por categoria de demanda: onde o tempo está sendo gasto.
 *  As chaves são as mesmas de `VolumetriaQuebra` (que conta casos), mas só as
 *  que entram na fila — categoria sem tempo simplesmente não aparece. */
export type VolumetriaMinutosCategoria = Partial<Record<keyof VolumetriaQuebra, number>>

export interface VolumetriaRegiaoDaPessoa {
  regiao: string
  hospitais: number
  /** Internados nos hospitais dela naquela região. 0 no administrativo. */
  pacientes: number
  pendencias: number
  horas: number
}

/** Uma região do grupo e quem responde por ela. Hospital compartilhado conta
 *  uma vez nos totais, e todas as pessoas que o cobrem entram em `responsaveis`. */
export interface VolumetriaRegiaoDoGrupo {
  regiao: string
  responsaveis: Array<{ user_id: string; nome: string }>
  hospitais: number
  pacientes: number
  pendencias: number
  horas: number
}

export interface VolumetriaPessoa {
  user_id: string
  /** Coordenador do grupo, que também trabalha nele (21/10/2026). */
  coordenador?: boolean
  /** O que é demanda da pessoa: relatórios ou, no Técnico 2, contas de alto fluxo.
   *  Ausente no grupo operacional e com o backend antigo. */
  demanda?: 'relatorios' | 'contas'
  /** Linha e posição na ordem definida pela equipe (28/12/2026). Ausente em quem
   *  não está nela, no grupo operacional e com o backend antigo. */
  linha_equipe?: number | null
  posicao_equipe?: number | null
  /** Pendências avulsas abertas (pedidas pelo gestor ou coordenador). Fora da
   *  carga em horas. Ausente com o backend antigo. */
  pendencias_abertas?: number
  /** Nome cadastrado no perfil; sem ele, um legível derivado do e-mail. */
  nome: string
  /** True quando `nome` foi derivado do e-mail (perfil sem nome cadastrado). */
  sem_nome: boolean
  email: string
  /** Sem hospital vinculado: vê a rede inteira. Para o coordenador é "área não
   *  definida", não "carrega tudo" — fica fora do gráfico e os indicadores
   *  abaixo vêm null. */
  sem_vinculo: boolean
  /** Operacional: a área vem das operadoras (0053) e os hospitais são
   *  derivados delas. Vincula-se operadora, não hospital. */
  por_operadora?: boolean
  /** Keys das operadoras do operacional. Vazio para quem é por hospital. */
  operadoras?: string[]
  /** Casos na fila (contagem). */
  total_pendencias: number | null
  /** Tempo estimado da fila, em horas. */
  horas: number | null
  /** horas ÷ capacidade diária: quantos dias para zerar a fila. */
  dias_fila: number | null
  /** Só no grupo técnico: % da capacidade dos próximos `prazo_dias` que os
   *  casos vencendo nesse prazo consomem. null no administrativo. */
  pressao_pct: number | null
  nivel: VolumetriaNivel | null
  capacidade_horas_dia: number
  /** True quando a capacidade veio de `capacidade_por_pessoa`, não do grupo. */
  capacidade_propria: boolean
  /** Ordenado por horas desc. Vazio quando `sem_vinculo`. */
  hospitais: VolumetriaHospitalDaPessoa[]
  /** Quantos hospitais a pessoa herdou em Operações. */
  hospitais_n: number
  /** Soma das quebras dos hospitais dela. null quando `sem_vinculo`. */
  quebra: VolumetriaQuebra | null
  /** Internados sob responsabilidade (técnico). null no administrativo/sem vínculo. */
  pacientes: number | null
  /** Regiões que a pessoa cobre, derivadas dos hospitais dela. */
  regioes: VolumetriaRegiaoDaPessoa[]
  /** Minutos estimados por categoria: onde o tempo dela está indo. */
  minutos_categoria: VolumetriaMinutosCategoria
  /** Entregas nos últimos `produtividade.dias` dias: relatórios gravados
   *  (técnico) ou cobranças marcadas como cobradas (administrativo). */
  concluidas: number
}

export interface VolumetriaHospitalSemCobertura {
  hospital_key: string
  hospital_nome: string
  operadora_key: string | null
  pendencias: number
  horas: number
  internados?: number | null
  /** Só no grupo administrativo: há quantos dias o hospital está sem censo. */
  dias_sem_censo?: number | null
  /** Só no grupo administrativo: operadoras com censo atrasado no hospital. */
  operadoras?: string[]
  quebra: VolumetriaQuebra
  minutos_categoria: VolumetriaMinutosCategoria
}

/** Uma operadora do cadastro e quem do grupo operacional responde por ela. */
export interface VolumetriaOperadoraDoGrupo {
  operadora_key: string
  operadora_nome: string
  responsaveis: Array<{ user_id: string; nome: string }>
}

/** Operadora com censo atrasado em hospital que ninguém do grupo cobre. É o
 *  que se atribui no grupo operacional. `operadora_key` null = hospitais sem
 *  operadora conhecida, sem a quem atribuir. */
export interface VolumetriaOperadoraSemCobertura {
  operadora_key: string | null
  operadora_nome: string | null
  hospitais: Array<{ hospital_key: string; hospital_nome: string; dias_sem_censo: number | null }>
  pendencias: number
  horas: number
}

// Um grupo (técnico OU administrativo). `papel` identifica o grupo
// ('coordenador_tecnico' | 'coordenador_administrativo'), não quem está logado.
export interface VolumetriaGrupo {
  papel: UserRole
  role_operacional: 'tecnico' | 'administrativo'
  total_pendencias: number
  total_horas: number
  /** Internados ativos na rede (técnico). null no administrativo. */
  total_pacientes: number | null
  /** Quebra total da rede, para os KPIs. */
  quebra: VolumetriaQuebra
  /** Sobrecarga → atenção → normal (fila desc dentro do nível); os `sem_vinculo` no fim. */
  pessoas: VolumetriaPessoa[]
  /** Pendência > 0 e nenhum vínculo explícito no grupo. Ordenado por horas desc. */
  sem_cobertura: VolumetriaHospitalSemCobertura[]
  /** Hospitais com conta de alto fluxo e nenhum Técnico 2 (Contas). */
  contas_sem_cobertura?: VolumetriaHospitalSemCobertura[]
  /** Grupo operacional: cada operadora e quem responde por ela. Vazio no técnico. */
  operadoras?: VolumetriaOperadoraDoGrupo[]
  /** Grupo operacional: `sem_cobertura` agrupado pela operadora a atribuir. */
  operadoras_sem_cobertura?: VolumetriaOperadoraSemCobertura[]
  /** Divisões temporárias de carga do grupo, vigentes e agendadas. */
  divisoes?: VolumetriaDivisao[]
  /** Quem responde por cada região, com o peso da região. */
  regioes: VolumetriaRegiaoDoGrupo[]
  /** Minutos estimados por categoria no grupo inteiro. */
  minutos_categoria: VolumetriaMinutosCategoria
  parametros: VolumetriaParametros
  parametros_meta: VolumetriaParametrosMeta
  produtividade: VolumetriaProdutividade
}

/** Entregas do grupo na janela: série diária sem buracos (dia sem entrega vem
 *  0) e o que foi feito por gente de fora do grupo (admin, gestor). */
export interface VolumetriaProdutividade {
  dias: number
  por_dia: Array<{ dia: string; concluidas: number }>
  total: number
  fora_do_grupo: number
}

export interface VolumetriaPayload {
  /** Papel de quem pediu o payload. */
  papel: UserRole
  /** 1 grupo (cada coordenador) ou 2 (admin vê os dois, para supervisão). */
  grupos: VolumetriaGrupo[]
  filtros: GestorFiltros
}

// Resposta de POST /api/login (e de POST /api/sessao/renovar). `refresh_token`
// só vem no modo Supabase; `expires_in` (s) é a validade do token de acesso.
export interface LoginResponse {
  token: string
  refresh_token?: string | null
  username: string
  expires_in: number | null
}

// Resposta de POST /api/register. Quando o projeto exige confirmação de e-mail,
// vem apenas { confirmacao_necessaria: true, email }; caso contrário já traz a sessão.
// `role` ecoa o papel escolhido no cadastro.
export interface RegisterResponse {
  confirmacao_necessaria: boolean
  email?: string
  role?: UserRole
  token?: string
  refresh_token?: string
  username?: string
  expires_in?: number
}

// Resposta de GET /api/me (identidade + papel resolvido do profile).
/** Técnico 1 (Concorrente): relatórios e anotações. Técnico 2 (Contas): na ficha
 *  do paciente, apenas anotações. O papel dos dois é `tecnico`. */
export type TipoTecnico = 'concorrente' | 'contas'

export interface MeResponse {
  username: string
  role: UserRole | null
  /** Nome de exibição: o cadastrado no perfil, senão derivado do e-mail. */
  nome?: string | null
  /** Senha definida pelo admin/analista (0048): o app oferece trocar. */
  senha_provisoria?: boolean
  /** Só do técnico (0092); null nos demais papéis. */
  tipo_tecnico?: TipoTecnico | null
}

// ── Gestão de usuários de acesso (contas de login) ──────────────────────────
export interface Usuario {
  user_id: string
  email: string | null
  /** Nome de exibição (opcional; contas antigas podem não ter). */
  nome?: string | null
  role: UserRole
  /** Só do técnico (0092); null nos demais papéis. */
  tipo_tecnico?: TipoTecnico | null
  criado_em?: string
  /** false = conta SUSPENSA pelo analista (403 em toda a API, sem apagar).
   *  Ausente/true = ativa. */
  ativo?: boolean
  /** Aguardando o dono criar a senha ("Crie sua senha", 0048): definida por
   *  outra pessoa ou troca pedida. */
  senha_provisoria?: boolean
  /** Keys dos hospitais associados. Vazio = sem restrição (vê todos). */
  hospitais?: string[]
  /** Só o operacional: keys das operadoras que ele atende, em todos os
   *  hospitais delas (0053). Vazio = vê todas. */
  operadoras?: string[]
}

export interface UsuariosPayload {
  usuarios: Usuario[]
}

// ── Auditoria / Movimentações (GET /api/auditoria*) ────────────────────────
// Um registro por ação feita na plataforma: quem (snapshot do usuário no
// momento), o quê (ação/entidade/alvo), quando e o resultado HTTP.

/** Família da ação. Espelha ENTIDADES do backend (application/auditoria.py). */
export type AuditEntidade =
  | 'relatorio' | 'paciente' | 'censo' | 'hospital' | 'operadora' | 'profissional'
  | 'escala' | 'usuario' | 'sessao' | 'kanban' | 'sistema' | 'outro'

export interface AuditLog {
  id: number
  /** Timestamp ISO (timestamptz do banco). */
  criado_em: string
  user_id?: string | null
  user_email?: string | null
  user_nome?: string | null
  user_role?: UserRole | string | null
  /** "entidade.verbo", ex.: relatorio.registrar. */
  acao: string
  entidade: AuditEntidade | string
  /** Id/chave do alvo (relatório, sessão de upload, key do hospital…). */
  entidade_id?: string | null
  /** Frase humana já montada pelo backend. */
  resumo: string
  /** Contexto de negócio livre (paciente, arquivos, campos alterados…). */
  detalhes?: Record<string, unknown> | null
  metodo?: string | null
  rota?: string | null
  status?: number | null
  resultado: 'ok' | 'erro'
  ip?: string | null
}

export interface AuditoriaPayload {
  itens: AuditLog[]
  total: number
  pagina: number
  limite: number
}

export interface AuditoriaOpcoes {
  entidades: Array<{ key: string; label: string }>
  acoes: Array<{ key: string; label: string; entidade: string }>
}

export interface AuditoriaTotais {
  acoes: number
  ok: number
  erros: number
  /** Tentativas barradas por permissão (403). */
  negados: number
  hoje: number
  por_entidade: Record<string, number>
}

/** Conta de acesso + sua atividade no período. `existe=false` = a conta foi
 *  apagada mas a trilha dela permanece. */
export interface AuditoriaUsuario extends Omit<Usuario, 'role'> {
  role: UserRole | string | null
  existe: boolean
  total: number
  ok: number
  erros: number
  por_entidade: Record<string, number>
  ultimo_em?: string | null
  ultimo_resumo?: string | null
}

export interface AuditoriaResumo {
  de: string
  totais: AuditoriaTotais
  usuarios: AuditoriaUsuario[]
}

// ── Linha do tempo (GET /api/auditoria/linha-do-tempo) ──────────────────────
// A trilha de Movimentações no formato da tela `linha` do protótipo do Bloco 2:
// só o que deu certo, com o ritmo, as áreas e os rankings já contados no servidor.

export type LinhaPeriodo = 'hoje' | '7' | '14'
/** Área da ficha (application/linha_do_tempo.AREAS). */
export type LinhaArea =
  | 'pacientes' | 'censos' | 'tarefas' | 'senhas' | 'contas' | 'fech' | 'auditores'
  | 'cad' | 'obs' | 'regras' | 'dist' | 'usuarios' | 'geral'
/** ok = feito ou aprovado; warn = ajuste, troca ou pedido; crit = recusa. */
export type LinhaTom = 'ok' | 'warn' | 'crit' | ''

export interface LinhaItem {
  id: number
  quando: string
  /** Dia e hora no horário de Brasília. */
  dia: string
  hora: string
  area: LinhaArea
  tom: LinhaTom
  texto: string
  quem_key: string | null
  quem: string
  papel: UserRole | string | null
  hospitais: Array<{ key: string; nome: string }>
  operadora: { key: string; nome: string } | null
  /** Abre a ficha do paciente. */
  internacao_id: number | null
  desfeito_em: string | null
  desfeito_hora: string | null
}

export interface LinhaBalde {
  id: string
  rot: string
  tit: string
  /** Fim de semana (sem tabela de feriados). */
  fraco: boolean
}

export interface LinhaRanking { key: string; nome: string; n: number }

export interface LinhaDoTempoPayload {
  periodo: LinhaPeriodo
  desde: string
  hoje: string
  hoje_total: number
  ritmo: Array<LinhaBalde & { n: number }>
  balde: LinhaBalde | null
  areas: Array<{ key: LinhaArea; rotulo: string; n: number }>
  tudo: number
  pessoas: Array<{ key: string; nome: string }>
  operadoras: Array<{ key: string; nome: string }>
  quem_mais: LinhaRanking[]
  onde: LinhaRanking[]
  total: number
  por_dia: Record<string, number>
  itens: LinhaItem[]
  mais: boolean
}

// ── Configurações (GET /api/configuracoes) ──────────────────────────────────
export interface OperadoraRegras {
  dias_uti: number
  dias_apartamento: number
  dias_enfermaria: number
  dias_entre_relatorios: number
  alerta_antecipado_dias: number
  dias_longa_permanencia: number
  dias_longa_avancada: number
  usar_longa_permanencia?: boolean
  fallback_sem_leito: string
  /** Censo a cada N dias = N - 1. 0 = todo dia. */
  censo_tolerancia_dias: number
  responsaveis?: string
  ativo: boolean
}

/** Regras que um hospital pode ter diferentes da operadora (relatório + censo). */
export interface RegrasCobranca {
  dias_uti: number
  dias_apartamento: number
  dias_enfermaria: number
  fallback_sem_leito: string
  dias_entre_relatorios: number
  alerta_antecipado_dias: number
  dias_longa_permanencia: number
  dias_longa_avancada: number
  usar_longa_permanencia: boolean
  /** Hospital não manda censo desta operadora: sai do quadro e não é cobrado. */
  censo_dispensado: boolean
  /** Censo a cada N dias = N - 1. 0 = todo dia (atrasa no dia seguinte). */
  censo_tolerancia_dias: number
  /** Dias em que o censo é exigido, 0 = segunda ... 6 = domingo. */
  censo_dias_semana: number[]
}

/** GET /api/hospital/{key}/regras: uma entrada por operadora vinculada. */
export interface RegrasHospitalOperadora {
  operadora_key: string
  operadora_nome: string
  padrao: RegrasCobranca
  efetiva: RegrasCobranca
  /** Campos em que o hospital difere da operadora. */
  personalizados: Array<keyof RegrasCobranca>
}

export interface OperadoraCard {
  key: string
  nome: string
  internados: number
  urgente: number
  em_dia: number
  em_monitoramento: number
  sla: number
  regras: Partial<OperadoraRegras>
  responsaveis?: string
  hospitais_count: number
}

export interface OperadoraStats {
  total_internados: number
  sem_relatorio: number
  relatorio_vencido: number
  relatorio_em_dia: number
  em_monitoramento: number
  sla: number
}

export interface OperadoraHospital {
  key: string
  nome: string
  internados?: number
  urgente?: number
  operadora_key?: string
  /** Hospital com regras de cobrança diferentes da operadora. */
  regras_proprias?: boolean
}

export interface OperadoraSelected {
  key: string
  nome: string
  regras: OperadoraRegras
  responsaveis?: string
  ativo: boolean
  stats: OperadoraStats
  hospitais: OperadoraHospital[]
}

export interface HospitalInternacao {
  nome?: string
  atendimento?: string | null
  leito?: string | null
  dias?: number
  status_relatorio?: string
}

export interface HospitalSelected extends HospitalFicha {
  key: string
  nome: string
  regiao?: string | null
  operadora_key?: string
  operadoras?: string[]
  operadoras_nomes?: OperadoraVinculo[]
  internados: number
  escala: Escala[]
  internacoes: HospitalInternacao[]
}

export interface ConfiguracoesPayload {
  operadoras: OperadoraCard[]
  op_selected: OperadoraSelected | null
  hospital_selected: HospitalSelected | null
  profs_ativos: Profissional[]
  view: 'overview' | 'edit' | 'hospital'
}

// ── Equipe (GET /api/equipe) ────────────────────────────────────────────────
export type ProfTipo = 'E' | 'M' | 'O'

export interface Profissional {
  id: number
  nome: string
  tipo: ProfTipo
  ativo: boolean | number
  criado_em?: string
  /** Só para o admin: o profissional tem conta de login na plataforma. */
  tem_acesso?: boolean
  /** Só para o admin, quando há conta: o atalho "Senha" da linha abre direto. */
  acesso_user_id?: string
  acesso_email?: string
  /** A conta aguarda o dono criar a senha (como `Usuario.senha_provisoria`). */
  acesso_senha_provisoria?: boolean
  /** Hospitais distintos na escala dele. */
  n_hospitais?: number
  /** Serviços que ele presta hoje (Senhas, Contas, Visitas...), pelos postos que valem. */
  servicos?: string[]
}

/** Conta de login de um médico/enfermeiro (ficha do profissional, admin). */
export interface AcessoProfissional {
  user_id: string
  email: string | null
  role: UserRole
  /** False quando o profissional está desativado (a conta acompanha o cadastro). */
  ativo: boolean
}

export interface Escala {
  id: number
  hospital_key?: string
  hospital_nome: string
  operadora_key: string
  servico: string
  profissional_id: number
  profissional_nome?: string
  profissional_tipo?: ProfTipo
}

export interface EquipePayload {
  enfermeiros: Profissional[]
  medicos: Profissional[]
  operadores: Profissional[]
  total_prof: number
  total_todos: number
  ops_lista: Array<{ key: string; nome: string }>
}

export interface ProfissionalDetalhe {
  profissional: Profissional
  escala: Escala[]
  /** Ausente = quem vê não gere contas (a ficha esconde a seção);
   *  null = profissional sem conta (a ficha oferece criar). */
  acesso?: AcessoProfissional | null
}

/** Resposta do POST /api/profissionais. */
export interface ProfissionalCriado {
  ok: boolean
  id: number
  /** Já havia profissional com este nome: veio o id dele, sem duplicar. */
  existing?: boolean
  /** Conta de login criada junto do cadastro... */
  acesso?: { user_id: string; email: string; role: UserRole }
  /** ...ou por que não foi (o cadastro fica gravado mesmo assim). */
  acesso_erro?: string
}

// ── Gestor / Fluxo (GET /api/gestor) ────────────────────────────────────────
export interface DiaMetricas {
  internados: number
  f0_9: number
  f10_29: number
  f30: number
  entradas: number
  altas: number
}

export interface SerieDia extends DiaMetricas {
  dia: string      // ISO — fim do bucket
  ini: string      // ISO — 1º dia do bucket (limite do clique-no-período)
  fim: string      // ISO — último dia do bucket
  label: string    // dd/mm (dia/semana) ou mmm/aa (mês, nas janelas 6m/1a)
}

export interface MediaPeriodo {
  internados_media: number
  altas_total: number
  entradas_total: number
  altas_dia: number
}

export interface GestorGrupo {
  key: string
  nome: string
  internados: number
  altas: number
  /** Só em `por_operadora`: hospitais DISTINTOS da operadora com movimento no
   *  período. Ausente nos demais agrupamentos (por hospital, por estado). */
  hospitais?: number
  /** Só em `por_hospital`: internados há 30 dias ou mais, a faixa "30+ dias" da
   *  tela. Ausente com o servidor anterior a 29/12/2026. */
  longa_30?: number
}

export interface PacienteDia {
  id: number
  /**
   * Vazio nos censos que não têm coluna de paciente: o hospital identifica a
   * internação pela `senha` de autorização. Use `identificacaoPaciente()`
   * (lib/texto) para exibir — nunca `nome` cru.
   */
  nome: string | null
  /** Senha de autorização do convênio; identifica o paciente quando não há nome. */
  senha?: string | null
  atendimento?: string | null
  hospital_key?: string
  hospital_nome?: string
  operadora_key: string
  operadora_nome?: string
  regiao?: string | null
  tipo_leito?: string | null
  dias: number
  faixa: '0_9' | '10_29' | '30p'
  situacao: 'ALTA' | 'INTERNADO'
  data_entrada?: string
  /** Só nas altas: "dd/mm/aaaa" e a chave do motivo (None = sem motivo). */
  data_alta?: string | null
  motivo_alta?: string | null
  /** Filtros de situação do Painel do Gestor (12/11/2026). A prorrogação que
   *  vale no dia analisado (só internados) e a negociação (folha rosa) aprovada
   *  mais recente da internação. Ausentes com o backend antigo. */
  prorrogacao?: { ate: string | null; pausada: boolean } | null
  negociacao?: NegociacaoPaciente | null
  /** Home care do relatório aprovado mais recente (13/11/2026). */
  homecare?: HomecarePaciente | null
}

/** Negociação (folha rosa) aprovada mais recente da internação, no Painel do
 *  Gestor e nos cards das Tarefas: espelho de
 *  `domain/folha_rosa.ultima_por_internacao`. Datas ISO. */
export interface NegociacaoPaciente {
  de: string | null
  para: string | null
  diarias: number | null
  data_inicio: string | null
  data_fim: string | null
  aceite: AceiteFolhaRosa | null
}

/** Pacientes com evento adverso num hospital, internados ou de alta, pelo resultado da
 *  negociação. `em_aberto`: ainda sem resultado. */
export type EventosDoHospital = { key: string; nome: string; pacientes: number; em_aberto: number }
  & Record<ResultadoEvento, number>

export interface GestorMetrics {
  dia: string
  dia_label: string
  /** Limites do período analisado. No modo dia/geral ambos = `dia`; no modo
   *  intervalo, o 1º e o último dia do bucket clicado. */
  dia_inicio: string
  dia_fim: string
  /** True quando o painel está ancorado num intervalo (clique numa coluna). */
  modo_intervalo: boolean
  hoje: DiaMetricas
  serie_30d: SerieDia[]
  media_mes: MediaPeriodo
  media_semestre: MediaPeriodo
  media_ano: MediaPeriodo
  /** Média do período da janela do gráfico (acompanha 30d/90d/6m/1a). */
  media_janela: MediaPeriodo
  media_janela_dias: number
  por_operadora: GestorGrupo[]
  por_hospital: GestorGrupo[]
  /** `key` = a sigla (SP); "" = hospital sem estado no cadastro. Ausente com o servidor
   *  anterior a 29/12/2026. */
  por_estado?: GestorGrupo[]
  /** Eventos adversos por hospital, maior primeiro. Ausente com o servidor anterior a
   *  29/12/2026. */
  eventos_adversos?: EventosDoHospital[]
  /** Só com o servidor anterior a 17/12/2026, que manda a lista inteira junto com os
   *  números. O atual a entrega em partes (`GestorPacientes`). */
  pacientes_dia?: PacienteDia[]
  /** Quantos pacientes do período há em cada situação. Ausente com o servidor antigo. */
  situacoes?: Record<'prorrogados' | 'negociacao' | 'aguardando_aceite' | 'homecare', number>
  /** Altas da lista por motivo, maior primeiro. `motivo` "" = alta sem motivo. */
  altas_por_motivo?: { motivo: string; total: number }[]
}

export interface GestorFiltros {
  operadoras: Array<{ key: string; nome: string }>
  /** `operadoras`: as que têm paciente no hospital (só no Gestor; ausente com o servidor
   *  anterior a 17/12/2026). `operadora_key` é a principal dele. */
  hospitais: Array<{ key: string; nome: string; operadora_key?: string; operadoras?: string[] }>
  regioes: string[]
}

/** GET /api/gestor/pacientes: os primeiros do recorte e quantos são ao todo. */
export interface GestorPacientes {
  pacientes: PacienteDia[]
  total: number
}

// GET /api/gestor devolve métricas e filtros juntos, num único payload aninhado.
export interface GestorResposta {
  metrics: GestorMetrics
  filtros: GestorFiltros
}

// ── Kanban de tarefas do analista ─────────────────────────────────────────────
// Quadro por TIPO/categoria (não por progresso). Cada coluna tem sua fonte:
// pacientes sem relatório (derivados de status_relatorio, sempre atuais),
// cobranças de censo e análise técnica.
// A coluna "Analisar censo" saiu: a revisão da extração passou a acontecer na
// própria tela de upload, onde o usuário completa ou descarta cada registro.

/** Coluna do kanban = categoria de tarefa. */
export type KanbanColuna = 'sem_relatorio' | 'aguardando_visita' | 'visitas_atrasadas' | EstadoCenso
  | ColunaAprovacao | ColunaAcompanhamento

/** Aba Acompanhamento (13/11/2026): prorrogação e negociação em colunas
 *  próprias. Não são pendência; o paciente pode estar em dia. */
export type ColunaAcompanhamento = 'prorrogacao_pausada' | 'evento_adverso' | 'homecare'

/** Coluna de aprovação (no quadro de pacientes): o relatório do administrativo
 *  espera quem aprova. "Devolvidos" saiu em 21/10/2026. */
export type ColunaAprovacao = 'aguardando_aprovacao'

/** Situação do relatório na aprovação (backend: aprovacao_relatorio). A
 *  devolução ao autor saiu em 21/10/2026 (migration 0057). 'devolvido' voltou em
 *  26/11/2026 como RECUSADO: final, com motivo (`recusa_motivo`), não conta. */
export type AprovacaoRelatorio = 'aprovado' | 'pendente' | 'devolvido'

// ── Prorrogação (0047) ────────────────────────────────────────────────────
/** Um período do pedido de prorrogação: acomodação e datas ISO. */
export interface PeriodoProrrogacao {
  acomodacao: string
  data_inicio: string
  data_fim: string
}

/** O pedido de prorrogação gravado no relatório. */
export interface PedidoProrrogacao {
  periodos: PeriodoProrrogacao[]
  justificativa: string
  justificativa_desc?: string | null
  complemento?: string | null
  pausada?: boolean
  /** A partir de quando a prorrogação ficou pausada (03/12/2026, pausa por período). */
  pausa_inicio?: string | null
  /** Por que ficou pausada (28/12/2026). */
  pausa_motivo?: string | null
  /** A negociação da pausa já terminou (17/12/2026). Só no envio. */
  negociacao_finalizada?: boolean
}

/** Como a negociação do evento adverso terminou (29/12/2026; lib/negociacaoEvento). */
export type ResultadoEvento = 'com_desconto' | 'sem_desconto' | 'descartado'

/** Em que pé está a negociação de uma ocorrência do paciente (17/12/2026). */
export interface NegociacaoOcorrencia {
  ocorrencia: 'evento_adverso' | 'prorrogacao_pausada'
  finalizada: boolean
  /** Quando e por quem foi finalizada (o nome). */
  em: string | null
  por: string | null
  /** Como terminou, só no evento adverso (29/12/2026). */
  resultado?: ResultadoEvento | null
  /** Quanto se negociou, em reais; null = não informado. */
  valor?: number | null
}

/** Um período em que a prorrogação ficou pausada; sem `fim`, é a pausa em curso. */
export interface PausaProrrogacao {
  inicio: string
  fim: string | null
}

/** Catálogos do Márcia: acomodações e justificativas ativas. */
export interface CatalogosProrrogacao {
  acomodacoes: { id: number; nome: string; grupo: string }[]
  justificativas: { codigo: string; descricao: string }[]
  /** A 0052 está no banco: sem ela a ficha esconde a seção da folha rosa. */
  folha_rosa?: boolean
  /** A 0054 está no banco: sem ela a modal esconde os blocos do relatório completo. */
  detalhes?: boolean
}

// ── Relatório completo da visita (0054) ───────────────────────────────────
// Chaves dos catálogos em lib/relatorioDetalhes.ts (espelho de
// domain/relatorio_detalhes.py).

/** Procedimento realizado ou negado: código e nome do catálogo TUSS. */
export interface ProcedimentoRelatorio {
  codigo: string
  nome: string
  qtde: number
  data?: string | null
}

export interface AltoCustoRelatorio {
  tipo: string
  medicacao?: string | null
  dose?: string | null
  data_inicio?: string | null
  data_fim?: string | null
}

export interface EventoAdversoRelatorio {
  data: string
  descricao: string
  /** A negociação do evento já tinha terminado no registro (17/12/2026). */
  negociacao_finalizada?: boolean
  /** Como terminou (29/12/2026). */
  negociacao_resultado?: ResultadoEvento
  /** Quanto se negociou, em reais; só na finalizada com desconto ou glosa. */
  negociacao_valor?: number
}

/** Acomodação utilizada: entrada e, quando saiu, a saída (vazia = ainda nela). */
export interface AcomodacaoUtilizada {
  acomodacao: string
  data_entrada: string
  data_saida?: string | null
}

export interface MedicacaoNegadaRelatorio {
  nome: string
  qtde?: number | null
  unidade?: string | null
  data_inicio?: string | null
  data_fim?: string | null
}

/** Troca de procedimento negociada com o hospital (códigos e nomes TUSS). */
export interface TrocaProcedimentoRelatorio {
  codigo_de: string
  nome_de: string
  codigo_para: string
  nome_para: string
  data?: string | null
}

export interface GlosaRelatorio {
  acomodacao: string
  diarias: number
  data_inicio?: string | null
  data_fim?: string | null
}

/** O relatório completo gravado: classificação da internação e os blocos
 *  marcados (só os preenchidos vêm). */
export interface DetalhesRelatorio {
  carater?: 'U' | 'E' | null
  tipo_internacao?: string | null
  /** A acomodação atual (tirada de `acomodacoes`) e a entrada nela. */
  acomodacao?: string | null
  acomodacao_desde?: string | null
  acomodacoes?: AcomodacaoUtilizada[]
  enfermeiro?: string | null
  /** O que foi analisado na visita (texto livre). */
  analise?: string | null
  /** Código do diagnóstico principal (um dos `cids` do relatório). */
  cid_principal?: string | null
  procedimentos?: ProcedimentoRelatorio[]
  alto_custo?: AltoCustoRelatorio[]
  evento_adverso?: EventoAdversoRelatorio
  glosas?: GlosaRelatorio[]
  medicacoes_negadas?: MedicacaoNegadaRelatorio[]
  procedimentos_negados?: ProcedimentoRelatorio[]
  trocas_procedimento?: TrocaProcedimentoRelatorio[]
  /** Solicitação de desospitalização (antes, home care): só quando marcada no relatório. */
  homecare?: HomecareRelatorio
  /** CID que o auditor sugeriu pelo App (16/11/2026): o relatório do App vai para
   *  aprovação sem CID, e quem aprova confirma ou troca a sugestão. */
  cid_sugerido?: CidSugerido | null
}

export interface CidSugerido {
  principal: { codigo: string; descricao?: string | null } | null
  secundarios: { codigo: string; descricao?: string | null }[]
  por?: string | null
  em?: string | null
}

/** A solicitação de desospitalização do relatório (29/12/2026, no lugar das
 *  respostas de home care). Chaves dos catálogos de lib/altaHomecare. Nada é
 *  obrigatório: null = não informado. */
export interface HomecareRelatorio {
  tipo?: string | null
  /** O texto de "Outros". */
  tipo_outro?: string | null
  motivo?: string | null
  motivo_outro?: string | null
  /** ISO. */
  data_solicitacao?: string | null
  observacoes?: string | null
  // Só nos registros de antes de 29/12/2026, e só para leitura.
  solicitado?: boolean | null
  oxigenioterapia?: string | null
  mobilizacao?: string | null
  consciencia?: string | null
  acesso_venoso?: boolean | null
  traqueostomia?: boolean | null
  curativo?: boolean | null
  ostomias?: boolean | null
  alimentacao?: string[]
}

/** A solicitação que vale na internação: a do relatório aprovado da visita mais
 *  recente (domain/alta_homecare.ultimo_por_internacao). */
export interface HomecarePaciente extends HomecareRelatorio {
  relatorio_id: number | null
  /** ISO. */
  data_visita: string | null
}

/** Uma linha do catálogo TUSS (GET /api/tuss). */
export interface ProcedimentoTuss {
  codigo: string
  nome: string
}

// ── Folha rosa (0052) ─────────────────────────────────────────────────────
/** Aceite do hospital na folha rosa (backend: domain/folha_rosa.ACEITES). */
export type AceiteFolhaRosa = 'sim' | 'nao' | 'aguardando'

/** O acordo de custo evitado com o hospital, gravado no relatório: a internação
 *  segue em `de` e o hospital cobra `para` por `diarias` negociadas. */
export interface FolhaRosa {
  de: string
  para: string
  diarias: number
  /** Período (ISO), opcional. */
  data_inicio?: string | null
  data_fim?: string | null
  aceite: AceiteFolhaRosa
  obs?: string | null
}

/** Situação da prorrogação vigente do paciente (backend: domain/prorrogacao.situacao). */
export type SituacaoProrrogacao = 'ativa' | 'termina_hoje' | 'terminou' | 'pausada'

/** O relatório que o card de aprovação mostra: o técnico lê antes de aprovar. */
export interface RelatorioEmAprovacao {
  id: number
  data_visita?: string | null
  medico?: string | null
  descricao?: string | null
  autor?: string | null
  /** Nome de quem escreveu, para exibir (o `autor` é o login). */
  autor_nome?: string | null
  autor_role?: string | null
  criado_em?: string | null
  aprovacao: AprovacaoRelatorio
  aprovacao_por?: string | null
  aprovacao_por_nome?: string | null
  aprovacao_em?: string | null
  tem_anexo?: boolean
  anexo_nome?: string | null
  /** Pedido de prorrogação; esses cards vêm primeiro na coluna. */
  prorrogacao?: PedidoProrrogacao | null
  /** "Prorrogação pausada" marcada no relatório (03/12/2026), com ou sem pedido. */
  prorrogacao_pausada?: boolean
  /** A partir de quando (ausente nas marcadas antes da pausa por período). */
  prorrogacao_pausa_inicio?: string | null
  /** Por que ficou pausada (28/12/2026). */
  prorrogacao_pausa_motivo?: string | null
  /** "Negociação finalizada" marcada na pausa (17/12/2026). */
  prorrogacao_negociacao_finalizada?: boolean
  /** Folha rosa negociada neste relatório. */
  folha_rosa?: FolhaRosa | null
  /** Relatório completo (0054): classificação e blocos marcados. */
  detalhes?: DetalhesRelatorio | null
}

/** Coluna do fluxo de censos: um card por HOSPITAL com internado ativo, na
 *  coluna que a cobertura do último censo decide (backend: cobrancas_censo.classificar). */
export type EstadoCenso =
  | 'censos_atrasados' | 'aguardando_censo' | 'aguardando_retorno' | 'censos_processados'

/** Um evento da timeline do card de censo (GET /kanban/censo/{key}/timeline):
 *  uma anotação (o que aconteceu num movimento, ou avulsa) ou um censo recebido. */
export interface CensoEvento {
  tipo: 'COBRADO' | 'ATUALIZADO' | 'COBRANCA_DESFEITA' | 'ATUALIZADO_DESFEITO' | 'NOTA'
    | 'DESFAZER_SOLICITADO' | 'DESFAZER_APROVADO' | 'DESFAZER_RECUSADO'
    | 'CENSO_RECEBIDO' | string
  titulo: string
  /** Texto da anotação. Ausente em CENSO_RECEBIDO. */
  texto?: string | null
  /** CENSO_RECEBIDO: dia a que o censo se refere. */
  data_censo?: string | null
  /** Instante (ISO com fuso). A tela mostra no fuso de quem lê. */
  em: string
  autor?: string | null
  autor_role?: string | null
}

/** Pedido para desfazer "Marcar como atualizado" esperando Gestor ou
 *  Coordenador (GET /kanban/censo/pedidos-desfazer, Distribuição de tarefas). */
export interface PedidoDesfazerCenso {
  hospital_key: string
  hospital_nome: string
  operadora_key?: string | null
  operadora_nome?: string | null
  solicitado_por?: string | null
  solicitado_por_role?: string | null
  /** Instante (ISO com fuso). */
  solicitado_em?: string | null
}

export interface CensoTimeline {
  hospital_key: string
  operadora_key?: string | null
  /** Janela da timeline, contando hoje (15 por enquanto). */
  dias: number
  desde: string
  /** Do mais antigo ao mais novo, como a timeline do paciente. */
  eventos: CensoEvento[]
}

/** Relatório do auditor externo a analisar (card da coluna analise_tecnica). */
export interface RelatorioExterno {
  relatorio_id?: number | null
  data_visita?: string | null
  medico?: string | null
  descricao?: string | null
  autor?: string | null
  tem_arquivo?: boolean
}

/** Um card de tarefa. `internacao_id` presente → abre o drawer do paciente. */
export interface KanbanTarefa {
  /** id da tarefa na sua fonte (pendência ou internação); estável p/ key React. */
  id: number | string
  coluna: KanbanColuna
  titulo: string                 // nome do paciente ou identificação da linha
  hospital_key?: string | null
  hospital_nome?: string | null
  /** Operadora do hospital — colore o avatar do card. */
  operadora_key?: string | null
  atendimento?: string | null
  /** Internação associada (colunas sem_relatorio/vencidos, e pendência já casada). */
  internacao_id?: number | null
  /** Dias sem relatório (sem_relatorio/vencidos), para priorização. */
  dias_sem_relatorio?: number | null
  /** Dia da alta: só nos cards de quem já saiu (colunas "Prorrogação Pausada" e
   *  "Eventos Adversos" da aba Acompanhamento). */
  data_alta?: string | null
  /** Presente = card do fluxo de censos (hospital + operadora, não paciente). */
  estado_censo?: EstadoCenso | null
  /** Nome da operadora do card de censo: o mesmo hospital aparece uma vez por
   *  operadora, e a cor do avatar sozinha não diferencia os dois cards. */
  operadora_nome?: string | null
  /** Card de censo da operadora do operacional. Ele recebe os censos de todas
   *  as operadoras dos hospitais dele, mas os da operadora dele vêm primeiro. */
  prioritario?: boolean
  /** Primeiro dia sem censo (YYYY-MM-DD); só em atrasados e aguardando retorno. */
  data_ref?: string | null
  /** Última cobrança feita e ainda sem resposta. Em "Censos atrasados" indica
   *  que o hospital já foi cobrado e continuou sem mandar. */
  cobrado_em?: string | null
  cobrado_por?: string | null
  /** "Censos atualizados" sem censo novo: o hospital confirmou que não havia
   *  paciente a gerar e alguém marcou o dia como atualizado. */
  atualizado_em?: string | null
  atualizado_por?: string | null
  /** Alguém pediu para desfazer a atualização e o pedido espera o Gestor ou
   *  um Coordenador: o card troca o "Desfazer" pelo aviso. */
  desfazer_pendente?: boolean
  /** Dia (ISO) a que o último censo do hospital SE REFERE, não o dia do upload
   *  (null = nunca enviou). Quem sobe hoje o censo de uma semana atrás não cobriu
   *  o dia de hoje, e é esta data que o card conta. */
  ultimo_censo?: string | null
  /** Há quantos dias foi o último censo, contado por `ultimo_censo`. */
  dias_sem_censo?: number | null
  /** false = o relatório não declarou a data e `ultimo_censo` é o dia do upload.
   *  Não aparece na tela; serve a quem for investigar uma data suspeita. */
  data_declarada?: boolean | null
  /** Análise técnica (coluna analise_tecnica) — habilita concluir o parecer. */
  analise_id?: number | null
  // ── Contexto clínico (cards de paciente) ──────────────────────────────────
  // Alimentam as linhas de detalhe do card e os filtros de prioridade da tela
  // (UTI, longa permanência, sem leito…), que rodam no cliente sobre o payload
  // já carregado — sem ida extra ao servidor a cada clique em chip.
  /** Senha de autorização; identifica o paciente nos censos sem coluna de nome. */
  senha?: string | null
  carteirinha?: string | null
  tipo_leito?: string | null
  leito_codigo?: string | null
  especialidade?: string | null
  medico?: string | null
  convenio?: string | null
  idade?: string | null
  sexo?: string | null
  data_entrada?: string | null
  data_ultima_visita?: string | null
  /** Dias internado (≠ dias_sem_relatorio). */
  dias?: number | null
  /** Janela de relatório da operadora; usada pelo chip "Urgentes". */
  janela_relatorio?: number | null
  status_relatorio?: string | null
  em_monitoramento?: boolean | null
  longa_10?: boolean | null
  longa_30?: boolean | null
  limite_longa?: number | null
  limite_avancada?: number | null
  // ── Visita agendada ───────────────────────────────────────────────────────
  // O compromisso do técnico de ir ver o paciente num dia. É o que separa a
  // coluna "Aguardando visita" da fila de "Sem relatório". Não é um status:
  // agendar não cumpre a obrigação de relatório.
  visita_agendada?: boolean | null
  /** Dia (ISO) da visita marcada. */
  visita_agendada_em?: string | null
  /** Quem marcou (e-mail do técnico). */
  visita_agendada_por?: string | null
  /** De QUEM é a visita (médico auditor). Diferente de quem marcou. */
  visita_agendada_medico?: string | null
  /** Horário da visita ("HH:MM"), migration 0035. Só exibição — nenhuma regra
   *  de vencimento ou ordenação depende dele, só a data. */
  visita_agendada_hora?: string | null
  /** Dias até a visita; negativo = o dia já passou. */
  dias_ate_visita?: number | null
  /** Passou do dia e a visita não foi registrada. */
  visita_agendada_vencida?: boolean | null
  /** Relatório do auditor externo que o técnico vai analisar. */
  relatorio_externo?: RelatorioExterno
  /** Dias até o relatório vencer pela regra do hospital/operadora. */
  dias_ate_vencer?: number | null
  /** Há relatório deste paciente esperando o técnico. */
  relatorio_em_aprovacao?: boolean | null
  /** Presente = card de aprovação (um card por relatório). */
  relatorio?: RelatorioEmAprovacao
  // ── Prorrogação: etiqueta "Prorrogado até" / "Prorrogação terminou" ───────
  prorrogacao_ate?: string | null
  prorrogacao_pausada?: boolean
  /** Home care do relatório aprovado mais recente: só nos cards da coluna
   *  "Desospitalização solicitada" da aba Acompanhamento (29/12/2026). */
  homecare?: HomecarePaciente | null
  /** Quem da equipe responde pelo card (23/10/2026): quem o tem no próprio
   *  quadro, pela área da Distribuição de tarefas. Vazio = ninguém cobre;
   *  ausente = o backend não conseguiu montar a equipe. */
  responsaveis?: ResponsavelCard[]
}

export interface ResponsavelCard {
  user_id: string
  nome: string
  papel: UserRole
  email?: string | null
}

/** Colunas de tarefas. O board do técnico traz só `analise_tecnica`; o do
 *  administrativo, as operacionais. Todas opcionais para cobrir os dois papéis. */
export interface KanbanColunas {
  sem_relatorio?: KanbanTarefa[]
  aguardando_visita?: KanbanTarefa[]
  visitas_atrasadas?: KanbanTarefa[]
  censos_atrasados?: KanbanTarefa[]
  aguardando_censo?: KanbanTarefa[]
  aguardando_retorno?: KanbanTarefa[]
  censos_processados?: KanbanTarefa[]
  aguardando_aprovacao?: KanbanTarefa[]
  // Aba Acompanhamento (13/11/2026). Ausentes com o backend antigo.
  prorrogacao_pausada?: KanbanTarefa[]
  evento_adverso?: KanbanTarefa[]
  homecare?: KanbanTarefa[]
}

/** Payload do GET /api/kanban — tarefas + opções de filtro (recortadas ao escopo).
 *  `filtros` reusa o mesmo formato do Gestor (operadoras/hospitais do escopo). */
export interface KanbanPayload {
  /** Qual board o backend montou: 'tecnico' (só análise técnica), 'administrativo'
   *  (2 operacionais) ou 'admin' (quadro completo: operacionais + análise técnica). */
  papel?: 'tecnico' | 'administrativo' | 'admin'
  /** Os primeiros cards de cada coluna, já filtrados e na ordem escolhida. */
  tarefas: KanbanColunas
  filtros: GestorFiltros
  /** Cards por coluna com os filtros da barra, contando os que não vieram. O
   *  servidor antigo não manda daqui para baixo (ver `emPartes` em prioridade.ts). */
  totais: Record<string, number>
  /** Cards por coluna, sem filtro nenhum. */
  gerais: Record<string, number>
  /** Quantos pacientes cada chip alcança, por aba. */
  contagens: Record<'pacientes' | 'acompanhamento', Record<string, number>>
  contagens_censo: Record<'operadoras' | 'faixas', Record<string, number>>
  operadoras_censo: Array<{ key: string; nome: string }>
  /** Pacientes, e não cards: o mesmo pode estar em duas colunas. */
  pacientes_acompanhamento: number
}

/** Corpo de POST /api/kanban/analise/{id}/concluir — o parecer do técnico interno. */
export interface ConcluirAnalisePayload {
  comentario?: string | null
  veredito: 'APROVADO' | 'REJEITADO'
}

// ── Diretoria (GET /api/diretoria) ──────────────────────────────────────────
export interface DiretoriaOperadora {
  key: string
  nome: string
  responsaveis?: string
  janela_relatorio?: number | null
  internados: number
  em_monitoramento: number
  sem_relatorio: number
  relatorio_vencido: number
  proximo_vencer: number
  relatorio_em_dia: number
  longa_permanencia: number
  longa_avancada: number
  total_altas: number
  sla: number
  /** Hospitais vinculados à operadora no cadastro (rede), já recortados ao escopo
   *  do usuário. A base cresce sozinha pelos censos: um censo com pacientes de um
   *  convênio prova que aquele hospital atende aquela operadora. */
  hospitais?: number
  /** Destes, quantos tiveram movimento — hospital parado continua na rede. */
  hospitais_ativos?: number
}

export interface TopHospital {
  hospital_nome: string
  operadora_key?: string
  internados: number
}

export interface DiretoriaPayload {
  hoje_efetivo?: string
  sla_global: number
  total_alertas: number
  total_internados: number
  sem_relatorio: number
  relatorio_vencido: number
  proximo_vencer: number
  relatorio_em_dia: number
  em_monitoramento: number
  longa_permanencia: number
  longa_avancada: number
  total_altas: number
  relatorios_7d: number
  relatorios_30d: number
  total_relatorios: number
  por_operadora: DiretoriaOperadora[]
  trend_semanal: number[]
  trend_labels: string[]
  top_hospitais: TopHospital[]
}

// ── Upload de censos (POST /api/upload/stage → /api/upload/processar) ───────
// O parser extrai os pacientes; os válidos entram no banco. Os que não validaram
// voltam em `pendentes_detalhe` (já persistidos como pendência do Kanban) para o
// usuário completar na hora via POST /api/upload/pendencia/{id}/completar.

/** Campo da ficha que o parser não capturou (ou capturou inválido) e a tela pede. */
export type CampoCenso = 'atendimento' | 'nome' | 'data_entrada' | 'data_alta'

/** Paciente extraído do censo que NÃO passou na validação. */
export interface PendenteCenso {
  /** Id da pendência persistida (null só se o backend não devolveu o id). */
  pendencia_id: number | null
  arquivo?: string
  hospital_key?: string | null
  hospital_nome?: string | null
  /** Frases do validador (contexto para o usuário). */
  motivos: string[]
  /** Campos que o usuário precisa informar/corrigir para gravar. */
  campos_faltantes: CampoCenso[]
  // Ficha extraída — os 4 primeiros são editáveis; o resto é contexto.
  atendimento?: string | null
  nome?: string | null
  data_entrada?: string | null
  data_alta?: string | null
  situacao?: string | null
  data_nascimento?: string | null
  setor?: string | null
  leito_codigo?: string | null
  tipo_leito?: string | null
  especialidade?: string | null
  medico?: string | null
  convenio?: string | null
  categoria?: string | null
  /** Demais campos da lista do negócio (05/10/2026), só como contexto. */
  senha?: string | null
  carteirinha?: string | null
  hora_entrada?: string | null
  hora_alta?: string | null
  diagnostico?: string | null
}

/** Um paciente gravado por um arquivo do censo (conferência na tela de upload). */
/** O que há de errado com um paciente da lista de conferência. */
export interface ProblemaPaciente {
  /** `convenio_nao_reconhecido` | `outra_operadora` | `sem_convenio`. */
  tipo: string
  /** Frase pronta para ler — a tela não remonta texto de domínio. */
  texto: string
}

export interface PacienteGravado {
  /** O que há de errado com ESTE paciente (ausente = nada). Marcado na linha
   *  para o usuário achar QUEM tem o problema, não só quantos são. */
  problema?: ProblemaPaciente | null
  /** Corrigido na modal de edição, só nesta tela: a operadora escolhida resolveu
   *  o alerta da linha. Não vem do backend — existe para o aviso derivado (que é
   *  remontado a cada render a partir das listas do arquivo) não ressuscitar um
   *  problema que o usuário acabou de resolver. */
  resolvido?: boolean
  /** Id da internação gravada — é o que permite editar o paciente direto da
   *  lista de conferência do envio. Ausente em resultados de envios antigos,
   *  processados antes de o backend devolver o id: a linha existe, o lápis não. */
  id?: number | null
  nome?: string | null
  /** Identificação do paciente nos censos sem coluna de nome (ver `nome`). */
  senha?: string | null
  atendimento?: string | null
  /** Número do paciente na operadora, lido do censo. É o que se leva para a
   *  operadora ao autorizar uma diária, e o campo que mais sofre com erro de
   *  leitura (dígitos longos, impressos quebrados em duas linhas). */
  carteirinha?: string | null
  situacao: 'INTERNADO' | 'ALTA'
  leito_codigo?: string | null
  /** Convênio lido do próprio censo — o mesmo hospital atende várias operadoras. */
  convenio?: string | null
  /** Operadora sob a qual o paciente foi GRAVADO (key do cadastro), que pode não
   *  ser a escolhida no envio. É o que a correção de convênio ajusta, e o que
   *  define as regras de avaliação do paciente. */
  operadora_key?: string | null
  data_entrada?: string | null
  data_alta?: string | null
  /** Os demais campos que o negócio pediu para conferir no envio (05/10/2026).
   *  Vazio = o censo daquele hospital não informou. Ausentes em resultados de
   *  envios processados antes de o backend devolvê-los. */
  hora_entrada?: string | null
  hora_alta?: string | null
  data_nascimento?: string | null
  /** Acomodação: UTI, APARTAMENTO, ENFERMARIA (o que as regras de prazo usam). */
  tipo_leito?: string | null
  diagnostico?: string | null
  medico?: string | null
}

/** Um paciente que o censo tentou mover de seguradora. */
export interface ConflitoOperadora {
  atendimento?: string | null
  nome?: string | null
  /** Onde o paciente ESTÁ (e continuou). */
  operadora_atual: string
  /** O que o censo trouxe e foi recusado. */
  operadora_do_censo: string
  convenio_atual?: string | null
  convenio_do_censo?: string | null
}

/** Paciente criado por este envio que JÁ existia em outro hospital. */
export interface EmOutroHospital {
  atendimento?: string | null
  nome?: string | null
  internacao_id: number
  hospital_key: string
  hospital_nome: string
  operadora_key?: string | null
  status?: string | null
}

/** Linha que o envio segurou: o mesmo atendimento já está em outro hospital. */
export interface AguardandoOutroHospital {
  pendencia_id: number
  atendimento?: string | null
  nome?: string | null
  hospital_key: string
  hospital_nome?: string | null
  internacao_id: number
  status?: string | null
}

export interface UploadCensoResult {
  arquivo: string
  /** O censo que este arquivo gerou (`censos.id`). É por ele que a lista remove
   *  um paciente DESTE documento sem apagar a ficha de quem já existia antes. */
  censo_id?: number
  hospital?: string
  hospital_nome?: string
  tipo?: string
  /** Pacientes válidos gravados. */
  total?: number
  /** Pacientes que este envio CRIOU (o desfazer remove exatamente estes). */
  criados?: number
  /** Atendimentos que JÁ existiam e foram atualizados — o desfazer NÃO os remove. */
  atualizados?: string[]
  /** Quebra de `total` por situação. Os censos desta safra são MISTOS (o mesmo PDF
   *  traz internados e as altas do dia) e a classificação é por paciente: quem tem
   *  data_alta vira ALTA. Mostrar a quebra evita a leitura de que um arquivo de
   *  altas teria cadastrado gente em leito. */
  altas?: number
  internados?: number
  /** Quem entrou, nominalmente — a tela lista para conferência na hora. */
  gravados_detalhe?: PacienteGravado[]
  /** Telemetria do parser: divergência entre linhas extraídas e o total impresso no PDF. */
  avisos?: string[]
  pendentes?: number
  pendentes_detalhe?: PendenteCenso[]
  /** O layout foi lido, mas o hospital não está no cadastro: nada foi gravado.
   *  A tela pede o hospital e reprocessa o arquivo (mesma sessão). */
  precisa_hospital?: boolean
  /** Nome do hospital lido do PDF — sugestão para cadastrar/casar. */
  hospital_sugerido?: string | null
  /** Operadora lida do PDF: key do cadastro, ou null quando nenhuma casou
   *  (nunca uma key inventada — a tela pede a escolha ao usuário). */
  operadora?: string | null
  operadora_nome?: string | null
  /** Pacientes que o parser extraiu e ficaram aguardando o hospital. */
  pacientes_extraidos?: number
  /** Dia a que o censo se refere (ISO `AAAA-MM-DD`), lido do cabeçalho do próprio
   *  relatório. `null` quando o arquivo não declara — a tela então não mostra
   *  data, em vez de exibir um palpite. */
  data_censo?: string | null
  /** Pacientes que o censo trouxe mas que JÁ tinham alta e não foram alterados:
   *  a entrada do censo não é posterior à alta registrada, então é a mesma
   *  internação que já terminou. Não é erro — é o censo repetindo quem já saiu. */
  mantidos_com_alta?: MantidoComAlta[]
  /** Pacientes em homecare que o censo ainda listou. Nada deles muda: o
   *  homecare só termina na alta manual. */
  mantidos_homecare?: { atendimento?: string | null; nome?: string | null; internacao_id?: number }[]
  /** Pacientes que este censo tentou mover de uma operadora para OUTRA e que
   *  não foram movidos: a internação ficou na operadora que já tinha.
   *
   *  Exige decisão humana porque o sistema não sabe qual lado está errado — o
   *  convênio impresso no PDF, ou o cadastro anterior do paciente. Trocar
   *  sozinho seria mudar a seguradora de alguém em silêncio, e é da operadora
   *  que saem as regras de avaliação e a apuração da cobrança. */
  conflitos_operadora?: ConflitoOperadora[]
  /** Pacientes que este envio criou e que já existiam em OUTRO hospital (mesmo
   *  atendimento ou carteirinha, mesma pessoa). Sinal de arquivo enviado no
   *  hospital errado: a tela alerta e oferece desfazer. */
  em_outro_hospital?: EmOutroHospital[]
  /** Pacientes com o MESMO atendimento já gravado em OUTRO hospital, que este
   *  envio NÃO salvou (13/11/2026): a tela pergunta se salva neste hospital ou
   *  descarta. */
  aguardando_outro_hospital?: AguardandoOutroHospital[]
  /** Operadora escolhida por quem enviou (passo 1 da tela). É o padrão para quem
   *  não tem convênio reconhecido — não é a operadora de todo mundo do arquivo. */
  operadora_escolhida?: string | null
  /** Dupla checagem do envio: pacientes que entraram sob operadora DIFERENTE da
   *  escolhida, porque o convênio deles é de outra. Um censo é do hospital e pode
   *  ser misto, então isto é normal — mas precisa ser dito, senão o envio diverge
   *  em silêncio do que o usuário pediu. Vazio = tudo entrou como escolhido. */
  operadoras_divergentes?: OperadoraDivergente[]
  /** Pacientes com convênio impresso que NÃO casou com nenhuma operadora do
   *  cadastro: entraram sob a escolhida. Sinal de cadastro incompleto. */
  convenios_nao_reconhecidos?: PacienteConvenio[]
  /** Pacientes que entraram SEM convênio nenhum no PDF. A linha deles já era
   *  marcada na lista; sem esta lista o painel não tinha o que dizer sobre a
   *  marca, e o usuário via o alerta na linha sem achar a explicação. */
  sem_convenio?: PacienteConvenio[]
  erro?: string
  /** Por que o arquivo não foi lido, quando há `erro`:
   *  - `imagem`: PDF digitalizado/escaneado, sem texto. Não há o que ler; os
   *    pacientes deste censo precisam ser cadastrados à mão.
   *  - `formato_desconhecido`: tem texto, mas o layout não é reconhecido — caso
   *    de avisar o suporte para incluir o modelo. */
  erro_tipo?: 'imagem' | 'formato_desconhecido' | null
}

/** O mínimo para reconhecer um paciente na conferência do envio. */
export interface PacienteConvenio {
  nome?: string | null
  atendimento?: string | null
  /** Convênio como está impresso no censo — é por ele que se reconhece o caso. */
  convenio?: string | null
}

/** Um grupo de pacientes que entrou sob operadora diferente da escolhida. */
export interface OperadoraDivergente {
  operadora_key: string
  operadora_nome?: string
  /** Quantos pacientes — pode ser maior que `pacientes.length`, que é amostra. */
  total: number
  /** Alguns nomes, para reconhecer o caso sem despejar o censo inteiro. */
  pacientes: PacienteConvenio[]
  /** Os atendimentos de TODOS (não só dos exibidos). É o que permite descontar
   *  do total quem foi corrigido ou removido nesta tela: com só a amostra,
   *  remover alguém fora dos 5 primeiros deixava o alerta com a contagem antiga. */
  atendimentos?: string[]
}

/** Um arquivo de censo dentro de um dia da timeline do hospital. */
export interface CensoArquivo {
  censo_id: number
  arquivo?: string | null
  tipo?: string | null
  /** Quando o arquivo foi enviado — diferente do dia a que o censo se refere. */
  processado_em?: string | null
  /** Preenchido quando o envio foi desfeito; o registro continua na timeline. */
  revertido_em?: string | null
  total_pacientes: number
}

/** Um paciente que apareceu num censo. */
export interface CensoPaciente {
  id: number
  nome?: string | null
  senha?: string | null
  atendimento?: string | null
  leito_codigo?: string | null
  convenio?: string | null
  data_entrada?: string | null
  data_alta?: string | null
  status?: string | null
  /** "novo" = este censo criou a internação; "atualizado" = já existia. */
  origem?: string
}

/** Um dia da timeline: os censos daquele dia e quem veio neles. */
export interface CensoDia {
  /** Data de REFERÊNCIA do censo (ISO). `null` quando o relatório não declara. */
  data: string | null
  arquivos: CensoArquivo[]
  pacientes: CensoPaciente[]
  /** Pessoas distintas no dia (o mesmo paciente pode estar em dois arquivos). */
  total_pacientes: number
  /** Destes, quantos ENTRARAM neste dia. */
  novos: number
}

export interface TimelineHospital {
  hospital_key: string
  hospital_nome: string
  total_censos: number
  dias: CensoDia[]
}

/** Paciente que o censo trouxe, mas que já estava com alta no sistema. */
export interface MantidoComAlta {
  atendimento?: string | null
  nome?: string | null
  /** Alta que já estava registrada (ISO). */
  data_alta?: string | null
  /** Entrada que o censo trouxe — anterior ou igual à alta, por isso não reabriu. */
  data_entrada?: string | null
}

export interface UploadCensoResponse {
  sessao: string
  resultados: UploadCensoResult[]
}

/** Hospital informado pelo usuário para um arquivo cujo hospital o PDF não trouxe
 *  no cadastro: um hospital cadastrado (`key`) OU um novo (`nome` + `operadora_key`,
 *  auto-cadastrado ao processar). */
export interface HospitalManual {
  key?: string
  nome?: string
  operadora_key?: string
}

// Corpo de POST /api/upload/pendencia/{id}/completar — só os campos enviados
// sobrepõem o que o parser extraiu.
export interface CompletarPendenciaPayload {
  hospital_key?: string | null
  atendimento?: string | null
  nome?: string | null
  data_entrada?: string | null
  data_alta?: string | null
}

/** `ok=false` com 200 = ainda falta algo: `campos_faltantes` diz o quê. */
export interface CompletarPendenciaResponse {
  ok: boolean
  pendencia_id?: number
  /** Situação com que o paciente entrou — soma na coluna certa do placar do upload. */
  situacao?: 'INTERNADO' | 'ALTA'
  /** O que a linha da conferência precisa, como as demais do censo: o id libera a
   *  lixeira e o lápis, e a operadora e o problema decidem a aba dela. */
  internacao_id?: number | null
  operadora_key?: string | null
  problema?: ProblemaPaciente | null
  erro?: string
  motivos?: string[]
  campos_faltantes?: CampoCenso[]
}

// Dados do paciente novo a cadastrar (Visão Geral → "Adicionar paciente").
// hospital_key/nome/data_entrada são obrigatórios; o resto é opcional.
export interface PacienteNovo {
  hospital_key: string
  /** Operadora escolhida no modal; o hospital sozinho não a define (N-N). */
  operadora_key?: string | null
  /** Opcional desde 13/11/2026: sem ele o backend usa a chave provisória
   *  (nome + entrada), e cadastrar de novo acha a mesma ficha. */
  atendimento?: string | null
  /** Nome OU senha (26/11/2026): pode ir vazio quando há senha. */
  nome: string
  /** Senha de autorização; sem nome, é ela que identifica o paciente. */
  senha?: string | null
  data_entrada: string
  /** Preenchida = paciente cadastrado já com alta (status ALTA no backend). */
  data_alta?: string | null
  tipo_leito?: string | null
  especialidade?: string | null
  medico?: string | null
}

// Resposta de POST /api/internacoes (adicionar paciente manualmente na Visão Geral).
// `ja_existia` = o (hospital, atendimento) já tinha internação; não duplicou.
export interface CriarInternacaoResponse {
  ok: boolean
  internacao_id: number
  ja_existia?: boolean
}

export interface InternacaoDados {
  id: number
  /**
   * Vazio nos censos que não têm coluna de paciente: o hospital identifica a
   * internação pela `senha` de autorização. Use `identificacaoPaciente()`
   * (lib/texto) para exibir — nunca `nome` cru.
   */
  nome: string | null
  /** Senha de autorização do convênio; identifica o paciente quando não há nome. */
  senha?: string | null
  atendimento?: string | null
  /** Número do paciente na operadora, lido do censo (migration 0028). */
  carteirinha?: string | null
  hospital_nome?: string | null
  hospital_key?: string | null
  tipo_leito?: string | null
  leito_codigo?: string | null
  especialidade?: string | null
  diagnostico?: string | null
  medico?: string | null
  idade?: string | null
  /** Recém-nascido: 1 ou 0, calculado no servidor pelo nome ("RN de ..."), pela
   *  idade ou pela data de nascimento (domain/recem_nascido.py). */
  rn?: number | null
  sexo?: string | null
  dias?: number | null
  dias_sem_relatorio?: number | null
  dias_ate_vencer?: number | null
  janela_relatorio?: number | null
  gatilho?: number | null
  data_entrada?: string | null
  data_ultima_visita?: string | null
  /** Hora da internação, quando o censo trouxe. */
  hora_entrada?: string | null
  /** Convênio como o censo trouxe, já padronizado: diz a modalidade
   *  ("Bradesco Operadora de Planos"), que a `operadora_key` sozinha não diz. */
  convenio?: string | null
  /** Data de nascimento (só chega com a migration 0049 aplicada). */
  data_nascimento?: string | null
  /** Data da alta, quando houve (censo de altas ou alta por ausência). */
  data_alta?: string | null
  hora_alta?: string | null
  /** De onde veio a alta: do censo do hospital, inferida pela ausência no
   *  censo, ou dada à mão. Só `manual` e `inferida` podem ser desfeitas. */
  alta_origem?: 'censo' | 'inferida' | 'manual' | null
  /** Chave do motivo da alta (`lib/motivoAlta`). Só a alta manual tem, por
   *  enquanto; a do censo e a inferida chegam sem. */
  motivo_alta?: string | null
  status?: string | null
  status_relatorio?: string | null
  longa_10?: boolean
  longa_30?: boolean
  obs?: string | null
  operadora_key?: string | null
  /** Visita marcada pelo técnico (ver KanbanTarefa). */
  visita_agendada?: boolean | null
  visita_agendada_em?: string | null
  visita_agendada_por?: string | null
  visita_agendada_medico?: string | null
  visita_agendada_hora?: string | null
  visita_agendada_vencida?: boolean | null
  /** Há relatório do paciente esperando o técnico. */
  relatorio_em_aprovacao?: boolean | null
  /** Prorrogação vigente (só de relatório aprovado). */
  prorrogacao_inicio?: string | null
  prorrogacao_ate?: string | null
  prorrogacao_acomodacao?: string | null
  prorrogacao_justificativa_desc?: string | null
  prorrogacao_pausada?: boolean | null
  prorrogacao_situacao?: SituacaoProrrogacao | null
  /** Os períodos em que a prorrogação ficou pausada, do mais antigo ao mais novo (03/12/2026). */
  prorrogacao_pausas?: PausaProrrogacao[]
  /** Evento adverso e prorrogação pausada: a negociação de cada um (17/12/2026).
   *  Vazio = o paciente não tem nenhum dos dois. */
  negociacoes?: NegociacaoOcorrencia[]
  /** Home care do relatório aprovado mais recente (13/11/2026): no topo da
   *  ficha, como o "Prorrogado até". Ausente com o backend antigo. */
  homecare?: HomecarePaciente | null
  /** O paciente não é da área de quem abriu a ficha (o filtro "Todos os
   *  pacientes" leva o técnico até ele): a ficha abre só para leitura. Ausente
   *  com o backend antigo. */
  fora_da_area?: boolean
}

export type TimelineVariante =
  | 'info' | 'success' | 'warning' | 'danger' | 'neutral' | 'muted'

export interface TimelineEvento {
  tipo: string
  titulo: string
  descricao?: string | null
  /** Data ISO (YYYY-MM-DD ou timestamp). Ausente nos marcos "Hoje". */
  data?: string | null
  /** Marco do estado atual (Pendente) — exibido como "Hoje", sem data. */
  hoje?: boolean
  variante: TimelineVariante
  /** Quem registrou (e-mail/identificador). Presente em eventos de relatório. */
  autor?: string | null
  /** Nome de quem registrou: é o que a tela mostra, nunca o e-mail. */
  autor_nome?: string | null
  /** Papel de quem registrou — colore o relatório na timeline. Null = histórico. */
  autor_role?: UserRole | string | null
  /** Médico auditor do relatório — exibido na timeline no lugar do autor. */
  medico?: string | null
  /** Exclusivo de VISITA_AGENDADA (migration 0034): 'agendada' | 'cancelada'.
   *  Cancelar atualiza o MESMO evento, então este campo é o que diferencia os
   *  dois estados de um card que, no banco, é uma linha só. */
  status_visita?: string | null
  /** Horário da visita ("HH:MM"), migration 0035. Só em VISITA_AGENDADA. */
  hora?: string | null
  /** Relatório com folha rosa (0052): o card vai rosa. Só em RELATORIO. */
  folha_rosa?: boolean
  /** MUDANCA_ACOMODACAO (08/10/2026): de onde o censo tirou o paciente e para
   *  onde ele foi (valores do `tipo_leito`, ex.: "UTI", "APARTAMENTO"). */
  de?: string | null
  para?: string | null
  /** Ficha do paciente (0049): o evento é de OUTRA internação da mesma pessoa
   *  (outro hospital, reinternação). Ausente nos eventos da internação aberta. */
  outra_internacao?: boolean
  /** Internação de onde o evento vem. Também nos marcos de troca de hospital. */
  internacao_id?: number
  hospital_nome?: string | null
  /** False: hospital fora do escopo do usuário; a passagem vem só resumida e
   *  a ficha de lá não abre. */
  acessivel?: boolean
  /** Documento da anotação (COMENTARIO, 29/12/2026): o nome para a tela e o
   *  evento que o baixa. Ausentes na anotação sem documento. */
  anexo_nome?: string | null
  evento_id?: number | null
  /** A anotação que quem abriu a ficha pode excluir (29/12/2026, chamado #35):
   *  quem escreveu, a coordenação ou o administrador. Vem com `evento_id`. */
  pode_excluir?: boolean
  /** O relatório que o evento mostra (RELATORIO e TROCA_ACOMODACAO, 08/10/2026):
   *  o clique abre a ficha dele. Ausente nos eventos antigos. */
  relatorio_id?: number | null
}

export interface InternacaoTimeline {
  internacao_id: number
  status_relatorio?: string | null
  eventos: TimelineEvento[]
  /** Quantas internações a pessoa tem no sistema (ela inclusive). */
  internacoes?: number
  /** Internação que começou DEPOIS desta, se houver. */
  internacao_mais_recente?: {
    id: number
    hospital_nome?: string | null
    data_entrada?: string | null
    status?: string | null
    acessivel: boolean
  } | null
}

/** Internação que pode ser do mesmo paciente: só o nome bate (0049). */
export interface SugestaoPessoa {
  id: number
  internacao_id: number
  nome?: string | null
  hospital_nome?: string | null
  data_entrada?: string | null
  data_alta?: string | null
  status?: string | null
}

/** Um relatório registrado na internação — alimenta o card "Relatórios" da ficha. */
export interface RelatorioItem {
  id: number
  /** Data clínica da visita (YYYY-MM-DD). */
  data_visita?: string | null
  medico?: string | null
  descricao?: string | null
  /** Timestamp (data+hora) de quando o relatório foi anexado ao sistema. */
  criado_em?: string | null
  /** Quem anexou (e-mail/identificador). */
  autor?: string | null
  /** Nome de quem anexou: é o que a tela mostra, nunca o e-mail. */
  autor_nome?: string | null
  /** Papel de quem anexou — colore o marcador, igual à timeline. */
  autor_role?: UserRole | string | null
  fonte?: string | null
  /** True quando há documento anexado (baixável via /relatorio/:id/arquivo). */
  tem_anexo?: boolean
  /** Nome do documento anexado, como foi enviado. */
  anexo_nome?: string | null
  /** CIDs do paciente que o relatório trata, copiados no registro. */
  cids?: { codigo: string; descricao?: string | null }[]
  /** Aprovação do técnico: só o aprovado conta como visita. */
  aprovacao?: AprovacaoRelatorio
  aprovacao_por?: string | null
  /** Nome de quem aprovou ou recusou, para exibir. */
  aprovacao_por_nome?: string | null
  aprovacao_em?: string | null
  /** Motivo da recusa (só no recusado). */
  recusa_motivo?: string | null
  /** Pedido de prorrogação deste relatório. */
  prorrogacao?: PedidoProrrogacao | null
  /** "Prorrogação pausada" marcada no relatório (03/12/2026), com ou sem pedido. */
  prorrogacao_pausada?: boolean
  /** A partir de quando (ausente nas marcadas antes da pausa por período). */
  prorrogacao_pausa_inicio?: string | null
  /** Por que ficou pausada (28/12/2026). */
  prorrogacao_pausa_motivo?: string | null
  /** "Negociação finalizada" marcada na pausa (17/12/2026). */
  prorrogacao_negociacao_finalizada?: boolean
  /** Folha rosa negociada neste relatório. */
  folha_rosa?: FolhaRosa | null
  /** Relatório completo (0054): classificação e blocos marcados. */
  detalhes?: DetalhesRelatorio | null
}

export interface InternacaoRelatorios {
  internacao_id: number
  relatorios: RelatorioItem[]
}

/** Uma linha do catálogo CID-10 (GET /api/cid), com a hierarquia resolvida. */
export interface Cid {
  codigo: string
  tipo: 'categoria' | 'subcategoria'
  descricao: string
  categoria: string
  categoria_descricao: string
  grupo?: string | null
  grupo_descricao?: string | null
  capitulo?: number | null
  capitulo_romano?: string | null
  capitulo_descricao?: string | null
  /** '+' = etiologia (cruz), '*' = manifestação (asterisco). */
  classificacao?: '+' | '*' | null
  /** Só vale para um sexo. */
  restricao_sexo?: 'F' | 'M' | null
  /** false = não aceito como causa básica de óbito. */
  causa_obito?: boolean | null
  /** Código associado (par cruz/asterisco), ex.: "J99.8*". */
  referencia?: string | null
  excluidos?: string | null
}

/** Um CID vinculado ao paciente (migration 0041): o vínculo mais a hierarquia do
 *  catálogo, que falta quando o código gravado não está no catálogo. */
export interface CidPaciente extends Partial<Omit<Cid, 'codigo' | 'descricao'>> {
  /** Id do VÍNCULO: é por ele que se remove. */
  id: number
  /** Código na grafia do catálogo ("J18.9"). */
  codigo: string
  /** Descrição copiada do catálogo no momento do vínculo. */
  descricao?: string | null
  atribuido_por?: string | null
  atribuido_em?: string | null
}

export interface InternacaoCids {
  internacao_id: number
  cids: CidPaciente[]
}

// ── Pendências avulsas da equipe (0058) ───────────────────────────────────
/** Uma pendência que o gestor ou o coordenador deu a alguém da equipe
 *  (backend: application/tarefas_avulsas). Só as abertas chegam à tela. */
export interface Pendencia {
  id: number
  titulo: string
  descricao: string | null
  /** Texto livre (nome ou atendimento): não é ligado a uma internação. */
  paciente: string | null
  /** ISO (AAAA-MM-DD), ou null sem prazo. */
  prazo: string | null
  /** Prazo antes de hoje. */
  vencida: boolean
  /** user_id de quem recebeu. */
  responsavel: string
  responsavel_nome?: string | null
  criado_por_nome?: string | null
  criado_em: string
  /** O que quem está vendo pode fazer com ela (calculado no backend). */
  pode_concluir: boolean
  pode_excluir: boolean
  // Situação (27/10/2026, migration 0059). Opcionais: um backend anterior não
  // os manda, e aí a pendência é lida como pendente e sem as ações novas.
  situacao?: SituacaoPendencia
  /** Para quem está olhando: recebeu, pediu, ou vê como supervisão. */
  relacao?: 'recebida' | 'pedida' | 'equipe'
  aguardando_em?: string | null
  concluida_em?: string | null
  concluida_por_nome?: string | null
  /** Pendente ⇄ aguardando (enquanto aberta). */
  pode_mover?: boolean
  /** Resolvida → pendente. */
  pode_reabrir?: boolean
}

export type SituacaoPendencia = 'pendente' | 'aguardando' | 'resolvida'

/** GET /api/pendencias: as abertas que o usuário recebeu e as que ele pediu a
 *  outros, e as resolvidas dos últimos 30 dias das duas origens. */
export interface PendenciasMinhas {
  para_mim: Pendencia[]
  pedidas: Pendencia[]
  /** Ausente num backend anterior à 0059. */
  resolvidas?: Pendencia[]
}

/** Quem pode receber uma pendência de quem pede (GET /api/pendencias/equipe). */
export interface PessoaEquipe {
  user_id: string
  nome: string
  role: UserRole
}

export interface NovaPendencia {
  responsavel: string
  titulo: string
  descricao?: string
  paciente?: string
  prazo?: string
}
