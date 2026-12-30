// Gráficos Chart.js da tela Gestor (apresentação pura). Extraídos de
// pages/Gestor.tsx — cada um recebe `m` (métricas) + seleção/callbacks e desenha.
import type { ChartOptions } from 'chart.js'
import type { EventosDoHospital, GestorGrupo, GestorMetrics } from '../../types/api'
import { RESULTADOS_EVENTO } from '../../lib/negociacaoEvento'
import { Chart, Doughnut, Bar } from '../charts'
import { GRID, AXIS, INK, NOME_FONT, COR, MONO, AXIS_TITLE } from './gestor.styles'
import { FAIXA_KEYS } from './gestor.model'

export function pointerCursor(evt: { native: Event | null }, els: unknown[]) {
  const target = evt.native?.target as HTMLElement | undefined
  if (target) target.style.cursor = els.length ? 'pointer' : 'default'
}

// Helpers compartilhados pelos dois gráficos do fluxo (ocupação e fluxo diário):
// clique-no-bucket por índice e ticks do eixo X com o bucket selecionado em
// destaque. Clicar numa coluna ancora o painel no PERÍODO daquela coluna (1 dia
// em 30d/90d, a semana em 6m, o mês em 1a) — o backend expõe `ini`/`fim` por item.
function usarSerieFluxo(m: GestorMetrics, periodoAtivo: boolean,
                        onBucket?: (item: GestorMetrics['serie_30d'][number]) => void) {
  const serie = m.serie_30d
  // Bucket selecionado = aquele cujo intervalo [ini,fim] casa com o período
  // ativo do painel (m.dia_inicio/m.dia_fim). Só destaca quando há período ativo
  // (dia histórico ou intervalo) — no modo geral/hoje nada fica selecionado.
  const idxSel = periodoAtivo
    ? serie.findIndex((s) => s.ini === m.dia_inicio && s.fim === m.dia_fim)
    : -1
  const onClick = onBucket
    ? (evt: unknown, _els: unknown, chart: { getElementsAtEventForMode: (e: Event, m: string, o: object, u: boolean) => Array<{ index: number }> }) => {
        const pts = chart.getElementsAtEventForMode(evt as Event, 'index', { intersect: false }, true)
        if (pts.length) onBucket(serie[pts[0].index])
      }
    : undefined
  const xTicks = {
    maxRotation: 0, autoSkip: true, maxTicksLimit: 10,
    color: (c: { index: number }) => (c.index === idxSel ? COR.azul : AXIS),
    font: (c: { index: number }) => (c.index === idxSel ? { ...MONO, weight: 'bold' as const } : MONO),
  }
  return { idxSel, onClick, xTicks }
}

// 1a. OCUPAÇÃO (estoque): linha de internados — "quantos leitos ocupados por
// dia". Eixo único, própria escala. Separado do fluxo diário porque é uma
// grandeza distinta (nível acumulado, não movimento).
export function OcupacaoChart({ m, periodoAtivo, onBucket }: {
  m: GestorMetrics; periodoAtivo: boolean; onBucket?: (item: GestorMetrics['serie_30d'][number]) => void
}) {
  const serie = m.serie_30d
  const { idxSel, onClick, xTicks } = usarSerieFluxo(m, periodoAtivo, onBucket)
  const options: ChartOptions = {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    onClick, onHover: onClick ? pointerCursor : undefined,
    plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false, titleFont: { size: 13 }, bodyFont: { size: 13 } } },
    scales: {
      y: { beginAtZero: true, border: { display: false }, grid: { color: GRID }, ticks: { font: MONO, color: AXIS, maxTicksLimit: 6, precision: 0 } },
      x: { grid: { display: false }, border: { color: GRID }, ticks: xTicks },
    },
  }
  return (
    <Chart
      type="line"
      options={options}
      data={{
        labels: serie.map((s) => s.label),
        datasets: [
          { label: 'Internados', data: serie.map((s) => s.internados), borderColor: COR.azul, borderWidth: 2, backgroundColor: COR.azulBg, fill: true, tension: 0.35, pointRadius: (ctx: { dataIndex: number }) => (ctx.dataIndex === idxSel ? 4 : 0), pointHoverRadius: 5, pointBackgroundColor: '#fff', pointBorderColor: COR.azul, pointBorderWidth: 2 },
        ],
      }}
    />
  )
}

// 1b. FLUXO DIÁRIO (fluxo): entradas vs altas em barras AGRUPADAS (não
// empilhadas — têm sinais opostos sobre a ocupação) + linha de SALDO líquido
// (entradas − altas), que é o que de fato move a ocupação. Eixo próprio (0..~10).
export function FluxoDiarioChart({ m, periodoAtivo, onBucket }: {
  m: GestorMetrics; periodoAtivo: boolean; onBucket?: (item: GestorMetrics['serie_30d'][number]) => void
}) {
  const serie = m.serie_30d
  const { idxSel, onClick, xTicks } = usarSerieFluxo(m, periodoAtivo, onBucket)
  // Gradiente vertical (cor viva no topo → transparente na base) para dar volume
  // às barras. Cai para cor sólida enquanto o layout do canvas não existe.
  const grad = (top: string, bottom: string, solido: string) =>
    (ctx: { chart: { ctx: CanvasRenderingContext2D; chartArea?: { top: number; bottom: number } }; dataIndex: number }) => {
      const area = ctx.chart.chartArea
      const atenua = idxSel >= 0 && ctx.dataIndex !== idxSel
      if (!area) return solido
      const g = ctx.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom)
      g.addColorStop(0, atenua ? bottom : top)
      g.addColorStop(1, bottom)
      return g
    }
  const options: ChartOptions = {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    onClick, onHover: onClick ? pointerCursor : undefined,
    plugins: {
      legend: { position: 'bottom', labels: { boxWidth: 12, boxHeight: 12, padding: 14, usePointStyle: true, font: AXIS_TITLE } },
      tooltip: { mode: 'index', intersect: false, titleFont: { size: 13 }, bodyFont: { size: 13 } },
    },
    scales: {
      // Sem beginAtZero: o SALDO pode ser negativo (dias com mais altas que
      // entradas = ocupação cai). A linha do grid no 0 fica mais marcada para
      // separar visualmente "sobe" (acima) de "desce" (abaixo).
      y: {
        border: { display: false },
        grid: {
          color: (c: { tick: { value: number } }) => (c.tick.value === 0 ? AXIS : GRID),
          lineWidth: (c: { tick: { value: number } }) => (c.tick.value === 0 ? 1.5 : 1),
        },
        ticks: { font: MONO, color: AXIS, maxTicksLimit: 5, precision: 0 },
      },
      x: { grid: { display: false }, border: { color: GRID }, ticks: xTicks },
    },
  }
  // Ponto do saldo por sinal: negativo = laranja (ocupação caiu naquele dia).
  const corPontoSaldo = (ctx: { dataIndex: number }) => {
    const s = serie[ctx.dataIndex]
    return (s ? s.entradas - s.altas : 0) < 0 ? COR.laranja : COR.roxo
  }
  return (
    <Chart
      type="bar"
      options={options}
      data={{
        labels: serie.map((s) => s.label),
        datasets: [
          // Barras AGRUPADAS lado a lado (não empilhadas): o olho compara entra x sai.
          // Cores vivas com gradiente vertical; cantos bem arredondados.
          { type: 'bar' as const, label: 'Entradas', data: serie.map((s) => s.entradas), backgroundColor: grad(COR.verde, COR.verdeBg, COR.verde), borderRadius: 5, borderSkipped: false, categoryPercentage: 0.72, barPercentage: 0.92, order: 3 },
          { type: 'bar' as const, label: 'Altas', data: serie.map((s) => s.altas), backgroundColor: grad(COR.laranja, COR.laranjaBg, COR.laranja), borderRadius: 5, borderSkipped: false, categoryPercentage: 0.72, barPercentage: 0.92, order: 2 },
          // Linha de SALDO (entradas − altas): positivo = ocupação sobe. Roxo
          // profundo por cima das barras, SEM área de preenchimento — a área
          // translúcida cobria e desbotava as cores das barras.
          { type: 'line' as const, label: 'Saldo (entradas − altas)', data: serie.map((s) => s.entradas - s.altas), borderColor: COR.roxo, borderWidth: 2.5, fill: false, tension: 0.35, pointRadius: (ctx: { dataIndex: number }) => (ctx.dataIndex === idxSel ? 5 : 2.5), pointHoverRadius: 6, pointBackgroundColor: '#fff', pointBorderColor: corPontoSaldo, pointBorderWidth: 2, order: 1 },
        ],
      }}
    />
  )
}

// 2. Donut faixas — clique filtra a tabela
export function FaixasDonut({ m, onFaixa }: { m: GestorMetrics; onFaixa: (f: '0_9' | '10_29' | '30p') => void }) {
  const options: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    onClick: (_evt, els) => { if (els.length) onFaixa(FAIXA_KEYS[els[0].index]) },
    onHover: pointerCursor,
    plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, boxHeight: 12, padding: 12, font: AXIS_TITLE } } },
  }
  return (
    <Doughnut
      options={options}
      data={{
        labels: ['Até 9 dias', '10–29 dias', '30+ dias'],
        datasets: [{ data: [m.hoje.f0_9, m.hoje.f10_29, m.hoje.f30], backgroundColor: [COR.azul, COR.laranja, COR.vermelho], borderWidth: 2, borderColor: '#fff', hoverOffset: 6 }],
      }}
    />
  )
}

// O corte poupa o estado do fim ("Casa de Saúde de Santos - Un… (SP)"): é ele que
// separa os nomes iguais (29/12/2026).
const nomeCurto = (nome: string | null) => {
  if (!nome) return 'Sem hospital'
  if (nome.length <= 34) return nome
  const uf = / \([A-Z]{2}\)$/.exec(nome)?.[0] ?? ''
  return nome.slice(0, 33 - uf.length).trimEnd() + '…' + uf
}

// 4. Barras horizontais por hospital — clique filtra por hospital.
// Cor sólida única (mesmo conceito dos gráficos de operadora/estado). Quando um
// hospital está filtrado (`selKey`), ele fica em cor cheia e os demais esmaecem.
function BarrasHospital({ hosps, valor, rotulo, cor, corFraca, selKey, onHosp }: {
  hosps: GestorGrupo[]; valor: (h: GestorGrupo) => number; rotulo: string
  cor: string; corFraca: string; selKey: string; onHosp: (key: string) => void
}) {
  const corBarra = (ctx: { dataIndex: number }) =>
    !selKey || hosps[ctx.dataIndex]?.key === selKey ? cor : corFraca
  const options: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false }, // clicar em qualquer ponto da linha
    onClick: (_evt, els) => { if (els.length) onHosp(hosps[els[0].index].key) },
    onHover: pointerCursor,
    layout: { padding: { right: 28 } }, // espaço p/ o valor no fim da barra
    plugins: {
      legend: { display: false },
      tooltip: { titleFont: { size: 13 }, bodyFont: { size: 13 } },
    },
    scales: {
      x: { beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { font: MONO, color: AXIS, precision: 0 } },
      // Nomes dos hospitais em tom escuro e fonte maior — leitura mais fácil.
      y: { grid: { display: false }, border: { color: GRID }, ticks: { font: NOME_FONT, color: INK, crossAlign: 'far' as const } },
    },
  }
  return (
    <Bar
      options={options}
      data={{
        // Menos truncação (34) e barras um pouco mais grossas.
        labels: hosps.map(({ nome }) => nomeCurto(nome)),
        datasets: [{
          label: rotulo,
          data: hosps.map(valor),
          backgroundColor: corBarra,
          borderRadius: 4,
          barPercentage: 0.82,
          categoryPercentage: 0.86,
        }],
      }}
    />
  )
}

/** Internados por hospital (top 20; eram 12 até 28/12/2026). */
export function HospBar({ m, selKey, onHosp }: { m: GestorMetrics; selKey: string; onHosp: (key: string) => void }) {
  return (
    <BarrasHospital hosps={m.por_hospital.slice(0, 20)} valor={(h) => h.internados} rotulo="Internados"
      cor={COR.azul} corFraca="rgba(26,93,168,.30)" selKey={selKey} onHosp={onHosp} />
  )
}

/** Os hospitais com internados há 30 dias ou mais, do maior para o menor (top 20). */
export function hospitaisLongaPermanencia(m: GestorMetrics): GestorGrupo[] {
  return m.por_hospital
    .filter((h) => (h.longa_30 ?? 0) > 0)
    .sort((a, b) => (b.longa_30 ?? 0) - (a.longa_30 ?? 0))
    .slice(0, 20)
}

/** Distribuição de longa permanência (29/12/2026, chamado da Dra. Érika), no
 *  vermelho da faixa "30+ dias" do resto da tela. */
export function LongaPermanenciaBar({ hosps, selKey, onHosp }: {
  hosps: GestorGrupo[]; selKey: string; onHosp: (key: string) => void
}) {
  return (
    <BarrasHospital hosps={hosps} valor={(h) => h.longa_30 ?? 0} rotulo="Internados há 30 dias ou mais"
      cor={COR.vermelho} corFraca="rgba(160,21,48,.30)" selKey={selKey} onHosp={onHosp} />
  )
}

// As três cores do resultado e o cinza de quem ainda não tem um. Distintas entre si em
// qualquer par (também para daltônicos): numa barra, qualquer duas podem se encostar.
const COR_EVENTO = {
  com_desconto: COR.verde, sem_desconto: '#C28400', descartado: COR.roxo, em_aberto: '#B4BFCA',
} as const

/** Distribuição de eventos adversos (29/12/2026, chamado da Dra. Érika): pacientes por
 *  hospital, com a barra dividida pelo resultado da negociação. */
export function EventosAdversosBar({ hosps, onHosp }: {
  hosps: EventosDoHospital[]; onHosp: (key: string) => void
}) {
  const options: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    onClick: (_evt, els) => { if (els.length) onHosp(hosps[els[0].index].key) },
    onHover: pointerCursor,
    layout: { padding: { right: 28 } },
    plugins: {
      legend: { position: 'bottom', labels: { boxWidth: 12, boxHeight: 12, padding: 14, font: AXIS_TITLE } },
      tooltip: {
        titleFont: { size: 13 }, bodyFont: { size: 13 }, footerFont: { size: 12, weight: 'normal' },
        filter: (item) => (item.raw as number) > 0,
        callbacks: {
          footer: (items) => {
            const n = hosps[items[0]?.dataIndex]?.pacientes
            return n ? `${n} ${n === 1 ? 'paciente' : 'pacientes'}` : ''
          },
        },
      },
    },
    scales: {
      x: { stacked: true, beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { font: MONO, color: AXIS, precision: 0 } },
      y: { stacked: true, grid: { display: false }, border: { color: GRID }, ticks: { font: NOME_FONT, color: INK, crossAlign: 'far' as const } },
    },
  }
  const serie = (key: keyof typeof COR_EVENTO, label: string) => ({
    label, data: hosps.map((h) => h[key]), backgroundColor: COR_EVENTO[key],
    // Fio branco entre as partes da barra.
    borderColor: '#fff', borderWidth: { top: 0, bottom: 0, left: 0, right: 2 }, borderSkipped: false as const,
    borderRadius: 3, barPercentage: 0.82, categoryPercentage: 0.86, maxBarThickness: 24,
  })
  return (
    <Bar
      options={options}
      data={{
        labels: hosps.map(({ nome }) => nomeCurto(nome)),
        datasets: [...RESULTADOS_EVENTO.map((r) => serie(r.key, r.label)), serie('em_aberto', 'Em aberto')],
      }}
    />
  )
}

// 5. Barras por estado — clique filtra pelo estado (ignora "Sem estado").
// Destaca o estado filtrado (`selUf`) e esmaece os demais. Até 29/12/2026 era por
// região, que separava a cidade de São Paulo em zonas (chamado #39).
export function EstadoBar({ estados, selUf, onEstado }: { estados: GestorGrupo[]; selUf: string; onEstado: (uf: string) => void }) {
  const corBarra = (ctx: { dataIndex: number }) =>
    !selUf || estados[ctx.dataIndex]?.key === selUf ? COR.roxo : 'rgba(107,52,184,.30)'
  const options: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false }, // clicar em qualquer ponto da linha
    onClick: (_evt, els) => {
      const uf = els.length ? estados[els[0].index].key : ''
      if (uf) onEstado(uf)
    },
    onHover: pointerCursor,
    plugins: { legend: { display: false }, tooltip: { titleFont: { size: 13 }, bodyFont: { size: 13 } } },
    scales: {
      x: { beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { font: MONO, color: AXIS, precision: 0 } },
      y: { grid: { display: false }, border: { color: GRID }, ticks: { font: NOME_FONT, color: INK } },
    },
  }
  return (
    <Bar
      options={options}
      data={{
        labels: estados.map((e) => e.nome),
        datasets: [{ label: 'Internados', data: estados.map((e) => e.internados), backgroundColor: corBarra, borderRadius: 4, barPercentage: 0.82, categoryPercentage: 0.86 }],
      }}
    />
  )
}

// 6. Hospitais por operadora — quantas unidades DISTINTAS de cada operadora
// tiveram movimento no período. Responde "quem tem a maior rede em atividade",
// que as barras de internados não respondem: uma operadora pode concentrar muitos
// pacientes em poucos hospitais, e outra espalhar poucos por uma rede grande.
//
// A base do vínculo hospital↔operadora vem em boa parte dos CENSOS: quando um
// censo traz pacientes de um convênio, o hospital passa a constar naquela
// operadora — por isso a contagem acompanha o que chega, sem cadastro manual.
//
// Clique filtra por operadora, como os outros gráficos da tela.
export function OpHospBar({ m, selKey, onOp }: {
  m: GestorMetrics; selKey: string; onOp: (key: string) => void
}) {
  // Só quem tem hospital no período, do maior para o menor — a ordem é a resposta.
  const ops = (m.por_operadora || [])
    .filter((o) => (o.hospitais ?? 0) > 0)
    .sort((a, b) => (b.hospitais ?? 0) - (a.hospitais ?? 0))
  const corBarra = (ctx: { dataIndex: number }) =>
    !selKey || ops[ctx.dataIndex]?.key === selKey ? COR.verde : 'rgba(14,122,83,.30)'
  const options: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    onClick: (_evt, els) => { if (els.length) onOp(ops[els[0].index].key) },
    onHover: pointerCursor,
    layout: { padding: { right: 28 } },
    plugins: {
      legend: { display: false },
      tooltip: {
        titleFont: { size: 13 },
        bodyFont: { size: 13 },
        callbacks: {
          // O tooltip diz as duas coisas: quantos hospitais e quantos pacientes
          // estão neles — é a comparação que dá sentido ao tamanho da rede.
          label: (ctx) => {
            const o = ops[ctx.dataIndex]
            const n = o?.hospitais ?? 0
            return `${n} ${n === 1 ? 'hospital' : 'hospitais'} · ${o?.internados ?? 0} internados`
          },
        },
      },
    },
    scales: {
      x: { beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { font: MONO, color: AXIS, precision: 0 } },
      y: { grid: { display: false }, border: { color: GRID }, ticks: { font: NOME_FONT, color: INK, crossAlign: 'far' as const } },
    },
  }
  return (
    <Bar
      options={options}
      data={{
        labels: ops.map((o) => (o.nome.length > 34 ? o.nome.slice(0, 33) + '…' : o.nome)),
        datasets: [{
          label: 'Hospitais',
          data: ops.map((o) => o.hospitais ?? 0),
          backgroundColor: corBarra,
          borderRadius: 4,
          barPercentage: 0.82,
          categoryPercentage: 0.86,
        }],
      }}
    />
  )
}
