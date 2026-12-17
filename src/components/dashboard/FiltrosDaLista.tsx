// Filtros da Visão Geral em campos de largura fixa (17/12/2026: "cada vez que eu
// adicionar um filtro novo, não quero que quebre a tela"). O que está escolhido
// aparece dentro do próprio campo, e nada entra nem sai da linha: o "Limpar" tem o
// lugar guardado e a busca, aberta, usa o espaço do "Ordenar". Filtro novo entra
// como mais uma opção de um campo, e não como mais um botão na barra.
import { Dropdown, DropdownMarcar } from '../Dropdown'
import { BuscaExpansivel } from './BuscaExpansivel'
import { SEM_ESCOLHAS, type EscolhasDaLista, type OrdemLista } from '../../lib/listaPainel'

const OPCOES_PERMANENCIA = [3, 7, 10, 15, 30]

export function FiltrosDaLista({ escolhas, onMudar, altas, onAltas, ordenar, onOrdenar, busca, onBusca }: {
  escolhas: EscolhasDaLista
  onMudar: (e: EscolhasDaLista) => void
  /** A lista é a de quem já recebeu alta. Mora na URL, como os cards do topo. */
  altas: boolean
  onAltas: (v: boolean) => void
  ordenar: OrdemLista
  onOrdenar: (v: OrdemLista) => void
  busca: string
  onBusca: (v: string) => void
}) {
  const e = escolhas
  const mudar = (parte: Partial<EscolhasDaLista>) => onMudar({ ...e, ...parte })
  const ocorrencia = e.pausadas || e.evento
  const prorrogados = e.prorrogados && !altas
  const marcadas = [prorrogados && 'Prorrogados', e.pausadas && 'Prorrogação pausada', e.evento && 'Evento adverso'].filter(Boolean)
  const algum = altas || ordenar !== '' || JSON.stringify(e) !== JSON.stringify(SEM_ESCOLHAS)
  // Sem ocorrência marcada não há negociação a separar.
  const marcar = (parte: Partial<EscolhasDaLista>) => {
    const novo = { ...e, ...parte }
    onMudar({ ...novo, negociacaoFim: novo.negociacaoFim && (novo.pausadas || novo.evento) })
  }

  return (
    <div className="quick-filters fl" role="group" aria-label="Filtros da lista">
      <div className="fl-linha">
        <div className="fl-campos">
          <Dropdown rotulo="Situação" valor={altas ? 'altas' : ''} ligado={altas} onMudar={(v) => onAltas(v === 'altas')}
            opcoes={[{ valor: '', texto: ocorrencia ? 'Internados e altas' : 'Internados' }, { valor: 'altas', texto: 'Altas' }]} />
          <Dropdown rotulo="Leito" valor={e.uti ? 'uti' : ''} ligado={e.uti} onMudar={(v) => mudar({ uti: v === 'uti' })}
            opcoes={[{ valor: '', texto: 'Todos', noCampo: 'Leito: todos' }, { valor: 'uti', texto: 'UTI / CTI' }]} />
          <Dropdown<number | null> rotulo="Permanência" valor={e.diasMin} ligado={e.diasMin != null} onMudar={(v) => mudar({ diasMin: v })}
            opcoes={[{ valor: null, texto: 'Todas', noCampo: 'Permanência: todas' },
              ...OPCOES_PERMANENCIA.map((n) => ({ valor: n, texto: `${n} dias ou mais` }))]} />
          <Dropdown rotulo="Relatório" valor={e.aprovacao ? 'aprovacao' : ''} ligado={e.aprovacao}
            onMudar={(v) => mudar({ aprovacao: v === 'aprovacao' })}
            opcoes={[{ valor: '', texto: 'Todos', noCampo: 'Relatório: todos' }, { valor: 'aprovacao', texto: 'Pendentes de aprovação' }]} />
          <DropdownMarcar rotulo="Ocorrências" ligado={marcadas.length > 0}
            texto={marcadas.length === 0 ? 'Ocorrências: todas' : marcadas.length === 1 ? String(marcadas[0]) : `${marcadas.length} ocorrências`}
            dica={marcadas.length > 1 ? marcadas.join(', ') : undefined}
            itens={[
              { texto: 'Prorrogados', marcado: prorrogados, desabilitado: altas, dica: altas ? 'Só para internados' : undefined,
                onMudar: (v) => marcar({ prorrogados: v }) },
              { texto: 'Prorrogação pausada', marcado: e.pausadas, onMudar: (v) => marcar({ pausadas: v }) },
              { texto: 'Evento adverso', marcado: e.evento, onMudar: (v) => marcar({ evento: v }) },
              { texto: 'Negociação finalizada', marcado: e.negociacaoFim, desabilitado: !ocorrencia, separado: true,
                dica: ocorrencia ? 'Desmarcada, a lista mostra as negociações em aberto' : 'Vale com Prorrogação pausada ou Evento adverso',
                onMudar: (v) => marcar({ negociacaoFim: v }) },
            ]} />
        </div>

        <div className="fl-ferramentas">
          <button type="button" className="btn btn-ghost btn-sm fl-limpar" style={{ visibility: algum ? 'visible' : 'hidden' }}
                  onClick={() => { onMudar(SEM_ESCOLHAS); onOrdenar(''); if (altas) onAltas(false) }}>
            Limpar
          </button>
          <Dropdown<OrdemLista> rotulo="Ordenar a lista" classe="fl-ordem" valor={ordenar} onMudar={onOrdenar}
            opcoes={[
              altas ? { valor: '', texto: 'Alta mais recente', noCampo: 'Ordenar: alta mais recente' }
                : { valor: '', texto: 'Padrão', noCampo: 'Ordenar: padrão' },
              { valor: 'sem_rel', texto: 'Mais dias sem relatório' },
              { valor: 'dias', texto: altas ? 'Mais dias internado (até a alta)' : 'Mais dias internado' },
            ]} />
          <BuscaExpansivel valor={busca} onChange={onBusca}
            placeholder={altas ? 'Buscar entre as altas…' : 'Buscar segurado, atendimento (e altas)…'} />
        </div>
      </div>
    </div>
  )
}
