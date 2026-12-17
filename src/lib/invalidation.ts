// Invalidação de cache centralizada, orientada a EVENTOS de domínio.
//
// Em vez de cada tela decidir quais queryKeys invalidar após uma mutação (fácil
// esquecer uma), declaramos aqui o que cada evento de negócio torna obsoleto.
// As telas só dizem "aconteceu X"; o mapeamento evento→chaves mora num lugar só.

import type { QueryClient } from '@tanstack/react-query'
import { queryRoots, type QueryRoot } from './queryKeys'

// Eventos de domínio que tornam dados derivados obsoletos, e quais raízes de
// query cada um invalida. Adicionar um novo consumidor = adicionar a raiz aqui,
// não caçar invalidateQueries pelas telas.
const EVENTO_INVALIDA: Record<string, QueryRoot[]> = {
  // Upload de censo/relatório recomputa quase tudo que é agregado (inclui o Kanban:
  // novos censos geram pendências e mudam quem está sem relatório).
  dadosAlterados: ['dashboard', 'dashboardOverview', 'diretoria', 'gestor', 'sidebar', 'equipe', 'kanban'],
  // Relatório adicionado a um paciente muda seu status_relatorio → sai das colunas
  // "Sem relatório"/"Vencidos" do Kanban e recomputa os agregados por status.
  // Fora da área, o relatório gasta a autorização (0061): a ficha deixa de
  // mostrar "liberado" e a aba Decididas passa a "usada".
  relatorioAdicionado: ['kanban', 'dashboard', 'dashboardOverview', 'diretoria', 'gestor', 'sidebar',
    'autorizacoes'],
  // Mudança de configuração de operadora/hospital afeta stats e sidebar. Inclui
  // a ficha de cada hospital: sem isso, reabrir a ficha logo após salvar
  // mostrava o valor velho (a query dela guarda cache por 5 min). As regras
  // tambem mudam prazos de relatorio e de censo: quadro e volumetria recontam.
  configuracaoAlterada: ['configuracoes', 'hospital', 'sidebar', 'dashboard', 'dashboardOverview', 'diretoria',
    'kanban', 'volumetria'],
  // Paciente adicionado manualmente entra na contagem de internados → recompõe os
  // agregados operacionais (Visão Geral, panorama, gestor/diretoria) e a sidebar.
  // Cadastrado já com alta, conta nas altas e na permanência: a ficha do hospital
  // e a volumetria também mudam.
  pacienteAdicionado: ['dashboard', 'dashboardOverview', 'gestor', 'diretoria', 'sidebar', 'kanban', 'hospital', 'volumetria'],
  // Visita agendada/desmarcada move o card entre as colunas do quadro e nada
  // mais: agendar NÃO muda status_relatorio nem agregado nenhum (ver a decisão em
  // domain/avaliacao.py), então invalidar dashboard/diretoria aqui seria refetch
  // inútil em cinco telas.
  visitaAgendada: ['kanban'],
  // Alta dada ou desfeita à mão: o paciente entra ou sai da contagem de
  // internados, das filas do quadro e da permanência do hospital.
  altaAlterada: ['dashboard', 'dashboardOverview', 'gestor', 'diretoria', 'sidebar', 'kanban', 'hospital', 'volumetria'],
  // Mudança na equipe (profissionais/escala) afeta a contagem do sidebar.
  equipeAlterada: ['equipe', 'sidebar'],
  // Gestão de usuários (a trilha de auditoria também muda: criar/suspender/apagar).
  usuariosAlterados: ['usuarios', 'auditoria', 'auditoriaResumo'],
  // Lote de censo desfeito (Movimentações): os pacientes que ele criou somem, como
  // num censo processado ao contrário, e a trilha ganha o registro do desfazer.
  loteDesfeito: ['dashboard', 'dashboardOverview', 'diretoria', 'gestor', 'sidebar', 'equipe', 'kanban',
    'hospital', 'volumetria', 'auditoria', 'auditoriaResumo', 'enviosCenso'],
  // Chamado aberto, respondido, encerrado ou reaberto: muda a lista, a conversa
  // e a contagem do aviso no menu. Nada da operação depende de chamado; só o bloco
  // dos chamados no Progresso.
  chamadoAlterado: ['chamados', 'progressoChamados'],
  // Nota escrita, publicada ou tirada do ar: publicar também move o chamado no
  // quadro, avisa quem o abriu e registra a atividade no Progresso.
  notaAlterada: ['notasAtualizacao', 'chamados', 'progressoChamados', 'progressoAtividades'],
}

export type EventoDominio = keyof typeof EVENTO_INVALIDA

/**
 * Invalida todas as queries afetadas por um evento de domínio. O React Query
 * casa por prefixo, então invalidar a raiz cobre todas as variações de filtro.
 */
export function invalidarPorEvento(qc: QueryClient, evento: EventoDominio): void {
  for (const root of EVENTO_INVALIDA[evento]) {
    qc.invalidateQueries({ queryKey: queryRoots[root] })
  }
}
