// Bloco dos chamados na tela Progresso (17/12/2026, pedido do usuário): quantos
// foram liberados dentro do prazo, em quanto tempo, e o que foi publicado no mês.
// Os números saem do quadro de Chamados; o SLA da Diretoria, que é o dos pacientes,
// é outro. Mês sem chamado liberado mostra "—" no SLA e no tempo.
import { useState } from 'react'
import { useMetricasChamados } from '../../hooks/useProgresso'
import { Dropdown } from '../Dropdown'

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto',
  'Setembro', 'Outubro', 'Novembro', 'Dezembro']

/** "2026-12" vira "Dezembro de 2026". */
function nomeDoMes(mes: string): string {
  const [ano, m] = mes.split('-')
  return `${MESES[Number(m) - 1]} de ${ano}`
}

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** "< 1 h", "18 h", "2 d 5 h". */
function duracao(horas: number): string {
  const h = Math.round(horas)
  if (h < 1) return '< 1 h'
  const dias = Math.floor(h / 24)
  return [dias > 0 && `${dias} d`, h % 24 > 0 && `${h % 24} h`].filter(Boolean).join(' ')
}

export default function MetricasChamados() {
  const { data, isLoading, isError } = useMetricasChamados()
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const mes = data?.meses.find((m) => m.mes === escolhido) ?? data?.meses[0]

  return (
    <section className="prg-destaque prg-chamados" aria-labelledby="prg-chamados-titulo">
      <div className="prg-chamados-topo">
        <h2 id="prg-chamados-titulo" className="prg-destaque-label">Chamados liberados</h2>
        {data && mes && (
          <Dropdown rotulo="Mês" valor={mes.mes} onMudar={setEscolhido}
            opcoes={data.meses.map((m) => ({ valor: m.mes, texto: nomeDoMes(m.mes) }))} />
        )}
      </div>
      {!data || !mes ? (
        <p className="prg-detalhes-vazio">
          {isLoading && 'Carregando…'}
          {isError && 'Não foi possível carregar os chamados.'}
        </p>
      ) : (
        <dl className="prg-metricas">
          <div>
            <dt>SLA dos chamados</dt>
            <dd>{mes.sla == null ? '—' : `${mes.sla}%`}</dd>
            <dd className="detalhe">
              {mes.sla == null ? 'Nenhum chamado liberado' : `${mes.no_prazo} de ${mes.chamados} em até ${data.prazo_dias} dias`}
            </dd>
          </div>
          <div>
            <dt>Tempo até liberar</dt>
            <dd>{mes.tempo_medio_horas == null ? '—' : duracao(mes.tempo_medio_horas)}</dd>
            <dd className="detalhe">Média por chamado</dd>
          </div>
          <div>
            <dt>Liberados</dt>
            <dd>{mes.chamados + mes.tarefas}</dd>
            <dd className="detalhe">
              {contar(mes.chamados, 'chamado', 'chamados')} e {contar(mes.tarefas, 'tarefa', 'tarefas')}
            </dd>
          </div>
          <div>
            <dt>Notas publicadas</dt>
            <dd>{mes.notas}</dd>
          </div>
          <div>
            <dt>Em aberto agora</dt>
            <dd>{data.em_aberto.total}</dd>
            <dd className="detalhe">{data.em_aberto.atrasados} com mais de {data.prazo_dias} dias</dd>
          </div>
        </dl>
      )}
    </section>
  )
}
