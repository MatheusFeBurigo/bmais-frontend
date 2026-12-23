// Conteúdo dos módulos do Bloco 2 (20/12/2026, pedido do usuário): Auditores,
// Agenda de serviços, Fechamentos e Senhas, na ordem do menu.
//
// As quatro telas são só do administrador até o módulo ser apresentado, e a Ajuda
// segue a mesma regra (catalogo.tsx e acessoAjuda.ts). Por isso as novidades do
// Bloco 2 continuam fora de "O que há de novo", que todos os papéis leem.
//
// O texto descreve o que a tela do portal faz hoje. Ao mudar uma tela, mudar aqui.
import { Callout, Chip, Key, Tabela } from './blocos'
import { ComoFazer, Tela } from './replica'
import {
  EstilosModulo2, ReplicaAgendaServicos, ReplicaAprovarAusencia, ReplicaCadastrarSenha, ReplicaContagem,
  ReplicaDocumentacao, ReplicaFechamentos, ReplicaLancarFechamento, ReplicaLancarPosto, ReplicaListaAuditores,
  ReplicaLotes, ReplicaParaDecidir, ReplicaReceber, ReplicaRecusarDocumento, ReplicaSenhas, ReplicaSolicitar,
  ReplicaTrocarPosto, ReplicaTrocarQuemVai,
} from './exemplosModulo2'

interface Props {
  irPara: (id: string) => void
}

function Ir({ para, irPara, children }: Props & { para: string; children: string }) {
  return <button type="button" className="aj-link" onClick={() => irPara(para)}>{children}</button>
}

function QuemAcessa({ children }: { children?: string }) {
  return (
    <>
      <h3>Quem acessa</h3>
      <p>
        Por enquanto, só o administrador, como nas demais telas do Bloco 2. Os outros perfis não
        veem a tela nem este capítulo da Ajuda.{children && <> {children}</>}
      </p>
    </>
  )
}

// ── Auditores ────────────────────────────────────────────────────────────

export function ModuloAuditores({ irPara }: Props) {
  return (
    <>
      <EstilosModulo2 />
      <h3>Objetivo</h3>
      <p>
        Reunir o que a B+ precisa saber e decidir sobre cada médico e enfermeiro auditor: os{' '}
        <strong>documentos</strong>, os <strong>pedidos de ausência</strong>, os serviços que ele
        faz e o cadastro. O que o auditor envia ou pede pelo App chega aqui para ser aprovado ou
        recusado.
      </p>

      <QuemAcessa>O auditor acompanha os documentos e os pedidos dele pelo App.</QuemAcessa>

      <h3>Como a lista se organiza</h3>
      <p>
        Os quadros do topo contam e filtram: clique num deles para ver só aqueles auditores e clique
        de novo para voltar.
      </p>
      <Tabela cabecalho={['Quadro', 'Quem aparece']} larguras={['200px']}>
        <tr><Key>Auditores</Key><td>Todos os auditores ativos. Clicar aqui limpa o filtro.</td></tr>
        <tr><Key>Com pendência</Key><td>Quem tem documento faltando ou vencido.</td></tr>
        <tr><Key>Decisões pendentes</Key><td>Quem tem documento enviado pelo App para aprovar ou ausência a decidir.</td></tr>
        <tr><Key>Vencem em 60 dias</Key><td>Quem tem documento perto de vencer e nenhuma pendência maior.</td></tr>
        <tr><Key>Sem documento pedido</Key><td>Quem ainda não recebeu nenhum pedido de documento.</td></tr>
      </Tabela>
      <p>
        Abaixo ficam o filtro por <strong>Médicos</strong> ou <strong>Enfermeiros</strong> e a busca
        por nome. Clicar na linha ou em <strong>Abrir</strong> leva à ficha do auditor.
      </p>

      <h3>O que há na ficha</h3>
      <Tabela cabecalho={['Parte', 'O que mostra']} larguras={['200px']}>
        <tr><Key>Para decidir</Key><td>Os documentos enviados pelo App e as ausências que esperam resposta.</td></tr>
        <tr><Key>Documentação</Key><td>Cada documento do auditor e da empresa dele, com a situação, o arquivo e a validade.</td></tr>
        <tr><Key>Ausências decididas</Key><td>Os pedidos já respondidos ou cancelados, dos últimos 30 dias em diante.</td></tr>
        <tr><Key>Histórico dos documentos</Key><td>Cada pedido e cada arquivo recebido, inclusive os anteriores.</td></tr>
        <tr><Key>Serviços e produção</Key><td>Os serviços dele e o que produziu no mês: pacientes visitados, senhas lançadas e contas finalizadas.</td></tr>
        <tr><Key>Hospitais e serviços</Key><td>Onde ele atende hoje. Para mudar, use a <Ir para="agenda-de-servicos" irPara={irPara}>Agenda de serviços</Ir>.</td></tr>
        <tr><Key>Cadastro e contrato</Key><td>Registro no conselho, UF, empresa e CNPJ; número, remuneração e datas do contrato. O botão <strong>Editar</strong> de cada parte abre os campos.</td></tr>
      </Tabela>

      <h3>Situação dos documentos</h3>
      <Tabela cabecalho={['Situação', 'O que significa']} larguras={['200px']}>
        <tr><td><Chip tom="critical">Falta enviar</Chip></td><td>Foi pedido e o arquivo ainda não chegou, ou foi recusado e precisa ser mandado de novo.</td></tr>
        <tr><td><Chip tom="warn">Aguardando aprovação</Chip></td><td>O auditor enviou pelo App e falta a B+ conferir.</td></tr>
        <tr><td><Chip tom="positive">Em dia</Chip></td><td>Aprovado e dentro da validade, ou sem validade.</td></tr>
        <tr><td><Chip tom="warn">Vence em breve</Chip></td><td>Vence em até 60 dias. É a hora de pedir o novo.</td></tr>
        <tr><td><Chip tom="critical">Vencido</Chip></td><td>A validade já passou.</td></tr>
      </Tabela>
      <Callout tipo="info" titulo="Documentação padrão">
        Todo auditor novo já começa com a documentação padrão pedida, a dele e a da empresa. Não é
        preciso solicitar um por um: os documentos aparecem como <strong>Falta enviar</strong> na
        ficha e no App.
      </Callout>

      <h3>Passo a passo</h3>
      <ComoFazer
        titulo="Aprovar ou recusar um documento"
        passos={[
          { n: 1, titulo: 'Clique em Decisões pendentes', corpo: <>A lista passa a mostrar só quem espera uma resposta da B+.</> },
          { n: 2, titulo: 'Abra a ficha do auditor', corpo: <>A coluna <strong>Decisões</strong> diz quantos documentos e quantas ausências há para cada um.</> },
          { n: 3, titulo: 'Clique em Conferir', corpo: <>Baixa o arquivo enviado. Compare com a validade informada, que aparece ao lado.</> },
          { n: 4, titulo: 'Está certo? Aprovar', corpo: <>Depois da confirmação, o documento passa a valer na ficha e no App.</> },
          { n: 5, titulo: 'Tem problema? Recusar', corpo: <>O documento volta a <strong>Falta enviar</strong>. Dá para recusar também um documento já aprovado, pela linha dele na Documentação.</> },
          { n: 6, titulo: 'Escreva o motivo da recusa', corpo: <>É obrigatório. O auditor lê no App exatamente o que você escrever, então diga o que ele precisa corrigir.</> },
        ]}
      >
        <Tela nome="Auditores" largura={1080} descricao="Ana Clara Souza tem um documento e uma ausência esperando decisão.">
          <ReplicaListaAuditores marcas={{ decisoes: 1, abrir: 2 }} />
        </Tela>
        <Tela nome="Auditores" largura={960} descricao="Ficha de Ana Clara Souza, no cartão Para decidir.">
          <ReplicaParaDecidir marcas={{ conferir: 3, aprovar: 4, recusar: 5 }} />
        </Tela>
        <Tela nome="Recusar documento" largura={520} descricao="O motivo vai para o App do auditor.">
          <ReplicaRecusarDocumento marcas={{ motivo: 6 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Pedir documentos a um auditor"
        passos={[
          { n: 1, titulo: 'Na ficha, clique em Solicitar documentos', corpo: <>Para pedir um só, use o <strong>⋮</strong> da linha dele na Documentação.</> },
          { n: 2, titulo: 'Ou peça outro documento', corpo: <><strong>Pedir outro documento</strong> serve para o que não está na documentação padrão. Digite o nome e marque se ele vence. O nome fica salvo e aparece em Solicitar documentos, para pedir a outros auditores.</> },
          { n: 3, titulo: 'Marque o que precisa', corpo: <>Da documentação padrão, já vem marcado o que nunca foi pedido ou está vencido. O que já está pedido não pode ser marcado de novo. Marcar um documento em dia é pedir a renovação.</> },
          { n: 4, titulo: 'Escreva a observação', corpo: <>O auditor vê no App. Ela é obrigatória quando você pede de novo um documento que já tem arquivo.</> },
          { n: 5, titulo: 'Clique em Solicitar', corpo: <>Cada documento fica como <strong>Falta enviar</strong> até o arquivo chegar. Numa renovação, o arquivo anterior continua no histórico.</> },
        ]}
      >
        <Tela nome="Auditores" largura={960} descricao="Documentação na ficha de Paulo Mendes.">
          <ReplicaDocumentacao marcas={{ solicitar: 1, outro: 2 }} />
        </Tela>
        <Tela nome="Solicitar documentos" largura={560} descricao="Renovação da certidão, com a observação para o auditor.">
          <ReplicaSolicitar marcas={{ documentos: 3, observacao: 4, solicitar: 5 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Registrar um documento que chegou por fora do App"
        passos={[
          { n: 1, titulo: 'No ⋮ da linha, Registrar recebido pela B+', corpo: <>Se o documento já tem arquivo, a opção se chama <strong>Registrar nova versão recebida</strong>. No mesmo menu, <strong>Cancelar pedido</strong> tira o documento das pendências.</> },
          { n: 2, titulo: 'Escolha o arquivo', corpo: <>PDF ou foto, de até 25 MB.</> },
          { n: 3, titulo: 'Informe a validade', corpo: <>É obrigatória nos documentos que vencem, como a anuidade ou certidão do conselho.</> },
          { n: 4, titulo: 'Clique em Registrar', corpo: <>O que a B+ registra já entra aprovado e atende o pedido em aberto.</> },
        ]}
      >
        <Tela nome="Auditores" largura={960} descricao="Menu ⋮ aberto na linha do currículo, que falta enviar.">
          <ReplicaDocumentacao marcas={{ receber: 1 }} />
        </Tela>
        <Tela nome="Registrar documento recebido" largura={520} descricao="Currículo recebido por e-mail.">
          <ReplicaReceber marcas={{ arquivo: 2, validade: 3, registrar: 4 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Decidir um pedido de ausência"
        passos={[
          { n: 1, titulo: 'Veja o dia e os fechamentos', corpo: <>O pedido vem do App, com a observação do auditor, se ele escreveu. A linha mostra os fechamentos de contas que ele tem no dia. Enquanto o pedido espera, ele continua na agenda.</> },
          { n: 2, titulo: 'Para negar, Recusar', corpo: <>Pede o motivo, que o auditor vê no App. Ele continua na agenda daquele dia.</> },
          { n: 3, titulo: 'Para aceitar, Aprovar', corpo: <>Abre a confirmação com o que vai mudar.</> },
          { n: 4, titulo: 'Confira os fechamentos afetados', corpo: <>Cada um vira <strong>Troca pedida</strong>. Depois de aprovar, vá a <strong>Fechamentos</strong> e nomeie quem vai no lugar: isso não é automático.</> },
          { n: 5, titulo: 'Confirme em Aprovar', corpo: <>O auditor recebe a resposta no App. A partir daí, ele não pode ser nomeado para fechamentos naquele dia.</> },
        ]}
      >
        <Tela nome="Auditores" largura={960} descricao="Pedido de ausência de Ana Clara Souza para 16/12.">
          <ReplicaParaDecidir marcas={{ ausencia: 1, recusarAusencia: 2, aprovarAusencia: 3 }} />
        </Tela>
        <Tela nome="Aprovar ausência" largura={520} descricao="A confirmação lista os fechamentos que ficam sem ela.">
          <ReplicaAprovarAusencia marcas={{ fechamentos: 4, aprovar: 5 }} />
        </Tela>
      </ComoFazer>
      <Callout tipo="caution" titulo="Ausência que se repete toda semana">
        No App, o auditor pode pedir o mesmo dia <strong>todas as semanas</strong>. Esta tela ainda
        não mostra essa diferença: aparece só o primeiro dia, e aprovar vale para todas as semanas
        seguintes, até ele encerrar a repetição. Na dúvida, confirme com o auditor antes de aprovar.
      </Callout>
    </>
  )
}

// ── Agenda de serviços ───────────────────────────────────────────────────

export function ModuloAgendaServicos({ irPara }: Props) {
  return (
    <>
      <EstilosModulo2 />
      <h3>Objetivo</h3>
      <p>
        Dizer onde cada auditor atende. Cada linha é um <strong>posto</strong>: um auditor, num
        hospital, para uma operadora, num serviço, de um dia até outro. É daqui que saem os
        hospitais que ele vê no App.
      </p>

      <QuemAcessa>O auditor vê os postos dele no App, a partir do primeiro dia de cada um.</QuemAcessa>

      <h3>Os serviços</h3>
      <Tabela cabecalho={['Serviço', 'Para que serve o posto']} larguras={['170px']}>
        <tr><Key>Senhas</Key><td>Validação de senha. O auditor do posto é o titular que recebe as senhas do hospital, em <Ir para="senhas" irPara={irPara}>Validação de senhas</Ir>. É o único serviço com <strong>tipo de dia</strong>.</td></tr>
        <tr><Key>Contas</Key><td>Análise de conta. Só hospital com este posto aparece para lançar em <Ir para="fechamentos" irPara={irPara}>Fechamentos</Ir>, com o médico e o enfermeiro já sugeridos.</td></tr>
        <tr><Key>Visitas</Key><td>Auditoria concorrente. Define a carteira de pacientes do auditor no App.</td></tr>
        <tr><Key>Ambulatório e Pronto-socorro</Key><td>Registram quem atende esses serviços no hospital.</td></tr>
      </Tabela>

      <h3>Como a tela se organiza</h3>
      <ul>
        <li><strong>Vigentes</strong> são os postos que valem hoje, <strong>Vão começar</strong> os
          que têm data futura e <strong>Encerrados</strong> os que já terminaram. Cada aba mostra a
          contagem.</li>
        <li>Os filtros por serviço e por auditor e a busca por hospital, operadora ou auditor se
          somam.</li>
        <li>Na coluna <strong>Período</strong>, <strong>desde antes da agenda</strong> marca o posto
          que já existia quando a agenda foi criada, e <strong>sem data de fim</strong>, o que vale
          até alguém encerrar.</li>
        <li>A etiqueta <strong>Cadastro inativo</strong> avisa que o auditor do posto foi desativado:
          troque ou encerre.</li>
      </ul>

      <h3>Passo a passo</h3>
      <ComoFazer
        titulo="Lançar um posto"
        passos={[
          { n: 1, titulo: 'Clique em Lançar posto', corpo: <>No alto da tela.</> },
          { n: 2, titulo: 'Escolha o hospital e a operadora', corpo: <>Aparecem só as operadoras que o hospital atende, conforme o cadastro em Operações.</> },
          { n: 3, titulo: 'Escolha o serviço', corpo: <>Um posto por serviço. Se o auditor faz Senhas e Contas no mesmo hospital, são dois postos.</> },
          { n: 4, titulo: 'No serviço Senhas, diga o tipo de dia', corpo: <><strong>Dia útil</strong>, <strong>Fim de semana e feriado</strong> ou <strong>Todos os dias</strong>. Se quem valida no fim de semana é outra pessoa, lance um posto para cada tipo.</> },
          { n: 5, titulo: 'Escolha o médico, o enfermeiro ou os dois', corpo: <>Com os dois, são criados dois postos iguais, um para cada.</> },
          { n: 6, titulo: 'Informe o período', corpo: <>Sem o último dia, o posto vale até ser encerrado.</> },
          { n: 7, titulo: 'Clique em Lançar', corpo: <>Se o auditor já está nesse posto, a tela avisa e nada é gravado: para mudar as datas, use Encerrar ou Trocar.</> },
        ]}
      >
        <Tela nome="Agenda de serviços" largura={1040} descricao="Postos vigentes, com o botão Lançar posto.">
          <ReplicaAgendaServicos marcas={{ lancar: 1 }} />
        </Tela>
        <Tela nome="Lançar posto" largura={580} descricao="Um posto de Senhas em dia útil, de dezembro a janeiro.">
          <ReplicaLancarPosto marcas={{ hospital: 2, servico: 3, tipoDia: 4, quem: 5, periodo: 6, lancar: 7 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Trocar o auditor ou encerrar o posto"
        passos={[
          { n: 1, titulo: 'Entra outra pessoa? Trocar', corpo: <>O médico só troca por médico, e o enfermeiro, por enfermeiro.</> },
          { n: 2, titulo: 'Ninguém entra no lugar? Encerrar', corpo: <>Informe o último dia. Depois dele o posto sai do App do auditor e vai para <strong>Encerrados</strong>.</> },
          { n: 3, titulo: 'Escolha quem entra', corpo: <>A lista traz só auditores ativos do mesmo tipo.</> },
          { n: 4, titulo: 'Diga a partir de quando', corpo: <>Quem está no posto fica até a véspera. Se o posto tem data de fim, quem entra herda essa data.</> },
          { n: 5, titulo: 'Clique em Trocar', corpo: <>Nenhum registro se perde: o período de quem saiu fica em Encerrados.</> },
        ]}
      >
        <Tela nome="Agenda de serviços" largura={1040} descricao="As ações ficam no fim de cada linha.">
          <ReplicaAgendaServicos marcas={{ trocar: 1, encerrar: 2 }} />
        </Tela>
        <Tela nome="Trocar médico" largura={520} descricao="Renata Alves entra no lugar de Paulo Mendes em 15/12.">
          <ReplicaTrocarPosto marcas={{ quem: 3, dia: 4, trocar: 5 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Desfazer um posto que ainda não começou"
        passos={[
          { n: 1, titulo: 'Em Vão começar, clique em Desfazer', corpo: <>O posto sai da agenda depois da confirmação. Só vale antes do primeiro dia; depois disso, o botão passa a ser <strong>Encerrar</strong>.</> },
        ]}
      >
        <Tela nome="Agenda de serviços" largura={1040} descricao="Aba Vão começar, com um posto marcado para janeiro.">
          <ReplicaAgendaServicos aba="futuro" marcas={{ desfazer: 1 }} />
        </Tela>
      </ComoFazer>

      <Callout tipo="info" titulo="Também em Operações">
        Os postos de um auditor podem ser mudados pela ficha dele em{' '}
        <Ir para="operacoes" irPara={irPara}>Operações</Ir>, na parte <strong>Hospitais e
        serviços</strong>. É a mesma agenda: o que muda lá aparece aqui. Use Operações para cuidar de
        uma pessoa e esta tela para ver todos os hospitais juntos.
      </Callout>
    </>
  )
}

// ── Fechamentos ──────────────────────────────────────────────────────────

export function ModuloFechamentos({ irPara }: Props) {
  return (
    <>
      <EstilosModulo2 />
      <h3>Objetivo</h3>
      <p>
        Organizar os dias em que cada hospital fecha contas e <strong>quem vai a cada um</strong>: um
        médico e um enfermeiro. O hospital manda a data, a B+ lança aqui e a dupla confirma pelo App.
      </p>

      <QuemAcessa>O médico e o enfermeiro nomeados veem o fechamento no App, na aba Contas.</QuemAcessa>

      <h3>Como a tela se organiza</h3>
      <p>
        A agenda mostra uma semana por vez: <strong>Esta semana</strong>, <strong>Próxima
        semana</strong> e <strong>Daqui a duas</strong>. Os fechamentos vêm por dia e hora, e dá para
        filtrar por operadora. A coluna <strong>Contas</strong> diz quantas já fecharam e resume os
        lotes lançados.
      </p>
      <Tabela cabecalho={['Situação da pessoa', 'O que significa']} larguras={['220px']}>
        <tr><td><Chip tom="neutral">Aguardando confirmação</Chip></td><td>Foi nomeada e ainda não respondeu no App.</td></tr>
        <tr><td><Chip tom="positive">Confirmado</Chip></td><td>Confirmou a data pelo App; embaixo, quando.</td></tr>
        <tr><td><Chip tom="critical">Troca pedida</Chip></td><td>Pediu para não ir, com o motivo, ou teve a ausência aprovada. Falta nomear outra pessoa.</td></tr>
        <tr><td><Chip tom="critical">Sem médico / Sem enfermeiro</Chip></td><td>Ninguém foi nomeado para o papel.</td></tr>
      </Tabela>

      <h3>Passo a passo</h3>
      <ComoFazer
        titulo="Lançar um fechamento"
        passos={[
          { n: 1, titulo: 'Clique em Lançar fechamento', corpo: <>No alto da tela.</> },
          { n: 2, titulo: 'Escolha o hospital e a operadora', corpo: <>A lista traz só quem tem posto de <strong>Contas</strong> na Agenda de serviços. Se o hospital não aparece, lance o posto lá primeiro.</> },
          { n: 3, titulo: 'Informe a data e a hora', corpo: <>De hoje em diante. Não pode haver dois fechamentos do mesmo hospital e operadora no mesmo dia e hora.</> },
          { n: 4, titulo: 'Confira o médico e o enfermeiro', corpo: <>Vêm sugeridos os do posto. Dá para deixar um deles em branco e nomear depois. Quem tem ausência aprovada no dia não pode ser nomeado.</> },
          { n: 5, titulo: 'Clique em Lançar', corpo: <>Os dois recebem no App o pedido para confirmar a data.</> },
        ]}
      >
        <Tela nome="Fechamentos" largura={1120} descricao="A semana atual, com dois fechamentos.">
          <ReplicaFechamentos marcas={{ lancar: 1 }} />
        </Tela>
        <Tela nome="Lançar fechamento" largura={560} descricao="Fechamento da CarePlus no Hospital Santa Clara.">
          <ReplicaLancarFechamento marcas={{ par: 2, data: 3, quem: 4, lancar: 5 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Resolver uma troca pedida ou cancelar"
        passos={[
          { n: 1, titulo: 'Veja quem pediu troca e por quê', corpo: <>O motivo aparece embaixo da etiqueta. <strong>Ausência aprovada</strong> quer dizer que o pedido de ausência dele foi aceito em Auditores.</> },
          { n: 2, titulo: 'Clique em Trocar médico ou Trocar enfermeiro', corpo: <>Funciona também sem pedido de troca, para nomear quem falta ou mudar a dupla.</> },
          { n: 3, titulo: 'O hospital desmarcou? Cancelar', corpo: <>O fechamento sai do App de quem ia e continua na agenda, riscado. Não dá para cancelar depois que alguma conta foi aberta. Trocar e Cancelar valem até o dia do fechamento.</> },
          { n: 4, titulo: 'Escolha quem vai', corpo: <>A confirmação e o pedido de troca anteriores são apagados: quem entra confirma do zero. <strong>Ninguém</strong> deixa o papel vazio.</> },
          { n: 5, titulo: 'Clique em Trocar', corpo: <>O novo nomeado recebe o aviso no App.</> },
        ]}
      >
        <Tela nome="Fechamentos" largura={1120} descricao="Ana Clara Souza não vai no dia 16/12: falta nomear outro enfermeiro.">
          <ReplicaFechamentos marcas={{ situacao: 1, trocar: 2, cancelar: 3 }} />
        </Tela>
        <Tela nome="Trocar enfermeiro" largura={520} descricao="Marcos Tavares assume o fechamento.">
          <ReplicaTrocarQuemVai marcas={{ quem: 4, trocar: 5 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Lançar um lote de pronto socorro ou ambulatório"
        passos={[
          { n: 1, titulo: 'Na linha do fechamento, clique em Lotes', corpo: <>O lote é um capeante só para vários atendimentos. O botão aparece em todo fechamento não cancelado, inclusive nos que já passaram.</> },
          { n: 2, titulo: 'Escolha o tipo', corpo: <>Pronto socorro ou ambulatório. Cada um é um lote separado.</> },
          { n: 3, titulo: 'Informe os atendimentos e os valores', corpo: <>A glosa não pode passar do valor apresentado. Nas operadoras de lançamento curto a tela pede só a quantidade de atendimentos, porque a conta completa fica no sistema delas.</> },
          { n: 4, titulo: 'Clique em Lançar lote', corpo: <>O lote conta para o enfermeiro do fechamento, no Meu mês do App.</> },
          { n: 5, titulo: 'Errou? Desfazer', corpo: <>Desfaz na hora, sem pedir confirmação. Depois é só lançar de novo com os dados certos.</> },
        ]}
      >
        <Tela nome="Fechamentos" largura={1120} descricao="O botão Lotes fica acima das outras ações da linha.">
          <ReplicaFechamentos marcas={{ lotes: 1 }} />
        </Tela>
        <Tela nome="Lotes de pronto socorro e ambulatório" largura={700} descricao="Um lote de ambulatório já lançado e um de pronto socorro sendo preenchido.">
          <ReplicaLotes marcas={{ tipo: 2, valores: 3, lancar: 4, desfazer: 5 }} />
        </Tela>
      </ComoFazer>

      <Callout tipo="info" titulo="De onde vêm os nomes">
        A dupla sugerida é a da <Ir para="agenda-de-servicos" irPara={irPara}>Agenda de serviços</Ir>.
        Trocar alguém aqui vale só para este fechamento; para mudar quem costuma ir ao hospital, troque
        o posto.
      </Callout>
    </>
  )
}

// ── Senhas ───────────────────────────────────────────────────────────────

export function ModuloSenhas({ irPara }: Props) {
  return (
    <>
      <EstilosModulo2 />
      <h3>Objetivo</h3>
      <p>
        Levar ao auditor as senhas que chegam pelo portal da operadora. A B+ copia cada senha para cá,
        ela aparece no App de quem valida, e <strong>é o auditor quem lança</strong> se validou ou
        cancelou. No fim do mês, a aba <strong>Contagem do mês</strong> reúne os lançamentos de cada um
        para conferência.
      </p>

      <QuemAcessa>O auditor recebe e lança as senhas no App, na aba Validação de senhas.</QuemAcessa>

      <h3>Situação de cada senha</h3>
      <p>
        Os quadros do topo contam as senhas em cada situação. Clique num deles para filtrar e de novo
        para voltar à lista inteira. A situação muda sozinha quando o auditor lança.
      </p>
      <Tabela cabecalho={['Situação', 'O que significa']} larguras={['170px']}>
        <tr><td><Chip tom="critical">Saiu do portal</Chip></td><td>Já não está no portal da operadora e falta o lançamento do auditor.</td></tr>
        <tr><td><Chip tom="critical">Vencida</Chip></td><td>Passou do prazo da B+ sem lançamento.</td></tr>
        <tr><td><Chip tom="warn">Vence logo</Chip></td><td>Está perto do prazo.</td></tr>
        <tr><td><Chip tom="neutral">Esperando</Chip></td><td>Está com o auditor, dentro do prazo.</td></tr>
        <tr><td><Chip tom="positive">Lançada</Chip></td><td>O auditor validou ou cancelou. A linha diz quem, quando e se foi no prazo.</td></tr>
      </Tabela>
      <p>
        O prazo conta da hora em que a senha foi <strong>solicitada</strong>, e não da hora do
        cadastro. As lançadas ficam na lista por 7 dias.
      </p>

      <h3>Passo a passo</h3>
      <ComoFazer
        titulo="Cadastrar uma senha"
        passos={[
          { n: 1, titulo: 'Clique em Cadastrar senha', corpo: <>Na aba <strong>Senhas do dia</strong>.</> },
          { n: 2, titulo: 'Escolha o hospital e a operadora', corpo: <>Aparecem os hospitais com posto de <strong>Senhas</strong> hoje. Se o hospital não está na lista, lance o posto na Agenda de serviços.</> },
          { n: 3, titulo: 'Digite o número da senha', corpo: <>Confira com o portal: o formato é o da operadora, e a mesma senha não pode ser cadastrada duas vezes.</> },
          { n: 4, titulo: 'Informe quando foi solicitada', corpo: <>Vem a hora de agora: troque pela hora do portal, porque o prazo conta dela. Aceita até 7 dias atrás.</> },
          { n: 5, titulo: 'Complete o paciente e a origem', corpo: <>Nome e idade são opcionais. A origem diz por onde a senha chegou: portal, telefone, e-mail ou pedido do hospital.</> },
          { n: 6, titulo: 'Veja com quem fica', corpo: <>Sem escolher ninguém, vai para o titular do posto. A solicitada depois das 18h pode ir para o titular do dia seguinte, conforme a regra da operadora.</> },
          { n: 7, titulo: 'Clique em Cadastrar', corpo: <>A senha aparece no App do auditor, em <strong>Para lançar</strong>. O aviso na tela diz com quem ela ficou.</> },
        ]}
      >
        <Tela nome="Validação de senhas" largura={1120} descricao="Uma senha perto do prazo e outra já lançada.">
          <ReplicaSenhas marcas={{ cadastrar: 1 }} />
        </Tela>
        <Tela nome="Cadastrar senha" largura={680} descricao="Senha da CarePlus para o Hospital Santa Clara.">
          <ReplicaCadastrarSenha marcas={{ hospital: 2, numero: 3, solicitada: 4, paciente: 5, quem: 6, cadastrar: 7 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Acompanhar uma senha sem lançamento"
        passos={[
          { n: 1, titulo: 'Comece pelos quadros', corpo: <>Os vermelhos primeiro: são as senhas que já saíram do portal ou passaram do prazo.</> },
          { n: 2, titulo: 'Lembrete', corpo: <>Envia um aviso ao App do auditor, na hora e sem confirmação. A linha mostra quantos já foram e quando foi o último.</> },
          { n: 3, titulo: 'Redirecionar', corpo: <>Passa a senha para outro auditor, com o motivo, que é obrigatório. O prazo continua o mesmo.</> },
          { n: 4, titulo: 'Saiu do portal', corpo: <>Use quando a senha sumiu do portal e o auditor não lançou: ele decidiu lá e esqueceu de lançar aqui. O App pede o lançamento a ele.</> },
          { n: 5, titulo: 'Remover', corpo: <>Para cadastro errado. Pede o motivo, tira a senha do App e guarda o registro como removido.</> },
        ]}
      >
        <Tela nome="Validação de senhas" largura={1120} descricao="As ações aparecem só enquanto a senha não foi lançada.">
          <ReplicaSenhas marcas={{ quadros: 1, lembrete: 2, redirecionar: 3, saiu: 4, remover: 5 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Fechar a contagem do mês"
        passos={[
          { n: 1, titulo: 'Abra Contagem do mês', corpo: <>Fica ao lado de Senhas do dia.</> },
          { n: 2, titulo: 'Escolha o mês', corpo: <>Abre no mês anterior; as setas mudam. Só dá para enviar um mês que já terminou.</> },
          { n: 3, titulo: 'Confira os números', corpo: <>Por auditor: validadas em dia útil e em fim de semana, canceladas e lançadas depois do prazo. Vale o dia do lançamento, e não o da solicitação.</> },
          { n: 4, titulo: 'Clique em Enviar à diretoria', corpo: <>Os números ficam congelados: o que for lançado depois não muda a contagem. O auditor passa a ver a dele no App.</> },
          { n: 5, titulo: 'Algo errado? Devolver', corpo: <>Pede o motivo. A contagem volta a mostrar os números de agora e pode ser enviada de novo.</> },
          { n: 6, titulo: 'Tudo certo? Aprovar', corpo: <>Encerra a contagem do mês. <strong>Quem enviou não pode aprovar nem devolver</strong>: outra pessoa precisa decidir.</> },
        ]}
      >
        <Tela nome="Validação de senhas" largura={1000} descricao="Contagem de novembro, pronta para enviar.">
          <ReplicaContagem marcas={{ abas: 1, mes: 2, numeros: 3, enviar: 4 }} />
        </Tela>
        <Tela nome="Validação de senhas" largura={1000} descricao="A mesma contagem, já enviada por Carla Nunes.">
          <ReplicaContagem enviada marcas={{ devolver: 5, aprovar: 6 }} />
        </Tela>
      </ComoFazer>

      <Callout tipo="rule" titulo="O titular vem da agenda">
        Quem recebe as senhas de cada hospital é definido na{' '}
        <Ir para="agenda-de-servicos" irPara={irPara}>Agenda de serviços</Ir>, no serviço Senhas.
        Redirecionar resolve uma senha; se o auditor mudou de vez, troque o posto.
      </Callout>
    </>
  )
}
