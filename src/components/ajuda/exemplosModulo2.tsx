// Réplicas das telas do Bloco 2 (Auditores, Agenda de serviços, Fechamentos e
// Senhas), usadas nos "como fazer" de conteudoModulo2.tsx.
//
// As telas reais são páginas com busca de dados e janelas embutidas, então são
// redesenhadas aqui com as mesmas classes do design-system (btn, badge, card,
// bmais-table, kpi, form-lbl) e os mesmos rótulos: ao mudar um botão ou um campo
// lá, mudar aqui também. O que é só destas telas tem o prefixo `m2-`.
//
// Pessoas, hospitais e números são fictícios, como nas demais réplicas.
import type { ReactNode } from 'react'
import { Badge, KpiCard } from '../ui'
import MenuAcoes from '../MenuAcoes'
import { Marcado, ModalReplica } from './replica'
import { Topo } from './exemplosOperacao'

const nada = () => {}

const CSS = `
.m2-sub{font-size:var(--t-sm);color:var(--muted);margin-top:2px}
.m2-nome{font-weight:600;color:var(--ink)}
.m2-num{font-family:var(--font-mono,monospace);font-weight:600;color:var(--ink)}
.m2-filtros{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 12px}
.m2-seg{display:inline-flex;border:1px solid var(--border);border-radius:var(--r-sm);overflow:hidden;background:var(--surface)}
.m2-seg span{padding:6px 12px;font-size:var(--t-sm);color:var(--ink-2)}
.m2-seg span+span{border-left:1px solid var(--border)}
.m2-seg .on{background:var(--surface-3);color:var(--ink);font-weight:600}
.m2-acoes{display:flex;gap:6px;justify-content:flex-end;align-items:center;white-space:nowrap}
.m2-kpis .kpi-bar{display:none}
.m2-campos{display:grid;gap:12px}
.m2-reais{white-space:nowrap}
.m2-lotes th,.m2-lotes td{padding-left:8px!important;padding-right:8px!important;font-size:var(--t-sm)}
.m2-dupla{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.m2-tripla{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
.m2-intro{padding-bottom:14px;font-size:var(--t-sm);color:var(--ink-2)}
.m2-opc{font-weight:400;text-transform:none}
.m2-check{display:flex;gap:10px;align-items:flex-start;padding:5px 0;color:var(--ink-2)}
.m2-check input{margin-top:3px}
.m2-grupo{font-size:var(--t-xs);text-transform:uppercase;letter-spacing:.06em;font-weight:700;color:var(--ink-3);margin:4px 0}
.m2-dec{display:flex;align-items:center;gap:14px;padding:10px 18px;border-top:1px solid var(--line)}
.m2-dec-tipo{flex:none;width:92px}
.m2-dec-txt{flex:1;min-width:0}
.m2-dia td{background:var(--surface-2);font-size:var(--t-xs);text-transform:uppercase;letter-spacing:.06em;font-weight:700;color:var(--ink-3)}
.m2-quadros{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
.m2-q{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:var(--r-md);background:var(--surface);border:1px solid var(--border);border-left:4px solid var(--border)}
.m2-q b{font-size:22px;font-weight:650;line-height:1.1;color:var(--ink)}
.m2-q small{font-size:var(--t-sm);color:var(--muted)}
.m2-q.crit{border-left-color:var(--danger)}.m2-q.crit b{color:var(--danger)}
.m2-q.warn{border-left-color:var(--warning)}.m2-q.warn b{color:var(--warning)}
.m2-q.ok{border-left-color:var(--success)}.m2-q.ok b{color:var(--success)}
`

/** Os estilos das réplicas: uma vez por módulo, no começo dele. */
export function EstilosModulo2() {
  return <style>{CSS}</style>
}

// ── peças ────────────────────────────────────────────────────────────────

function Campo({ rotulo, opcional, nota, children }: {
  rotulo: string
  opcional?: boolean
  nota?: string
  children: ReactNode
}) {
  return (
    <div>
      <span className="form-lbl">{rotulo}{opcional && <span className="m2-opc"> (opcional)</span>}</span>
      {children}
      {nota && <div className="m2-sub">{nota}</div>}
    </div>
  )
}

const Lista = ({ valor }: { valor: string }) => (
  <select className="bm-input bm-select" value="x" onChange={nada}><option value="x">{valor}</option></select>
)
const Texto = ({ valor, dica }: { valor?: string; dica?: string }) => (
  <input className="bm-input" readOnly value={valor ?? ''} placeholder={dica} />
)
const Area = ({ valor, dica }: { valor?: string; dica?: string }) => (
  <textarea className="bm-input" readOnly rows={2} value={valor ?? ''} placeholder={dica} style={{ width: '100%', resize: 'none', fontFamily: 'inherit' }} />
)

function Segmentos({ itens, ativo }: { itens: string[]; ativo: number }) {
  return <div className="m2-seg">{itens.map((t, i) => <span key={t} className={i === ativo ? 'on' : undefined}>{t}</span>)}</div>
}

// ── Auditores ────────────────────────────────────────────────────────────

/** A lista de auditores, com os quadros que filtram. Ana Clara tem um documento
 *  e uma ausência esperando decisão. */
export function ReplicaListaAuditores({ marcas = {} }: {
  marcas?: Partial<Record<'decisoes' | 'abrir', number>>
}) {
  const linhas: { nome: string; tipo: string; servs: string[]; sit: string; cor: 'success' | 'warning' | 'danger'; resumo: string; decisoes: string[]; ultimo: string }[] = [
    { nome: 'Ana Clara Souza', tipo: 'Enfermeiro(a) auditor(a)', servs: ['Senhas', 'Contas'], sit: 'Aguardando aprovação', cor: 'warning', resumo: '6 em dia', decisoes: ['1 documento para aprovar', '1 ausência a decidir'], ultimo: '08/12/2026' },
    { nome: 'Marcos Tavares', tipo: 'Enfermeiro(a) auditor(a)', servs: ['Senhas'], sit: 'Documentos em dia', cor: 'success', resumo: '7 em dia', decisoes: [], ultimo: '25/11/2026' },
    { nome: 'Paulo Mendes', tipo: 'Médico(a) auditor(a)', servs: ['Contas', 'Visitas'], sit: 'Com pendência', cor: 'danger', resumo: '1 falta enviar · 1 vence em breve · 5 em dia', decisoes: [], ultimo: '20/11/2026' },
    { nome: 'Renata Alves', tipo: 'Médico(a) auditor(a)', servs: ['Visitas'], sit: 'Documentos em dia', cor: 'success', resumo: '7 em dia', decisoes: [], ultimo: '02/12/2026' },
  ]
  return (
    <>
      <Topo titulo="Auditores" sub="Serviços, documentos e ausências de cada médico e enfermeiro auditor" />
      <div className="kpi-grid m2-kpis" style={{ gridTemplateColumns: 'repeat(5,minmax(0,1fr))', marginBottom: 14 }}>
        <KpiCard label="Auditores" value={4} meta="2 médicos · 2 enfermeiros" />
        <KpiCard label="Com pendência" value={1} variant="danger" meta="documento faltando ou vencido" />
        <Marcado n={marcas.decisoes} bloco>
          <KpiCard label="Decisões pendentes" value={1} variant="warning" meta="documento para aprovar ou ausência a decidir" />
        </Marcado>
        <KpiCard label="Vencem em 60 dias" value={0} meta="pedir antes de vencer" />
        <KpiCard label="Sem documento pedido" value={0} meta="nada atribuído ainda" />
      </div>
      <div className="m2-filtros">
        <Segmentos itens={['Todos', 'Médicos', 'Enfermeiros']} ativo={0} />
        <input className="bm-input" style={{ maxWidth: 300 }} placeholder="Buscar auditor" readOnly />
      </div>
      <div className="card" style={{ padding: 0 }}>
        <table className="bmais-table">
          <thead><tr><th>Auditor</th><th>Serviços</th><th>Documentos</th><th>Decisões</th><th>Último recebido</th><th /></tr></thead>
          <tbody>
            {linhas.map((l, i) => (
              <tr key={l.nome}>
                <td><div className="m2-nome">{l.nome}</div><div className="m2-sub">{l.tipo}</div></td>
                <td>{l.servs.map((t) => <span key={t} style={{ marginRight: 6 }}><Badge>{t}</Badge></span>)}</td>
                <td><Badge variant={l.cor}>{l.sit}</Badge><div className="m2-sub">{l.resumo}</div></td>
                <td>{l.decisoes.length ? l.decisoes.map((d) => <div key={d} style={{ marginBottom: 4 }}><Badge variant="warning">{d}</Badge></div>) : '—'}</td>
                <td>{l.ultimo}</td>
                <td><Marcado n={i === 0 ? marcas.abrir : undefined}><span className="btn btn-outline btn-sm">Abrir</span></Marcado></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

/** O cartão "Para decidir" da ficha: um documento enviado pelo App e uma ausência. */
export function ReplicaParaDecidir({ marcas = {} }: {
  marcas?: Partial<Record<'conferir' | 'recusar' | 'aprovar' | 'ausencia' | 'recusarAusencia' | 'aprovarAusencia', number>>
}) {
  return (
    <>
      <Topo titulo="Ana Clara Souza" sub="Enfermeiro(a) auditor(a) · documentos e ausências"
        acoes={<span className="btn btn-primary btn-sm">Solicitar documentos</span>} />
      <div className="card" style={{ margin: 0 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Para decidir · 2</div>
            <p className="card-sub">Confira o arquivo e aprove, ou recuse dizendo o porquê: o auditor vê o motivo no App e manda de novo.</p>
          </div>
        </div>
        <div className="m2-dec">
          <div className="m2-dec-tipo"><Badge variant="warning">Documento</Badge></div>
          <div className="m2-dec-txt">
            <div className="m2-nome">Anuidade ou certidão do COREN</div>
            <div className="m2-sub">enviado pelo App em 08/12/2026 14:20 · validade 31/12/2027 · certidao.pdf (312 KB)</div>
          </div>
          <div className="m2-acoes">
            <Marcado n={marcas.conferir}><span className="btn btn-outline btn-sm">Conferir</span></Marcado>
            <Marcado n={marcas.recusar}><span className="btn btn-outline btn-sm">Recusar</span></Marcado>
            <Marcado n={marcas.aprovar}><span className="btn btn-primary btn-sm">Aprovar</span></Marcado>
          </div>
        </div>
        <div className="m2-dec">
          <div className="m2-dec-tipo"><Badge variant="info">Ausência</Badge></div>
          <Marcado n={marcas.ausencia} bloco>
            <div className="m2-dec-txt">
              <div className="m2-nome">Não vai em quarta, 16/12/2026</div>
              <div className="m2-sub">Indisponível · pedido em 09/12/2026 08:05</div>
              <div className="m2-sub">Fechamentos no dia: 08:00 · Hospital Santa Clara · CarePlus (como enfermeiro)</div>
            </div>
          </Marcado>
          <div className="m2-acoes" style={{ marginLeft: 'auto' }}>
            <Marcado n={marcas.recusarAusencia}><span className="btn btn-outline btn-sm">Recusar</span></Marcado>
            <Marcado n={marcas.aprovarAusencia}><span className="btn btn-primary btn-sm">Aprovar</span></Marcado>
          </div>
        </div>
      </div>
    </>
  )
}

/** "Recusar documento": o motivo é obrigatório. */
export function ReplicaRecusarDocumento({ marcas = {} }: { marcas?: Partial<Record<'motivo', number>> }) {
  return (
    <ModalReplica titulo="Recusar documento"
      rodape={<><span className="btn btn-outline">Voltar</span><span className="btn btn-perigo">Recusar</span></>}>
      <p className="m2-intro"><strong>Anuidade ou certidão do COREN</strong> de Ana Clara Souza. O documento volta a “falta enviar” e o auditor vê o motivo no App para mandar de novo.</p>
      <Marcado n={marcas.motivo} bloco>
        <Campo rotulo="Motivo da recusa"><Area valor="A foto saiu cortada, sem a data de validade" /></Campo>
      </Marcado>
    </ModalReplica>
  )
}

/** A Documentação na ficha, com o ⋮ da segunda linha aberto. */
export function ReplicaDocumentacao({ marcas = {} }: {
  marcas?: Partial<Record<'solicitar' | 'outro' | 'receber', number>>
}) {
  return (
    <>
      <Topo titulo="Paulo Mendes" sub="Médico(a) auditor(a) · documentos e ausências"
        acoes={<Marcado n={marcas.solicitar}><span className="btn btn-primary btn-sm">Solicitar documentos</span></Marcado>} />
      <div className="card" style={{ margin: 0, position: 'relative' }}>
        <div className="card-header">
          <div><div className="card-title">Documentação</div><p className="card-sub">1 em dia · 1 vence em breve · 1 falta enviar</p></div>
          <Marcado n={marcas.outro}><span className="btn btn-outline btn-sm">Pedir outro documento</span></Marcado>
        </div>
        <table className="bmais-table">
          <thead><tr><th>Documento</th><th>Situação</th><th>Arquivo</th><th /></tr></thead>
          <tbody>
            <tr>
              <td><div className="m2-nome">Currículo</div><div className="m2-sub">Do auditor</div></td>
              <td><Badge variant="danger">Falta enviar</Badge><div className="m2-sub">pedido em 01/12/2026</div></td>
              <td><span className="m2-sub">—</span></td>
              <td><div className="m2-acoes"><MenuAcoes rotulo="Mais ações" itens={[]} /></div></td>
            </tr>
            <tr>
              <td><div className="m2-nome">Anuidade ou certidão do CRM</div><div className="m2-sub">Do auditor</div></td>
              <td><Badge variant="warning">Vence em breve</Badge></td>
              <td>12/01/2026 · App<div className="m2-sub">até 15/01/2027</div></td>
              <td><div className="m2-acoes"><span className="btn btn-outline btn-sm">Ver arquivo</span><span className="btn btn-outline btn-sm">Recusar</span><MenuAcoes rotulo="Mais ações" itens={[]} /></div></td>
            </tr>
            <tr>
              <td><div className="m2-nome">Cartão CNPJ</div><div className="m2-sub">Da empresa</div></td>
              <td><Badge variant="success">Em dia</Badge></td>
              <td>20/11/2026<div className="m2-sub">sem validade</div></td>
              <td><div className="m2-acoes"><span className="btn btn-outline btn-sm">Ver arquivo</span><span className="btn btn-outline btn-sm">Recusar</span><MenuAcoes rotulo="Mais ações" itens={[]} /></div></td>
            </tr>
          </tbody>
        </table>
        {marcas.receber && (
          <div className="menu-acoes-lista" style={{ position: 'absolute', right: 18, top: 122 }}>
            <Marcado n={marcas.receber} bloco><button type="button">Registrar recebido pela B+</button></Marcado>
            <button type="button" className="perigo">Cancelar pedido</button>
          </div>
        )}
      </div>
    </>
  )
}

/** "Solicitar documentos": o que o auditor ainda não tem vem marcado. */
export function ReplicaSolicitar({ marcas = {} }: {
  marcas?: Partial<Record<'documentos' | 'observacao' | 'solicitar', number>>
}) {
  const Item = ({ nome, nota, marcado, travado }: { nome: string; nota?: string; marcado?: boolean; travado?: boolean }) => (
    <label className="m2-check"><input type="checkbox" readOnly checked={!!marcado} disabled={travado} />
      <span>{nome}{nota && <span style={{ color: 'var(--muted)' }}> · {nota}</span>}</span></label>
  )
  return (
    <ModalReplica titulo="Solicitar documentos" largura={480}
      rodape={<><span className="btn btn-outline">Cancelar</span><Marcado n={marcas.solicitar}><span className="btn btn-primary">Solicitar 1 documento</span></Marcado></>}>
      <p className="m2-intro">Pedido a <strong>Paulo Mendes</strong>. Cada documento fica como “falta enviar” até o arquivo ser registrado.</p>
      <Marcado n={marcas.documentos} bloco>
        <div style={{ marginBottom: 4 }}>
          <div className="m2-grupo">Do auditor</div>
          <Item nome="Anuidade ou certidão do CRM" nota="recebido, vence em breve" marcado />
          <Item nome="Currículo" nota="já pedido, falta enviar" travado />
          <div className="m2-grupo">Da empresa</div>
          <Item nome="Cartão CNPJ" nota="recebido, em dia" />
        </div>
      </Marcado>
      <div style={{ marginTop: 14 }}>
        <Marcado n={marcas.observacao} bloco>
          <Campo rotulo="Observação para o auditor" nota="Obrigatória: o auditor vê no App por que precisa mandar de novo.">
            <Area valor="A certidão vence em janeiro, mande a nova" />
          </Campo>
        </Marcado>
      </div>
    </ModalReplica>
  )
}

/** "Registrar documento recebido": o arquivo que chegou por fora do App. */
export function ReplicaReceber({ marcas = {} }: { marcas?: Partial<Record<'arquivo' | 'validade' | 'registrar', number>> }) {
  return (
    <ModalReplica titulo="Registrar documento recebido"
      rodape={<><span className="btn btn-outline">Cancelar</span><Marcado n={marcas.registrar}><span className="btn btn-primary">Registrar</span></Marcado></>}>
      <p className="m2-intro"><strong>Currículo</strong> de Paulo Mendes. Atende o pedido em aberto.</p>
      <div className="m2-campos">
        <Marcado n={marcas.arquivo} bloco>
          <Campo rotulo="Arquivo" nota="PDF ou foto, até 25 MB."><Texto valor="curriculo-paulo.pdf" /></Campo>
        </Marcado>
        <Marcado n={marcas.validade} bloco>
          <Campo rotulo="Validade (se tiver)"><Texto dica="dd/mm/aaaa" /></Campo>
        </Marcado>
      </div>
    </ModalReplica>
  )
}

/** "Aprovar ausência": diz quais fechamentos viram troca pedida. */
export function ReplicaAprovarAusencia({ marcas = {} }: { marcas?: Partial<Record<'fechamentos' | 'aprovar', number>> }) {
  return (
    <ModalReplica titulo="Aprovar ausência"
      rodape={<><span className="btn btn-outline btn-sm">Voltar</span><Marcado n={marcas.aprovar}><span className="btn btn-primary btn-sm">Aprovar</span></Marcado></>}>
      <p className="m2-intro"><strong>Ana Clara Souza</strong> não vai em quarta, 16/12/2026 (indisponível).</p>
      <Marcado n={marcas.fechamentos} bloco>
        <div>
          Os fechamentos dele nesse dia viram <strong>troca pedida</strong> em Fechamentos, para nomear quem vai:
          <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}><li>08:00 · Hospital Santa Clara · CarePlus (como enfermeiro)</li></ul>
        </div>
      </Marcado>
      <div className="m2-sub" style={{ marginTop: 14 }}>O auditor recebe a resposta no App.</div>
    </ModalReplica>
  )
}

// ── Agenda de serviços ───────────────────────────────────────────────────

/** Os postos, em "Vigentes" ou em "Vão começar". */
export function ReplicaAgendaServicos({ aba = 'vigente', marcas = {} }: {
  aba?: 'vigente' | 'futuro'
  marcas?: Partial<Record<'lancar' | 'trocar' | 'encerrar' | 'desfazer', number>>
}) {
  const futuro = aba === 'futuro'
  const linhas: [string, string, string, string, string, string, string, string][] = futuro
    ? [['Hospital São Lucas', 'Porto Seguro', 'Visitas', '', 'Renata Alves', 'Médico(a)', 'desde 04/01/2027', 'sem data de fim']]
    : [
      ['Hospital Santa Clara', 'CarePlus', 'Contas', '', 'Paulo Mendes', 'Médico(a)', 'desde 01/12/2026', 'sem data de fim'],
      ['Hospital Santa Clara', 'CarePlus', 'Senhas', 'Dia útil', 'Ana Clara Souza', 'Enfermeiro(a)', 'desde 01/12/2026', 'até 31/01/2027'],
      ['Hospital Vila Nova', 'SulAmérica', 'Visitas', '', 'Renata Alves', 'Médico(a)', 'desde antes da agenda', 'sem data de fim'],
    ]
  return (
    <>
      <Topo titulo="Agenda de serviços" sub="Os postos de cada auditor: hospital, operadora, serviço e de quando a quando"
        acoes={<Marcado n={marcas.lancar}><span className="btn btn-primary btn-sm">Lançar posto</span></Marcado>} />
      <div className="m2-filtros">
        <Segmentos itens={['Vigentes · 3', 'Vão começar · 1', 'Encerrados · 2']} ativo={futuro ? 1 : 0} />
        <span style={{ width: 170 }}><Lista valor="Todos os serviços" /></span>
        <span style={{ width: 170 }}><Lista valor="Todos os auditores" /></span>
        <input className="bm-input" style={{ width: 240 }} placeholder="Buscar hospital, operadora ou auditor" readOnly />
      </div>
      <div className="card" style={{ padding: 0 }}>
        <table className="bmais-table">
          <thead><tr><th>Hospital</th><th>Operadora</th><th>Serviço</th><th>Auditor</th><th>Período</th><th /></tr></thead>
          <tbody>
            {linhas.map(([h, op, s, td, quem, tipo, de, ate], i) => (
              <tr key={h + s}>
                <td><div className="m2-nome">{h}</div><div className="m2-sub">Campinas, SP</div></td>
                <td>{op}</td>
                <td><Badge variant="info">{s}</Badge>{td && <div className="m2-sub">{td}</div>}</td>
                <td><div className="m2-nome">{quem}</div><div className="m2-sub">{tipo}</div></td>
                <td>{de}<div className="m2-sub">{ate}</div>{futuro && <Badge variant="info">Vai começar</Badge>}</td>
                <td>
                  <div className="m2-acoes">
                    <Marcado n={i === 0 ? marcas.trocar : undefined}><span className="btn btn-ghost btn-sm">Trocar</span></Marcado>
                    {futuro
                      ? <Marcado n={marcas.desfazer}><span className="btn btn-outline btn-sm">Desfazer</span></Marcado>
                      : <Marcado n={i === 0 ? marcas.encerrar : undefined}><span className="btn btn-outline btn-sm">Encerrar</span></Marcado>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

/** "Lançar posto", preenchido com um posto de Senhas (o que pede o tipo de dia). */
export function ReplicaLancarPosto({ marcas = {} }: {
  marcas?: Partial<Record<'hospital' | 'servico' | 'tipoDia' | 'quem' | 'periodo' | 'lancar', number>>
}) {
  return (
    <ModalReplica titulo="Lançar posto" largura={500}
      rodape={<><span className="btn btn-outline">Cancelar</span><Marcado n={marcas.lancar}><span className="btn btn-primary">Lançar</span></Marcado></>}>
      <p className="m2-intro">O auditor passa a ver o posto no App a partir do primeiro dia.</p>
      <div className="m2-campos">
        <Marcado n={marcas.hospital} bloco>
          <div className="m2-dupla">
            <Campo rotulo="Hospital"><Lista valor="Hospital Santa Clara (Campinas/SP)" /></Campo>
            <Campo rotulo="Operadora"><Lista valor="CarePlus" /></Campo>
          </div>
        </Marcado>
        <div className="m2-dupla">
          <Marcado n={marcas.servico} bloco><Campo rotulo="Serviço"><Lista valor="Senhas" /></Campo></Marcado>
          <Marcado n={marcas.tipoDia} bloco><Campo rotulo="Tipo de dia"><Lista valor="Dia útil" /></Campo></Marcado>
        </div>
        <Marcado n={marcas.quem} bloco>
          <div className="m2-dupla">
            <Campo rotulo="Médico"><Lista valor="Nenhum" /></Campo>
            <Campo rotulo="Enfermeiro"><Lista valor="Ana Clara Souza" /></Campo>
          </div>
        </Marcado>
        <Marcado n={marcas.periodo} bloco>
          <div className="m2-dupla">
            <Campo rotulo="Primeiro dia"><Texto valor="01/12/2026" /></Campo>
            <Campo rotulo="Último dia" opcional><Texto valor="31/01/2027" /></Campo>
          </div>
        </Marcado>
      </div>
    </ModalReplica>
  )
}

/** "Trocar médico": quem entra e a partir de quando. */
export function ReplicaTrocarPosto({ marcas = {} }: { marcas?: Partial<Record<'quem' | 'dia' | 'trocar', number>> }) {
  return (
    <ModalReplica titulo="Trocar médico"
      rodape={<><span className="btn btn-outline">Cancelar</span><Marcado n={marcas.trocar}><span className="btn btn-primary">Trocar</span></Marcado></>}>
      <p className="m2-intro"><strong>Hospital Santa Clara · CarePlus · contas</strong>. Hoje está no posto: Paulo Mendes.</p>
      <div className="m2-campos">
        <Marcado n={marcas.quem} bloco><Campo rotulo="Quem entra"><Lista valor="Renata Alves" /></Campo></Marcado>
        <Marcado n={marcas.dia} bloco>
          <Campo rotulo="A partir de" nota="Paulo Mendes fica no posto até 14/12/2026."><Texto valor="15/12/2026" /></Campo>
        </Marcado>
        <Campo rotulo="Motivo" opcional><Area /></Campo>
      </div>
    </ModalReplica>
  )
}

// ── Fechamentos ──────────────────────────────────────────────────────────

/** A semana de fechamentos: um com troca pedida, outro ainda sem resposta do médico. */
export function ReplicaFechamentos({ marcas = {} }: {
  marcas?: Partial<Record<'lancar' | 'situacao' | 'trocar' | 'cancelar' | 'lotes', number>>
}) {
  const acoes = (m: typeof marcas) => (
    <>
      <div className="m2-acoes" style={{ marginBottom: 4 }}><Marcado n={m.lotes}><span className="btn btn-ghost btn-sm">Lotes</span></Marcado></div>
      <div className="m2-acoes">
        <span className="btn btn-ghost btn-sm">Trocar médico</span>
        <Marcado n={m.trocar}><span className="btn btn-ghost btn-sm">Trocar enfermeiro</span></Marcado>
        <Marcado n={m.cancelar}><span className="btn btn-outline btn-sm">Cancelar</span></Marcado>
      </div>
    </>
  )
  return (
    <>
      <Topo titulo="Fechamentos" sub="Agenda de fechamentos de contas: quem vai a cada hospital"
        acoes={<Marcado n={marcas.lancar}><span className="btn btn-primary btn-sm">Lançar fechamento</span></Marcado>} />
      <div className="m2-filtros">
        <Segmentos itens={['Esta semana · 14/12 a 20/12', 'Próxima semana · 21/12 a 27/12', 'Daqui a duas · 28/12 a 03/01']} ativo={0} />
        <span style={{ width: 200 }}><Lista valor="Todas as operadoras" /></span>
      </div>
      <div className="card" style={{ padding: 0 }}>
        <table className="bmais-table">
          <thead><tr><th style={{ width: 60 }}>Hora</th><th>Hospital</th><th>Operadora</th><th>Médico</th><th>Enfermeiro</th><th>Contas</th><th /></tr></thead>
          <tbody>
            <tr className="m2-dia"><td colSpan={7}>Quarta, 16/12/2026</td></tr>
            <tr>
              <td className="m2-nome">08:00</td>
              <td><div className="m2-nome">Hospital Santa Clara</div><div className="m2-sub">Campinas, SP</div></td>
              <td>CarePlus</td>
              <td><div className="m2-nome">Paulo Mendes</div><Badge variant="success">Confirmado</Badge><div className="m2-sub">em 10/12/2026 09:12</div></td>
              <td>
                <Marcado n={marcas.situacao} bloco>
                  <div><div className="m2-nome">Ana Clara Souza</div><Badge variant="danger">Troca pedida</Badge><div className="m2-sub">Ausência aprovada</div></div>
                </Marcado>
              </td>
              <td><span className="m2-sub">nenhuma ainda</span></td>
              <td>{acoes(marcas)}</td>
            </tr>
            <tr className="m2-dia"><td colSpan={7}>Sexta, 18/12/2026</td></tr>
            <tr>
              <td className="m2-nome">09:30</td>
              <td><div className="m2-nome">Hospital Vila Nova</div><div className="m2-sub">São Paulo, SP</div></td>
              <td>SulAmérica</td>
              <td><div className="m2-nome">Renata Alves</div><Badge variant="info">Aguardando confirmação</Badge></td>
              <td><Badge variant="danger">Sem enfermeiro</Badge></td>
              <td><span className="m2-sub">nenhuma ainda</span></td>
              <td>{acoes({})}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  )
}

/** "Lançar fechamento": a dupla do posto já vem sugerida. */
export function ReplicaLancarFechamento({ marcas = {} }: {
  marcas?: Partial<Record<'par' | 'data' | 'quem' | 'lancar', number>>
}) {
  return (
    <ModalReplica titulo="Lançar fechamento" largura={480}
      rodape={<><span className="btn btn-outline">Cancelar</span><Marcado n={marcas.lancar}><span className="btn btn-primary">Lançar</span></Marcado></>}>
      <p className="m2-intro">A data que o hospital mandou. O médico e o enfermeiro recebem no App para confirmar.</p>
      <div className="m2-campos">
        <Marcado n={marcas.par} bloco><Campo rotulo="Hospital e operadora"><Lista valor="Hospital Santa Clara · CarePlus (Campinas)" /></Campo></Marcado>
        <Marcado n={marcas.data} bloco>
          <div className="m2-dupla">
            <Campo rotulo="Data"><Texto valor="16/12/2026" /></Campo>
            <Campo rotulo="Hora"><Texto valor="08:00" /></Campo>
          </div>
        </Marcado>
        <Marcado n={marcas.quem} bloco>
          <div className="m2-campos">
            <Campo rotulo="Médico"><Lista valor="Paulo Mendes" /></Campo>
            <Campo rotulo="Enfermeiro" nota="Vêm sugeridos os do posto deste hospital. Dá para lançar sem um deles e nomear depois."><Lista valor="Ana Clara Souza" /></Campo>
          </div>
        </Marcado>
      </div>
    </ModalReplica>
  )
}

/** "Trocar enfermeiro", aberto de um pedido de troca. */
export function ReplicaTrocarQuemVai({ marcas = {} }: { marcas?: Partial<Record<'quem' | 'trocar', number>> }) {
  return (
    <ModalReplica titulo="Trocar enfermeiro"
      rodape={<><span className="btn btn-outline">Cancelar</span><Marcado n={marcas.trocar}><span className="btn btn-primary">Trocar</span></Marcado></>}>
      <p className="m2-intro"><strong>Hospital Santa Clara</strong> · CarePlus · quarta, 16/12/2026 às 08:00. Hoje vai: Ana Clara Souza.</p>
      <div className="m2-campos">
        <Marcado n={marcas.quem} bloco>
          <Campo rotulo="Quem vai como enfermeiro" nota="Quem entra recebe no App e confirma do zero."><Lista valor="Marcos Tavares" /></Campo>
        </Marcado>
        <Campo rotulo="Motivo" opcional><Area valor="Ausência aprovada" /></Campo>
      </div>
    </ModalReplica>
  )
}

/** "Lotes de pronto socorro e ambulatório", com um lote já lançado. */
export function ReplicaLotes({ marcas = {} }: { marcas?: Partial<Record<'tipo' | 'valores' | 'lancar' | 'desfazer', number>> }) {
  return (
    <ModalReplica titulo="Lotes de pronto socorro e ambulatório" largura={620}
      rodape={<><span className="btn btn-outline">Fechar</span><Marcado n={marcas.lancar}><span className="btn btn-primary">Lançar lote</span></Marcado></>}>
      <p className="m2-intro"><strong>Hospital Santa Clara</strong> · CarePlus · 16/12/2026 às 08:00. Um capeante para vários atendimentos. Fica com <strong>Marcos Tavares</strong>, no Meu mês do App.</p>
      <table className="bmais-table m2-lotes">
        <thead><tr><th>Tipo</th><th>Atendimentos</th><th>Apresentado</th><th>Glosa</th><th>Liberado</th><th /></tr></thead>
        <tbody>
          <tr><td>Ambulatório</td><td>18</td><td className="m2-reais">R$ 5.400,00</td><td className="m2-reais">R$ 320,00</td><td className="m2-reais">R$ 5.080,00</td>
            <td><Marcado n={marcas.desfazer}><span className="btn btn-ghost btn-sm">Desfazer</span></Marcado></td></tr>
        </tbody>
      </table>
      <div style={{ margin: '20px 0 14px' }}>
        <Marcado n={marcas.tipo} bloco><Campo rotulo="Tipo"><Segmentos itens={['Pronto socorro', 'Ambulatório']} ativo={0} /></Campo></Marcado>
      </div>
      <Marcado n={marcas.valores} bloco>
        <div className="m2-tripla">
          <Campo rotulo="Atendimentos"><Texto valor="42" /></Campo>
          <Campo rotulo="Apresentado (R$)"><Texto valor="12.600,00" /></Campo>
          <Campo rotulo="Glosa (R$)"><Texto valor="850,00" /></Campo>
        </div>
      </Marcado>
    </ModalReplica>
  )
}

// ── Senhas ───────────────────────────────────────────────────────────────

const AbasSenhas = ({ ativa, n }: { ativa: 0 | 1; n?: number }) => (
  <div style={{ marginBottom: 14 }}>
    <Marcado n={n}><Segmentos itens={['Senhas do dia', 'Contagem do mês']} ativo={ativa} /></Marcado>
  </div>
)

/** "Senhas do dia": os quadros e uma senha em cada situação que pede ação. */
export function ReplicaSenhas({ marcas = {} }: {
  marcas?: Partial<Record<'cadastrar' | 'quadros' | 'lembrete' | 'redirecionar' | 'saiu' | 'remover', number>>
}) {
  return (
    <>
      <Topo titulo="Validação de senhas" sub="Senhas do dia copiadas do portal da operadora, para o auditor lançar no App"
        acoes={<Marcado n={marcas.cadastrar}><span className="btn btn-primary btn-sm">Cadastrar senha</span></Marcado>} />
      <AbasSenhas ativa={0} />
      <Marcado n={marcas.quadros} bloco>
        <div className="m2-quadros">
          <span className="m2-q crit"><b>0</b><small>saíram do portal sem lançamento</small></span>
          <span className="m2-q crit"><b>0</b><small>vencidas sem lançamento</small></span>
          <span className="m2-q warn"><b>1</b><small>vencem em até 4 horas</small></span>
          <span className="m2-q"><b>0</b><small>esperando o auditor</small></span>
          <span className="m2-q ok"><b>1</b><small>lançadas pelo auditor</small></span>
        </div>
      </Marcado>
      <div className="card" style={{ padding: 0, marginTop: 14 }}>
        <table className="bmais-table">
          <thead><tr><th>Situação</th><th>Senha</th><th>Hospital</th><th>Paciente</th><th>Solicitada</th><th>Com quem</th><th /></tr></thead>
          <tbody>
            <tr>
              <td><Badge variant="warning">Vence logo</Badge></td>
              <td><div className="m2-num">4820193756</div><div className="m2-sub">CarePlus · portal da operadora</div></td>
              <td>Hospital Santa Clara</td>
              <td>João Ribeiro<span className="m2-sub"> · 62 anos</span></td>
              <td>15/12/2026 10:30<div className="m2-sub">prazo 16/12/2026 10:30</div></td>
              <td><div className="m2-nome">Ana Clara Souza</div></td>
              <td>
                <div className="m2-acoes">
                  <Marcado n={marcas.lembrete}><span className="btn btn-ghost btn-sm">Lembrete</span></Marcado>
                  <Marcado n={marcas.redirecionar}><span className="btn btn-ghost btn-sm">Redirecionar</span></Marcado>
                </div>
                <div className="m2-acoes" style={{ marginTop: 4 }}>
                  <Marcado n={marcas.saiu}><span className="btn btn-outline btn-sm">Saiu do portal</span></Marcado>
                  <Marcado n={marcas.remover}><span className="btn btn-ghost btn-sm">Remover</span></Marcado>
                </div>
              </td>
            </tr>
            <tr>
              <td><Badge variant="success">Lançada</Badge></td>
              <td><div className="m2-num">4820190012</div><div className="m2-sub">CarePlus · portal da operadora</div></td>
              <td>Hospital Santa Clara</td>
              <td>Marta Lopes<span className="m2-sub"> · 48 anos</span></td>
              <td>15/12/2026 08:10<div className="m2-sub">prazo 16/12/2026 08:10</div></td>
              <td><div className="m2-nome">Ana Clara Souza</div></td>
              <td style={{ textAlign: 'right' }}>Validada no prazo<div className="m2-sub">Ana Clara Souza, 15/12/2026 11:40</div></td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  )
}

/** "Cadastrar senha", preenchida. */
export function ReplicaCadastrarSenha({ marcas = {} }: {
  marcas?: Partial<Record<'hospital' | 'numero' | 'solicitada' | 'paciente' | 'quem' | 'cadastrar', number>>
}) {
  return (
    <ModalReplica titulo="Cadastrar senha" largura={600}
      rodape={<><span className="btn btn-outline">Voltar</span><Marcado n={marcas.cadastrar}><span className="btn btn-primary">Cadastrar</span></Marcado></>}>
      <div className="m2-campos">
        <Marcado n={marcas.hospital} bloco>
          <div className="m2-dupla">
            <Campo rotulo="Hospital"><Lista valor="Hospital Santa Clara" /></Campo>
            <Campo rotulo="Operadora"><Lista valor="CarePlus" /></Campo>
          </div>
        </Marcado>
        <div className="m2-dupla">
          <Marcado n={marcas.numero} bloco><Campo rotulo="Número da senha"><Texto valor="4820193756" /></Campo></Marcado>
          <Marcado n={marcas.solicitada} bloco><Campo rotulo="Solicitada em"><Texto valor="15/12/2026 10:30" /></Campo></Marcado>
        </div>
        <Marcado n={marcas.paciente} bloco>
          <div className="m2-tripla">
            <Campo rotulo="Paciente"><Texto valor="João Ribeiro" /></Campo>
            <Campo rotulo="Idade"><Texto valor="62" /></Campo>
            <Campo rotulo="De onde veio"><Lista valor="Portal da operadora" /></Campo>
          </div>
        </Marcado>
        <Marcado n={marcas.quem} bloco>
          <Campo rotulo="Com quem fica"><Lista valor="Titular do posto hoje: Ana Clara Souza" /></Campo>
        </Marcado>
      </div>
    </ModalReplica>
  )
}

/** "Contagem do mês", fechada e ainda não enviada, ou já com a diretoria. */
export function ReplicaContagem({ enviada, marcas = {} }: {
  enviada?: boolean
  marcas?: Partial<Record<'abas' | 'mes' | 'numeros' | 'enviar' | 'devolver' | 'aprovar', number>>
}) {
  const linhas: [string, number, number, number, number][] = [
    ['Ana Clara Souza', 64, 9, 5, 2], ['Marcos Tavares', 41, 12, 3, 0],
  ]
  return (
    <>
      <Topo titulo="Validação de senhas" sub="Senhas do dia copiadas do portal da operadora, para o auditor lançar no App" />
      <AbasSenhas ativa={1} n={marcas.abas} />
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-header">
          <Marcado n={marcas.mes}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="btn btn-ghost btn-sm">‹</span>
              <span className="card-title">Novembro de 2026</span>
              <span className="btn btn-ghost btn-sm">›</span>
              {enviada ? <Badge variant="info">com a diretoria</Badge> : <Badge variant="muted">não enviada</Badge>}
            </span>
          </Marcado>
          {enviada ? (
            <div className="m2-acoes">
              <Marcado n={marcas.devolver}><span className="btn btn-outline btn-sm">Devolver</span></Marcado>
              <Marcado n={marcas.aprovar}><span className="btn btn-primary btn-sm">Aprovar</span></Marcado>
            </div>
          ) : <Marcado n={marcas.enviar}><span className="btn btn-primary btn-sm">Enviar à diretoria</span></Marcado>}
        </div>
        <div className="card-body" style={{ fontSize: 'var(--t-sm)', color: 'var(--ink-2)' }}>
          {enviada
            ? 'Enviada por Carla Nunes em 02/12/2026 09:15. Os números são os do envio; o que foi lançado depois não muda a contagem.'
            : 'Confira os números de cada auditor e envie. Enviada, a contagem vira um retrato: o que for lançado depois não muda o mês.'}
        </div>
      </div>
      <Marcado n={marcas.numeros} bloco>
        <div className="card" style={{ padding: 0 }}>
          <table className="bmais-table">
            <thead><tr><th>Auditor</th><th>Validadas, dia útil</th><th>Validadas, fim de semana</th><th>Canceladas</th><th>Depois do prazo</th></tr></thead>
            <tbody>
              {linhas.map(([n, u, f, c, t]) => <tr key={n}><td className="m2-nome">{n}</td><td>{u}</td><td>{f}</td><td>{c}</td><td>{t}</td></tr>)}
              <tr style={{ fontWeight: 600 }}><td>Total</td><td>105</td><td>21</td><td>8</td><td>2</td></tr>
            </tbody>
          </table>
        </div>
      </Marcado>
    </>
  )
}
