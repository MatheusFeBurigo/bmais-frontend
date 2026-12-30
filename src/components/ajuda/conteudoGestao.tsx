// Conteúdo dos módulos da área de Gestão: Dashboard da Diretoria, Painel do
// Gestor e Volumetria.
//
// São os módulos de acesso mais restrito da Ajuda. O catálogo os prende às telas
// 'diretoria', 'gestor' e 'volumetria', então um perfil da operação não os
// encontra no índice:
// números consolidados de desempenho e de rede são informação de gestão, e a
// documentação respeita a mesma divisão de responsabilidades da aplicação.
// O analista interno lê a Distribuição de tarefas, mas não os outros dois
// (acessoAjuda.ts).
import { lazy, Suspense, type ReactNode } from 'react'
import { Callout, Chip, Key, Metric, Metrics, SoGestao, Tabela } from './blocos'
import { ComoFazer, Tela } from './replica'
import {
  ReplicaAcontecendoAgora, ReplicaCompartilharHospitais, ReplicaDemandaXDistribuicao, ReplicaDividirCarga,
  ReplicaEquipe, ReplicaPainelPessoa, ReplicaParametros, ReplicaPorRegiao, ReplicaSemCobertura,
} from './exemplosDistribuicao'

// As réplicas do Gestor usam os gráficos reais, que puxam o Chart.js. Este
// arquivo também serve a Distribuição de tarefas, e o coordenador que só abre
// aquele módulo não deve baixar os gráficos: por isso entram sob demanda.
const gestor = () => import('./exemplosGestor')
const ReplicaMovimento = lazy(async () => ({ default: (await gestor()).ReplicaMovimento }))
const ReplicaFluxo = lazy(async () => ({ default: (await gestor()).ReplicaFluxo }))
const ReplicaFiltros = lazy(async () => ({ default: (await gestor()).ReplicaFiltros }))
const ReplicaPacientes = lazy(async () => ({ default: (await gestor()).ReplicaPacientes }))
// O bloco de produtividade da Distribuição de tarefas também é Chart.js.
const ReplicaProdutividade = lazy(async () => ({
  default: (await import('./exemplosProdutividade')).ReplicaProdutividade,
}))

/** Espaço reservado enquanto os gráficos carregam, para a página não pular. */
function Carregando({ altura, children }: { altura: number; children: ReactNode }) {
  return <Suspense fallback={<div style={{ height: altura }} />}>{children}</Suspense>
}

export function ModuloDiretoria() {
  return (
    <>
      <h3>Objetivo</h3>
      <p>
        Apresentar o desempenho do serviço de auditoria em números agregados de todas as operadoras:
        nível de serviço, volume de alertas, produtividade em relatórios e concentração da rede.
        Não é uma tela de trabalho, e sim de acompanhamento.
      </p>

      <h3>Quem acessa</h3>
      <p>
        Exclusiva da <strong>diretoria</strong>. É a visão consolidada do serviço, e por isso fica
        fora do alcance dos perfis de operação, que trabalham paciente a paciente.
      </p>

      <h3>Os quatro indicadores principais</h3>
      <Metrics>
        <Metric tom="brand" label="Nível de serviço" valor="SLA global"
          nota="Verde a partir de 50 por cento, vermelho abaixo" />
        <Metric tom="critical" label="Alertas críticos" valor="Sem relatório mais vencidos"
          nota="Somados em todas as operadoras" />
        <Metric tom="neutral" label="Pacientes ativos" valor="Total de internados"
          nota="Com longa permanência e altas" />
        <Metric tom="positive" label="Relatórios registrados" valor="Produção recente"
          nota="Últimos 7 dias, com 30 dias e total" />
      </Metrics>

      <h3>Composição</h3>
      <ol>
        <li><strong>Status de relatórios</strong>, em gráfico de rosca com a distribuição global, ao
          lado dos <strong>relatórios registrados por semana</strong>, que mostram a produção no
          tempo.</li>
        <li><strong>Resumo por operadora</strong>, a tabela central da tela.</li>
        <li><strong>Rede por operadora</strong>, com quantos hospitais estão vinculados a cada uma e
          quantos deles têm pacientes agora.</li>
        <li><strong>Alertas por operadora</strong>, <strong>top hospitais</strong> por internados
          ativos e <strong>inteligência de dados</strong>.</li>
      </ol>

      <h3>Resumo por operadora</h3>
      <Tabela cabecalho={['Coluna', 'Significado']} larguras={['175px']}>
        <tr><Key>Internados</Key><td>Total de pacientes ativos.</td></tr>
        <tr><Key>Em monitoramento</Key><td>Quantos já passaram do gatilho.</td></tr>
        <tr><td><Chip tom="critical">Sem relatório</Chip></td><td>Nunca receberam relatório.</td></tr>
        <tr><td><Chip tom="warn">Vencido</Chip></td><td>Passaram da janela entre relatórios.</td></tr>
        <tr><td><Chip tom="attention">Próximo</Chip></td><td>Vencem nos próximos dias.</td></tr>
        <tr><td><Chip tom="positive">Em dia</Chip></td><td>Em conformidade.</td></tr>
        <tr><Key>SLA</Key><td>Nível de serviço: percentual de conformidade, com barra de progresso.</td></tr>
        <tr><Key>L.10</Key><td>Longa permanência: internados que passaram do primeiro limite da operadora, 10 dias por padrão.</td></tr>
        <tr><Key>L.30</Key><td>Longa permanência avançada: internados que passaram do segundo limite, 30 dias por padrão.</td></tr>
        <tr><Key>Altas</Key><td>Total de altas registradas na operadora, e não só as recentes.</td></tr>
      </Tabela>
      <p>A tabela fecha com uma linha de total geral, consolidando todas as operadoras.</p>

      <h3>Inteligência de dados</h3>
      <p>Quatro leituras dos indicadores do momento, escritas como recomendação e não como número solto.</p>
      <Tabela cabecalho={['Leitura', 'O que diz']} larguras={['185px']}>
        <tr><Key>Próximos a vencer</Key><td>Quantos pacientes vencem em 1 a 3 dias, com a orientação de priorizar a visita.</td></tr>
        <tr><Key>Cobertura de relatórios</Key><td>Percentual de relatórios em dia sobre os pacientes em monitoramento. Sem ninguém em monitoramento, a cobertura é total.</td></tr>
        <tr><Key>Tendência semanal</Key><td>Compara os relatórios desta semana com os da anterior, indicando alta, queda ou estabilidade.</td></tr>
        <tr><Key>Longa permanência</Key><td>Quantos internados passaram dos limites, candidatos a revisão de alta.</td></tr>
      </Tabela>

      <h3>Ações</h3>
      <ul>
        <li><strong>Exportar</strong>: a planilha de controle é gerada por operadora, escolhida num
          seletor ao lado do botão. Sem escolha, a tela pede a seleção em vez de baixar algo
          arbitrário.</li>
        <li><strong>Atualizar</strong>: recarrega todos os indicadores.</li>
      </ul>
      <p>
        A tela não tem filtros, pois é sempre o consolidado global. Os quatro indicadores do topo
        aparecem imediatamente e os gráficos entram logo em seguida.
      </p>
    </>
  )
}

export function ModuloGestor() {
  return (
    <>
      <h3>Objetivo</h3>
      <p>
        Acompanhar o movimento da operação: quantos pacientes entraram, quantos tiveram alta, como a
        permanência se distribui e onde os internados estão concentrados por hospital, estado e
        operadora. É a tela de análise de fluxo, complementar ao controle de relatórios do Painel
        Operacional.
      </p>

      <h3>Quem acessa</h3>
      <p>
        <strong>Gestão e diretoria</strong>, com todos os hospitais, e o{' '}
        <strong>coordenador técnico</strong>, que vê só os hospitais dele. É a tela em que se
        acompanha o movimento sem trabalhar a lista de pacientes um a um. Os outros perfis de
        operação não entram.
      </p>
      <p>
        As abas do topo separam a <strong>Visão geral</strong>, descrita a seguir, da aba{' '}
        <strong>Prorrogação, negociação e desospitalização</strong>, explicada no fim deste módulo. Os
        filtros de operadora, hospital e período valem nas duas.
      </p>

      <h3>Passo a passo</h3>
      <ComoFazer
        titulo="Ler o movimento do dia"
        passos={[
          { n: 1, titulo: 'Internados até o momento', corpo: <>Quantos pacientes estão internados agora, na operadora escolhida no topo. Clicar no cartão volta a lista de baixo para todos eles.</> },
          { n: 2, titulo: 'As faixas de permanência', corpo: <>Os três cartões do meio repartem os internados por tempo de internação: até 9 dias, de 10 a 29 e <strong>30 ou mais</strong>, que é a faixa crítica. Clicar num deles lista só aqueles pacientes.</> },
          { n: 3, titulo: 'Altas e entradas do dia', corpo: <>O número grande são as altas; abaixo, as novas entradas. Quando entram mais pacientes do que saem, a ocupação sobe.</> },
          { n: 4, titulo: 'As médias da janela', corpo: <>Resumem os dias da janela do gráfico de fluxo: internados por dia, entradas e altas no período. Somem quando um dia ou período específico é escolhido, porque aí as médias não se aplicam.</> },
        ]}
      >
        <Tela nome="Painel do Gestor" largura={960}
          descricao="Topo da tela no modo geral: todas as operadoras, os números de hoje e as médias dos últimos 30 dias.">
          <Carregando altura={300}><ReplicaMovimento marcas={{ internados: 1, faixas: 2, altas: 3, medias: 4 }} /></Carregando>
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Analisar um dia ou um período no gráfico de fluxo"
        passos={[
          { n: 1, titulo: 'Escolha a janela', corpo: <>30 dias, 90 dias, 6 meses ou 1 ano. Em 30 dias cada coluna é um dia; nas outras janelas, um mês.</> },
          { n: 2, titulo: 'Ocupação', corpo: <>Quantos pacientes estavam internados em cada dia. Mostra o nível, não o movimento.</> },
          { n: 3, titulo: 'Fluxo diário: clique numa coluna', corpo: <>Entradas e altas lado a lado, com a linha do saldo, que fica vermelha quando saem mais do que entram. <strong>Clicar numa coluna</strong> leva o painel inteiro para aquele dia, ou para aquele mês.</> },
          { n: 4, titulo: 'Ou escolha a data no calendário', corpo: <>Para ir direto a um dia, sem procurar a coluna.</> },
          { n: 5, titulo: 'Recolher', corpo: <>Fecha o gráfico e devolve o espaço aos números. Ao escolher um período ele se recolhe sozinho.</> },
          { n: 6, titulo: 'O período em análise', corpo: <>Com um período escolhido, indicadores, gráficos e lista passam a falar dele, e esta etiqueta diz qual é. O <strong>×</strong> dela desfaz a escolha.</> },
          { n: 7, titulo: 'Ver todo o período', corpo: <>Volta ao modo geral, com os números de hoje e as médias da janela.</> },
        ]}
      >
        <Tela nome="Painel do Gestor" largura={960}
          destaques={{
            '.janela-pills': 1,
            '.chart-card > div:nth-of-type(3)': 2,
            '.chart-card > div:nth-of-type(6)': 3,
            '.chart-date': 4,
            '.chart-toggle': 5,
          }}
          descricao="Gráfico de fluxo aberto, com os últimos 30 dias.">
          <Carregando altura={520}><ReplicaFluxo aberto /></Carregando>
        </Tela>
        <Tela nome="Painel do Gestor" largura={960}
          destaques={{ '.dia-abaixo .dia-chip': 6, '.dia-abaixo .btn-primary': 7 }}
          descricao="Depois de clicar numa coluna: o gráfico recolhe e o painel passa a mostrar o dia escolhido.">
          <Carregando altura={120}><ReplicaFluxo aberto={false} /></Carregando>
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Filtrar por operadora, hospital ou estado"
        passos={[
          { n: 1, titulo: 'Escolha a operadora', corpo: <>É o filtro que refaz a consulta do painel inteiro. Trocar de operadora limpa o hospital escolhido, que pode não pertencer à nova.</> },
          { n: 2, titulo: 'Escolha o hospital', corpo: <>Digite o nome no campo <strong>Hospital</strong>, ao lado das operadoras, e escolha na lista, ou clique na barra dele no gráfico. O painel inteiro passa a mostrar só aquele hospital, e as outras barras ficam claras. Com uma operadora escolhida, a lista traz só os hospitais com paciente dela. O <strong>×</strong> do campo, ou clicar de novo na mesma barra, volta para todos.</> },
          { n: 3, titulo: 'Ou na barra de um estado', corpo: <>Funciona igual. O gráfico só aparece quando os hospitais estão em mais de um estado.</> },
          { n: 4, titulo: 'Confira os filtros ativos', corpo: <>Cada filtro em vigor vira uma etiqueta; clicar nela remove só aquele filtro.</> },
          { n: 5, titulo: 'Limpar tudo', corpo: <>Tira todos os filtros de uma vez e volta ao painel completo.</> },
        ]}
      >
        <Tela nome="Painel do Gestor" largura={960}
          destaques={{
            '.op-pills': 1,
            '.topbar-hosp': 2,
            '.aj-graficos > .chart-card:first-child > div:last-child': 2,
            '.aj-graficos > .chart-card:last-child > div:last-child': 3,
            '.filtros-ativos .filtro-chip': 4,
            '.filtros-limpar': 5,
          }}
          descricao="CarePlus escolhida no topo e o Hospital Santa Clara selecionado no campo Hospital.">
          <Carregando altura={420}><ReplicaFiltros /></Carregando>
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Listar os pacientes de uma faixa de permanência"
        passos={[
          { n: 1, titulo: 'Clique numa faixa do gráfico', corpo: <>A lista de pacientes, abaixo dos gráficos, passa a mostrar só os internados daquela faixa. O mesmo vale para os cartões de faixa do topo.</> },
          { n: 2, titulo: 'Ou use as pastilhas da lista', corpo: <>São a mesma escolha, e ficam sincronizadas com o gráfico e com os cartões. <strong>Altas</strong> lista quem saiu no período, com a contagem por motivo da alta logo acima da lista.</> },
          { n: 3, titulo: 'Clique no paciente', corpo: <>Abre a ficha rápida dele, sem sair do painel. A lista abre com os 50 primeiros, do maior para o menor tempo de internação; <strong>Ver mais</strong>, no fim dela, abre os 50 seguintes.</> },
        ]}
      >
        <Tela nome="Painel do Gestor" largura={960}
          destaques={{
            '.chart-card > div:last-child': 1,
            '.aj-pills-faixa': 2,
            '.tbl-gestor tbody tr:first-child td:first-child': 3,
          }}
          descricao="Faixa de 30 dias ou mais escolhida: a lista mostra só esses pacientes.">
          <Carregando altura={340}><ReplicaPacientes /></Carregando>
        </Tela>
      </ComoFazer>

      <h3>Os cinco indicadores</h3>
      <Metrics>
        <Metric tom="brand" label="Internados" valor="Total ativo"
          nota="No momento, ou ao fim do período escolhido" />
        <Metric tom="brand" label="Até 9 dias" valor="Permanência curta" />
        <Metric tom="warn" label="10 a 29 dias" valor="Permanência prolongada" />
        <Metric tom="critical" label="30 dias ou mais" valor="Permanência crítica" />
        <Metric tom="positive" label="Altas" valor="Altas do dia"
          nota="Acompanhadas das novas entradas" />
      </Metrics>
      <p>Todos filtram a lista de pacientes ao serem clicados.</p>

      <h3>Gráficos</h3>
      <Tabela cabecalho={['Gráfico', 'O que mostra e como se usa']} larguras={['210px']}>
        <tr><Key>Ocupação por dia</Key><td>Linha preenchida mostrando o nível de ocupação ao longo do tempo, ou seja, quantos pacientes estavam internados em cada dia.</td></tr>
        <tr><Key>Fluxo diário</Key><td>Barras de entradas e altas, mais a linha de saldo entre elas, que muda de cor quando fica negativa. As barras ficam lado a lado, e não empilhadas, porque têm efeitos opostos sobre a ocupação. Clicar numa coluna abre aquele dia, ou aquele mês quando as barras agrupam por mês.</td></tr>
        <tr><Key>Permanência por período</Key><td>Distribuição dos internados nas faixas de permanência. Clicar numa faixa lista os pacientes dela abaixo.</td></tr>
        <tr><Key>Internados por hospital</Key><td>Ranking das unidades. Clicar numa barra filtra o painel por aquele hospital; clicar de novo desfaz.</td></tr>
        <tr><Key>Distribuição de Longa Permanência</Key><td>Quantos internados há 30 dias ou mais cada hospital tem, do maior para o menor. Clicar numa barra filtra o painel por aquele hospital; clicar de novo desfaz.</td></tr>
        <tr><Key>Distribuição de Eventos Adversos</Key><td>Quantos pacientes com evento adverso cada hospital tem, internados ou de alta. As cores mostram como a negociação terminou: com desconto / glosa, sem desconto ou evento descartado. Em cinza, a que ainda está em aberto. Com um dia ou período escolhido, conta quem passou por ele. Clicar numa barra filtra o painel por aquele hospital.</td></tr>
        <tr><Key>Internados por estado</Key><td>Quantos internados há em cada estado. Clicar numa barra filtra o painel por aquele estado; clicar de novo desfaz. Só aparece quando há mais de um estado.</td></tr>
        <tr><Key>Hospitais por operadora</Key><td>Unidades distintas com movimento no período. Clicar numa barra filtra o painel por aquela operadora. Só aparece com mais de uma operadora, porque um ranking de um item não compara nada.</td></tr>
      </Tabela>

      <h3>Filtros</h3>
      <ul>
        <li><strong>Operadora</strong>, em botões no topo. É um filtro global que refaz a consulta
          inteira, e trocar de operadora limpa o hospital, que pode não pertencer à nova.</li>
        <li><strong>Hospital</strong>, no campo de busca ao lado das operadoras ou pelo clique na
          barra do gráfico, e <strong>estado</strong>, só pelo gráfico. Clicar de novo na mesma barra
          desfaz.</li>
        <li><strong>Janela</strong> de 30 dias, 90 dias, 6 meses ou 1 ano, que define o alcance e o
          agrupamento do gráfico de fluxo.</li>
        <li><strong>Período</strong>, um dia específico pelo calendário ou pelo gráfico, ou um
          intervalo.</li>
        <li><strong>Faixa de permanência</strong>, em pastilhas ao lado da tabela, sincronizadas com
          os indicadores do topo e com o gráfico de rosca.</li>
        <li><strong>Situação</strong>, em pastilhas com a contagem de cada uma:{' '}
          <strong>Prorrogados</strong> (prorrogação aprovada que ainda não terminou, inclusive as
          pausadas), <strong>Negociação</strong> (folha rosa num relatório aprovado),{' '}
          <strong>Aguardando aceite</strong> (a negociação mais recente ainda espera o hospital) e{' '}
          <strong>Desospitalização</strong> (solicitação registrada no relatório ou alta para
          internação domiciliar). Recortam a lista de pacientes.</li>
        <li>Todos os filtros ativos aparecem como pastilhas removíveis, com a opção de limpar tudo.</li>
      </ul>

      <h3>Médias do período</h3>
      <p>
        No modo geral, três cartões resumem a janela escolhida: média de internados por dia, total
        de entradas e total de altas com a média diária. Eles desaparecem quando um período
        específico é selecionado, porque ao analisar um único dia as médias da janela não se
        aplicam.
      </p>

      <h3>Lista de pacientes</h3>
      <p>
        Abaixo dos gráficos, a lista acompanha exatamente os filtros aplicados, e o título diz o
        recorte em vigor. Clicar num paciente abre a ficha rápida.
      </p>

      <h3>Aba Prorrogação, negociação e desospitalização</h3>
      <p>
        A parte gráfica só dos pacientes que estão prorrogados, em negociação com o hospital ou
        com desospitalização solicitada, com os mesmos filtros de operadora, hospital e período da
        visão geral.
      </p>
      <Tabela cabecalho={['Bloco', 'O que mostra e como se usa']} larguras={['210px']}>
        <tr><Key>Indicadores</Key><td><strong>Em acompanhamento</strong> (todos, sem repetir quem
          está em mais de uma situação), <strong>Prorrogados</strong>, <strong>Negociação</strong>,{' '}
          <strong>Aguardando aceite</strong> e <strong>Desospitalização</strong>. Clicar num deles recorta
          a lista de pacientes do fim da aba; <strong>Em acompanhamento</strong> volta a mostrar
          todos.</td></tr>
        <tr><Key>Por hospital</Key><td>Prorrogação, negociação e desospitalização empilhadas por hospital.
          Clicar numa barra filtra o painel por aquele hospital.</td></tr>
        <tr><Key>Quando as prorrogações terminam</Key><td>As prorrogações em curso por prazo: termina
          hoje, em 1 a 3 dias, 4 a 7, 8 a 15, 16 ou mais, e as pausadas à parte.</td></tr>
        <tr><Key>Negociação (folha rosa)</Key><td>A negociação mais recente de cada paciente, pelo{' '}
          <strong>Aceite do hospital</strong> (as que ainda esperam ficam em destaque) e pela{' '}
          <strong>Troca de acomodação</strong>, com quantos pacientes e diárias em cada uma.</td></tr>
        <tr><Key>Desospitalização</Key><td>Quantos pacientes em cada <strong>Tipo de solicitação</strong>{' '}
          e em cada <strong>Motivo da solicitação</strong>, pelo relatório aprovado mais recente.</td></tr>
        <tr><Key>Pacientes em acompanhamento</Key><td>Os pacientes do recorte, com a situação de
          cada um. <strong>Mostrar todos</strong> tira o recorte do indicador. Clicar num paciente
          abre a ficha rápida.</td></tr>
      </Tabela>
    </>
  )
}

export function ModuloVolumetria() {
  return (
    <>
      <h3>Objetivo</h3>
      <p>
        Mostrar ao coordenador <strong>quem está na equipe e quantas demandas cada pessoa tem
        agora</strong>, para que os hospitais sejam divididos com critério. É o quadro de Tarefas de
        cada funcionário, resumido em um cartão por pessoa, com o aviso de quem passou da capacidade
        e de quais hospitais ficaram sem ninguém responsável.
      </p>

      <h3>Quem acessa</h3>
      <p>
        Os perfis de <strong>coordenação</strong>, operacional e técnica, e o{' '}
        <strong>gestor</strong>. Cada coordenador enxerga apenas o seu grupo; o gestor vê os dois
        e troca entre eles no seletor de grupo, no alto da tela.
      </p>
      <Tabela cabecalho={['O que muda', 'Coordenador técnico', 'Coordenador operacional']} larguras={['190px']}>
        <tr><Key>Grupo na tela</Key>
          <td>Técnicos, com a carga em horas de análise dos pacientes</td>
          <td>Operacionais, com a carga das cobranças de censo</td></tr>
        <tr><Key>O que define</Key>
          <td>Quais hospitais cada técnico cobre</td>
          <td>Quais operadoras cada operacional atende</td></tr>
        <tr><Key>A área dele mesmo</Key>
          <td>Hospitais, como a dos técnicos</td>
          <td>Hospitais, e não operadoras: por isso não divide carga com os operacionais</td></tr>
      </Tabela>
      <p>
        Um coordenador não altera o grupo do outro, nem pela tela nem fora dela. Os dois definem
        a própria área aqui, calibram os parâmetros de carga do grupo e aprovam ou recusam os
        pedidos para desfazer a atualização de um censo.
      </p>

      <h3>Passo a passo</h3>
      <p>
        Os exemplos mostram o grupo de técnicos. No grupo de operacionais a tela é a mesma, com uma
        diferença: a área do operacional são <strong>operadoras</strong>, e não hospitais, e a
        demanda de cada pessoa são os hospitais dessas operadoras com censo atrasado. O que se
        atribui a ele, no painel e na lista de sem cobertura, é a operadora.
      </p>

      <ComoFazer
        titulo="Descobrir quem está sobrecarregado"
        passos={[
          { n: 1, titulo: 'Olhe o indicador Equipe', corpo: <>Ele diz quantas pessoas estão em <strong>sobrecarga</strong> e quantas em <strong>atenção</strong>. Fica vermelho quando há alguém em sobrecarga.</> },
          { n: 2, titulo: 'Leia o cartão de cada pessoa', corpo: <>O número grande são as <strong>demandas</strong> abertas, e o selo ao lado é o nível. A barra compara a pessoa com quem tem mais demandas no grupo, e a quebra usa os mesmos nomes das colunas de Tarefas. As horas e os dias de fila ficam nos gráficos mais abaixo e no painel da pessoa.</> },
          { n: 3, titulo: 'Ordene por Maior carga', corpo: <>Quem está em sobrecarga vem primeiro. O grupo técnico abre em <strong>Equipe</strong>, com uma linha de cartões por time. <strong>Nome</strong> serve para achar alguém específico, e a lupa ao lado busca pelo nome.</> },
          { n: 4, titulo: 'Repare em quem está sem área', corpo: <>O cartão esmaecido, no fim, é de quem não tem hospitais: vê a rede inteira e por isso <strong>não entra na conta</strong> de carga. Clique nele para definir a área.</> },
        ]}
      >
        <Tela nome="Distribuição de tarefas" largura={960}
          destaques={{
            '.vol-grade > .vol-card-wrap:first-child .vol-card': 2,
            '.vol-toolbar select': 3,
            '.vol-card.sem-area': 4,
          }}
          descricao="Grupo de técnicos com uma pessoa em cada situação: sobrecarga, atenção, dentro da capacidade e sem área definida. Marcos Tavares é o coordenador do grupo.">
          <ReplicaEquipe marcas={{ equipe: 1 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Redistribuir os hospitais de quem está sobrecarregado"
        passos={[
          { n: 1, titulo: 'Clique no cartão da pessoa', corpo: <>Abre o painel dela ao lado, sem sair da tela.</> },
          { n: 2, titulo: 'Veja onde a carga se concentra', corpo: <>Os números do topo repetem o cartão, com o percentual do <strong>prazo</strong>: quanto da capacidade dos próximos dias os casos que vencem nesse período consomem. Na lista, o hospital com mais horas aparece em vermelho.</> },
          { n: 3, titulo: 'Remova o hospital que vai sair dela', corpo: <>O <strong>×</strong> desfaz o vínculo e a carga dele sai da conta dela na hora. Se ninguém mais cobrir o hospital, ele passa para <strong>Hospitais sem cobertura</strong>. Cuidado: tirar o último hospital de alguém faz a pessoa voltar a ver a rede inteira.</> },
          { n: 4, titulo: 'Adicione o hospital a quem tem folga', corpo: <>Abra o cartão de quem está <strong>Dentro da capacidade</strong> e escolha o hospital neste campo. Outra forma é atribuí-lo pela lista de hospitais sem cobertura, logo depois de removê-lo.</> },
          { n: 5, titulo: 'Ajuste a capacidade, se for o caso', corpo: <>São as horas de análise por dia da pessoa, a referência dos dias de fila. Quem trabalha meio período, por exemplo, precisa de uma capacidade menor que a do grupo, senão a fila dela parece mais curta do que é.</> },
        ]}
      >
        <Tela nome="Distribuição de tarefas" largura={960}
          destaques={{ '.vol-grade > .vol-card-wrap:first-child .vol-card': 1 }}
          descricao="Juliana Prado está em sobrecarga.">
          <ReplicaEquipe />
        </Tela>
        <Tela nome="Distribuição de tarefas" largura={640}
          descricao="Painel da pessoa: a carga, as pendências abertas, a capacidade e os hospitais sob responsabilidade dela.">
          <ReplicaPainelPessoa marcas={{ indicadores: 2, remover: 3, adicionar: 4, capacidade: 5 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Atribuir um hospital que ficou sem ninguém"
        passos={[
          { n: 1, titulo: 'Clique em Hospitais sem cobertura', corpo: <>O indicador fica vermelho quando algum hospital tem demanda e ninguém responsável. O clique leva direto à lista deles.</> },
          { n: 2, titulo: 'Escolha a pessoa em Atribuir a…', corpo: <>A lista traz só os nomes do grupo. Para saber quem está mais folgado, olhe os cartões da equipe antes. O hospital sai desta lista e entra na carga da pessoa na hora.</> },
        ]}
      >
        <Tela nome="Distribuição de tarefas" largura={960}
          destaques={{ '.vol-sc:first-child select': 2 }}
          descricao="Dois hospitais com demanda e nenhum técnico vinculado.">
          <ReplicaSemCobertura marcas={{ semCobertura: 1 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Dividir a carga de alguém por alguns dias"
        passos={[
          { n: 1, titulo: 'Clique no ⋮ do cartão e em Dividir a carga', corpo: <>Serve para cobrir férias, folga ou um pico de trabalho. A opção só libera para quem tem ao menos dois hospitais e quando há colega com área definida para receber.</> },
          { n: 2, titulo: 'Marque com quem dividir', corpo: <>A lista traz os colegas do grupo com área definida, com os dias de fila de cada um. Marcar um colega divide em duas partes; marcar dois, em três.</> },
          { n: 3, titulo: 'Escolha o período', corpo: <><strong>Só hoje</strong>, <strong>Hoje e amanhã</strong>, <strong>7 dias</strong> ou <strong>Outro</strong>, para escolher as datas. O período não pode começar no passado nem passar de 31 dias.</> },
          { n: 4, titulo: 'Confira como fica', corpo: <>Mostra, para cada participante, com quantos dos hospitais divididos ele fica (quem recebe, os que vai receber) e a fila antes e depois da divisão. A partilha é automática: quem cede fica com o hospital mais pesado, e cada um dos seguintes vai para quem está recebendo menos horas.</> },
          { n: 5, titulo: 'Clique em Dividir', corpo: <>O botão diz em quantas partes a carga será dividida. A janela fecha e os cartões já mostram as demandas de cada um com a divisão. O quadro de Tarefas de cada pessoa também passa a mostrar os hospitais do período.</> },
          { n: 6, titulo: 'Acompanhe pelos cartões', corpo: <>Quem cedeu mostra <strong>Carga dividida até</strong> a data final; quem recebeu, <strong>Ajudando com</strong> o número de hospitais. No fim do período tudo volta sozinho.</> },
        ]}
      >
        <Tela nome="Distribuição de tarefas" largura={960}
          destaques={{ '.vol-grade > .vol-card-wrap:first-child .vol-menu-btn': 1 }}
          descricao="Juliana Prado está em sobrecarga. O ⋮ no canto do cartão abre as ações sobre ela.">
          <ReplicaEquipe />
        </Tela>
        <Tela nome="Distribuição de tarefas" largura={560}
          descricao="Juliana divide a carga com Beatriz por dois dias. Dois hospitais passam para Beatriz.">
          <ReplicaDividirCarga marcas={{ colegas: 2, periodo: 3, previa: 4, dividir: 5 }} />
        </Tela>
        <Tela nome="Distribuição de tarefas" largura={960}
          destaques={{
            '.vol-grade > .vol-card-wrap:first-child .vol-card-div': 6,
            '.vol-grade > .vol-card-wrap:nth-child(3) .vol-card-div': 6,
          }}
          descricao="A equipe durante a divisão: os dois cartões avisam o que está acontecendo.">
          <ReplicaEquipe dividida />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Cobrir uma colega: dar hospitais a alguém por um período"
        passos={[
          { n: 1, titulo: 'Clique no ⋮ do cartão de quem vai cobrir', corpo: <>O cartão é o de quem <strong>recebe</strong>, não o de quem vai se ausentar. No menu, clique em <strong>Dar hospitais por um período</strong>. A opção só libera para quem já tem hospitais definidos.</> },
          { n: 2, titulo: 'Escolha os hospitais', corpo: <>Digite o nome, escolha o hospital e clique em <strong>Incluir</strong>. Repita para cada um. A lista não traz os hospitais que a pessoa já cobre, e o <strong>×</strong> tira um hospital escolhido por engano.</> },
          { n: 3, titulo: 'Escolha o período', corpo: <><strong>Só hoje</strong>, <strong>Hoje e amanhã</strong>, <strong>7 dias</strong> ou <strong>Outro</strong>, para escolher as datas. O período não pode começar no passado nem passar de 31 dias. Para uma ausência de poucas horas, use <strong>Só hoje</strong>.</> },
          { n: 4, titulo: 'Clique em Dar hospitais', corpo: <>O botão diz quantos hospitais serão dados. Ao gravar, a janela fecha. Nada sai de quem já tinha o hospital.</> },
          { n: 5, titulo: 'Confira no cartão', corpo: <>O cartão de quem recebeu mostra <strong>Ajudando com</strong> o número de hospitais. A partir daí ela vê esses hospitais na Visão Geral e nas Tarefas e pode trabalhar neles normalmente. As tarefas e a carga deles contam para ela durante o período.</> },
          { n: 6, titulo: 'Encerre quando a colega voltar', corpo: <>Abra a mesma opção no ⋮ do cartão: o período aparece no topo, com <strong>Encerrar agora</strong>. Se ninguém encerrar, os hospitais saem sozinhos no fim do período.</> },
        ]}
      >
        <Tela nome="Distribuição de tarefas" largura={960}
          destaques={{ '.vol-grade > .vol-card-wrap:nth-child(3) .vol-menu-btn': 1 }}
          descricao="Juliana Prado vai a uma reunião e Beatriz Lemos vai cobrir. O ⋮ abre as ações no cartão de Beatriz.">
          <ReplicaEquipe />
        </Tela>
        <Tela nome="Distribuição de tarefas" largura={560}
          descricao="Dois hospitais de Juliana escolhidos para Beatriz, só neste dia.">
          <ReplicaCompartilharHospitais marcas={{ hospitais: 2, periodo: 3, dar: 4 }} />
        </Tela>
        <Tela nome="Distribuição de tarefas" largura={960}
          destaques={{ '.vol-grade > .vol-card-wrap:nth-child(3) .vol-card-div': 5 }}
          descricao="Durante a cobertura: o cartão de Beatriz avisa, e o de Juliana continua como estava.">
          <ReplicaEquipe coberta />
        </Tela>
        <Tela nome="Distribuição de tarefas" largura={560}
          destaques={{ '.dv-and .btn': 6 }}
          descricao="A mesma opção reaberta durante o período: é daqui que se encerra antes do fim.">
          <ReplicaCompartilharHospitais encerrar />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Acompanhar o que a equipe está fazendo na rede"
        passos={[
          { n: 1, titulo: 'Abra Acontecendo agora', corpo: <>No topo da tela, troque de <strong>Distribuição</strong> para <strong>Acontecendo agora</strong>. Só a coordenação, a gestão e a administração têm esta visão.</> },
          { n: 2, titulo: 'Escolha de quem ver as ações', corpo: <><strong>Técnicos</strong> ou <strong>Operacionais</strong> mostram o que as pessoas daquele grupo fizeram, e <strong>Todos</strong>, o que toda a equipe fez. O coordenador abre no próprio grupo; o gestor, em Todos.</> },
          { n: 3, titulo: 'Filtre por pessoa ou busque', corpo: <>A busca procura o paciente e o hospital na frase de cada linha. A cobrança de censo é a exceção: ela não é encontrada pelo nome do hospital.</> },
          { n: 4, titulo: 'Leia as linhas', corpo: <>Cada linha diz quem fez, o que fez e há quanto tempo. A lista se atualiza sozinha a cada 30 segundos, e <strong>Abrir paciente</strong> leva à ficha.</> },
        ]}
      >
        <Tela nome="Distribuição de tarefas" largura={960}
          descricao="O que a equipe fez na última hora, em todos os hospitais.">
          <ReplicaAcontecendoAgora marcas={{ visao: 1, grupo: 2, filtros: 3, linhas: 4 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Comparar demandas com a distribuição dos hospitais"
        passos={[
          { n: 1, titulo: 'Compare a barra com o traço', corpo: <>A barra é a parte das demandas abertas do grupo que está com a pessoa; o traço é a parte dos hospitais que ela recebeu. <strong>Barra além do traço</strong> quer dizer hospitais mais pesados que a média; barra aquém, hospitais leves. Clicar na linha abre o painel da pessoa.</> },
          { n: 2, titulo: 'Olhe a linha Sem responsável', corpo: <>São as demandas de hospitais que ninguém do grupo cobre. Elas existem, mas não estão na carga de ninguém. Atribua esses hospitais pela lista de hospitais sem cobertura.</> },
        ]}
      >
        <Tela nome="Distribuição de tarefas" largura={900}
          destaques={{
            '.vol-dxd > button.vol-dxd-row:nth-child(2) .vol-dxd-trilha': 1,
            '.vol-dxd-row.sem .vol-dxd-nome': 2,
          }}
          descricao="Juliana tem 44% dos hospitais e 49% das demandas. Beatriz tem 22% dos hospitais e só 12% das demandas.">
          <ReplicaDemandaXDistribuicao />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Acompanhar a produtividade da equipe"
        passos={[
          { n: 1, titulo: 'Compare abertas e concluídas por pessoa', corpo: <>Azul é o que está aberto agora; verde, o que a pessoa concluiu nos últimos 30 dias. Quem concluiu mais aparece primeiro. Clicar numa pessoa abre o painel dela.</> },
          { n: 2, titulo: 'Veja o ritmo dia a dia', corpo: <>As entregas do grupo por dia. Passe o mouse sobre a linha para ver o número de cada dia.</> },
          { n: 3, titulo: 'Repare no que foi feito por fora', corpo: <>Entregas feitas por quem não é da equipe, como o gestor, não entram na conta de ninguém e aparecem nesta nota. O coordenador é da equipe: as entregas dele contam para ele.</> },
        ]}
      >
        <Tela nome="Distribuição de tarefas" largura={960}
          descricao="Relatórios registrados pelos técnicos nos últimos 30 dias.">
          <Carregando altura={420}>
            <ReplicaProdutividade marcas={{ porPessoa: 1, porDia: 2, fora: 3 }} />
          </Carregando>
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Ver quem responde por cada região"
        passos={[
          { n: 1, titulo: 'Leia o peso de cada região', corpo: <>Pacientes, hospitais, demandas e horas somados da região. Um hospital dividido entre duas pessoas conta uma vez só aqui.</> },
          { n: 2, titulo: 'Clique num nome para abrir a área da pessoa', corpo: <>São os responsáveis pela região, deduzidos dos hospitais de cada um. Quem cobre duas regiões aparece nas duas.</> },
          { n: 3, titulo: 'Corrija o que está em Sem região', corpo: <>São hospitais sem região no cadastro. A região se define na ficha do hospital, em Configurações; não se atribui região a pessoas.</> },
        ]}
      >
        <Tela nome="Distribuição de tarefas" largura={900}
          destaques={{
            '.vol-reg-linha:first-child .vol-reg-nums': 1,
            '.vol-reg-linha:first-child .vol-reg-resp': 2,
            '.vol-reg-linha:last-child .vol-reg-nome': 3,
          }}
          descricao="Bloco Por região: quem responde por cada uma e o que há sob a responsabilidade dela.">
          <ReplicaPorRegiao />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Calibrar os parâmetros de carga"
        passos={[
          { n: 1, titulo: 'Clique em Ajustar', corpo: <>O bloco fica recolhido no fim da tela. Aberto, o botão vira <strong>Recolher</strong>.</> },
          { n: 2, titulo: 'Minutos por tipo de leito', corpo: <>Quanto tempo, em média, um caso leva conforme o leito. UTI costuma levar mais.</> },
          { n: 3, titulo: 'Multiplicadores', corpo: <>Aumentam o tempo de quem está internado há muito tempo e diminuem o de quem já tem relatório anterior (reanálise).</> },
          { n: 4, titulo: 'Capacidade e limiares', corpo: <>A capacidade padrão vale para quem não tem uma própria. Os limiares separam Dentro da capacidade, Atenção e Sobrecarga, em dias de fila e em percentual do prazo. São absolutos: se a equipe inteira estiver sobrecarregada, todos aparecem assim.</> },
          { n: 5, titulo: 'Clique em Salvar parâmetros', corpo: <>Os cartões são recalculados com os valores novos. O bloco passa a dizer quem calibrou e quando, e a mudança fica em Movimentações.</> },
          { n: 6, titulo: 'Restaurar padrão, se precisar recomeçar', corpo: <>Volta tudo aos valores de fábrica, <strong>inclusive as capacidades próprias</strong> das pessoas. Pede confirmação antes.</> },
        ]}
      >
        <Tela nome="Distribuição de tarefas" largura={900}
          descricao="Bloco de parâmetros aberto, com a calibração do grupo de técnicos.">
          <ReplicaParametros marcas={{ ajustar: 1, minutos: 2, fatores: 3, limiares: 4, salvar: 5, restaurar: 6 }} />
        </Tela>
      </ComoFazer>

      <h3>Como a carga é montada</h3>
      <p>
        O técnico recebe hospitais, e <strong>tudo o que chega nesses hospitais vira demanda
        dele</strong>. O operacional recebe <strong>operadoras</strong>: ele cobra o censo de todo
        hospital em que alguma operadora dele está, e esses hospitais são a área dele. O que conta
        como demanda muda conforme o grupo, e são exatamente as colunas que a pessoa vê no próprio
        quadro de Tarefas.
      </p>
      <Tabela cabecalho={['Grupo', 'O que conta como demanda']} larguras={['175px']}>
        <tr><Key>Técnicos</Key>
          <td>Pacientes sem relatório, aguardando visita, com visita atrasada, com relatório vencido
            e próximos de vencer.</td></tr>
        <tr><Key>Operacionais</Key>
          <td>Hospitais das operadoras dele com censo atrasado. Todo hospital do cadastro deve
            censo, com ou sem paciente internado.</td></tr>
      </Tabela>
      <p>
        As demandas são convertidas em <strong>horas estimadas</strong> e comparadas com a
        capacidade diária da pessoa, o que produz os <strong>dias de fila</strong>: quanto tempo o
        trabalho acumulado levaria para ser vencido no ritmo dela. É essa comparação, e não a
        contagem bruta, que classifica cada um em três níveis. No grupo técnico entra ainda o{' '}
        <strong>percentual de prazo</strong>, que pega quem tem fila curta, mas com tudo vencendo ao
        mesmo tempo.
      </p>
      <p>
        No grupo técnico, a estimativa parte dos minutos do tipo de leito e é ajustada por
        multiplicadores de longa permanência e de reanálise, quando o paciente já tem relatório
        anterior. No operacional, cada hospital a cobrar conta como um caso, porque a unidade de
        trabalho é a ligação para o hospital, e não o número de dias devidos.
      </p>
      <Metrics>
        <Metric tom="brand" label="Dentro da capacidade" valor="Fila normal"
          nota="O acumulado cabe no ritmo da pessoa" />
        <Metric tom="attention" label="Atenção" valor="Fila crescendo"
          nota="Passou do primeiro limiar de dias de fila" />
        <Metric tom="critical" label="Sobrecarga" valor="Fila fora do prazo"
          nota="O acumulado não é vencido dentro do prazo esperado" />
      </Metrics>

      <h3>Os quatro indicadores do topo</h3>
      <Tabela cabecalho={['Indicador', 'O que apresenta']} larguras={['235px']}>
        <tr><Key>Equipe</Key>
          <td>Quantas pessoas há no grupo, com quantas estão em sobrecarga, quantas em atenção e
            quantas têm área definida.</td></tr>
        <tr><Key>Pacientes sob responsabilidade</Key>
          <td>No grupo de técnicos: internados nos hospitais da equipe, com quantos já estão em
            monitoramento.</td></tr>
        <tr><Key>Operadoras sob responsabilidade</Key>
          <td>No grupo de operacionais: operadoras com pelo menos um operacional, e quantos
            hospitais há nelas.</td></tr>
        <tr><Key>Demandas abertas</Key>
          <td>Total de pendências do grupo, com a indicação do que está sendo contado.</td></tr>
        <tr><Key>Hospitais ou operadoras sem cobertura</Key>
          <td>Com demanda e ninguém responsável: hospitais no grupo de técnicos, operadoras no de
            operacionais. Clicar leva direto à lista, para a atribuição ser feita na hora.</td></tr>
      </Tabela>

      <h3>Os blocos da tela</h3>
      <ol>
        <li><strong>Pedidos para desfazer atualização</strong>, no topo, que só aparece quando há
          algum pedido esperando decisão, descrito adiante.</li>
        <li><strong>Resumo</strong>, com os indicadores acima.</li>
        <li><strong>Equipe</strong>: um cartão por pessoa, com o nível de carga, o número de
          demandas e a quebra delas pelos mesmos nomes das colunas de Tarefas. A lista pode ser
          ordenada por <strong>Equipe</strong> (só no grupo técnico), <strong>Maior carga</strong> ou{' '}
          <strong>Nome</strong>. O ⋮ de cada cartão
          traz <strong>Dividir a carga</strong> e <strong>Dar hospitais por um período</strong>.</li>
        <li><strong>Controle de Alto Fluxo</strong>, no grupo técnico: o valor a partir do qual uma
          conta vira demanda do Técnico 2 (Contas), descrito adiante.</li>
        <li><strong>Demandas x distribuição</strong>: a parte das demandas abertas e a parte dos
          hospitais de cada pessoa, lado a lado.</li>
        <li><strong>Produtividade</strong>: abertas e concluídas por pessoa, e as entregas do grupo
          por dia, nos últimos 30 dias.</li>
        <SoGestao>
          <li><strong>Entre as equipes</strong>, para o gestor, que vê os dois grupos: as demandas
            abertas e as concluídas de técnicos e de operacionais, lado a lado.</li>
        </SoGestao>
        <li><strong>Onde o tempo está indo</strong>: o tempo estimado da fila repartido por tipo
          de tarefa, numa barra única. A quebra dos cartões conta casos; esta conta horas.</li>
        <li><strong>Por região</strong>: uma linha por região, com quem responde por ela e o que
          há sob a responsabilidade dela. Clicar num nome abre o painel daquela pessoa.</li>
        <li><strong>Hospitais sem cobertura</strong> (técnicos) ou <strong>Operadoras sem
          cobertura</strong> (operacionais), que só aparece quando há alguma nessa condição.</li>
        <li><strong>Comparativo</strong>, gráfico da carga pessoa a pessoa, recolhido por padrão.</li>
        <li><strong>Parâmetros de carga</strong>, também recolhido, descrito adiante.</li>
      </ol>

      <h3>Demandas x distribuição</h3>
      <p>
        Dividir o <strong>número de hospitais</strong> por igual não divide o trabalho por igual: um
        hospital pode ter duzentos pacientes e outro, cinco. Este bloco põe as duas medidas lado a
        lado. A barra é a parte das demandas abertas do grupo que está com a pessoa, e o traço, a
        parte dos hospitais. Quando a barra passa do traço, a pessoa ficou com hospitais mais
        pesados que a média.
      </p>
      <p>
        Um hospital compartilhado conta para cada pessoa que o cobre, como no resto da tela. As
        demandas de hospitais sem ninguém responsável aparecem numa linha própria, em vermelho,
        para a equipe não parecer dividir tudo quando parte do trabalho está sem dono. Quem está
        sem área definida fica de fora.
      </p>

      <h3>Produtividade</h3>
      <p>
        Conta o que cada pessoa <strong>concluiu nos últimos 30 dias</strong>. O sistema não marca
        uma tarefa como concluída: ele registra o gesto que a tira do quadro, com o nome de quem
        o fez.
      </p>
      <Tabela cabecalho={['Grupo', 'O que conta como concluído']} larguras={['175px']}>
        <tr><Key>Técnicos</Key><td>Relatório registrado.</td></tr>
        <tr><Key>Operacionais</Key><td>Cobrança de censo marcada como cobrada.</td></tr>
      </Tabela>
      <p>
        O envio de censo não entra na conta, porque o sistema não guarda quem enviou cada arquivo.
        Quem está sem área definida aparece no gráfico se tiver concluído algo. O gráfico por dia
        mostra os 30 dias inteiros, com zero nos dias sem entrega.
      </p>

      <h3>Divisão temporária da carga</h3>
      <p>
        <strong>Dividir a carga</strong> empresta hospitais de uma pessoa a colegas do mesmo grupo
        por um período. É diferente de redistribuir no painel da pessoa: <strong>a área definida
        não muda</strong>, e no fim do período tudo volta sozinho.
      </p>
      <Tabela cabecalho={['Situação', 'O que acontece']} larguras={['215px']}>
        <tr><Key>Durante o período</Key>
          <td>Os hospitais emprestados entram na carga e no quadro de Tarefas de quem recebeu, e saem
            dos de quem cedeu. Os números da tela já refletem a divisão.</td></tr>
        <tr><Key>No fim do período</Key>
          <td>Cada hospital volta para quem o cedeu, sem nenhuma ação.</td></tr>
        <tr><Key>Cancelar antes do fim</Key>
          <td>Abra de novo <strong>Dividir a carga</strong> na pessoa que cedeu: as divisões dela
            aparecem no topo, em andamento ou agendadas, cada uma com <strong>Cancelar
            divisão</strong>. Se a divisão deixou essa pessoa com um hospital só, o ⋮ não libera a
            opção, e a divisão segue até o fim do período.</td></tr>
        <tr><Key>No painel de quem recebeu</Key>
          <td>O hospital emprestado diz de quem veio e até quando, e não tem o <strong>×</strong> de
            remover: ele sai sozinho.</td></tr>
      </Tabela>
      <Callout tipo="caution" titulo="Regras da divisão">
        Só recebe quem já tem área definida. Quem cede fica sempre com ao menos um hospital, e um
        hospital recebido não pode ser repassado de novo. O mesmo hospital não entra em duas
        divisões com períodos que se sobrepõem. No grupo de operacionais, o operacional e o
        coordenador não dividem carga entre si: a área de um é por operadora, e a do outro, por
        hospital.
      </Callout>

      <h3>Hospitais por um período</h3>
      <p>
        <strong>Dar hospitais por um período</strong>, no ⋮ do cartão, serve para alguém cobrir
        uma colega que vai se ausentar: numa reunião, num plantão fora, num dia de folga. Diferente
        de dividir a carga, <strong>nada sai de ninguém</strong>: quem já tinha o hospital continua
        com ele, e as duas o veem durante o período.
      </p>
      <Callout tipo="rule" titulo="O que cada pessoa vê">
        Na Visão Geral e nas Tarefas, cada pessoa trabalha nos hospitais da própria área. O técnico
        e o coordenador técnico podem consultar os pacientes dos outros hospitais pelo filtro{' '}
        <strong>Todos os pacientes</strong> da Visão Geral, mas só para leitura: fora da área não
        escrevem relatório. Dar hospitais por um período é o que amplia a área por um tempo: a
        pessoa passa a escrever relatório nesses hospitais, e as tarefas deles vêm junto. A linha do
        tempo da rede inteira continua sendo a de <strong>Acontecendo agora</strong>, da
        coordenação, da gestão e da administração.
      </Callout>
      <Tabela cabecalho={['', 'Dividir a carga', 'Dar hospitais por um período']} larguras={['175px']}>
        <tr><Key>Para que serve</Key>
          <td>Aliviar quem está com carga demais.</td>
          <td>Cobrir quem vai se ausentar.</td></tr>
        <tr><Key>O hospital sai de quem tinha?</Key>
          <td>Sim, durante o período.</td>
          <td>Não, fica com as duas pessoas.</td></tr>
        <tr><Key>Por onde começa</Key>
          <td>No cartão de quem cede.</td>
          <td>No cartão de quem recebe.</td></tr>
        <tr><Key>Quem escolhe os hospitais</Key>
          <td>O sistema reparte pelas horas de cada um.</td>
          <td>Você escolhe um a um.</td></tr>
        <tr><Key>Para o operacional</Key>
          <td>Disponível.</td>
          <td>Não disponível: a área dele é por operadora.</td></tr>
      </Tabela>
      <Tabela cabecalho={['Situação', 'O que acontece']} larguras={['215px']}>
        <tr><Key>Durante o período</Key>
          <td>Os hospitais entram na Visão Geral, nas Tarefas e na carga de quem recebeu. O cartão
            das Tarefas mostra as duas pessoas como responsáveis.</td></tr>
        <tr><Key>No fim do período</Key>
          <td>Os hospitais saem sozinhos de quem recebeu.</td></tr>
        <tr><Key>Encerrar antes do fim</Key>
          <td>Abra de novo <strong>Dar hospitais por um período</strong> na mesma pessoa: os
            períodos dela aparecem no topo, cada um com <strong>Encerrar agora</strong>. Para uma
            ausência de poucas horas, escolha <strong>Só hoje</strong> e encerre quando a colega
            voltar.</td></tr>
      </Tabela>
      <Callout tipo="caution" titulo="Quem pode receber">
        Só quem já tem hospitais definidos: sem área, a pessoa já vê a rede inteira, e o período a
        recortaria. O operacional responde por operadora e, para ele, o caminho é dividir a carga.
        Como na divisão, o período começa hoje ou depois e dura no máximo 31 dias.
      </Callout>

      <h3>Acontecendo agora</h3>
      <p>
        No topo da tela, <strong>Acontecendo agora</strong> troca os blocos por uma linha do tempo
        da operação na rede inteira: quem registrou relatório, agendou visita, deu alta, enviou
        censo, cobrou hospital ou remanejou hospitais, com o paciente e o hospital. A lista se
        atualiza sozinha a cada 30 segundos, e <strong>Abrir paciente</strong> leva à ficha.
      </p>
      <p>
        Ela abre nas ações do seu grupo; <strong>Todos</strong> mostra os dois. Dá para filtrar por
        pessoa e buscar por paciente ou hospital. Só a coordenação, a gestão e a administração veem
        esta visão: técnicos e operacionais trabalham nos hospitais da área deles.
      </p>

      <h3>Onde o tempo está indo</h3>
      <p>
        A quebra de demandas conta <strong>casos</strong>; esta barra conta <strong>horas</strong>,
        e as duas discordam de propósito. Dez pacientes de UTI e dez de enfermaria são o mesmo
        número de casos e não dão o mesmo trabalho, então uma pessoa pode ter poucos casos e a
        semana inteira presa num tipo de tarefa. É a diferença entre <em>quanta</em> coisa há e
        <em>em que</em> o tempo está sendo gasto.
      </p>
      <p>
        A barra aparece duas vezes, sempre sobre a fila atual: no bloco da equipe inteira e no
        painel da pessoa, com os valores em horas. O cartão fica só com a quebra em casos. Só as
        tarefas que geram trabalho pendente entram: quem está em dia
        conta como paciente sob responsabilidade, mas não consome tempo de fila.
      </p>

      <h3>Responsabilidade por região</h3>
      <p>
        A região <strong>não é atribuída a ninguém</strong>: ela vem do cadastro do hospital, e a
        responsabilidade é deduzida dos hospitais de cada pessoa. Por isso quem cobre hospitais de
        duas regiões aparece nas duas, com a parte de cada uma, e um hospital dividido entre duas
        pessoas conta uma vez só no total da região, com as duas listadas como responsáveis.
      </p>
      <p>
        Hospitais sem região preenchida caem na linha <strong>Sem região</strong>, que fica sempre
        no fim porque indica cadastro faltando, e não uma área de verdade. A correção é feita na
        ficha do hospital, em Configurações.
      </p>

      <h3>Painel da pessoa</h3>
      <p>
        Clicar num cartão abre o painel lateral daquela pessoa, que é <strong>onde a área dela é
        definida</strong>. O painel mostra demandas, pacientes, horas estimadas, dias de fila e o
        percentual do prazo consumido, além da quebra por tipo de demanda.
      </p>
      <Tabela cabecalho={['Ação', 'Efeito']} larguras={['185px']}>
        <tr><Key>Adicionar hospital</Key>
          <td>Vincula a unidade à pessoa. A partir daí, as demandas daquele hospital passam a contar
            na carga dela.</td></tr>
        <tr><Key>Remover hospital</Key>
          <td>Desfaz o vínculo. A unidade pode ficar sem cobertura, e nesse caso reaparece no
            indicador e na lista correspondente.</td></tr>
        <tr><Key>Capacidade</Key>
          <td>Horas de análise por dia daquela pessoa. É a referência dos dias de fila. Sem ajuste,
            vale o padrão do grupo, e há um botão para voltar a ele.</td></tr>
      </Tabela>
      <p>
        Cada hospital da lista traz quantos pacientes tem, ou há quantos dias está sem censo, e
        avisa quando é <strong>compartilhado com outras pessoas</strong>. A unidade que concentra
        mais horas fica destacada, indicando onde a carga daquela pessoa se acumula.
      </p>

      <Callout tipo="caution" titulo="Vincular hospital ou operadora muda o que a pessoa enxerga">
        A lista de hospitais desta tela é a mesma do cadastro da conta, e a de operadoras do
        operacional também: ao receber hospitais (ou operadoras), a pessoa deixa de ver a rede
        inteira e passa a ver apenas essas unidades, em todas as telas (o técnico e o coordenador
        técnico ainda consultam os demais pelo filtro <strong>Todos os pacientes</strong>, só para
        leitura). Pelo mesmo motivo,{' '}
        <strong>remover o último hospital (ou a última operadora) de alguém faz essa pessoa voltar a
        enxergar a rede inteira</strong>, e não a ficar sem nada.
      </Callout>

      <Callout tipo="info" titulo="Hospital compartilhado conta para cada pessoa">
        Uma unidade pode ser coberta por mais de uma pessoa, e nesse caso ela conta inteira para
        cada uma, porque é o trabalho que cada uma enxerga. A soma das cargas individuais fica maior
        que o total do grupo, e isso é sobreposição, não erro.
      </Callout>

      <Callout tipo="caution" titulo="Pessoa sem área definida">
        Quem não tem hospitais vinculados (no operacional, operadoras) enxerga <strong>toda a
        rede</strong>, e por isso não entra
        no cálculo de carga, no gráfico nem nas contagens do grupo: não há como medir a fila de quem
        não tem área delimitada. O cartão dessa pessoa aparece esmaecido, no fim da lista, e a
        convida a definir a área. Pelo mesmo motivo, <strong>ela não conta como cobertura</strong>:
        um hospital pode constar como sem cobertura mesmo havendo gente que, na prática, o enxerga.
      </Callout>

      <h3>Controle de Alto Fluxo</h3>
      <p>
        A demanda do <strong>Técnico 2 (Contas)</strong> não são os relatórios, e sim as contas de
        valor alto. Informe o valor em <strong>Acima de R$</strong> e salve: toda conta com valor
        apresentado maior que ele passa a ser demanda do Técnico 2 que cobre o hospital, e aparece
        em Tarefas para ele. Uma conta de valor igual ao informado não entra.
      </p>
      <p>
        Mudar o valor vale também para as contas já cadastradas. Sem valor, nenhuma conta é
        direcionada. As contas de hospitais que nenhum Técnico 2 cobre ficam em{' '}
        <strong>Contas de alto fluxo sem cobertura</strong>, com o seletor para atribuir o hospital.
        A carga só se divide entre Técnicos 2.
      </p>

      <h3>Hospitais sem cobertura</h3>
      <p>
        Lista as unidades que <strong>têm demanda aberta e ninguém responsável</strong>, com o
        número de casos ou há quantos dias estão sem censo. Cada linha traz um seletor para
        atribuir o hospital a alguém do grupo ali mesmo. O seletor mostra só os nomes: a carga de
        cada um está nos cartões da equipe.
      </p>
      <p>
        No grupo operacional a lista é de <strong>operadoras</strong>: cada linha traz a operadora
        com censo atrasado e os hospitais dela que ninguém cobra. Atribuir a operadora a um
        operacional cobre todos esses hospitais de uma vez. No painel do operacional, as
        operadoras também são o que se adiciona e remove; os hospitais aparecem só para consulta.
      </p>

      <h3>Parâmetros de carga</h3>
      <p>
        O que a tela chama de sobrecarga é uma <strong>estimativa</strong>, e o coordenador a
        calibra neste bloco: minutos por tipo de caso, multiplicadores, capacidade padrão do grupo,
        janela de prazo e os limiares que separam os três níveis. O bloco informa quem calibrou e
        quando, e orienta a ajustar até a carga bater com a realidade da equipe. Os limiares são
        absolutos, e não uma comparação com a média: se a equipe inteira está sobrecarregada, todos
        aparecem assim, o que é intencional.
      </p>
      <p>
        No grupo operacional não há janela de prazo nem limiares de prazo, porque toda cobrança
        de censo já está vencida por definição e o indicador repetiria o de fila. Os dias contados
        são sempre corridos, pois o sistema não trabalha com calendário de dias úteis.
      </p>
      <Callout tipo="caution" titulo="Restaurar apaga a calibração inteira">
        A restauração devolve o grupo aos valores de fábrica e <strong>desfaz também as capacidades
        individuais</strong> definidas pessoa a pessoa. Por isso a ação pede confirmação.
      </Callout>

      <h3>Pendências</h3>
      <p>
        O painel de cada pessoa tem a seção <strong>Pendências</strong>: o que o gestor ou o
        coordenador pediu a ela fora do censo, como um paciente para olhar ou um e-mail urgente,
        com o prazo de cada uma. <strong>Nova pendência</strong> pede algo a essa pessoa; ela é
        avisada em até um minuto, vê o pedido na aba Pendências das Tarefas dela e o conclui quando
        terminar. Só o que fazer é obrigatório;
        paciente, prazo e detalhes são opcionais. Pelo painel, quem pediu também conclui a
        pendência, ou a exclui se pediu errado.<SoGestao> O gestor conclui e exclui a de qualquer
        pessoa.</SoGestao> O cartão da pessoa mostra quantas pendências estão abertas. Elas não
        entram nas horas estimadas: a carga continua sendo a fila do censo.
      </p>

      <h3>Pedidos para desfazer atualização</h3>
      <p>
        Quando alguém da equipe pede para desfazer o <strong>Marcar como atualizado</strong> de um
        censo, o pedido aparece num bloco no topo da tela, acima do seletor de grupo, com o
        hospital, a operadora, quem pediu e quando. <strong>Aprovar</strong> desfaz a atualização e
        o censo volta a ficar pendente em Tarefas; <strong>Recusar</strong> deixa como está. A
        decisão vai para o histórico do card, e o bloco some quando não há mais pedidos.
      </p>

      <Callout tipo="info" titulo="O coordenador também é da equipe">
        O coordenador aparece no grupo dele, marcado como coordenador, e recebe hospitais como
        qualquer pessoa: o gestor (ou ele mesmo) define a área dele aqui, e as demandas desses
        hospitais passam a contar na carga dele e a aparecer nas Tarefas dele. Definir a área de
        cada pessoa, dividir a carga por um período, calibrar os parâmetros e aprovar ou recusar
        os pedidos para desfazer a atualização de um censo ficam registrados em Movimentações.
        Cada coordenador atua apenas sobre o próprio grupo, e a restrição vale também fora da tela.
      </Callout>
    </>
  )
}
