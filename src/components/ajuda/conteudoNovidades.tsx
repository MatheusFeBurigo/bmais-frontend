// Conteúdo do módulo "O que há de novo": só as notas de atualização, escritas em
// Chamados > Notas de atualização e publicadas para todos os papéis.
//
// Os cartões fixos de novidades (13/11 a 17/12/2026) saíram em 28/12/2026, a pedido
// do usuário: eles envelheciam no código, e a página deve trazer só as últimas
// alterações. O que cada um explicava continua no módulo da própria tela.
import NotasPublicadas from '../chamados/NotasPublicadas'

export function ModuloNovidades() {
  return <NotasPublicadas />
}
