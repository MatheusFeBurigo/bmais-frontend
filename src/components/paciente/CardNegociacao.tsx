// Card "Negociação" da ficha (17/12/2026): a negociação do evento adverso e da
// prorrogação pausada terminou? É o que os dois filtros da Visão Geral mostram,
// com o paciente internado ou de alta.
//
// Só aparece para quem tem uma das duas ocorrências. Marca quem pausa e retoma a
// prorrogação (`controlarProrrogacao`), na própria área; os demais só leem. Um
// evento adverso novo, ou uma pausa nova, volta a ficar em aberto.
//
// No evento adverso escolhe-se também como terminou (29/12/2026): com desconto,
// sem desconto ou evento descartado. É o que o gráfico do Painel do Gestor separa.
// Com desconto ou glosa, informa-se o valor: a escolha só é gravada no Salvar, e o
// valor pode ser preenchido ou corrigido depois.
import { useState, type FormEvent } from 'react'
import { useMarcarNegociacao } from '../../hooks/useKanban'
import { dataBR } from '../../lib/datas'
import {
  erroNoValor, negociacaoDoEvento, resultadoDe, rotuloNegociacaoEvento, rotuloValor, temValor, type NegociacaoEvento,
} from '../../lib/negociacaoEvento'
import { lerValor, valorNoCampo } from '../../lib/valor'
import { CampoValorNegociado } from './CampoValorNegociado'
import { SelectNegociacaoEvento } from './SelectNegociacaoEvento'
import type { InternacaoDados, NegociacaoOcorrencia } from '../../types/api'

const ROTULO: Record<NegociacaoOcorrencia['ocorrencia'], string> = {
  evento_adverso: 'Evento adverso',
  prorrogacao_pausada: 'Prorrogação pausada',
}

const estilos = `
.neg-lista{display:grid;gap:10px}
.neg-item{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.neg-nome{font-weight:600;color:var(--ink)}
.neg-quem{font-size:var(--t-xs);color:var(--muted);margin-top:2px}
.neg-check{display:inline-flex;align-items:center;gap:7px;font-size:var(--t-sm);color:var(--ink-2);cursor:pointer}
.neg-check input{width:16px;height:16px;margin:0;accent-color:var(--primary);cursor:inherit}
.neg-check.ocupado{opacity:.6;cursor:default}
.neg-select{width:250px;max-width:100%}
.neg-valor{margin-top:10px}
.neg-valor-pe{display:flex;justify-content:flex-end;margin-top:8px}
.neg-erro{font-size:var(--t-xs);color:var(--danger-2);margin-top:4px}
`

/** A escolha do evento adverso, com o valor quando houve desconto ou glosa. */
function EscolhaDoEvento({ n, marcar, onAviso }: {
  n: NegociacaoOcorrencia
  marcar: ReturnType<typeof useMarcarNegociacao>
  onAviso: (msg: string) => void
}) {
  const gravada = negociacaoDoEvento(n.finalizada, n.resultado)
  // O que ainda não foi salvo: a escolha com desconto e o texto do valor.
  const [escolha, setEscolha] = useState<NegociacaoEvento | null>(null)
  const [texto, setTexto] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const salvando = marcar.isPending && marcar.variables.ocorrencia === n.ocorrencia
  const naTela = salvando
    ? negociacaoDoEvento(marcar.variables.finalizada, marcar.variables.resultado)
    : escolha ?? gravada
  const valor = texto ?? valorNoCampo(n.valor)
  const mudou = escolha !== null || lerValor(valor) !== (n.valor ?? null)

  function limpar() {
    setEscolha(null)
    setTexto(null)
    setErro(null)
  }

  function gravar(v: NegociacaoEvento, quanto: number | null, aviso: string) {
    marcar.mutate({ ocorrencia: n.ocorrencia, finalizada: v !== '', resultado: resultadoDe(v), valor: quanto }, {
      onSuccess: () => { limpar(); onAviso(aviso) },
      onError: (err) => onAviso((err as Error).message),
    })
  }

  function mudar(v: NegociacaoEvento) {
    limpar()
    if (v === gravada) return
    if (temValor(v)) setEscolha(v)
    else gravar(v, null, v === '' ? '✓ Negociação reaberta'
      : v === 'descartado' ? '✓ Evento descartado' : '✓ Negociação finalizada')
  }

  function salvar(e: FormEvent) {
    e.preventDefault()
    const problema = erroNoValor(valor)
    setErro(problema)
    if (!problema && mudou) gravar(naTela, lerValor(valor), escolha ? '✓ Negociação finalizada' : '✓ Valor salvo')
  }

  return (
    <form className="neg-select" onSubmit={salvar} noValidate>
      <SelectNegociacaoEvento rotulo="Negociação do evento adverso" valor={naTela}
                              desabilitado={marcar.isPending} onMudar={mudar} />
      {temValor(naTela) && (
        <div className="neg-valor">
          <CampoValorNegociado valor={valor} desabilitado={marcar.isPending} erro={erro}
                               onMudar={(v) => { setTexto(v); setErro(null) }} />
          {mudou && (
            <div className="neg-valor-pe">
              <button type="submit" className="btn btn-primary btn-sm" disabled={marcar.isPending}>
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          )}
        </div>
      )}
    </form>
  )
}

export function CardNegociacao({ d, podeEditar, onAviso }: {
  d: InternacaoDados
  podeEditar: boolean
  onAviso: (msg: string) => void
}) {
  const marcar = useMarcarNegociacao(d.id)
  const itens = d.negociacoes ?? []
  if (!itens.length) return null

  return (
    <div className="card" style={{ flexShrink: 0 }}>
      <style>{estilos}</style>
      <div className="card-header"><div className="card-title">Negociação</div></div>
      <div className="card-body neg-lista">
        {itens.map((n) => (
          <div key={`${d.id}-${n.ocorrencia}`} className="neg-item">
            <div>
              <div className="neg-nome">{ROTULO[n.ocorrencia]}</div>
              {n.finalizada && n.em && (
                <div className="neg-quem">Finalizada em {dataBR(n.em)}{n.por ? ` por ${n.por}` : ''}</div>
              )}
              {temValor(negociacaoDoEvento(n.finalizada, n.resultado)) && (!podeEditar || n.valor == null) && (
                <div className="neg-quem">{rotuloValor(n.valor)}</div>
              )}
            </div>
            {podeEditar && n.ocorrencia === 'evento_adverso' ? (
              <EscolhaDoEvento n={n} marcar={marcar} onAviso={onAviso} />
            ) : podeEditar ? (
              <label className={`neg-check${marcar.isPending ? ' ocupado' : ''}`}>
                <input
                  type="checkbox"
                  checked={marcar.isPending && marcar.variables.ocorrencia === n.ocorrencia
                    ? marcar.variables.finalizada : n.finalizada}
                  disabled={marcar.isPending}
                  onChange={(e) => {
                    const finalizada = e.target.checked
                    marcar.mutate({ ocorrencia: n.ocorrencia, finalizada }, {
                      onSuccess: () => onAviso(finalizada ? '✓ Negociação finalizada' : '✓ Negociação reaberta'),
                      onError: (err) => onAviso((err as Error).message),
                    })
                  }}
                />
                Negociação finalizada
              </label>
            ) : (
              <span className={`badge ${n.finalizada ? 'success' : 'muted'}`}>{rotuloNegociacaoEvento(negociacaoDoEvento(n.finalizada, n.resultado))}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
