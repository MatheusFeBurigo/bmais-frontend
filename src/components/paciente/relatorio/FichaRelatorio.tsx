// Ficha do relatório (08/10/2026): o que foi preenchido, só para ler. Abre ao
// clicar num relatório na timeline (ou no card Relatórios da ficha). Segue as
// seções da modal "Registrar relatório", na mesma ordem (Visita, Quadro
// clínico, Quadro de internação, No período, Prorrogação, Desospitalização: as
// obrigatórias primeiro, desde 20/10/2026), mas só mostra o que tem conteúdo,
// em listas e tabelas simples.
//
// Os dados vêm da lista de relatórios da internação (o mesmo cache do card
// Relatórios). O evento novo traz o id do relatório; o antigo, sem id, é achado
// pela data da visita e pelo autor.
//
// "Imprimir" (21/10/2026) leva à folha do relatório (pages/ImprimirRelatorio),
// que reusa `ConteudoRelatorio` com a identificação do paciente no topo.
//
// Na Prorrogação, "Gerar relatório" (22/10/2026) gera os relatórios que saem do
// pedido; hoje, o "Relatório para Porto Seguro" (porto/GerarRelatorioProrrogacao).
// Mesmo acesso da folha de impressão: o da ficha do paciente.
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { podeExecutar, podeVerFichaPaciente } from '../../../auth/permissions'
import { useInternacaoRelatorios } from '../../../hooks/useInternacao'
import { dataBR, dataHora, diariasNoPeriodo } from '../../../lib/datas'
import { negociacaoDoEvento, rotuloNegociacaoEvento, rotuloValor, temValor } from '../../../lib/negociacaoEvento'
import { CARATER, TIPOS_ALTO_CUSTO, TIPOS_INTERNACAO, rotulo } from '../../../lib/relatorioDetalhes'
import { itensHomecare } from '../../../lib/altaHomecare'
import { baixarAnexoRelatorio } from '../../../services/internacao.service'
import type { RelatorioItem } from '../../../types/api'
import { GerarRelatorioProrrogacao } from '../../porto/GerarRelatorioProrrogacao'
import { AutorChip } from '../../StatusBadge'
import { LoadingState, Modal, Spinner } from '../../ui'
import { RodapeAprovacao } from './AcoesAprovacao'

/** Qual relatório abrir: pelo id, ou (evento antigo) pela data e pelo autor. */
export interface AlvoRelatorio {
  relatorio_id?: number | null
  data?: string | null
  autor?: string | null
}

const ACEITES: Record<string, string> = { sim: 'Sim, carimbado', nao: 'Não', aguardando: 'Aguardando' }

const estilos = `
.fx-topo{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:var(--t-sm);color:var(--muted)}
.fx-recusa{margin-top:10px;padding:8px 12px;border-radius:8px;background:var(--danger-bg);color:var(--danger-2);font-size:var(--t-sm);line-height:1.5}
.fx-sec{margin-top:20px}
/* Título da seção acima dos rótulos (10,5px, caixa alta), como na modal. */
.fx-sec-tit{display:flex;align-items:center;gap:10px;margin:0 0 12px;font-size:var(--t-lg);font-weight:600;letter-spacing:-.01em;color:var(--ink)}
.fx-sec-tit::after{content:"";flex:1;height:1px;background:var(--border);order:1}
/* Ação da seção (ex.: "Gerar relatório" na prorrogação), depois da linha. */
.fx-sec-acao{order:2;display:flex}
.fx-dl{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px 16px}
.fx-dl dt{font-size:var(--t-xs);font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3)}
.fx-dl dd{margin:2px 0 0;font-size:var(--t-sm);color:var(--ink);overflow-wrap:anywhere}
.fx-dl .fx-largo{grid-column:1/-1}
.fx-sub{font-size:var(--t-sm);font-weight:600;color:var(--ink);margin:12px 0 6px}
.fx-tab{width:100%;border-collapse:collapse;font-size:var(--t-sm);border:1px solid var(--border);border-radius:8px;overflow:hidden}
.fx-tab th{text-align:left;font-size:var(--t-xs);font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--ink-3);background:var(--surface-2);padding:7px 10px}
.fx-tab td{padding:7px 10px;border-top:1px solid var(--border);color:var(--ink-2);vertical-align:top}
.fx-texto{font-size:var(--t-sm);color:var(--ink-2);white-space:pre-wrap;overflow-wrap:anywhere;padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--surface-2)}
.fx-cid{font-family:var(--font-mono);font-weight:700;color:var(--primary);margin-right:6px}
.fx-vazio{font-size:var(--t-sm);color:var(--muted)}
.fx-excluir{color:var(--danger)}
.fx-excluir:hover:not(:disabled){background:var(--danger-bg);border-color:var(--danger-bg-2);color:var(--danger-2)}
.fx-anexo{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 12px;border:1px solid var(--border);border-radius:8px;background:var(--surface-2)}
.fx-anexo-nome{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--t-sm);color:var(--ink)}
@media print{
  .fx-nao-imprime{display:none!important}
  .fx-sec-tit,.fx-sub{break-after:avoid}
  .fx-tab tr,.fx-dl>div{break-inside:avoid}
}
`

function acharRelatorio(lista: RelatorioItem[], alvo: AlvoRelatorio): RelatorioItem | undefined {
  if (alvo.relatorio_id) return lista.find((r) => r.id === alvo.relatorio_id)
  const dia = (alvo.data ?? '').slice(0, 10)
  const doDia = lista.filter((r) => (r.data_visita ?? '').slice(0, 10) === dia)
  return doDia.find((r) => r.autor === alvo.autor) ?? doDia[0]
}

function Secao({ titulo, acao, children }: { titulo: string; acao?: ReactNode; children: ReactNode }) {
  return (
    <section className="fx-sec">
      <div className="fx-sec-tit">
        {titulo}
        {acao && <span className="fx-sec-acao fx-nao-imprime">{acao}</span>}
      </div>
      {children}
    </section>
  )
}

/** Pares rótulo/valor; os vazios não aparecem. */
function Dados({ itens }: { itens: [string, ReactNode, boolean?][] }) {
  const cheios = itens.filter(([, v]) => v !== null && v !== undefined && v !== '')
  if (!cheios.length) return null
  return (
    <dl className="fx-dl">
      {cheios.map(([rot, v, largo]) => (
        <div key={rot} className={largo ? 'fx-largo' : undefined}><dt>{rot}</dt><dd>{v}</dd></div>
      ))}
    </dl>
  )
}

function Tabela({ titulo, colunas, linhas }: { titulo?: string; colunas: string[]; linhas: ReactNode[][] }) {
  if (!linhas.length) return null
  return (
    <>
      {titulo && <div className="fx-sub">{titulo}</div>}
      <table className="fx-tab">
        <thead><tr>{colunas.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>
          {linhas.map((l, i) => <tr key={i}>{l.map((c, j) => <td key={j}>{c}</td>)}</tr>)}
        </tbody>
      </table>
    </>
  )
}

const d = (iso?: string | null) => dataBR(iso) || '—'
/** "Pausada a partir de DD/MM/AAAA" (03/12/2026); sem a data (marcada antes), "Pausada". */
const pausadaDesde = (iso?: string | null) => iso ? `Pausada a partir de ${dataBR(iso)}` : 'Pausada'

/** O documento anexado (ex.: o formulário de prorrogação da operadora), com o
 *  download pela URL assinada do backend. */
function Anexo({ r }: { r: RelatorioItem }) {
  const [baixando, setBaixando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const nome = r.anexo_nome || 'documento'
  async function baixar() {
    setErro(null)
    setBaixando(true)
    try {
      await baixarAnexoRelatorio(r.id, nome)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível baixar o documento.')
    } finally {
      setBaixando(false)
    }
  }
  return (
    <>
      <div className="fx-sub">Documento anexado</div>
      <div className="fx-anexo">
        <span className="fx-anexo-nome" title={nome}>{nome}</span>
        <button type="button" className="btn btn-outline btn-sm fx-nao-imprime" disabled={baixando} onClick={baixar}>
          {baixando && <Spinner size={12} />}
          Baixar
        </button>
      </div>
      {erro && <div className="fx-vazio" style={{ color: 'var(--danger)', marginTop: 6 }}>{erro}</div>}
    </>
  )
}

/** As seções preenchidas do relatório, na ordem da modal de registro. Leva os
 *  estilos junto: a folha de impressão também a usa (sem as ações). */
export function ConteudoRelatorio({ r, acaoProrrogacao }: {
  r: RelatorioItem
  /** Ao lado do título da Prorrogação: o "Gerar relatório" da ficha. */
  acaoProrrogacao?: ReactNode
}) {
  const det = r.detalhes ?? {}
  const prr = r.prorrogacao
  const fr = r.folha_rosa
  const principal = det.cid_principal ? r.cids?.find((c) => c.codigo === det.cid_principal) : undefined
  const secundarios = (r.cids ?? []).filter((c) => c.codigo !== principal?.codigo)
  // Relatório do App: o CID do auditor chega como sugestão, até quem aprova registrar o CID.
  const sug = !r.cids?.length ? det.cid_sugerido : null
  const sugeridos = sug ? [...(sug.principal ? [sug.principal] : []), ...sug.secundarios] : []
  const cid = (c: { codigo: string; descricao?: string | null }) => (
    <span key={c.codigo} style={{ display: 'block' }}><span className="fx-cid">{c.codigo}</span>{c.descricao}</span>
  )
  const temInternacao = det.carater || det.tipo_internacao || det.acomodacoes?.length
  const temPeriodo = det.procedimentos?.length || det.alto_custo?.length || det.evento_adverso
  const temNegociacao = fr || det.glosas?.length || det.medicacoes_negadas?.length
    || det.procedimentos_negados?.length || det.trocas_procedimento?.length

  return (
    <>
      <style>{estilos}</style>
      <Secao titulo="Relatório de visita">
        <Dados itens={[
          ['Data da visita', d(r.data_visita)],
          ['Médico auditor', r.medico],
          ['Enfermeiro auditor', det.enfermeiro],
        ]} />
        {det.analise && (
          <>
            <div className="fx-sub">O que foi analisado</div>
            <div className="fx-texto">{det.analise}</div>
          </>
        )}
      </Secao>

      <Secao titulo="Quadro clínico">
        <Dados itens={[
          ['Diagnóstico principal', principal ? cid(principal) : ''],
          [principal ? 'Diagnóstico secundário' : 'Diagnósticos', secundarios.length ? secundarios.map(cid) : '', true],
          ['CID sugerido pelo auditor', sugeridos.length ? sugeridos.map(cid) : '', true],
        ]} />
        <div className="fx-sub">Relatório</div>
        {r.descricao ? <div className="fx-texto">{r.descricao}</div> : <div className="fx-vazio">Sem texto.</div>}
      </Secao>

      {temInternacao && (
        <Secao titulo="Quadro de internação">
          <Dados itens={[
            ['Caráter', rotulo(CARATER, det.carater)],
            ['Tipo de internação', rotulo(TIPOS_INTERNACAO, det.tipo_internacao)],
          ]} />
          <Tabela titulo="Acomodações utilizadas" colunas={['Acomodação', 'Entrada', 'Saída']}
                  linhas={(det.acomodacoes ?? []).map((a) => [
                    a.acomodacao, d(a.data_entrada), a.data_saida ? d(a.data_saida) : 'Atual',
                  ])} />
        </Secao>
      )}

      {temPeriodo && (
        <Secao titulo="No período">
          <Tabela titulo="Procedimentos realizados" colunas={['Procedimento', 'Quantidade', 'Data']}
                  linhas={(det.procedimentos ?? []).map((p) => [
                    <><span className="fx-cid">{p.codigo}</span>{p.nome}</>, p.qtde, d(p.data),
                  ])} />
          <Tabela titulo="Medicação de alto custo" colunas={['Tipo', 'Medicação', 'Dose por dia', 'Início', 'Fim']}
                  linhas={(det.alto_custo ?? []).map((a) => [
                    rotulo(TIPOS_ALTO_CUSTO, a.tipo), a.medicacao || '—', a.dose || '—', d(a.data_inicio), d(a.data_fim),
                  ])} />
          {det.evento_adverso && (
            <>
              <div className="fx-sub">Evento adverso</div>
              <Dados itens={[
                ['Data', d(det.evento_adverso.data)],
                ['O que aconteceu', det.evento_adverso.descricao, true],
                ['Negociação', det.evento_adverso.negociacao_finalizada
                  ? rotuloNegociacaoEvento(negociacaoDoEvento(true, det.evento_adverso.negociacao_resultado)) : ''],
                ['Valor do desconto / glosa', temValor(negociacaoDoEvento(
                  det.evento_adverso.negociacao_finalizada, det.evento_adverso.negociacao_resultado))
                  ? rotuloValor(det.evento_adverso.negociacao_valor) : ''],
              ]} />
            </>
          )}
        </Secao>
      )}

      {prr && (
        <Secao titulo="Prorrogação" acao={acaoProrrogacao}>
          <Tabela colunas={['Acomodação', 'Início', 'Fim', 'Diárias']} linhas={prr.periodos.map((p) => [
            p.acomodacao, d(p.data_inicio), d(p.data_fim), diariasNoPeriodo(p.data_inicio, p.data_fim),
          ])} />
          <div style={{ marginTop: 10 }}>
            <Dados itens={[
              ['Justificativa', prr.justificativa_desc, true],
              ['Complemento', prr.complemento, true],
              ['Situação', prr.pausada ? pausadaDesde(prr.pausa_inicio ?? r.prorrogacao_pausa_inicio) : ''],
              ['Motivo da pausa', prr.pausada ? r.prorrogacao_pausa_motivo : '', true],
              ['Negociação', r.prorrogacao_negociacao_finalizada ? 'Finalizada' : ''],
            ]} />
          </div>
          {r.tem_anexo && <Anexo r={r} />}
        </Secao>
      )}
      {/* Só "Prorrogação pausada", sem pedido (03/12/2026). */}
      {!prr && r.prorrogacao_pausada && (
        <Secao titulo="Prorrogação">
          <Dados itens={[
            ['Situação', pausadaDesde(r.prorrogacao_pausa_inicio)],
            ['Motivo', r.prorrogacao_pausa_motivo, true],
            ['Negociação', r.prorrogacao_negociacao_finalizada ? 'Finalizada' : ''],
          ]} />
        </Secao>
      )}
      {/* Anexo sem pedido de prorrogação: o do formulário antigo, ou o pedido
          tirado na correção. */}
      {!prr && r.tem_anexo && (
        <Secao titulo="Documento">
          <Anexo r={r} />
        </Secao>
      )}

      {det.homecare && (
        <Secao titulo="Solicitação de Desospitalização">
          {itensHomecare(det.homecare).some(([, v]) => v)
            ? <Dados itens={itensHomecare(det.homecare)} />
            : <div className="fx-vazio">Solicitada, sem mais informações.</div>}
        </Secao>
      )}

      {temNegociacao && (
        <Secao titulo="Negociação com o hospital">
          {fr && (
            <>
              <div className="fx-sub">Negociações</div>
              <Dados itens={[
                ['De', fr.de],
                ['Para', fr.para],
                ['Diárias negociadas', fr.diarias],
                ['Aceite do hospital', ACEITES[fr.aceite] ?? fr.aceite],
                ['Início', fr.data_inicio ? d(fr.data_inicio) : ''],
                ['Fim', fr.data_fim ? d(fr.data_fim) : ''],
                ['Observação', fr.obs, true],
              ]} />
            </>
          )}
          <Tabela titulo="Glosa de diárias" colunas={['Acomodação', 'Diárias', 'Início', 'Fim']}
                  linhas={(det.glosas ?? []).map((g) => [g.acomodacao, g.diarias, d(g.data_inicio), d(g.data_fim)])} />
          <Tabela titulo="Medicação negada" colunas={['Medicação', 'Quantidade', 'Unidade', 'Início', 'Fim']}
                  linhas={(det.medicacoes_negadas ?? []).map((m) => [
                    m.nome, m.qtde ?? '—', m.unidade || '—', d(m.data_inicio), d(m.data_fim),
                  ])} />
          <Tabela titulo="Procedimento negado" colunas={['Procedimento', 'Quantidade', 'Data']}
                  linhas={(det.procedimentos_negados ?? []).map((p) => [
                    <><span className="fx-cid">{p.codigo}</span>{p.nome}</>, p.qtde, d(p.data),
                  ])} />
          <Tabela titulo="Troca de procedimento" colunas={['De', 'Para', 'Data']}
                  linhas={(det.trocas_procedimento ?? []).map((t) => [
                    <><span className="fx-cid">{t.codigo_de}</span>{t.nome_de}</>,
                    <><span className="fx-cid">{t.codigo_para}</span>{t.nome_para}</>,
                    d(t.data),
                  ])} />
        </Secao>
      )}
    </>
  )
}

export function FichaRelatorio({ internacaoId, alvo, onFechar, sobreposta, acoes }: {
  internacaoId: number
  alvo: AlvoRelatorio
  onFechar: () => void
  /** Aberta sobre o painel lateral: sobe o z-index. */
  sobreposta?: boolean
  /** Só na ficha do paciente (13/10/2026): no pendente, o rodapé ganha Editar e
   *  Aprovar. Sem isto, só leitura. */
  acoes?: {
    nomePaciente: string
    onDecidido: (aviso: string) => void
    /** Editar o pendente antes de aprovar (20/10/2026). */
    onCorrigir?: (r: RelatorioItem) => void
    /** Excluir o duplicado (29/12/2026, chamado #35), por quem aprova relatórios. */
    onExcluir?: (r: RelatorioItem) => void
  }
}) {
  const relatorios = useInternacaoRelatorios(internacaoId)
  const navigate = useNavigate()
  const { role, soAnota } = useAuth()
  const r = relatorios.data ? acharRelatorio(relatorios.data.relatorios, alvo) : undefined
  const titulo = r?.data_visita ? `Relatório de ${dataBR(r.data_visita)}` : 'Relatório'
  // A folha fica na rota da ficha do paciente, com o mesmo acesso dela.
  const imprimivel = Boolean(r) && podeVerFichaPaciente(role)
  return (
    <Modal title={titulo} onClose={onFechar} largura={780} sobreposta={sobreposta}
           footer={
             <>
               <button className="btn btn-outline" onClick={onFechar}
                       style={acoes && !imprimivel ? { marginRight: 'auto' } : undefined}>Fechar</button>
               {imprimivel && r && (
                 <button className="btn btn-outline" style={acoes ? { marginRight: 'auto' } : undefined}
                         title="Abrir a folha do relatório para imprimir ou salvar em PDF"
                         onClick={() => navigate(`/paciente/${internacaoId}/relatorio/${r.id}`)}>
                   Imprimir ou PDF
                 </button>
               )}
               {acoes?.onExcluir && r && podeExecutar(role, 'aprovarRelatorio', soAnota) && (
                 <button type="button" className="btn btn-outline fx-excluir" onClick={() => acoes.onExcluir?.(r)}>
                   Excluir
                 </button>
               )}
               {acoes && r && (
                 <RodapeAprovacao relatorio={r} internacaoId={internacaoId}
                                  nomePaciente={acoes.nomePaciente} onDecidido={acoes.onDecidido}
                                  onCorrigir={acoes.onCorrigir ? () => acoes.onCorrigir?.(r) : undefined} />
               )}
             </>
           }>
      <style>{estilos}</style>
      {relatorios.isLoading && <LoadingState label="Carregando relatório…" size={22} />}
      {relatorios.isError && <div className="fx-vazio">Não foi possível carregar o relatório. Tente de novo.</div>}
      {relatorios.data && !r && <div className="fx-vazio">Este relatório não foi encontrado.</div>}
      {r && (
        <>
          <div className="fx-topo">
            {r.autor && <AutorChip role={r.autor_role} autor={r.autor} nome={r.autor_nome} />}
            {r.criado_em && <span>Registrado em {dataHora(r.criado_em)}</span>}
            {r.aprovacao === 'pendente' && <span className="badge info">Aguardando aprovação</span>}
            {r.aprovacao === 'devolvido' && <span className="badge danger">Recusado</span>}
          </div>
          {r.aprovacao === 'devolvido' && (
            // Recusado (26/11/2026): não vale como visita; quem recusou e o motivo.
            <div className="fx-recusa">
              Recusado{r.aprovacao_em ? ` em ${dataHora(r.aprovacao_em)}` : ''}
              {r.aprovacao_por_nome ? ` por ${r.aprovacao_por_nome}` : ''}
              {r.recusa_motivo ? `: ${r.recusa_motivo}` : ''}. Não vale como visita.
            </div>
          )}
          <ConteudoRelatorio r={r} acaoProrrogacao={imprimivel
            ? <GerarRelatorioProrrogacao internacaoId={internacaoId} relatorio={r} />
            : undefined} />
        </>
      )}
    </Modal>
  )
}
