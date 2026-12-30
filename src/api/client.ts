// Cliente HTTP central. Prefixa a base da API, injeta o token Bearer e
// normaliza erros. Em dev, VITE_API_URL vazio => usa o proxy /api do Vite.

import { segurarAtualizacao } from '../lib/versaoApp'

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const TOKEN_KEY = 'bmais_token'
// Metadados da sessão (refresh_token + prazos), gravados no MESMO storage do token.
const SESSAO_KEY = 'bmais_sessao'

// Sessão de 30 minutos sem uso (02/12/2026, decisão do usuário: "Login com timeout a
// cada 30 min" — 30 min SEM USO, para todos, no portal e no App; a caixa "Manter
// conectado" saiu). Conta como uso só a pessoa mexendo na tela (toque, clique, tecla,
// rolagem, texto digitado ou ditado); as buscas automáticas das telas não contam.
//  - A última vez que alguém usou fica em localStorage (ATIVIDADE_KEY): as abas abertas
//    compartilham, então usar uma aba mantém as outras.
//  - Passados 30 min sem uso, a sessão termina na tela (vigia em iniciarVigiaDeUso e
//    conferência antes de cada chamada) e o login mostra o porquê.
//  - O servidor recusa token emitido há mais de 30 min e só renova quem diz ter usado a
//    tela nos últimos 30 min (`inativo_ms`): enquanto há uso, o token é renovado a cada
//    RENOVAR_APOS_MS (routes/auth.py, infrastructure/auth.py).
// VITE_SESSAO_INATIVIDADE_MIN (build-time) muda o prazo, junto do BMAIS_SESSAO_INATIVIDADE_S
// do servidor.
const INATIVIDADE_MS = (Number(import.meta.env.VITE_SESSAO_INATIVIDADE_MIN) || 30) * 60_000
// Com uso depois do token recebido, renova quando ele passa desta idade.
const RENOVAR_APOS_MS = 5 * 60_000
// Renova também quando faltar menos que isto para o token de acesso vencer.
const RENOVACAO_MARGEM_MS = 60_000
const ATIVIDADE_KEY = 'bmais_atividade'
// Marca de "a sessão terminou por falta de uso", lida pela tela de login.
const SAIDA_KEY = 'bmais_saida_inatividade'
// O que a tela de login mostra (o mesmo texto do servidor).
export const MSG_INATIVIDADE = 'Sua sessão foi encerrada depois de 30 minutos sem uso. Entre de novo.'

// Timeout de rede das chamadas. Um timeout NÃO desloga o usuário — ele vira um
// erro de rede (retentável), distinto de um 401 (sessão inválida). Sem um limite
// explícito o fetch fica pendurado no default do navegador (minutos).
// `VITE_API_TIMEOUT_MS` muda o limite só onde for definido (17/11/2026: no Mac, o backend
// local fala com o banco da VPS por túnel e o painel passa dos 20 s na primeira carga).
const REQUEST_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS) || 20_000
// Uploads processam vários PDFs em série no backend (parse + escrita no Supabase,
// ~1.3s por arquivo): um lote grande passa fácil dos 20s das leituras. Damos um
// teto bem mais folgado só para o upload, para o navegador não abortar antes de
// o processamento terminar. (Em serverless, confira também o timeout da função.)
const UPLOAD_TIMEOUT_MS = 120_000

// O token vive em localStorage (as abas compartilham a sessão e a última atividade). A
// leitura também olha o sessionStorage: sessão gravada antes de 02/12/2026 sem "Manter
// conectado".

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY)
}

// True se o token vive em localStorage. Usado para o perfil espelhado acompanhar o
// mesmo storage do token.
export function tokenPersistente(): boolean {
  return !!localStorage.getItem(TOKEN_KEY)
}

// Sessão como o backend devolve no login e na renovação. `expires_in` (s) é a
// validade do token de acesso; `refresh_token` vem nos dois modos (no HMAC, é o próprio token).
export interface SessaoRecebida {
  token: string
  refresh_token?: string | null
  expires_in?: number | null
}

interface SessaoMeta {
  refresh_token: string | null
  // Epoch ms em que o token de acesso vence; null = desconhecido.
  token_expira_em: number | null
  // Epoch ms (relógio deste computador) em que o token chegou: a idade dele.
  token_recebido_em: number
}

function getSessaoMeta(): SessaoMeta | null {
  const raw = localStorage.getItem(SESSAO_KEY) || sessionStorage.getItem(SESSAO_KEY)
  if (!raw) return null
  try {
    const m = JSON.parse(raw) as Partial<SessaoMeta>
    return {
      refresh_token: m.refresh_token ?? null,
      token_expira_em: typeof m.token_expira_em === 'number' ? m.token_expira_em : null,
      token_recebido_em: Number(m.token_recebido_em) || 0,
    }
  } catch {
    return null
  }
}

function limparStorageSessao() {
  // Sempre limpa ambos para não deixar um token órfão no outro storage.
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(SESSAO_KEY)
  sessionStorage.removeItem(SESSAO_KEY)
}

function gravarSessao(token: string, meta: SessaoMeta) {
  limparStorageSessao()
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(SESSAO_KEY, JSON.stringify(meta))
}

function metaDe(s: SessaoRecebida, refreshAnterior: string | null = null): SessaoMeta {
  const agora = Date.now()
  return {
    refresh_token: s.refresh_token ?? refreshAnterior,
    token_expira_em: s.expires_in ? agora + s.expires_in * 1000 : null,
    token_recebido_em: agora,
  }
}

// Login: grava o token e conta o login como uso.
export function iniciarSessao(s: SessaoRecebida) {
  gravarSessao(s.token, metaDe(s))
  localStorage.removeItem(SAIDA_KEY)
  marcarAtividade(true)
}

// Renovação: troca token/refresh_token.
function atualizarSessao(s: SessaoRecebida) {
  gravarSessao(s.token, metaDe(s, getSessaoMeta()?.refresh_token ?? null))
}

// Logout / sessão inválida: some com token, metadados e perfil espelhado
// (sem token não pode sobrar perfil — hidrataria uma sessão morta no boot).
export function encerrarSessao() {
  limparStorageSessao()
  setPerfil(null)
}

// ── Uso da tela (30 min sem uso) ─────────────────────────────────────────────

let atividadeLocal = 0
let atividadeGravada = 0

// Registra que a pessoa usou a tela. Grava no máximo a cada 5 s (as outras abas leem).
export function marcarAtividade(forcar = false) {
  const agora = Date.now()
  atividadeLocal = agora
  if (!forcar && agora - atividadeGravada < 5_000) return
  atividadeGravada = agora
  try {
    localStorage.setItem(ATIVIDADE_KEY, String(agora))
  } catch {
    /* storage cheio ou bloqueado: vale a memória da aba */
  }
}

function ultimaAtividade(): number {
  const salva = Number(localStorage.getItem(ATIVIDADE_KEY)) || 0
  return Math.max(salva, atividadeLocal) || emissaoDoToken()
}

// Sessão aberta na versão anterior da tela, que não registrava o uso: conta de quando o
// token foi emitido. Sem isso, quem está trabalhando cairia ao receber a versão nova.
function emissaoDoToken(): number {
  try {
    const corpo = (getToken() ?? '').split('.').at(-2) ?? ''
    return Number(JSON.parse(atob(corpo.replace(/-/g, '+').replace(/_/g, '/'))).iat) * 1000 || 0
  } catch {
    return 0
  }
}

// Há quanto tempo ninguém usa a tela (em qualquer aba). Sem registro: Infinity.
export function semUsoHaMs(): number {
  const u = ultimaAtividade()
  return u ? Math.max(0, Date.now() - u) : Infinity
}

// A sessão terminou por falta de uso? (lido uma vez pela tela de login)
export function saiuPorInatividade(): boolean {
  const v = localStorage.getItem(SAIDA_KEY) === '1'
  localStorage.removeItem(SAIDA_KEY)
  return v
}

function encerrarPorInatividade() {
  const tinha = !!getToken()
  encerrarSessao()
  if (tinha) localStorage.setItem(SAIDA_KEY, '1')
  onUnauthorized?.()
}

// Toque, clique, tecla, rolagem e texto (inclusive o ditado do teclado, que chega como
// `input` sem tecla). Movimento do mouse sozinho não conta.
const EVENTOS_DE_USO = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll', 'input'] as const

// Liga a vigia enquanto há sessão: confere a cada 15 s e ao voltar para a aba (o
// computador que dormiu ou a aba esquecida no fundo); passados 30 min sem uso, encerra.
// Se outra aba saiu, esta sai junto. Devolve como desligar.
export function iniciarVigiaDeUso(): () => void {
  const usar = () => marcarAtividade()
  const conferir = () => {
    if (!getToken()) {
      onUnauthorized?.()
      return
    }
    if (semUsoHaMs() > INATIVIDADE_MS) encerrarPorInatividade()
  }
  const aoVoltar = () => { if (document.visibilityState === 'visible') conferir() }
  EVENTOS_DE_USO.forEach((e) => window.addEventListener(e, usar, { capture: true, passive: true }))
  document.addEventListener('visibilitychange', aoVoltar)
  const timer = window.setInterval(conferir, 15_000)
  return () => {
    EVENTOS_DE_USO.forEach((e) => window.removeEventListener(e, usar, { capture: true }))
    document.removeEventListener('visibilitychange', aoVoltar)
    window.clearInterval(timer)
  }
}

// Perfil (papel + username) espelhado no storage junto do token. Serve para o
// boot HIDRATAR o AuthContext de forma síncrona — a Sidebar/guards já sabem o
// papel na primeira pintura, sem esperar o /me (que revalida em background).
// Sem isto, role=null no boot esconde os itens gated e eles "surgem" depois.
const PERFIL_KEY = 'bmais_perfil'

export interface PerfilSalvo {
  username: string | null
  role: string | null
  tipo_tecnico?: string | null
}

export function getPerfil(): PerfilSalvo | null {
  const raw = localStorage.getItem(PERFIL_KEY) || sessionStorage.getItem(PERFIL_KEY)
  if (!raw) return null
  try {
    const p = JSON.parse(raw) as PerfilSalvo
    return { username: p.username ?? null, role: p.role ?? null, tipo_tecnico: p.tipo_tecnico ?? null }
  } catch {
    return null
  }
}

export function setPerfil(perfil: PerfilSalvo | null, persist = true) {
  localStorage.removeItem(PERFIL_KEY)
  sessionStorage.removeItem(PERFIL_KEY)
  if (perfil) {
    const store = persist ? localStorage : sessionStorage
    store.setItem(PERFIL_KEY, JSON.stringify(perfil))
  }
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Erro de rede/timeout: a requisição não chegou a receber uma resposta HTTP.
// Diferente de ApiError (que carrega um status do servidor, ex.: 401/500).
// Nunca desloga a sessão — a UI trata como falha transitória (retentável).
export class NetworkError extends Error {
  readonly timeout: boolean
  constructor(message: string, timeout = false) {
    super(message)
    this.name = 'NetworkError'
    this.timeout = timeout
  }
}

const MSG_INDISPONIVEL = 'Serviço temporariamente indisponível. Tente de novo em instantes.'

// fetch com timeout via AbortController. Traduz aborto por timeout e falha de
// rede em NetworkError — assim o chamador nunca confunde timeout com 401.
async function fetchComTimeout(
  url: string, init: RequestInit, timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: ctrl.signal })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new NetworkError('Tempo limite excedido. Verifique sua conexão e tente de novo.', true)
    }
    throw new NetworkError('Falha de conexão com o servidor.')
  } finally {
    clearTimeout(timer)
  }
}

// Disparado quando um 401 indica sessão inválida — a UI reage deslogando.
type UnauthorizedHandler = () => void
let onUnauthorized: UnauthorizedHandler | null = null
export function setUnauthorizedHandler(fn: UnauthorizedHandler | null) {
  onUnauthorized = fn
}

// ── Renovação da sessão ──────────────────────────────────────────────────────

let renovacaoEmCurso: Promise<string | null> | null = null

// Uma renovação por vez entre as abas (o refresh_token do Supabase é de uso único):
// a trava do navegador, quando existe; sem ela, só dentro da aba.
function comTrava<T>(fn: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined
  return locks ? locks.request('bmais-renovar-sessao', fn) : fn()
}

// Troca o refresh_token por um novo token de acesso, dizendo ao servidor há quanto
// tempo ninguém usa a tela. Deduplica chamadas concorrentes na aba e, entre abas,
// reaproveita o token que outra aba acabou de renovar (`tokenVisto` mudou).
// Resolve com o novo token, ou null se o servidor recusou (sessão encerrada de
// verdade). Falha de rede/5xx lança NetworkError: a sessão pode estar boa e o
// chamador NÃO deve deslogar — trata como transitório.
function renovarToken(tokenVisto: string | null): Promise<string | null> {
  if (renovacaoEmCurso) return renovacaoEmCurso
  renovacaoEmCurso = comTrava(async () => {
    const atual = getToken()
    if (tokenVisto && atual && atual !== tokenVisto) return atual
    const meta = getSessaoMeta()
    if (!meta?.refresh_token) return null
    const inativo = semUsoHaMs()
    const res = await fetchComTimeout(`${API_BASE}/api/sessao/renovar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: meta.refresh_token, inativo_ms: Number.isFinite(inativo) ? inativo : null }),
    })
    if (res.status >= 500) throw new NetworkError(MSG_INDISPONIVEL)
    if (!res.ok) {
      await marcarSeInatividade(res)
      return null
    }
    const data = (await res.json()) as Partial<SessaoRecebida>
    if (!data?.token) return null
    atualizarSessao(data as SessaoRecebida)
    return data.token
  }).finally(() => {
    renovacaoEmCurso = null
  })
  return renovacaoEmCurso
}

// O 401 foi pela falta de uso? Então a tela de login diz isso.
async function marcarSeInatividade(res: Response) {
  if (res.status !== 401) return
  try {
    const d = (await res.clone().json()) as { detail?: unknown }
    if (typeof d.detail === 'string' && d.detail.includes('sem uso')) localStorage.setItem(SAIDA_KEY, '1')
  } catch {
    /* sem corpo JSON */
  }
}

// Devolve o token a enviar, renovando-o antes se preciso. Passados 30 min sem uso,
// encerra a sessão e sinaliza 401 sem ir ao servidor.
// `recusado` = o servidor já recusou renovar: a chamada segue com o token atual, mas
// um 401 dela não deve tentar renovar de novo.
async function garantirToken(
  skipAuthRedirect?: boolean,
): Promise<{ token: string | null; recusado: boolean }> {
  const token = getToken()
  if (!token) return { token: null, recusado: false }
  if (semUsoHaMs() > INATIVIDADE_MS) {
    if (skipAuthRedirect) {
      const tinha = !!getToken()
      encerrarSessao()
      if (tinha) localStorage.setItem(SAIDA_KEY, '1')
    } else {
      encerrarPorInatividade()
    }
    throw new ApiError(401, MSG_INATIVIDADE)
  }
  const meta = getSessaoMeta()
  // Sem os metadados não há como renovar: vale até o servidor recusar.
  if (!meta) return { token, recusado: false }
  const agora = Date.now()
  const vencendo = meta.token_expira_em !== null && agora >= meta.token_expira_em - RENOVACAO_MARGEM_MS
  const usouDepois = ultimaAtividade() > meta.token_recebido_em
  if (meta.refresh_token && (vencendo || (usouDepois && agora - meta.token_recebido_em >= RENOVAR_APOS_MS))) {
    // Servidor recusou a renovação (null): segue com o token atual — se estiver
    // mesmo vencido, o 401 da chamada encerra a sessão pelo caminho normal.
    const novo = await renovarToken(token)
    return { token: novo ?? token, recusado: novo === null }
  }
  return { token, recusado: false }
}

// fetch autenticado: injeta o Bearer (renovado antes, se preciso) e, num 401,
// tenta UMA renovação e repete a chamada — cobre o token vencido/revogado no
// servidor antes do prazo local. Se a renovação não salvar, encerra a sessão
// (salvo skipAuthRedirect: aí só devolve o 401 para o chamador decidir).
async function fetchAutenticado(
  url: string, init: RequestInit, timeoutMs?: number, skipAuthRedirect?: boolean,
): Promise<Response> {
  const { token, recusado } = await garantirToken(skipAuthRedirect)
  const comToken = (t: string | null): RequestInit => ({
    ...init,
    headers: {
      ...(init.headers as Record<string, string> | undefined),
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
    },
  })

  let res = await fetchComTimeout(url, comToken(token), timeoutMs)

  if (res.status === 401 && token && !recusado && getSessaoMeta()?.refresh_token) {
    // Outra chamada pode já ter renovado (token rotacionado): reaproveita.
    const atual = getToken()
    const novo = atual && atual !== token ? atual : await renovarToken(token)
    if (novo) res = await fetchComTimeout(url, comToken(novo), timeoutMs)
  }

  // Só um 401 real derruba a sessão. Um 503 do middleware significa que o
  // serviço de autenticação não respondeu (timeout/rede) — a sessão pode estar
  // perfeitamente válida, então NÃO deslogamos; tratamos como erro transitório.
  if (res.status === 401) await marcarSeInatividade(res)
  if (res.status === 401 && !skipAuthRedirect) {
    encerrarSessao()
    onUnauthorized?.()
    throw new ApiError(401, 'Não autenticado')
  }
  if (res.status === 503) {
    throw new NetworkError(MSG_INDISPONIVEL)
  }
  return res
}

interface RequestOptions {
  method?: string
  body?: unknown
  // Não redirecionar para login em 401 (ex.: a própria chamada de login).
  skipAuthRedirect?: boolean
  // Timeout específico (ms). Default REQUEST_TIMEOUT_MS. Use maior em rotas que
  // fazem trabalho pesado no backend (ex.: processar censos: parse + Supabase).
  timeoutMs?: number
}

export async function apiFetch<T = unknown>(
  path: string,
  opts: RequestOptions = {},
): Promise<T> {
  // Gravação em andamento segura a recarga automática da versão nova
  // (lib/versaoApp.ts): um F5 no meio dela deixaria a pessoa sem saber se gravou.
  if ((opts.method ?? 'GET') === 'GET') return apiFetchSemSegurar<T>(path, opts)
  const soltar = segurarAtualizacao()
  try {
    return await apiFetchSemSegurar<T>(path, opts)
  } finally {
    soltar()
  }
}

async function apiFetchSemSegurar<T>(path: string, opts: RequestOptions): Promise<T> {
  const { method = 'GET', body, skipAuthRedirect, timeoutMs } = opts
  const headers: Record<string, string> = {}

  let payload: BodyInit | undefined
  // FormData (arquivo anexado) vai como está: o browser monta o boundary do
  // multipart, e por isso o Content-Type não é definido aqui.
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  const res = await fetchAutenticado(
    `${API_BASE}/api${path}`, { method, headers, body: payload }, timeoutMs, skipAuthRedirect,
  )

  if (!res.ok) {
    let detail = `Erro ${res.status}`
    try {
      const data = await res.json()
      if (data?.detail) detail = data.detail
    } catch {
      /* resposta sem corpo JSON */
    }
    throw new ApiError(res.status, detail)
  }

  if (res.status === 204) return undefined as T
  const ct = res.headers.get('content-type') || ''
  if (ct.includes('application/json')) return (await res.json()) as T
  return (await res.text()) as unknown as T
}

// URL absoluta da API (para referência/depuração).
export function apiUrl(path: string): string {
  return `${API_BASE}/api${path}`
}

/** Bytes já enviados de um upload em curso. */
export interface ProgressoBytes {
  enviados: number
  total: number
}

// Upload por XMLHttpRequest, em vez de fetch.
//
// É o ÚNICO jeito de saber quantos bytes já subiram: o `fetch` não expõe
// progresso de envio (o `ReadableStream` duplex que resolveria isso não tem
// suporte nos navegadores que usamos). O XHR é legado, mas é o que mede.
function uploadComProgresso<T>(
  url: string, form: FormData, token: string | null,
  onBytes?: (p: ProgressoBytes) => void,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', url)
    // Content-Type NÃO é definido: o browser precisa gerar o boundary do multipart.
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.responseType = 'text'

    // TIMEOUT POR INATIVIDADE, não pela duração total.
    //
    // `xhr.timeout` conta a requisição INTEIRA e aborta no teto mesmo que os
    // bytes estejam subindo normalmente — numa conexão lenta com um lote
    // grande, o upload morria no meio, sozinho, e a tela ficava travada com a
    // barra parada. É o defeito que a versão anterior deste arquivo tinha.
    //
    // O que interessa não é quanto tempo o envio leva, e sim se ele PAROU de
    // progredir. Cada evento de progresso rearma o relógio; só o silêncio
    // prolongado aborta.
    let ocioso: ReturnType<typeof setTimeout> | undefined
    let encerrado = false
    const limpar = () => { if (ocioso !== undefined) clearTimeout(ocioso) }
    const rearmar = () => {
      limpar()
      ocioso = setTimeout(() => {
        encerrado = true
        // `abort()` dispara onabort; o `encerrado` marca que a causa foi o
        // tempo, para a mensagem dizer isso em vez de "conexão perdida".
        xhr.abort()
        reject(new NetworkError(
          'Tempo limite excedido. Verifique sua conexão e tente de novo.', true,
        ))
      }, UPLOAD_TIMEOUT_MS)
    }
    rearmar()

    // `lengthComputable` é falso quando o tamanho total não é conhecido (raro em
    // FormData de arquivos). Aí não reportamos número — mas o relógio é rearmado
    // de qualquer jeito: houve atividade, que é o que ele mede.
    xhr.upload.onprogress = (e) => {
      rearmar()
      if (e.lengthComputable) onBytes?.({ enviados: e.loaded, total: e.total })
    }
    // Enquanto o SERVIDOR processa não há evento de upload (os bytes já subiram
    // todos), e sem isto o relógio de inatividade mataria justamente a espera
    // pela resposta. `onprogress` do download e `readystatechange` cobrem essa
    // segunda metade.
    xhr.onprogress = rearmar
    xhr.onreadystatechange = () => { if (xhr.readyState >= 2) rearmar() }

    xhr.onload = () => {
      limpar()
      const corpo = xhr.responseText
      if (xhr.status >= 200 && xhr.status < 300) {
        if (xhr.status === 204 || !corpo) return resolve(undefined as T)
        try {
          resolve(JSON.parse(corpo) as T)
        } catch {
          resolve(corpo as unknown as T)
        }
        return
      }
      let detail = `Erro ${xhr.status}`
      try {
        const data = JSON.parse(corpo)
        if (data?.detail) detail = data.detail
      } catch {
        /* resposta sem corpo JSON */
      }
      reject(new ApiError(xhr.status, detail))
    }
    xhr.onerror = () => {
      limpar()
      reject(new NetworkError('Falha de conexão com o servidor.'))
    }
    xhr.onabort = () => {
      limpar()
      // Se o abort foi nosso (inatividade), a promessa já foi rejeitada com a
      // mensagem certa e esta rejeição é ignorada — mas sem ela um abort vindo
      // de fora deixaria a promessa pendente para sempre, que é a tela travada.
      if (!encerrado) reject(new NetworkError('Envio interrompido.'))
    }
    xhr.send(form)
  })
}

// Upload multipart (FormData). Injeta o token Bearer e NÃO define Content-Type
// (o browser preenche o boundary automaticamente). Trata 401 como o apiFetch.
//
// Com `onBytes`, sobe por XHR para reportar o progresso do envio; sem ele, segue
// pelo caminho comum do fetch.
export async function apiUpload<T = unknown>(
  path: string, form: FormData, onBytes?: (p: ProgressoBytes) => void,
): Promise<T> {
  // Envio de arquivo segura a recarga automática da versão nova, como a gravação.
  const soltar = segurarAtualizacao()
  try {
    return await apiUploadSemSegurar<T>(path, form, onBytes)
  } finally {
    soltar()
  }
}

async function apiUploadSemSegurar<T>(
  path: string, form: FormData, onBytes?: (p: ProgressoBytes) => void,
): Promise<T> {
  if (onBytes) {
    const alvo = `${API_BASE}/api${path}`
    const { token, recusado } = await garantirToken()
    try {
      return await uploadComProgresso<T>(alvo, form, token, onBytes)
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 401) throw e
      // Mesmo retry do fetchAutenticado: num 401, tenta UMA renovação e repete.
      // Sem isto, um token que vence durante o envio derrubava a sessão no meio
      // do upload em vez de se renovar — e o lote inteiro se perdia.
      if (token && !recusado && getSessaoMeta()?.refresh_token) {
        const atual = getToken()
        const novo = atual && atual !== token ? atual : await renovarToken(token)
        // O FormData é reutilizável: o `send` anterior não o consome.
        if (novo) return await uploadComProgresso<T>(alvo, form, novo, onBytes)
      }
      if (e.message.includes('sem uso')) localStorage.setItem(SAIDA_KEY, '1')
      encerrarSessao()
      onUnauthorized?.()
      throw e
    }
  }
  const res = await fetchAutenticado(
    `${API_BASE}/api${path}`, { method: 'POST', body: form }, UPLOAD_TIMEOUT_MS,
  )

  if (!res.ok) {
    let detail = `Erro ${res.status}`
    try {
      const data = await res.json()
      if (data?.detail) detail = data.detail
    } catch {
      /* resposta sem corpo JSON */
    }
    throw new ApiError(res.status, detail)
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

// Download autenticado: busca com o token Bearer e dispara o "salvar como".
// Necessário porque <a href> não envia o header Authorization.
export async function apiDownload(path: string, filename: string, body?: unknown): Promise<void> {
  // Com `body`, o pedido vai por POST em JSON: é o caso de uma lista grande
  // demais para a URL (a planilha com os filtros do painel).
  const init: RequestInit = body === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
  const res = await fetchAutenticado(`${API_BASE}/api${path}`, init)
  if (!res.ok) throw new ApiError(res.status, `Falha no download (${res.status})`)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

// O conteúdo de um arquivo autenticado, para mostrar na própria tela (a imagem
// anexada a um chamado): <img src> não envia o header Authorization.
export async function apiBlob(path: string): Promise<Blob> {
  const res = await fetchAutenticado(`${API_BASE}/api${path}`, {})
  if (!res.ok) throw new ApiError(res.status, 'Não foi possível abrir o arquivo.')
  return res.blob()
}

// Abre um arquivo autenticado numa aba nova (foto ou PDF), como o apiDownload, mas
// para ver em vez de salvar. A aba abre já no clique, para o navegador não barrar
// como janela não pedida, e recebe o arquivo quando ele chega; se falhar, fecha.
export async function apiAbrir(path: string): Promise<void> {
  const aba = window.open('', '_blank')
  try {
    const res = await fetchAutenticado(`${API_BASE}/api${path}`, {})
    if (!res.ok) {
      let detail = 'Não foi possível abrir o arquivo.'
      try {
        const data = await res.json()
        if (data?.detail) detail = data.detail
      } catch {
        /* resposta sem corpo JSON */
      }
      throw new ApiError(res.status, detail)
    }
    const url = URL.createObjectURL(await res.blob())
    if (aba) {
      aba.location.href = url
    } else {
      const a = document.createElement('a')
      a.href = url
      a.target = '_blank'
      a.rel = 'noopener'
      document.body.appendChild(a)
      a.click()
      a.remove()
    }
    // A aba nova já carregou o arquivo bem antes disso.
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (e) {
    aba?.close()
    throw e
  }
}
