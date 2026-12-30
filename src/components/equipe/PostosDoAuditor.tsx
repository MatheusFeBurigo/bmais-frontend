// "Serviços" e "Hospitais e serviços" na ficha do auditor em Auditores: onde e o que ele
// faz. Nasceu na ficha de Operações (01/12/2026) e veio para cá em 21/12/2026 (pedido do
// usuário); a visão pelo hospital é Módulo 2 > Agenda de serviços.
//
// A unidade é o HOSPITAL, como quem cadastra pensa ("ele faz Senhas e Visitas no São
// Luiz"): uma linha por hospital, com as operadoras, o período e os serviços. As
// mudanças valem a partir de um dia e nada se apaga (o que sai fica com o último dia e
// aparece em Encerrados), pelas rotas /api/postos/auditor/{id}/... do backend.
//
// Desenho (UI UX Pro Max): filtro em controle segmentado (padrão do portal: aba de
// seção é sublinhada, filtro é segmentado); as ações de cada hospital num menu "⋮", para
// a linha não virar uma fileira de botões; a ação que tira o auditor do hospital em
// vermelho e com confirmação ("destructive-emphasis", "confirmation-dialogs"); a
// mudança diz o que vai acontecer antes de salvar e confirma depois ("success feedback").
import { useMemo, useState } from 'react'
import type { Hospital } from '../../types/api'
import type { Posto, PostosDaFicha, TipoDia } from '../../services/postos.service'
import {
  useAdicionarAoAuditor, useAjustarNoHospital, useEncerrarNoHospital, usePostosDaFicha, useTrocarNoHospital,
} from '../../hooks/usePostos'
import { cidadeDaRegiao, ordenarCidades } from '../../lib/cidades'
import { dataBR } from '../../lib/datas'
import { Badge, LoadingState } from '../ui'
import { ConfirmarModal } from '../ConfirmarModal'
import MenuAcoes from '../MenuAcoes'
import SeletorEscala from './SeletorEscala'
import { ServicosEscolha, TipoDiaEscolha } from './ServicosEscolha'
import { listaDeServicos, nomeDoServico, ordenarServicos } from './servicosPosto'
import { IconPlus } from './icons'

type Filtro = 'vigente' | 'futuro' | 'encerrado'
const FILTROS: [Filtro, string][] = [['vigente', 'Valendo'], ['futuro', 'Vão começar'], ['encerrado', 'Encerrados']]

interface OpHosp { key: string; operadora_key: string }
interface Grupo {
  id: string
  cidade: string
  nome: string
  /** Todos os postos do auditor neste hospital (de qualquer situação). */
  postos: Posto[]
  /** Os que ainda contam: valendo ou que vão começar. É sobre eles que as ações agem. */
  abertos: Posto[]
  /** As operadoras que o hospital atende no cadastro (e as dos postos dele). */
  ops: OpHosp[]
}

function normalizar(s: string): string {
  return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

const ontem = (iso: string) => {
  const [a, m, d] = iso.split('-').map(Number)
  const x = new Date(a, m - 1, d - 1)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

/** Hospitais do auditor como a tela os mostra: o cadastro repete o hospital uma vez por
 *  operadora, e cidade + nome é o que os une (o mesmo agrupamento do SeletorEscala). */
function montarGrupos(postos: Posto[], hospitais: Hospital[]): Grupo[] {
  const regiaoPorKey = new Map(hospitais.map((h) => [h.key, h.regiao]))
  const opsPorId = new Map<string, OpHosp[]>()
  for (const h of hospitais) {
    const id = `${cidadeDaRegiao(h.regiao)}|${normalizar(h.nome)}`
    const lista = opsPorId.get(id) ?? []
    const ops = h.operadoras?.length ? h.operadoras : [h.operadora_key || '']
    for (const op of ops) if (op && !lista.some((o) => o.operadora_key === op)) lista.push({ key: h.key, operadora_key: op })
    opsPorId.set(id, lista)
  }
  const grupos = new Map<string, Grupo>()
  for (const p of postos) {
    const cidade = cidadeDaRegiao(regiaoPorKey.get(p.hospital_key) ?? null)
    const id = `${cidade}|${normalizar(p.hospital_nome)}`
    const g = grupos.get(id) ?? { id, cidade, nome: p.hospital_nome, postos: [], abertos: [], ops: [...(opsPorId.get(id) ?? [])] }
    g.postos.push(p)
    if (p.situacao === 'vigente' || p.situacao === 'futuro') g.abertos.push(p)
    if (!g.ops.some((o) => o.operadora_key === p.operadora_key)) g.ops.push({ key: p.hospital_key, operadora_key: p.operadora_key })
    grupos.set(id, g)
  }
  return [...grupos.values()].sort((a, b) => ordenarCidades(a.cidade, b.cidade) || a.nome.localeCompare(b.nome, 'pt-BR'))
}

function periodo(p: Posto, filtro: Filtro): string {
  if (filtro === 'encerrado') return `de ${p.data_inicio ? dataBR(p.data_inicio) : 'antes da agenda'} a ${dataBR(p.data_fim)}`
  return `${p.data_inicio ? `desde ${dataBR(p.data_inicio)}` : 'desde antes da agenda'}${p.data_fim ? ` até ${dataBR(p.data_fim)}` : ''}`
}

/** Um período só quando todos batem; senão, o de cada serviço. */
function periodoDoGrupo(ps: Posto[], filtro: Filtro): string {
  const todos = [...new Set(ps.map((p) => periodo(p, filtro)))]
  if (todos.length === 1) return todos[0]
  return ordenarServicos(ps.map((p) => p.servico))
    .map((s) => `${nomeDoServico(s)} ${[...new Set(ps.filter((p) => p.servico === s).map((p) => periodo(p, filtro)))].join(' / ')}`)
    .join(' · ')
}

const nomeTipoDia = (t: TipoDia) => (t === 'util' ? 'dia útil' : 'fim de semana e feriado')

export default function PostosDoAuditor({ profissionalId, nome, hospitais, opsLista, onToast }: {
  profissionalId: number
  nome: string
  hospitais: Hospital[]
  opsLista: Array<{ key: string; nome: string }>
  onToast: (m: string) => void
}) {
  const { data, isLoading, isError, error } = usePostosDaFicha(profissionalId)
  const [filtro, setFiltro] = useState<Filtro>('vigente')
  const [adicionando, setAdicionando] = useState(false)
  const [acao, setAcao] = useState<{ tipo: 'mudar' | 'trocar' | 'encerrar' | 'desfazer'; g: Grupo } | null>(null)
  const grupos = useMemo(() => montarGrupos(data?.postos ?? [], hospitais), [data, hospitais])

  if (isLoading) return <LoadingState label="Carregando os hospitais…" />
  if (isError || !data) {
    return <p className="ops-erro">{(error as Error)?.message || 'Não foi possível carregar os hospitais deste auditor.'}</p>
  }

  const gerir = data.pode_gerir && data.disponivel
  const conta = (f: Filtro) => grupos.filter((g) => g.postos.some((p) => p.situacao === f)).length
  const visiveis = grupos
    .map((g) => ({ g, vis: g.postos.filter((p) => p.situacao === filtro) }))
    .filter((x) => x.vis.length > 0)
  const cidades = [...new Set(visiveis.map((x) => x.g.cidade))]
  const jaNaEscala = [...new Set(grupos.flatMap((g) => g.abertos.map((p) => p.hospital_key)))]
  const nomeOp = new Map(opsLista.map((o) => [o.key, o.nome]))
  const feito = (m: string) => { setAcao(null); onToast(m) }

  function itens(g: Grupo, vis: Posto[]) {
    const comuns = [
      { rotulo: 'Mudar serviços e operadoras', onClick: () => setAcao({ tipo: 'mudar', g }) },
      { rotulo: 'Trocar por outro auditor', onClick: () => setAcao({ tipo: 'trocar', g }),
        desabilitado: data!.colegas.length === 0, dica: data!.colegas.length === 0 ? 'Nenhum outro auditor do mesmo tipo ativo.' : undefined },
    ]
    return filtro === 'vigente'
      ? [...comuns, { rotulo: 'Encerrar neste hospital', perigo: true, onClick: () => setAcao({ tipo: 'encerrar', g }) }]
      : [...comuns, { rotulo: 'Desfazer antes de começar', perigo: true, onClick: () => setAcao({ tipo: 'desfazer', g: { ...g, abertos: vis } }) }]
  }

  return (
    <>
    {/* Os serviços dele, editados de uma vez para todos os hospitais (01/12/2026, pedido do
        usuário: "ao editar um médico auditor ou um enfermeiro, eu devo poder editar os
        serviços deles também"). Serviço diferente por hospital continua no menu ⋮. */}
    <section className="card" aria-labelledby="ops-servicos-t">
      <div className="card-header"><div className="card-title" id="ops-servicos-t">Serviços</div></div>
      <div className="card-body">
        <ServicosDoAuditor dados={data} grupos={grupos} gerir={gerir} onToast={onToast} />
      </div>
    </section>

    <section className="card" aria-labelledby="ops-postos-t">
      <div className="card-header">
        <div className="card-title" id="ops-postos-t">Hospitais e serviços</div>
        {gerir && data.auditor.ativo && !adicionando && (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setAdicionando(true)}>
            {IconPlus}
            Adicionar hospitais
          </button>
        )}
      </div>
      <div className="card-body">
      {!data.disponivel && (
        <p className="ops-nota" style={{ marginBottom: 10 }}>
          Os postos com datas ainda não estão disponíveis: dá para consultar, mas mudar fica para depois.
        </p>
      )}
      {data.disponivel && !data.auditor.ativo && (
        <p className="ops-nota" style={{ marginBottom: 10 }}>Auditor desativado: reative o cadastro em Operações para dar hospitais a ele.</p>
      )}

      {adicionando && (
        <AdicionarHospitais profissionalId={profissionalId} hospitais={hospitais} opsLista={opsLista}
          jaNaEscala={jaNaEscala} hoje={data.hoje} onFechar={() => setAdicionando(false)}
          onFeito={(m) => { setAdicionando(false); onToast(m) }} />
      )}

      <div className="ops-postos-bar">
        <div className="ops-seg" role="group" aria-label="Situação">
          {FILTROS.map(([f, t]) => (
            <button key={f} type="button" className={`ops-seg-btn${filtro === f ? ' active' : ''}`}
              aria-pressed={filtro === f} onClick={() => setFiltro(f)}>
              {t} <span style={{ fontVariantNumeric: 'tabular-nums', opacity: 0.65 }}>{conta(f)}</span>
            </button>
          ))}
        </div>
      </div>

      {visiveis.length === 0 && (
        <div className="ops-vazio">
          {filtro === 'vigente'
            ? (gerir && data.auditor.ativo ? 'Nenhum hospital valendo hoje. Use Adicionar hospitais para dar postos a ele.' : 'Nenhum hospital valendo hoje.')
            : filtro === 'futuro' ? 'Nada marcado para começar.' : 'Nenhum hospital encerrado.'}
        </div>
      )}

      {cidades.map((cidade) => (
        <div key={cidade}>
          <div className="ops-cidade">{cidade}</div>
          {visiveis.filter((x) => x.g.cidade === cidade).map(({ g, vis }) => {
            const ops = [...new Set(vis.map((p) => nomeOp.get(p.operadora_key) ?? p.operadora_nome))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
            const senha = vis.find((p) => p.servico === 'S' && p.tipo_dia)
            return (
              <div key={g.id} className="ops-hosp">
                <div className="ops-hosp-t">
                  <div className="ops-hosp-nome">{g.nome}</div>
                  <div className="ops-hosp-sub">{ops.join(', ')} · {periodoDoGrupo(vis, filtro)}</div>
                  {senha?.tipo_dia && <div className="ops-hosp-sub">Senhas só em {nomeTipoDia(senha.tipo_dia)}</div>}
                </div>
                <div className="ops-tags">
                  {ordenarServicos(vis.map((p) => p.servico)).map((s) => <Badge key={s} variant="info">{nomeDoServico(s)}</Badge>)}
                </div>
                {gerir && filtro !== 'encerrado' && (
                  <MenuAcoes rotulo={`Ações em ${g.nome}`} itens={itens(g, vis)} />
                )}
              </div>
            )
          })}
        </div>
      ))}

      </div>

      {acao?.tipo === 'mudar' && (
        <MudarServicos g={acao.g} dados={data} nomeOp={nomeOp} onFechar={() => setAcao(null)} onFeito={feito} />
      )}
      {acao?.tipo === 'trocar' && (
        <TrocarAuditor g={acao.g} dados={data} nome={nome} onFechar={() => setAcao(null)} onFeito={feito} />
      )}
      {(acao?.tipo === 'encerrar' || acao?.tipo === 'desfazer') && (
        <EncerrarNoHospital g={acao.g} dados={data} nome={nome} desfazer={acao.tipo === 'desfazer'}
          onFechar={() => setAcao(null)} onFeito={feito} />
      )}
    </section>
    </>
  )
}

// ── Os serviços dele em todos os hospitais ──────────────────────────────────
// Começa mostrando o que ele faz hoje (os serviços dos postos valendo ou que vão
// começar). Ao mudar um serviço, aparecem o dia e o resumo do que vai acontecer, e só
// então o botão de salvar ("progressive-disclosure"); Desfazer volta ao que era.

function ServicosDoAuditor({ dados, grupos, gerir, onToast }: {
  dados: PostosDaFicha
  grupos: Grupo[]
  gerir: boolean
  onToast: (m: string) => void
}) {
  const ajustar = useAjustarNoHospital(dados.auditor.id)
  const abertos = grupos.flatMap((g) => g.abertos)
  const atuais = ordenarServicos(abertos.map((p) => p.servico))
  const tiposS = [...new Set(abertos.filter((p) => p.servico === 'S').map((p) => p.tipo_dia ?? ''))]
  const [servicos, setServicos] = useState<string[]>(atuais)
  const [tipo, setTipo] = useState<TipoDia | ''>(tiposS.length === 1 ? tiposS[0] as TipoDia | '' : '')
  const [tipoTocado, setTipoTocado] = useState(false)
  const [desde, setDesde] = useState(dados.hoje)
  const [erro, setErro] = useState('')
  const chaveAtual = atuais.join(',')
  // Quando a ficha recarrega (outra mudança salva), volta ao que ele faz agora.
  const [base, setBase] = useState(chaveAtual)
  if (base !== chaveAtual) { setBase(chaveAtual); setServicos(atuais); setTipoTocado(false) }

  const pares = [...new Map(abertos.map((p) => [`${p.hospital_key}|${p.operadora_key}`, p])).values()]
  const nHosp = grupos.filter((g) => g.abertos.length > 0).length
  const entram = servicos.filter((s) => !atuais.includes(s))
  const saem = atuais.filter((s) => !servicos.includes(s))
  const mudou = entram.length > 0 || saem.length > 0 || (tipoTocado && servicos.includes('S'))
  const semHospital = nHosp === 0

  function salvar() {
    if (!mudou || !desde) return
    if (servicos.length === 0) { setErro('Para tirar o auditor de todos os hospitais, encerre cada hospital no menu ⋮.'); return }
    setErro('')
    ajustar.mutate({
      ids: abertos.map((p) => p.id),
      desejados: pares.flatMap((p) => servicos.map((servico) => ({ hospital_key: p.hospital_key, operadora_key: p.operadora_key, servico }))),
      a_partir_de: desde,
      tipo_dia: servicos.includes('S') && tipo ? tipo : null,
      mudar_tipo_dia: tipoTocado,
    }, {
      onSuccess: () => { setTipoTocado(false); onToast(`✓ Serviços de ${dados.auditor.nome} mudam a partir de ${dataBR(desde)}`) },
      onError: (e) => setErro((e as Error).message || 'Não foi possível salvar. Tente de novo.'),
    })
  }

  return (
    <div className="ops-grupo">
      <div className="ops-campo">
        <ServicosEscolha rotuloId="ops-servicos-t" valor={servicos} disabled={!gerir || semHospital || ajustar.isPending}
          onChange={(v) => { setServicos(v); setErro('') }} />
      </div>
      {semHospital ? (
        <p className="ops-nota">Os serviços valem nos hospitais dele. Use <b>Adicionar hospitais</b>, abaixo, para escolher os dois juntos.</p>
      ) : !mudou ? (
        <p className="ops-nota">
          Valem nos {nHosp} {nHosp === 1 ? 'hospital' : 'hospitais'} dele. Serviço diferente num hospital: menu ⋮ do hospital, abaixo.
        </p>
      ) : null}
      {mudou && (
        <>
          <div className="ops-campos">
            <div className="ops-campo">
              <label className="form-lbl" htmlFor="ops-srv-desde">A partir de</label>
              <input id="ops-srv-desde" type="date" className="bm-input" value={desde} min={dados.hoje}
                disabled={ajustar.isPending} onChange={(e) => setDesde(e.target.value)} />
            </div>
            {servicos.includes('S') && (
              <div className="ops-campo">
                <span className="form-lbl" id="ops-srv-tipo">Senhas em</span>
                <TipoDiaEscolha rotuloId="ops-srv-tipo" valor={tipo} disabled={ajustar.isPending}
                  onChange={(v) => { setTipo(v); setTipoTocado(true) }} />
              </div>
            )}
          </div>
          <div className="ops-nota">
            {entram.length > 0 && <div>Passa a fazer <b>{listaDeServicos(entram)}</b> nos {nHosp} {nHosp === 1 ? 'hospital' : 'hospitais'}, desde {dataBR(desde)}.</div>}
            {saem.length > 0 && <div>Deixa de fazer <b>{listaDeServicos(saem)}</b>{desde ? `, último dia ${dataBR(ontem(desde))}` : ''}.</div>}
            {tipoTocado && servicos.includes('S') && <div>Senhas passa a valer em <b>{tipo ? nomeTipoDia(tipo) : 'todos os dias'}</b>.</div>}
          </div>
          {erro && <p className="ops-erro" role="alert">{erro}</p>}
          <div className="ops-painel-pe">
            <button type="button" className="btn btn-ghost btn-sm" disabled={ajustar.isPending}
              onClick={() => { setServicos(atuais); setTipoTocado(false); setErro('') }}>Desfazer mudança</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={salvar} disabled={ajustar.isPending || !desde}>
              {ajustar.isPending ? 'Salvando…' : 'Salvar serviços'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

// ── Adicionar hospitais (painel na própria ficha) ───────────────────────────

function AdicionarHospitais({ profissionalId, hospitais, opsLista, jaNaEscala, hoje, onFechar, onFeito }: {
  profissionalId: number
  hospitais: Hospital[]
  opsLista: Array<{ key: string; nome: string }>
  jaNaEscala: string[]
  hoje: string
  onFechar: () => void
  onFeito: (m: string) => void
}) {
  const adicionar = useAdicionarAoAuditor(profissionalId)
  const [servicos, setServicos] = useState<string[]>([])
  const [tipo, setTipo] = useState<TipoDia | ''>('')
  const [desde, setDesde] = useState(hoje)
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [erro, setErro] = useState('')
  const nHosp = marcados.size

  function enviar() {
    if (servicos.length === 0) { setErro('Escolha ao menos um serviço.'); return }
    if (nHosp === 0) { setErro('Marque ao menos um hospital.'); return }
    if (!desde) { setErro('Informe a partir de quando vale.'); return }
    setErro('')
    const itens = hospitais.filter((h) => marcados.has(h.key)).map((h) => ({ hospital_key: h.key, operadora_key: h.operadora_key || '' }))
    adicionar.mutate({ itens, servicos, data_inicio: desde, tipo_dia: servicos.includes('S') && tipo ? tipo : null }, {
      onSuccess: (r) => onFeito(r.postos.length
        ? `✓ ${listaDeServicos(servicos)} em ${nHosp} ${nHosp === 1 ? 'hospital' : 'hospitais'}, desde ${dataBR(desde)}`
        : 'Nada novo: ele já tinha esses serviços nesses hospitais.'),
      onError: (e) => setErro((e as Error).message || 'Não foi possível adicionar. Tente de novo.'),
    })
  }

  return (
    <div className="ops-painel">
      <div className="ops-painel-t">Adicionar hospitais</div>
      <div className="ops-campo">
        <span className="form-lbl" id="ops-add-serv">Serviços</span>
        <ServicosEscolha rotuloId="ops-add-serv" valor={servicos} onChange={setServicos} disabled={adicionar.isPending} />
      </div>
      <div className="ops-campos">
        <div className="ops-campo">
          <label className="form-lbl" htmlFor="ops-add-desde">A partir de</label>
          <input id="ops-add-desde" type="date" className="bm-input" value={desde} disabled={adicionar.isPending}
            onChange={(e) => setDesde(e.target.value)} />
        </div>
        {servicos.includes('S') && (
          <div className="ops-campo">
            <span className="form-lbl" id="ops-add-tipo">Senhas em</span>
            <TipoDiaEscolha rotuloId="ops-add-tipo" valor={tipo} onChange={setTipo} disabled={adicionar.isPending} />
          </div>
        )}
      </div>
      <div className="ops-campo">
        <span className="form-lbl">Hospitais{nHosp > 0 && <span style={{ marginLeft: 6, color: 'var(--primary-3)' }}>{nHosp}</span>}</span>
        <SeletorEscala hospitais={hospitais} opsLista={opsLista} jaNaEscala={jaNaEscala}
          marcados={marcados} onMarcar={setMarcados} onAdicionar={() => {}} />
      </div>
      {servicos.length > 0 && nHosp > 0 && (
        <p className="ops-nota">
          <b>{listaDeServicos(servicos)}</b> em <b>{nHosp} {nHosp === 1 ? 'hospital' : 'hospitais'}</b>, a partir de {dataBR(desde)}.
        </p>
      )}
      {erro && <p className="ops-erro" role="alert">{erro}</p>}
      <div className="ops-painel-pe">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onFechar} disabled={adicionar.isPending}>Cancelar</button>
        <button type="button" className="btn btn-primary btn-sm" onClick={enviar} disabled={adicionar.isPending}>
          {adicionar.isPending ? 'Adicionando…' : 'Adicionar'}
        </button>
      </div>
    </div>
  )
}

// ── Mudar serviços e operadoras de um hospital ──────────────────────────────

function MudarServicos({ g, dados, nomeOp, onFechar, onFeito }: {
  g: Grupo
  dados: PostosDaFicha
  nomeOp: Map<string, string>
  onFechar: () => void
  onFeito: (m: string) => void
}) {
  const ajustar = useAjustarNoHospital(dados.auditor.id)
  const atualS = g.abertos.find((p) => p.servico === 'S')
  const [servicos, setServicos] = useState<string[]>(ordenarServicos(g.abertos.map((p) => p.servico)))
  const [ops, setOps] = useState<string[]>([...new Set(g.abertos.map((p) => p.operadora_key))])
  const [tipo, setTipo] = useState<TipoDia | ''>(atualS?.tipo_dia ?? '')
  const [desde, setDesde] = useState(dados.hoje)
  const [erro, setErro] = useState('')
  const nOp = (k: string) => nomeOp.get(k) ?? g.postos.find((p) => p.operadora_key === k)?.operadora_nome ?? k

  const desejados = g.ops.filter((o) => ops.includes(o.operadora_key))
    .flatMap((o) => servicos.map((servico) => ({ hospital_key: o.key, operadora_key: o.operadora_key, servico })))
  const chave = (op: string, s: string) => `${op}|${s}`
  const atuais = new Set(g.abertos.map((p) => chave(p.operadora_key, p.servico)))
  const quer = new Set(desejados.map((d) => chave(d.operadora_key, d.servico)))
  const entram = desejados.filter((d) => !atuais.has(chave(d.operadora_key, d.servico)))
  const saem = g.abertos.filter((p) => !quer.has(chave(p.operadora_key, p.servico)))
  const mudaTipo = !!atualS && servicos.includes('S') && ops.includes(atualS.operadora_key) && (atualS.tipo_dia ?? '') !== tipo
  const vazio = servicos.length === 0 || ops.length === 0
  const mudou = entram.length > 0 || saem.length > 0 || mudaTipo

  /** "Contas (Bradesco, Porto)". */
  const porServico = (lista: { servico: string; operadora_key: string }[]) => ordenarServicos(lista.map((x) => x.servico))
    .map((s) => `${nomeDoServico(s)} (${[...new Set(lista.filter((x) => x.servico === s).map((x) => nOp(x.operadora_key)))].join(', ')})`)
    .join('; ')

  function enviar() {
    if (vazio || !mudou || !desde) return
    setErro('')
    ajustar.mutate({
      ids: g.abertos.map((p) => p.id), desejados, a_partir_de: desde,
      tipo_dia: servicos.includes('S') && tipo ? tipo : null,
    }, {
      onSuccess: () => onFeito(`✓ ${g.nome}: mudanças valem a partir de ${dataBR(desde)}`),
      onError: (e) => setErro((e as Error).message || 'Não foi possível salvar. Tente de novo.'),
    })
  }

  return (
    <ConfirmarModal titulo="Mudar serviços e operadoras" confirmar="Salvar mudanças" sobreposta largura={580}
      ocupado={ajustar.isPending} podeConfirmar={!vazio && mudou && !!desde} onConfirmar={enviar} onCancelar={onFechar}>
      <p style={{ margin: 0 }}><strong>{g.nome}</strong>. O que sai fica até a véspera do dia escolhido.</p>
      <div className="ops-campo">
        <span className="form-lbl" id="ops-mud-serv">Serviços</span>
        <ServicosEscolha rotuloId="ops-mud-serv" valor={servicos} onChange={setServicos} disabled={ajustar.isPending} />
      </div>
      {g.ops.length > 1 && (
        <div className="ops-campo">
          <span className="form-lbl" id="ops-mud-ops">Operadoras</span>
          <div className="ops-servs" role="group" aria-labelledby="ops-mud-ops">
            {g.ops.map((o) => (
              <label key={o.operadora_key} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, cursor: 'pointer', fontSize: 'var(--t-sm)', color: 'var(--ink-2)', minHeight: 32 }}>
                <input type="checkbox" checked={ops.includes(o.operadora_key)} disabled={ajustar.isPending}
                  onChange={() => setOps((cur) => cur.includes(o.operadora_key) ? cur.filter((x) => x !== o.operadora_key) : [...cur, o.operadora_key])}
                  style={{ accentColor: 'var(--primary)', width: 15, height: 15 }} />
                {nOp(o.operadora_key)}
              </label>
            ))}
          </div>
        </div>
      )}
      <div className="ops-campos">
        <div className="ops-campo">
          <label className="form-lbl" htmlFor="ops-mud-desde">A partir de</label>
          <input id="ops-mud-desde" type="date" className="bm-input" value={desde} min={dados.hoje}
            disabled={ajustar.isPending} onChange={(e) => setDesde(e.target.value)} />
        </div>
        {servicos.includes('S') && (
          <div className="ops-campo">
            <span className="form-lbl" id="ops-mud-tipo">Senhas em</span>
            <TipoDiaEscolha rotuloId="ops-mud-tipo" valor={tipo} onChange={setTipo} disabled={ajustar.isPending} />
          </div>
        )}
      </div>
      {vazio ? (
        <p className="ops-nota">Para tirar o auditor deste hospital, use <b>Encerrar neste hospital</b>.</p>
      ) : mudou ? (
        <div className="ops-nota">
          {entram.length > 0 && <div>Passa a fazer: <b>{porServico(entram)}</b>, desde {dataBR(desde)}.</div>}
          {saem.length > 0 && <div>Deixa de fazer: <b>{porServico(saem)}</b>{desde ? `, último dia ${dataBR(ontem(desde))}` : ''}.</div>}
          {mudaTipo && <div>Senhas passa a valer em <b>{tipo ? nomeTipoDia(tipo) : 'todos os dias'}</b>.</div>}
        </div>
      ) : (
        <p className="ops-nota">Nada mudou ainda.</p>
      )}
      {erro && <p className="ops-erro" role="alert">{erro}</p>}
    </ConfirmarModal>
  )
}

// ── Trocar por outro auditor ────────────────────────────────────────────────

function TrocarAuditor({ g, dados, nome, onFechar, onFeito }: {
  g: Grupo
  dados: PostosDaFicha
  nome: string
  onFechar: () => void
  onFeito: (m: string) => void
}) {
  const trocar = useTrocarNoHospital(dados.auditor.id)
  const [quem, setQuem] = useState<number | null>(null)
  const [entra, setEntra] = useState(dados.hoje)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const novo = dados.colegas.find((c) => c.id === quem)
  const servicos = listaDeServicos(g.abertos.map((p) => p.servico))

  function enviar() {
    if (quem === null || !entra) return
    setErro('')
    trocar.mutate({ ids: g.abertos.map((p) => p.id), profissional_id: quem, a_partir_de: entra, motivo: motivo.trim() || null }, {
      onSuccess: (r) => onFeito(`✓ ${r.substituto.nome} assume ${g.nome} a partir de ${dataBR(entra)}`),
      onError: (e) => setErro((e as Error).message || 'Não foi possível trocar. Tente de novo.'),
    })
  }

  return (
    <ConfirmarModal titulo="Trocar por outro auditor" confirmar="Trocar" sobreposta largura={500}
      ocupado={trocar.isPending} podeConfirmar={quem !== null && !!entra} onConfirmar={enviar} onCancelar={onFechar}>
      <p style={{ margin: 0 }}><strong>{g.nome}</strong> · {servicos}. Hoje está com {nome}.</p>
      <div className="ops-campos">
        <div className="ops-campo">
          <label className="form-lbl" htmlFor="ops-trc-quem">Quem assume</label>
          <select id="ops-trc-quem" className="bm-input bm-select" value={quem ?? ''} disabled={trocar.isPending}
            onChange={(e) => setQuem(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Escolha</option>
            {dados.colegas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
        <div className="ops-campo">
          <label className="form-lbl" htmlFor="ops-trc-dia">A partir de</label>
          <input id="ops-trc-dia" type="date" className="bm-input" value={entra} min={dados.hoje}
            disabled={trocar.isPending} onChange={(e) => setEntra(e.target.value)} />
        </div>
      </div>
      <div className="ops-campo">
        <label className="form-lbl" htmlFor="ops-trc-mot">Motivo <span className="ops-opc">(opcional)</span></label>
        <textarea id="ops-trc-mot" className="bm-input ops-texto" value={motivo} maxLength={500}
          disabled={trocar.isPending} onChange={(e) => setMotivo(e.target.value)} />
      </div>
      {novo && entra && (
        <p className="ops-nota">{nome} fica até {dataBR(ontem(entra))}; <b>{novo.nome}</b> assume a partir de {dataBR(entra)}.</p>
      )}
      {erro && <p className="ops-erro" role="alert">{erro}</p>}
    </ConfirmarModal>
  )
}

// ── Encerrar neste hospital / desfazer o que ainda não começou ──────────────

function EncerrarNoHospital({ g, dados, nome, desfazer, onFechar, onFeito }: {
  g: Grupo
  dados: PostosDaFicha
  nome: string
  desfazer: boolean
  onFechar: () => void
  onFeito: (m: string) => void
}) {
  const encerrar = useEncerrarNoHospital(dados.auditor.id)
  const [ultimo, setUltimo] = useState(dados.hoje)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const servicos = listaDeServicos(g.abertos.map((p) => p.servico))
  const comeca = g.abertos.map((p) => p.data_inicio).filter(Boolean).sort()[0] ?? null

  function enviar() {
    if (!ultimo) return
    setErro('')
    encerrar.mutate({ ids: g.abertos.map((p) => p.id), ultimo_dia: desfazer ? dados.hoje : ultimo, motivo: motivo.trim() || null }, {
      onSuccess: () => onFeito(desfazer ? `${g.nome} saiu da agenda de ${nome} antes de começar` : `${nome} fica em ${g.nome} até ${dataBR(ultimo)}`),
      onError: (e) => setErro((e as Error).message || 'Não foi possível encerrar. Tente de novo.'),
    })
  }

  if (desfazer) {
    return (
      <ConfirmarModal titulo="Desfazer antes de começar" confirmar="Desfazer" cancelar="Voltar" perigo sobreposta
        ocupado={encerrar.isPending} onConfirmar={enviar} onCancelar={onFechar}>
        <p style={{ margin: 0 }}>
          {servicos} em <strong>{g.nome}</strong> começaria{g.abertos.length > 1 ? 'm' : ''} em {dataBR(comeca)}. Sai da agenda antes de começar.
        </p>
        {erro && <p className="ops-erro" role="alert">{erro}</p>}
      </ConfirmarModal>
    )
  }

  return (
    <ConfirmarModal titulo="Encerrar neste hospital" confirmar="Encerrar" cancelar="Voltar" perigo sobreposta largura={480}
      ocupado={encerrar.isPending} podeConfirmar={!!ultimo} onConfirmar={enviar} onCancelar={onFechar}>
      <p style={{ margin: 0 }}>
        <strong>{nome}</strong> deixa <strong>{g.nome}</strong> ({servicos}). Depois do último dia, o hospital sai do App
        dele e fica em Encerrados.
      </p>
      <div className="ops-campo">
        <label className="form-lbl" htmlFor="ops-enc-dia">Último dia</label>
        <input id="ops-enc-dia" type="date" className="bm-input" value={ultimo} disabled={encerrar.isPending}
          onChange={(e) => setUltimo(e.target.value)} />
      </div>
      <div className="ops-campo">
        <label className="form-lbl" htmlFor="ops-enc-mot">Motivo <span className="ops-opc">(opcional)</span></label>
        <textarea id="ops-enc-mot" className="bm-input ops-texto" value={motivo} maxLength={500}
          disabled={encerrar.isPending} onChange={(e) => setMotivo(e.target.value)} />
      </div>
      {erro && <p className="ops-erro" role="alert">{erro}</p>}
    </ConfirmarModal>
  )
}
