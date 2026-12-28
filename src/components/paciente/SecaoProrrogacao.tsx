// Seção "Prorrogar" da modal "Registrar relatório" (ficha "Detalhes"). Até
// 21/10/2026 se chamava "Pedir prorrogação" (pedido do usuário: "Fazer
// prorrogação ou Prorrogar").
//
// Vem no topo da modal: pedir prorrogação é o motivo de ser da maioria dos
// relatórios (65% no Márcia), e o resto da modal é o que sustenta o pedido.
// Fechada até ser marcada; os períodos seguem o padrão do portal (acomodação,
// data inicial, data final e "Adicionar"), como as outras listas da modal;
// justificativa escolhida numa lista (os motivos do Márcia) e complemento
// livre. A prorrogação só vale com o relatório aprovado, e não muda o prazo do
// próximo relatório.
//
// "Prorrogação pausada" (03/12/2026, pedido da equipe: "não temos onde marcar
// que pausamos"): a segunda opção da seção, ao lado de "Prorrogar". Quem
// registra o relatório marca, com ou sem pedido e com ou sem prorrogação em
// curso; vale quando o relatório vale, e o paciente entra no filtro
// "Prorrogação pausada" da Visão Geral. A pausa tem período (03/12/2026, a
// equipe explicou: prorrogado de 01 a 03, pausado de 03 a 05, prorrogado de novo
// a partir de 06): marca-se a partir de quando ficou pausada, e ela termina no
// "Retomar" do topo da ficha (`AcaoPausarProrrogacao`) ou num novo "Prorrogar"
// aprovado, na véspera do 1º período dele.
//
// A Porto Seguro pede o formulário de prorrogação dela junto do pedido
// (20/10/2026). Ele SAI daqui (22/10/2026): para paciente da Porto, o fim da
// seção baixa o PDF no modelo dela, já preenchido (porto/ExportarFormularioPorto).
// Antes era um documento anexado ao relatório.
import { useCatalogosProrrogacao } from '../../hooks/useKanban'
import { dataBR, diariasNoPeriodo } from '../../lib/datas'
import type { InternacaoDados, PedidoProrrogacao } from '../../types/api'
import { ExportarFormularioPorto } from '../porto/ExportarFormularioPorto'
import { BlocoOpcional } from './relatorio/BlocoOpcional'
import { SecaoPeriodos } from './relatorio/SecoesListas'
import { CaixaNegociacao } from './relatorio/SecoesOcorrencias'
import type { FormRelatorio } from './useFormRelatorio'

export function SecaoProrrogacao({ form, paciente }: { form: FormRelatorio; paciente: InternacaoDados }) {
  const prr = form.prorrogacao
  const catalogos = useCatalogosProrrogacao(Boolean(prr))
  // Sem a migration os catálogos vêm vazios: a seção não aparece.
  if (!prr || !catalogos.data?.acomodacoes.length) return null
  const { acomodacoes, justificativas } = catalogos.data
  const total = prr.periodos.finais().reduce((n, p) => n + diariasNoPeriodo(p.data_inicio, p.data_fim), 0)

  return (
    <div className="rr-blocos">
      <BlocoOpcional titulo="Prorrogar" marcado={prr.ativa} onMarcar={prr.alternar}
                     desabilitado={form.salvando}
                     extra={total > 0 ? `${total} ${total === 1 ? 'diária' : 'diárias'}` : ''}>
        <div className="rr-pilha">
          <SecaoPeriodos lista={prr.periodos} acomodacoes={acomodacoes} desabilitado={form.salvando} />
          <label className="rr-campo">
            <span className="form-lbl">Justificativa<span className="req">*</span></span>
            <select className="bm-input bm-select" value={prr.justificativa}
                    onChange={(e) => prr.setJustificativa(e.target.value)}>
              <option value="">Escolher o motivo clínico</option>
              {justificativas.map((j) => <option key={j.codigo} value={j.codigo}>{j.descricao}</option>)}
            </select>
          </label>
          <label className="rr-campo">
            <span className="form-lbl">Complemento</span>
            <input className="bm-input" maxLength={1000} value={prr.complemento}
                   onChange={(e) => prr.setComplemento(e.target.value)} />
          </label>
          <ExportarFormularioPorto form={form} paciente={paciente}
            justificativaDesc={justificativas.find((j) => j.codigo === prr.justificativa)?.descricao ?? ''} />
        </div>
      </BlocoOpcional>
      <BlocoOpcional titulo="Prorrogação pausada" marcado={prr.pausada} onMarcar={prr.alternarPausada}
                     desabilitado={form.salvando}
                     extra={prr.pausada && prr.pausaInicio ? `a partir de ${dataBR(prr.pausaInicio)}` : ''}>
        <div className="rr-pilha">
          <label className="rr-campo" style={{ maxWidth: 220 }}>
            <span className="form-lbl">Pausada a partir de<span className="req">*</span></span>
            <input type="date" className="bm-input" value={prr.pausaInicio}
                   onChange={(e) => prr.setPausaInicio(e.target.value)} disabled={form.salvando} />
          </label>
          <label className="rr-campo">
            <span className="form-lbl">Motivo</span>
            <textarea className="bm-input" rows={2} maxLength={1000} value={prr.pausaMotivo}
                      style={{ resize: 'vertical', fontFamily: 'inherit' }}
                      onChange={(e) => prr.setPausaMotivo(e.target.value)} disabled={form.salvando} />
          </label>
          <CaixaNegociacao marcada={prr.negociada} onMudar={prr.setNegociada} desabilitada={form.salvando} />
          <p className="rr-nota" style={{ margin: 0 }}>
            A pausa termina quando alguém retoma a prorrogação na ficha ou quando um novo pedido de
            prorrogação é aprovado.{' '}
            {form.vaiParaAprovacao
              ? 'Com o relatório aprovado, o paciente aparece no filtro "Prorrogação pausada" da Visão Geral.'
              : 'O paciente aparece no filtro "Prorrogação pausada" da Visão Geral.'}
          </p>
        </div>
      </BlocoOpcional>
    </div>
  )
}

/** "Prorrogação pausada" marcada num relatório sem pedido de prorrogação (03/12/2026). */
export function ResumoPausa({ inicio, motivo }: { inicio?: string | null; motivo?: string | null }) {
  return (
    <div style={{
      marginTop: 6, padding: '6px 10px', borderRadius: 8, background: 'var(--info-bg)',
      fontSize: 'var(--t-sm)',
    }}>
      <b style={{ color: 'var(--info)' }}>
        Prorrogação pausada{inicio ? ` a partir de ${dataBR(inicio)}` : ''}
      </b>
      {motivo && <div style={{ color: 'var(--ink-2)', marginTop: 2, whiteSpace: 'pre-wrap' }}>{motivo}</div>}
    </div>
  )
}

/** O pedido de prorrogação gravado num relatório: períodos e justificativa. */
export function ResumoProrrogacao({ p, compacto = false }: { p: PedidoProrrogacao; compacto?: boolean }) {
  const total = p.periodos.reduce((s, x) => s + diariasNoPeriodo(x.data_inicio, x.data_fim), 0)
  return (
    <div style={{
      marginTop: 6, padding: '6px 10px', borderRadius: 8, background: 'var(--info-bg)',
      fontSize: 'var(--t-sm)', color: 'var(--ink-2)', display: 'grid', gap: 2,
    }}>
      <b style={{ color: 'var(--info)' }}>
        Prorrogação: {total} {total === 1 ? 'diária' : 'diárias'}
        {p.pausada ? (p.pausa_inicio ? ` (pausada a partir de ${dataBR(p.pausa_inicio)})` : ' (pausada)') : ''}
      </b>
      {p.periodos.map((x, i) => (
        <span key={i}>{x.acomodacao}: {dataBR(x.data_inicio)} a {dataBR(x.data_fim)}</span>
      ))}
      {!compacto && p.pausa_motivo && <span>Motivo da pausa: {p.pausa_motivo}</span>}
      {!compacto && p.justificativa_desc && <span>{p.justificativa_desc}{p.complemento ? `. ${p.complemento}` : ''}</span>}
    </div>
  )
}
