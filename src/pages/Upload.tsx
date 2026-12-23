// Envio de censos: escolher o hospital, mandar os arquivos, conferir o que entrou.
//
// A página é só o orquestrador — estado do envio e as chamadas ao backend. O que
// se vê mora em `components/upload/`: o formulário dos três passos, o resultado do
// lote (placar + um cartão por arquivo) e o assistente que completa o que faltou.

import { useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { invalidarPorEvento } from '../lib/invalidation'
import { atendeOperadora } from '../lib/hospitais'
import { lerPasso1, salvarPasso1 } from '../lib/envioPersistido'
import { type EstadoProgresso, progressoStyles } from '../components/upload/ProgressoEnvio'
import { ehSomenteLeitura } from '../auth/permissions'
import { useAuth } from '../auth/AuthContext'
import {
  conferirCensos, distribuirCenso, processarCensos, reverterEnvioCenso, subirCensos,
  type ItemEnvioCenso, type PreviaCenso,
} from '../services/censos.service'
import { useSegurarAtualizacao } from '../lib/versaoApp'
import type {
  CompletarPendenciaResponse, HospitalManual, Operadora, PendenteCenso, UploadCensoResponse,
  UploadCensoResult,
} from '../types/api'
import { usePageHeader } from '../components/PageHeader'
import Toast from '../components/Toast'
import WizardComplemento from '../components/upload/WizardComplemento'
import { ConfirmarModal } from '../components/ConfirmarModal'
import { ConfirmarEnvio, type DecisaoArquivo } from '../components/upload/ConfirmarEnvio'
import { ConferenciaEnvio } from '../components/upload/ConferenciaEnvio'
import { FormularioEnvio, formularioStyles } from '../components/upload/FormularioEnvio'
import { ResultadoEnvio, estilosResultado } from '../components/upload/ResultadoEnvio'
import { nomeDoGrupo, plural } from '../components/upload/comuns'
import { useTodosHospitais } from '../hooks/useEquipe'
import { useSidebar } from '../hooks/useDashboard'

// Estilos específicos da tela, reunidos dos componentes que a compõem (o projeto
// injeta CSS por <style> na própria tela, não por arquivo .css importado).
const localStyles = [formularioStyles, progressoStyles, estilosResultado].join('\n')

// Todos os pendentes de um conjunto de resultados (o backend carimba o arquivo em cada um).
function coletarPendentes(resultados: UploadCensoResult[]): PendenteCenso[] {
  return resultados.flatMap((r) => r.pendentes_detalhe ?? [])
}

export default function Upload() {
  const qc = useQueryClient()
  // Todo upload muda os dados de origem — o evento de domínio "dadosAlterados"
  // invalida (centralizadamente) os caches derivados: Dashboard/Diretoria/Gestor/
  // Sidebar/Kanban refazem o fetch ao serem abertos, sem esperar o staleTime.
  function invalidarDados() {
    invalidarPorEvento(qc, 'dadosAlterados')
  }

  // Só as escolhas do passo 1 sobrevivem ao F5 — ver lib/envioPersistido.ts. O
  // RESULTADO não é guardado: ele é um retrato do processamento, e mantê-lo em
  // cache criava um estado velho que discordava do que a tela sabia calcular
  // (alertas já resolvidos voltavam a aparecer, sem que desse para saber se o
  // que estava em tela vinha do envio ou do storage).
  const [guardado] = useState(() => lerPasso1())

  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  // Quanto do envio já foi lido. `null` = não há envio em curso.
  const [progresso, setProgresso] = useState<EstadoProgresso | null>(null)
  const [result, setResult] = useState<UploadCensoResponse | null>(null)
  // Pacientes que o sistema leu mas não conseguiu completar e ainda não foram gravados.
  // Cada um já é uma pendência no Kanban — o que ficar sem completar continua lá.
  const [pendentes, setPendentes] = useState<PendenteCenso[]>([])
  // O assistente abre sozinho quando há algo a resolver; pode ser reaberto.
  const [wizardAberto, setWizardAberto] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  // Arquivos que o usuário mandou ignorar (só na tela): o PDF ilegível sai da lista
  // e do placar. Nada é gravado — não há o que gravar, o arquivo não foi lido.
  const [ignorados, setIgnorados] = useState<string[]>([])
  // Confirmação antes de salvar (25/11/2026): os arquivos já subiram e foram lidos
  // pela prévia, que não grava nada; o Salvar da modal é que processa.
  const [conferencia, setConferencia] = useState<{ sessao: string; previas: PreviaCenso[] } | null>(null)
  // Chamado #8 (22/12/2026): a conferência fica na página, com a lista de quem vai
  // entrar; a modal de confirmação só abre no Salvar.
  const [confirmando, setConfirmando] = useState(false)
  // Hospital do LOTE, escolhido antes de anexar os arquivos. É o 1º passo do envio:
  // com ele o sistema já lê cada PDF sabendo a origem (usando o leitor próprio
  // daquele hospital quando existe) em vez de perguntar depois.
  // Operadora primeiro, hospital depois. O cadastro tem uma linha por
  // hospital×operadora (385 linhas para 219 hospitais distintos), então uma lista
  // única repetiria o mesmo nome até 4x, sem nada que os diferenciasse na tela.
  // Filtrar pela operadora resolve na origem: cada nome aparece uma vez só.
  const [operadora, setOperadora] = useState(() => guardado?.operadora ?? '')
  const [hospital, setHospital] = useState(() => guardado?.hospital ?? '')
  // Desfazer: sessão em processo de reversão (trava o botão) e envios recentes.
  const [revertendo, setRevertendo] = useState<string | null>(null)
  // Envio aguardando confirmação para ser desfeito (null = modal fechada). Guarda
  // o que a modal mostra, para o texto citar o hospital e a quantidade.
  const [confirmarDesfazer, setConfirmarDesfazer] = useState<
    { sessao: string; quantos: number; hospital?: string | null
      /** Presente = desfazer só este arquivo do lote. */
      arquivo?: string } | null>(null)
  // Perfil de observação (analista interno): a lista de conferência é só leitura,
  // sem o lápis de editar. O backend recusaria de qualquer forma (`requer_escrita`),
  // mas oferecer um botão que dá erro é pior que não oferecer.
  const { role } = useAuth()
  const somenteLeitura = ehSomenteLeitura(role)
  // Tirar paciente do censo (a lixeira da linha, o "Descartar por convênio" e a
  // lixeira de cada aba de operadora): de quem envia censo, como o "Desfazer este
  // arquivo", que apaga mais (11/11/2026; antes só o admin, e o cliente não via o
  // descarte). Espelha `requer_envio_censo` do backend: todos menos o analista.
  const podeExcluir = !somenteLeitura
  // Arquivo escolhido, envio em curso ou a conferência do resultado na tela: nada
  // disso sobrevive a um F5, então a versão nova espera a pessoa sair daqui.
  useSegurarAtualizacao(files.length > 0 || busy || result != null || wizardAberto || conferencia != null)
  // Guarda só o passo 1, a cada mudança. Sem condição de "tem resultado": estas
  // são escolhas do usuário e valem para o próximo envio, mesmo que este ainda
  // nem tenha acontecido.
  useEffect(() => {
    salvarPasso1(operadora, hospital)
  }, [operadora, hospital])

  const hospitaisQ = useTodosHospitais()
  const sidebarQ = useSidebar()

  const operadoras = useMemo<Operadora[]>(() => {
    // `operadoras` do /api/sidebar é o cadastro inteiro, com as desligadas em
    // Configurações ("Operadora ativa"). Desligada não recebe censo novo: a
    // SulAmérica seguia no passo 1 depois de desligada em 04/11/2026.
    const daSidebar = (sidebarQ.data?.operadoras ?? []).filter((o) => o.ativo !== false)
    if (daSidebar.length) return daSidebar
    // Fallback: deriva do próprio cadastro de hospitais enquanto a sidebar carrega.
    const vistas = new Map<string, string>()
    for (const h of hospitaisQ.data ?? []) {
      const ops = h.operadoras_nomes?.length
        ? h.operadoras_nomes
        : h.operadora_key ? [{ key: h.operadora_key, nome: h.operadora_nome || h.operadora_key }] : []
      for (const o of ops) {
        if (!vistas.has(o.key)) vistas.set(o.key, o.nome || o.key)
      }
    }
    return [...vistas.entries()].map(([key, nome]) => ({ key, nome }))
  }, [sidebarQ.data, hospitaisQ.data])

  // Hospitais da operadora escolhida, sem nomes repetidos.
  const hospitaisDaOperadora = useMemo(() => {
    if (!operadora) return []
    return (hospitaisQ.data ?? []).filter((h) => atendeOperadora(h, operadora))
  }, [hospitaisQ.data, operadora])

  const hospitalEscolhido = hospitaisDaOperadora.find((h) => h.key === hospital) ?? null

  // A escolha guardada do último envio pode ser de uma operadora desligada
  // depois. Sem a opção na lista, o select mostraria "Selecione a operadora…"
  // com o passo 2 aberto nos hospitais dela: volta ao passo 1 vazio.
  useEffect(() => {
    if (operadora && sidebarQ.data && !operadoras.some((o) => o.key === operadora)) {
      setOperadora('')
      setHospital('')
    }
  }, [operadora, operadoras, sidebarQ.data])

  // Trocar de operadora invalida o hospital anterior (era de outra operadora).
  // Qualquer mudança no formulário invalida a conferência: ela era destes
  // arquivos, neste hospital.
  function trocarOperadora(nova: string) {
    setOperadora(nova)
    setHospital('')
    setConferencia(null)
  }
  function trocarHospital(novo: string) {
    setHospital(novo)
    setConferencia(null)
  }
  function trocarArquivos(novos: File[]) {
    setFiles(novos)
    setConferencia(null)
  }

  // Arquivos ignorados saem de tudo o que a tela mostra — inclusive do placar,
  // senão o "1 com erro" continuaria contando o que o usuário mandou tirar.
  const visiveis = (result?.resultados ?? []).filter((r) => !ignorados.includes(r.arquivo))
  // Arquivos lidos cujo hospital não está no cadastro (o assistente pede o hospital).
  const semHospital = visiveis.filter((r) => r.precisa_hospital)
  // Pacientes que ESTE envio criou — exatamente o que o desfazer apaga. Não é o
  // total gravado: quem já existia e foi só atualizado não é removido.
  const gravados = visiveis.reduce((n, r) => n + (r.criados ?? 0), 0)
  // Pacientes que JÁ existiam e foram atualizados por este envio. O desfazer não os
  // toca (não há valor anterior guardado), então a tela precisa avisar: se o envio
  // foi no hospital errado, esses registros ficaram com dados de outro censo.
  const atualizados = visiveis.reduce((n, r) => n + (r.atualizados?.length ?? 0), 0)
  const aResolver = pendentes.length + semHospital.length

  // O hospital do LOTE vale para todos os arquivos. A operadora vai junto: sem ela
  // o servidor cai na operadora PRINCIPAL do cadastro, e um hospital que atende
  // várias (AACD: Allianz principal, censo da Bradesco) carimbaria o envio com a
  // operadora errada.
  const hospitalLote: HospitalManual = { key: hospital, operadora_key: operadora }

  // Conferir: sobe os arquivos e confere cada um (prévia), SEM gravar. A tela
  // lista quem vai entrar; o Salvar abre a confirmação, que mostra em qual
  // hospital cada um será salvo, a contagem por operadora e, quando o arquivo traz
  // pacientes de mais de um hospital, pergunta se são hospitais diferentes.
  async function processar(e: React.FormEvent) {
    e.preventDefault()
    if (!files.length) return
    setBusy(true)
    setProgresso({ fase: 'enviando', feitos: 0, total: files.length, fracao: 0 })
    try {
      const stage = await subirCensos(files, setProgresso)
      const previas = await conferirCensos(stage.sessao, stage.arquivos, hospitalLote, setProgresso)
      setConferencia({ sessao: stage.sessao, previas })
    } catch (err) {
      setToast(`Erro: ${(err as Error).message}`)
    } finally {
      setBusy(false)
      setProgresso(null)
    }
  }

  // 2º passo, o Salvar da confirmação: o que for distribuído vira uma cópia por
  // hospital (cada uma processada no hospital dela, só com os pacientes da sua
  // unidade); o resto é processado como sempre, no hospital do lote.
  async function salvarConferido(decisoes: Record<string, DecisaoArquivo>) {
    const conf = conferencia
    if (!conf) return
    setConferencia(null)
    setConfirmando(false)
    setBusy(true)
    try {
      const itens: ItemEnvioCenso[] = []
      for (const p of conf.previas) {
        const grupos = p.hospitais_encontrados ?? []
        const d = decisoes[p.arquivo]
        if (!p.erro && grupos.length && d?.modo === 'distribuir') {
          // Nome de cada cópia: o hospital do grupo (único, senão a cópia
          // sobrescreveria a outra na pasta da sessão).
          const usados = new Set<string>()
          const partes = grupos.map((g, i) => {
            const base = nomeDoGrupo(g)
            const nome = usados.has(base) ? `${base} ${i + 1}` : base
            usados.add(nome)
            return nome
          })
          const { arquivos } = await distribuirCenso(conf.sessao, p.arquivo, partes)
          arquivos.forEach((a, i) => itens.push({
            nome: a.arquivo,
            hospital: { key: d.hospitais[i] ?? grupos[i].hospital ?? hospital, operadora_key: operadora },
            unidade: grupos[i].unidade ?? '-',
          }))
        } else if (!p.erro && grupos.length) {
          // "Não são hospitais diferentes": todos no hospital do lote.
          itens.push({ nome: p.arquivo, hospital: hospitalLote, unidade: '*' })
        } else {
          itens.push({ nome: p.arquivo, hospital: hospitalLote })
        }
      }
      setProgresso({ fase: 'lendo', feitos: 0, total: itens.length, fracao: 0, fila: itens.map((x) => x.nome) })
      aplicarResultado(await processarCensos(conf.sessao, itens, setProgresso))
    } catch (err) {
      setToast(`Erro: ${(err as Error).message}`)
    } finally {
      setBusy(false)
      setProgresso(null)
    }
  }

  function aplicarResultado(data: UploadCensoResponse) {
    const pend = coletarPendentes(data.resultados ?? [])
    const faltaHosp = (data.resultados ?? []).filter((r) => r.precisa_hospital).length
    const scans = (data.resultados ?? []).filter((r) => r.erro_tipo === 'imagem').length
    setResult(data)
    setPendentes(pend)
    setWizardAberto(pend.length + faltaHosp > 0)
    // Só agora a lista é esvaziada: durante o processamento a caixa de
    // arrastar mostra estes mesmos arquivos com o estado de cada um, e
    // limpá-la antes deixaria a barra sem a fila a que ela se refere.
    setFiles([])
    setIgnorados([])
    invalidarDados()
    const partes: string[] = []
    if (faltaHosp) partes.push(`${faltaHosp} ${plural(faltaHosp, 'arquivo')} sem hospital`)
    // O digitalizado entra no toast porque é o único caso cuja saída está FORA
    // desta tela: os pacientes vão ter de ser cadastrados na Visão Geral, e
    // quem envia precisa sair daqui sabendo disso.
    if (scans) {
      partes.push(`${scans} ${plural(scans, 'arquivo')} ${plural(scans, 'digitalizado')}`
        + ': cadastrar à mão')
    }
    if (pend.length) partes.push(`${pend.length} ${plural(pend.length, 'paciente')} para completar`)
    setToast(partes.length ? `Censos salvos: ${partes.join(' · ')}` : 'Censos salvos')
  }

  // Desfazer um envio: apaga os pacientes que ELE criou. É o conserto do erro mais
  // comum — mandar o censo no hospital errado. Passa pela modal de confirmação:
  // apagar paciente é irreversível.
  async function desfazer(sessao: string, arquivo?: string) {
    setConfirmarDesfazer(null)
    setRevertendo(arquivo ?? sessao)
    try {
      const r = await reverterEnvioCenso(sessao, arquivo)
      invalidarDados()
      if (result?.sessao === sessao) {
        if (arquivo) {
          // Só o arquivo desfeito sai da tela; os outros continuam, com o
          // resultado que têm. Limpar tudo faria o usuário perder de vista o
          // que deu certo no mesmo envio.
          setResult((atual) => atual
            ? { ...atual, resultados: atual.resultados.filter((x) => x.arquivo !== arquivo) }
            : atual)
          setPendentes((lista) => lista.filter((x) => x.arquivo !== arquivo))
        } else {
          setResult(null)
          setPendentes([])
        }
      }
      setToast(`${arquivo ? 'Arquivo' : 'Envio'} desfeito: ${r.removidos} ${plural(r.removidos, 'paciente')} ${plural(r.removidos, 'removido')}`)
    } catch (err) {
      setToast(`Erro ao desfazer: ${(err as Error).message}`)
    } finally {
      setRevertendo(null)
    }
  }

  // Arquivo reprocessado pelo assistente com o hospital informado: substitui o
  // resultado daquele arquivo e soma os pendentes que ele trouxe.
  function onArquivoProcessado(res: UploadCensoResult) {
    setResult((atual) => atual
      ? { ...atual, resultados: atual.resultados.map((r) => (r.arquivo === res.arquivo ? res : r)) }
      : atual)
    setPendentes((lista) => [...lista, ...(res.pendentes_detalhe ?? [])])
    invalidarDados()
    setToast(`${res.arquivo}: ${res.total ?? 0} ${plural(res.total ?? 0, 'paciente')} ${plural(res.total ?? 0, 'gravado')}`)
  }

  function onSalvo(id: number, nome: string, resposta: CompletarPendenciaResponse) {
    const { situacao } = resposta
    setPendentes((lista) => lista.filter((p) => p.pendencia_id !== id))
    // O paciente entrou agora: soma no placar do arquivo de origem, na coluna certa.
    // Sem isto os números do resumo ficavam no valor do processamento inicial e não
    // refletiam o que o próprio usuário acabou de completar.
    setResult((atual) => {
      if (!atual) return atual
      const pendente = pendentes.find((p) => p.pendencia_id === id)
      const alvo = pendente?.arquivo
      if (!alvo) return atual
      return {
        ...atual,
        resultados: atual.resultados.map((r) => (r.arquivo !== alvo ? r : {
          ...r,
          total: (r.total ?? 0) + 1,
          criados: (r.criados ?? 0) + 1,
          altas: (r.altas ?? 0) + (situacao === 'ALTA' ? 1 : 0),
          internados: (r.internados ?? 0) + (situacao === 'ALTA' ? 0 : 1),
          pendentes: Math.max(0, (r.pendentes ?? 0) - 1),
          // Entra também na lista de nomes: quem completou espera vê-lo ali junto
          // dos demais, e não só o contador subir.
          gravados_detalhe: [
            ...(r.gravados_detalhe ?? []),
            {
              // Sem o id a linha ficava sem lixeira e com o lápis travado; sem a
              // operadora, numa aba "Sem operadora" que não é onde ele foi gravado.
              id: resposta.internacao_id ?? null,
              operadora_key: resposta.operadora_key ?? null,
              problema: resposta.problema ?? null,
              nome: nome || pendente?.nome || null,
              atendimento: pendente?.atendimento ?? null,
              situacao: situacao === 'ALTA' ? 'ALTA' : 'INTERNADO',
              leito_codigo: pendente?.leito_codigo ?? null,
              // O convênio vem junto: a lista de conferência tem coluna para ele,
              // e sem isto o paciente que o usuário acabou de completar aparecia
              // com um "—" no meio dos vizinhos do mesmo arquivo, como se o censo
              // não tivesse trazido o dado. `senha` não existe em PendenteCenso,
              // então quem foi completado à mão se identifica pelo nome digitado.
              convenio: pendente?.convenio ?? null,
              data_entrada: pendente?.data_entrada ?? null,
              data_alta: pendente?.data_alta ?? null,
            },
          ],
        })),
      }
    })
    invalidarDados()
    setToast(`${nome || 'Paciente'} gravado`)
  }

  // Pacientes que saíram da lista de um arquivo (lixeira ou descarte por
  // convênio), ou que voltaram pelo desfazer, com os números negativos. O placar
  // e o "Desfazer este arquivo" contam pelo resultado daqui, que o cartão
  // sozinho não altera: depois de descartar 92 pacientes, a linha recolhida
  // seguia dizendo "112 internações" e o desfazer do arquivo prometia apagar
  // quem já tinha saído.
  function onPacientesRemovidos(arquivo: string,
                                d: { internados: number; altas: number; criados: number }) {
    setResult((atual) => atual ? {
      ...atual,
      resultados: atual.resultados.map((r) => (r.arquivo !== arquivo ? r : {
        ...r,
        total: Math.max(0, (r.total ?? 0) - d.internados - d.altas),
        internados: Math.max(0, (r.internados ?? 0) - d.internados),
        altas: Math.max(0, (r.altas ?? 0) - d.altas),
        criados: Math.max(0, (r.criados ?? 0) - d.criados),
      })),
    } : atual)
    // A Visão Geral e as listas por hospital também mudaram.
    invalidarDados()
  }

  // Descartado = resolvido sem gravar. Sai da lista de pendentes igual ao gravado:
  // em ambos os casos a decisão já foi tomada e não há mais o que fazer com ele.
  function onDescartado(id: number, nome: string) {
    const pendente = pendentes.find((p) => p.pendencia_id === id)
    setPendentes((lista) => lista.filter((p) => p.pendencia_id !== id))
    // E some do PLACAR do arquivo de origem, como o gravado. O contador
    // `pendentes` é o que mantém o cartão em "aguarda sua decisão" e no topo da
    // lista; sem baixá-lo aqui, o arquivo continuava cobrando uma decisão que o
    // usuário acabou de tomar — descartar é decidir, não adiar.
    //
    // O descartado não entra em `total`/`criados` nem na lista de gravados: ele
    // não foi gravado. O que muda é só a cobrança desaparecer.
    setResult((atual) => {
      const alvo = pendente?.arquivo
      if (!atual || !alvo) return atual
      return {
        ...atual,
        resultados: atual.resultados.map((r) => (r.arquivo !== alvo ? r : {
          ...r,
          pendentes: Math.max(0, (r.pendentes ?? 0) - 1),
        })),
      }
    })
    setToast(`${nome || 'Paciente'} descartado. Não foi gravado`)
  }

  usePageHeader({
    title: 'Envio de Censos',
    subtitle: 'Escolha o hospital e envie os arquivos do censo (PDF, CSV ou Excel).',
  })

  return (
    <>
      <style>{localStyles}</style>
      <div>
        {/* O andamento acontece DENTRO da caixa de arrastar (ver DropZone): a
            caixa troca de conteúdo no lugar onde os arquivos foram soltos, em
            vez de a página ganhar outro bloco em outro canto. */}
        <FormularioEnvio
          operadoras={operadoras}
          hospitaisDaOperadora={hospitaisDaOperadora}
          hospitalEscolhido={hospitalEscolhido}
          carregandoHospitais={hospitaisQ.isLoading}
          operadora={operadora}
          hospital={hospital}
          files={files}
          busy={busy}
          progresso={progresso}
          onTrocarOperadora={trocarOperadora}
          onHospital={trocarHospital}
          onFiles={trocarArquivos}
          onSubmit={processar}
          conferido={conferencia != null}
          onSalvar={() => setConfirmando(true)}
          onCancelarConferencia={() => {
            setConferencia(null)
            setToast('Envio cancelado. Nada foi salvo')
          }}
        />

        {conferencia && (
          <ConferenciaEnvio
            previas={conferencia.previas}
            operadoraEscolhida={operadora}
            operadoras={operadoras}
          />
        )}

        {!conferencia && result && visiveis.length > 0 && (
          <>
            <div className="section-label">Resultado do processamento</div>
            <ResultadoEnvio
              resultados={visiveis}
              pendentes={pendentes.length}
              semHospital={semHospital.length}
              criados={gravados}
              atualizados={atualizados}
              podeDesfazer={Boolean(result.sessao) && gravados > 0}
              desfazendo={revertendo === result.sessao}
              onCompletar={!wizardAberto && aResolver > 0 ? () => setWizardAberto(true) : undefined}
              onDesfazer={() => setConfirmarDesfazer({
                sessao: result.sessao, quantos: gravados, hospital: hospitalEscolhido?.nome,
              })}
              somenteLeitura={somenteLeitura}
              onDesfazerArquivo={(arquivo) => {
                const r = visiveis.find((x) => x.arquivo === arquivo)
                // A cópia de um arquivo distribuído foi salva no hospital dela.
                setConfirmarDesfazer({
                  sessao: result.sessao, arquivo,
                  quantos: r?.criados ?? 0, hospital: r?.hospital_nome || hospitalEscolhido?.nome,
                })
              }}
              desfazendoArquivo={revertendo}
              podeExcluir={podeExcluir}
              operadoras={operadoras}
              onPacientesRemovidos={onPacientesRemovidos}
              onIgnorar={(arquivo) => {
                setIgnorados((lista) => [...lista, arquivo])
                setToast(`${arquivo} ignorado`)
              }}
            />
          </>
        )}
      </div>

      {wizardAberto && result && aResolver > 0 && (
        <WizardComplemento
          sessao={result.sessao}
          arquivosSemHospital={semHospital}
          pendentes={pendentes}
          onArquivoProcessado={onArquivoProcessado}
          onSalvo={onSalvo}
          onDescartado={onDescartado}
          onClose={() => setWizardAberto(false)}
        />
      )}

      {conferencia && confirmando && (
        <ConfirmarEnvio
          previas={conferencia.previas}
          hospitalNome={hospitalEscolhido?.nome || hospital}
          operadoraNome={operadoras.find((o) => o.key === operadora)?.nome}
          operadoras={operadoras}
          hospitaisOpcoes={hospitaisDaOperadora.map((h) => ({ key: h.key, nome: h.nome }))}
          ocupado={busy}
          // Cancelar a confirmação volta à conferência, que continua na tela.
          onCancelar={() => setConfirmando(false)}
          onSalvar={(d) => void salvarConferido(d)}
        />
      )}

      {confirmarDesfazer && (
        <ConfirmarModal
          titulo={confirmarDesfazer.arquivo ? 'Desfazer este arquivo?' : 'Desfazer este envio?'}
          perigo
          confirmar="Apagar e desfazer"
          cancelar="Manter como está"
          ocupado={revertendo === (confirmarDesfazer.arquivo ?? confirmarDesfazer.sessao)}
          onCancelar={() => setConfirmarDesfazer(null)}
          onConfirmar={() => desfazer(confirmarDesfazer.sessao, confirmarDesfazer.arquivo)}
        >
          <div>
            <strong>{confirmarDesfazer.quantos} {plural(confirmarDesfazer.quantos, 'paciente')}</strong>{' '}
            {plural(confirmarDesfazer.quantos, 'criado')}{' '}
            {confirmarDesfazer.arquivo
              ? <>por <strong>{confirmarDesfazer.arquivo}</strong></>
              : 'por este envio'}
            {confirmarDesfazer.hospital && <> em <strong>{confirmarDesfazer.hospital}</strong></>}{' '}
            {plural(confirmarDesfazer.quantos, 'será', 'serão')}{' '}
            {plural(confirmarDesfazer.quantos, 'apagado')}. Esta ação não pode ser desfeita.
          </div>
          <div>
            Pacientes que já existiam antes e foram apenas atualizados{' '}
            <strong>não são apagados</strong>.
            {confirmarDesfazer.arquivo && ' Os outros arquivos deste envio não são afetados.'}
          </div>
        </ConfirmarModal>
      )}

      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </>
  )
}
