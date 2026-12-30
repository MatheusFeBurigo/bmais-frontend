// Bloco 2 > App do auditor na Ajuda do portal (14/12/2026, pedido do usuário: "faltou só as telas para o app do
// auditor"). O que o médico e o enfermeiro veem e fazem no App, para quem acompanha pelo portal. Fonte: as telas do App
// e a ajuda que o próprio App tem (Minha conta > Ajuda). Os "como fazer" usam as réplicas de exemplosApp.tsx.
import { Key, Tabela } from './blocos'
import { ComoFazer, Tela } from './replica'
import {
  ReplicaCapeante, ReplicaContas, ReplicaDia, ReplicaFechamento, ReplicaHoje, ReplicaPaciente, ReplicaRelatorio,
  ReplicaSenha, ReplicaSenhas, ReplicaVisitas,
} from './exemplosApp'

interface Props {
  irPara: (id: string) => void
}

const Link = ({ para, irPara, children }: { para: string; irPara: (id: string) => void; children: string }) => (
  <button type="button" className="aj-link" onClick={() => irPara(para)}>{children}</button>
)

/** Largura do celular nas réplicas. */
const CEL = 390

export function ModuloApp({ irPara }: Props) {
  return (
    <>
      <h3>Objetivo</h3>
      <p>
        O App é onde o médico e o enfermeiro auditor recebem e fazem o trabalho: lançam as senhas, fazem o passo deles
        nas contas dos fechamentos, registram o relatório das visitas e cuidam da própria agenda. A B+ acompanha tudo
        pelo portal.
      </p>
      <p>
        No computador, o mesmo App abre com um menu à esquerda e outros nomes: <strong>Meu dia</strong> é Hoje,{' '}
        <strong>Meus fechamentos</strong> é Contas e{' '}
        <strong>Meus pacientes</strong> é Visitas.
      </p>

      <h3>Quem acessa</h3>
      <p>
        O médico e o enfermeiro auditor, cada um com a sua conta. As abas são as mesmas para os dois; nas contas, o
        enfermeiro abre o capeante e faz o consenso, e o médico faz a auditoria médica. A diretoria, a gestão, a
        coordenação técnica e o administrador podem abrir o App para ver como o auditor vê, sem lançar nada.
      </p>

      <h3>As abas do App</h3>
      <Tabela cabecalho={['Aba', 'O que tem', 'Quem vê']} larguras={['120px', undefined, '170px']}>
        <tr><Key>Hoje</Key><td>O que precisa dele agora: os números do dia, <strong>Fazer agora</strong> (documentos, senhas, contas e pacientes que precisam de relatório), as visitas e os fechamentos de hoje e os avisos recentes.</td><td>Médico e enfermeiro</td></tr>
        <tr><Key>Validação de senhas</Key><td>As senhas dos hospitais de senha da agenda dele: <strong>Para lançar</strong>, pelo prazo, e <strong>Lançadas hoje</strong>.</td><td>Médico e enfermeiro</td></tr>
        <tr><Key>Contas</Key><td>Os fechamentos de conta em <strong>Hoje</strong> e <strong>Semana</strong>, cada conta com o passo que espera por ele.</td><td>Médico e enfermeiro</td></tr>
        <tr><Key>Visitas</Key><td>A carteira de pacientes nos hospitais de visita, em grupos de situação. A ficha do paciente abre <strong>Registrar relatório</strong>.</td><td>Médico e enfermeiro</td></tr>
        <tr><Key>Meu mês</Key><td>A produção do mês: senhas, contas e visitas por semana, o prazo das senhas, os hospitais onde mais trabalhou e a situação dos documentos.</td><td>Médico e enfermeiro</td></tr>
      </Tabela>
      <p>
        No topo, o calendário abre <strong>Minha agenda</strong> e o sino junta os avisos, que ficam 3 dias. A letra do
        nome abre <strong>Minha conta</strong>: os dados e documentos, as configurações e a ajuda do App.
      </p>

      <h3>No dia a dia</h3>
      <ComoFazer
        titulo="Ver o que o auditor tem para fazer hoje"
        passos={[
          { n: 1, titulo: 'Agenda, sino e conta', corpo: <>O calendário abre <strong>Minha agenda</strong>; o número são os pacientes da visita de hoje ainda sem relatório. O sino junta os avisos: relatório aprovado, documento pedido, resposta da ausência, lembrete do escritório e outros.</> },
          { n: 2, titulo: 'Os números do dia', corpo: <>Quantas senhas faltam lançar e quantas contas esperam o passo dele. O toque leva à aba.</> },
          { n: 3, titulo: 'Fazer agora', corpo: <>Em partes que abrem com um toque: documentos, senhas, contas e pacientes que precisam de relatório. A primeira com pendência já vem aberta. Mais abaixo ficam as visitas e os fechamentos de hoje e os avisos recentes.</> },
          { n: 4, titulo: 'As abas', corpo: <>Hoje, Validação de senhas, Contas, Visitas e Meu mês, com o número do que está pendente em cada uma. Arrastar o dedo para o lado também troca de aba.</> },
        ]}
      >
        <Tela nome="App · Hoje" largura={CEL} descricao="A aba Hoje de uma médica auditora, com as senhas abertas em Fazer agora.">
          <ReplicaHoje marcas={{ topo: 1, resumo: 2, fazer: 3, abas: 4 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Registrar o relatório de uma visita"
        passos={[
          { n: 1, titulo: 'Abra Visitas, em Visitar', corpo: <><strong>Visitar</strong> tem quem precisa de relatório e quem vence em breve. <strong>Aprovação</strong> mostra os relatórios com a coordenação; <strong>Todos</strong>, a carteira inteira. Com visita agendada para hoje, aparece também <strong>Hoje</strong>.</> },
          { n: 2, titulo: 'Busque ou filtre', corpo: <>Por paciente, senha ou hospital. O botão no fim da busca filtra por hospital, situação, dias de atraso e operadora.</> },
          { n: 3, titulo: 'Toque no paciente', corpo: <>A lista vem em grupos que abrem e fecham: atualizar registros após a visita, precisam de relatório, vencem em breve, aguardando aprovação e em dia. O prazo entre um relatório e outro segue a regra de cada operadora.</> },
          { n: 4, titulo: 'Confira a ficha', corpo: <>Os dados da internação, os prazos (dias internado, última visita aprovada, próximo vencimento) e os relatórios anteriores, com a situação de cada um.</> },
          { n: 5, titulo: 'Toque em Registrar relatório', corpo: <>Com um relatório ainda aguardando aprovação, o botão vira <strong>Registrar outro relatório</strong>; depois de uma recusa, <strong>Registrar novo relatório</strong>.</> },
          { n: 6, titulo: 'Siga os 6 passos', corpo: <>Um por vez. <strong>Relatório de visita</strong> e <strong>Quadro clínico</strong> são obrigatórios; <strong>Quadro de internação</strong>, <strong>No período</strong> e <strong>Prorrogar</strong> são opcionais. O último é <strong>Revisar e enviar</strong>.</> },
          { n: 7, titulo: 'Escreva o que viu', corpo: <>Evolução, conduta e se mantém critério de internação. Os CIDs do último relatório aprovado já vêm preenchidos; o CID vai como sugestão, e a coordenação técnica confirma na aprovação.</> },
          { n: 8, titulo: 'Continue até enviar', corpo: <>Em Revisar e enviar, <strong>Enviar para aprovação</strong>. O paciente passa para Aprovação, e o aviso chega no sino quando a coordenação técnica aprovar, aprovar com ajuste ou recusar.</> },
        ]}
      >
        <>
          <Tela nome="App · Visitas" largura={CEL} descricao="A aba Visitas em Visitar: os pacientes em grupos de situação.">
            <ReplicaVisitas marcas={{ filtro: 1, busca: 2, paciente: 3 }} />
          </Tela>
          <Tela nome="App · Paciente" largura={CEL} descricao="A ficha que abre ao tocar no paciente, com o botão Registrar relatório embaixo.">
            <ReplicaPaciente marcas={{ ficha: 4, registrar: 5 }} />
          </Tela>
          <Tela nome="App · Registrar relatório" largura={CEL} descricao="O relatório no passo 2 de 6, Quadro clínico, já preenchido.">
            <ReplicaRelatorio marcas={{ trilha: 6, texto: 7, continuar: 8 }} />
          </Tela>
        </>
      </ComoFazer>

      <ComoFazer
        titulo="Validar e lançar uma senha"
        passos={[
          { n: 1, titulo: 'Para lançar, pelo prazo', corpo: <>As senhas dos hospitais de senha da agenda dele, em grupos: saíram do portal, passaram do prazo da B+, perto do prazo e no prazo. As perdidas (passaram do prazo da operadora) ficam no fim, fechadas. <strong>Lançadas hoje</strong> mostra o que ele já lançou.</> },
          { n: 2, titulo: 'Validei, na própria linha', corpo: <>Para a senha que ele já validou no portal da operadora. O App confirma com a hora travada, que não muda depois, e oferece anexar o comprovante. <strong>Selecionar</strong> valida várias de uma vez.</> },
          { n: 3, titulo: 'Ou toque na linha', corpo: <>Abre a senha, com os prazos, o paciente e o que aconteceu com ela.</> },
          { n: 4, titulo: 'Senha fora da lista', corpo: <><strong>Lançar senha</strong> registra uma senha validada ou cancelada no portal que ainda não está na lista.</> },
          { n: 5, titulo: 'Confira os prazos', corpo: <>O prazo da B+ conta da solicitação. Depois do prazo da operadora, a senha fica perdida: ainda dá para lançar, mas o lançamento fica marcado.</> },
          { n: 6, titulo: 'Validei ou Cancelei', corpo: <><strong>Cancelei</strong> pede o motivo. Lançada, a senha sai de Para lançar e vai para Lançadas hoje, no App e no portal.</> },
        ]}
      >
        <>
          <Tela nome="App · Validação de senhas" largura={CEL} descricao="A aba Validação de senhas em Para lançar: a que vence primeiro no topo.">
            <ReplicaSenhas marcas={{ abas: 1, validei: 2, linha: 3, lancar: 4 }} />
          </Tela>
          <Tela nome="App · Senha" largura={CEL} descricao="A senha que vence em menos de 4 horas, ainda sem lançamento.">
            <ReplicaSenha marcas={{ prazos: 5, lancar: 6 }} />
          </Tela>
        </>
      </ComoFazer>

      <ComoFazer
        titulo="Fazer o passo de uma conta num fechamento"
        passos={[
          { n: 1, titulo: 'Contas abre em Hoje', corpo: <>Os fechamentos do dia, um bloco por hospital. <strong>Semana</strong> mostra os da semana, com setas para as outras.</> },
          { n: 2, titulo: 'O fechamento', corpo: <>Hospital, hora e operadora; se ele vai como médico ou enfermeiro, com quem, e quantas contas já fecharam. O toque no título abre o fechamento.</> },
          { n: 3, titulo: 'O botão do passo', corpo: <>Cada conta mostra o passo que espera por ele: <strong>Triar</strong>, <strong>Capeante</strong>, <strong>Auditar</strong>, <strong>Consenso</strong> ou <strong>Lançar</strong>. As outras dizem em que pé estão. Na triagem ele escolhe auditar, devolver ao hospital (com o motivo), dispensar pela regra ou enviar para a coordenação.</> },
          { n: 4, titulo: 'Conta que não está na lista', corpo: <><strong>Cadastrar conta</strong>, para o médico ou o enfermeiro. Ele digita a senha; se ela não estiver no sistema, informa o paciente e a entrada, e a conta é cadastrada na hora. Embaixo, o lote de pronto socorro ou ambulatório.</> },
          { n: 5, titulo: 'Preencha o capeante', corpo: <>Acomodação, valor apresentado, glosa de enfermagem e diárias. Com glosa, aparece a justificativa.</> },
          { n: 6, titulo: 'Envie ao médico', corpo: <>A conta vai para a auditoria médica e depois volta ao enfermeiro, para o consenso com o hospital. Conta de alto custo, no fim, fica pausada até a coordenação liberar.</> },
        ]}
      >
        <>
          <Tela nome="App · Contas" largura={CEL} descricao="A aba Contas em Hoje, vista pelo enfermeiro: duas contas esperam o passo dele.">
            <ReplicaContas marcas={{ dia: 1, fechamento: 2, passo: 3, pelaSenha: 4 }} />
          </Tela>
          <Tela nome="App · Abrir o capeante" largura={CEL} descricao="A folha que abre pelo botão Capeante, preenchida.">
            <ReplicaCapeante marcas={{ campos: 5, enviar: 6 }} />
          </Tela>
        </>
      </ComoFazer>

      <ComoFazer
        titulo="Confirmar um fechamento ou avisar que não estará disponível"
        passos={[
          { n: 1, titulo: 'Toque no dia, em Minha agenda', corpo: <>Minha agenda abre pelo calendário do topo. O dia mostra os fechamentos, os compromissos que a B+ marcou e as visitas agendadas; ali ele também agenda a visita a um hospital da carteira.</> },
          { n: 2, titulo: 'Toque no fechamento', corpo: <>Abre o fechamento. O que ainda não foi confirmado diz <strong>confirme a data</strong>. Em Contas, na Semana, o Confirmar fica na própria linha.</> },
          { n: 3, titulo: 'Ou: Não estarei disponível', corpo: <>Só neste dia ou toda semana nesse dia, com observação opcional. A coordenação aprova ou recusa, e a resposta chega no sino; até lá ele segue na agenda e pode cancelar em <strong>Meus pedidos</strong>. Para não ir hoje, só falando com a coordenação.</> },
          { n: 4, titulo: 'Confirmar', corpo: <>Confirma que vai. Se a B+ remarcar, ele confirma de novo; remarcado e cancelado chegam no sino.</> },
          { n: 5, titulo: 'Ou: Pedir troca', corpo: <>Com o motivo: dois fechamentos no mesmo dia, conflito com outro hospital ou imprevisto pessoal. A coordenação nomeia quem vai.</> },
        ]}
      >
        <>
          <Tela nome="App · Minha agenda" largura={CEL} descricao="O dia 17/12 aberto em Minha agenda: um fechamento a confirmar.">
            <ReplicaDia marcas={{ dia: 1, fechamento: 2, ausencia: 3 }} />
          </Tela>
          <Tela nome="App · Fechamento" largura={CEL} descricao="O fechamento de quinta, ainda sem confirmação.">
            <ReplicaFechamento marcas={{ confirmar: 4, troca: 5 }} />
          </Tela>
        </>
      </ComoFazer>

      <h3>No portal</h3>
      <p>
        O que o auditor faz no App aparece no portal: os lançamentos de senha em{' '}
        <Link para="senhas" irPara={irPara}>Validação de senhas</Link>, as confirmações e as trocas em{' '}
        <Link para="fechamentos" irPara={irPara}>Fechamentos</Link>, e os documentos e os pedidos de ausência em{' '}
        <Link para="auditores" irPara={irPara}>Auditores</Link>. O relatório enviado vai para a aprovação da coordenação
        técnica.
      </p>
    </>
  )
}
