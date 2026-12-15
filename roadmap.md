# Primeira entrega

## Fase 4 — Portal da Família e app no celular (dez/2026)
- [x] CPF do responsável no cadastro do aluno (opcional, validado na tela e no banco) e no recibo
- [x] Respostas de anamnese e evolução nos relatórios para pais e escola: família exige consentimento de tratamento; escola, o de compartilhamento
- [x] App instalável na tela inicial do celular (sem modo offline)
- [x] Portal da Família: conta criada pela clínica (e-mail e senha); responsável vê próximos atendimentos, cobranças e recibos, relatório para a família e plano com metas
- [x] Conferido no navegador (Clínica Piloto, contas de teste): CPF inválido recusado, recibo com CPF, relatórios com e sem consentimento, liberar e remover acesso, portal no computador e no celular; responsável não lê tabelas da clínica; 238 testes; dados de teste removidos

## Portal da Família — ajustes (dez/2026)
- [x] Observações de sessão só aparecem no portal depois de aprovadas pela clínica, sessão por sessão; terapeuta não aprova (regra no banco)
- [x] Responsável troca a própria senha no portal, informando a senha atual; outros aparelhos são desconectados
- [x] Uma conta de responsável acessa todos os filhos vinculados; a clínica vincula o segundo filho sem criar outra senha e pode devolver um acesso removido
- [x] Conferido no navegador com dois irmãos e um terceiro aluno sem vínculo: dados separados por filho, aprovação e retirada, troca de senha, remoção e devolução do acesso; dados de teste removidos
- [x] Instalação conferida com celular simulado: nome, ícones e modo de tela cheia sem erros; ajustes para iPhone adicionados
- [ ] Instalar em um celular real depois de publicar (o endereço publicado ainda não tem os arquivos de instalação)

## Fase 3 — Comunicação e financeiro (dez/2026)
- [x] Recibo de pagamento com valor por extenso, para imprimir ou salvar em PDF (só cobrança paga)
- [x] Financeiro: lembrete de cobrança e aviso de recebimento por WhatsApp com um clique
- [x] Conferido no navegador (Clínica Piloto, administrador de teste): lista, recibo, cobrança em aberto sem recibo, celular; 215 testes
- [ ] Abrir o WhatsApp com a mensagem pronta em um aluno com telefone válido (os fictícios da Piloto não têm)
- [x] Guardar o cadastro fiscal da clínica no Cloud e usar os mesmos dados nos recibos em qualquer dispositivo
- [x] Conferido como perfil Clínica: gravação, recarga, recibo em duas sessões independentes e tela no celular; segunda clínica não lê nem altera dados da primeira; 222 testes passaram; dados fictícios de teste removidos
- [ ] Assistente Meta: aguarda a configuração do cadastro incorporado (config_id) na aplicação da Plena

## Modelos por especialidade (dez/2026)
- [x] Modelos padrão de anamnese e de evolução para as 6 especialidades
- [x] Configurações > Modelos: perguntas de texto, uma opção ou várias opções, por clínica; restaurar padrão
- [x] Anamnese e registro de sessão usam o modelo da especialidade; respostas guardam a pergunta do dia
- [x] Conferido no navegador (Clínica Piloto, administrador de teste): configurar, registrar sessão, recarregar, restaurar; celular sem corte
- [ ] Conferir como terapeuta (só leitura dos modelos) e em uma segunda clínica (regras no banco, não reexecutadas)

## Fechamento do núcleo — persistência (dez/2026)
- [x] Planos de intervenção (PEI/PTI) e metas gravados permanentemente, plano e metas em uma única gravação
- [x] Financeiro dos pacientes gravado permanentemente; só cobrança em aberto pode ser baixada ou cancelada
- [x] Conferido no navegador (Clínica Piloto, administrador de teste): plano, meta e progresso, cobrança e baixa permanecem após recarregar; banco recusa alterar cobrança paga; 202 testes
- [ ] Conferir planos como terapeuta vinculado e financeiro em uma segunda clínica (regras de acesso já existentes, não reexecutadas nesta entrega)
- [ ] Histórico de relatórios emitidos por aluno

## Acompanhamento de acessos
- [x] Registrar cada login e a presença diária de cada pessoa
- [x] Tela Acessos na Plataforma: logins no total, em 30 dias e hoje; quem entrou no dia
- [x] Tela restrita ao operador da Plataforma (confirmado pelo usuário)

## Fase 2 — Produtividade e rotina clínica
- [x] Check-in de presença e falta com saldo recalculado e ocorrência permanente no prontuário
- [x] Testar presença, falta, repetição e correção sem descontos duplicados; 186 testes e fluxo real no navegador
- [x] Persistir lista de espera com acesso separado por clínica e aluno
- [x] Agendar diretamente da fila e concluir a espera somente após salvar a sessão
- [x] Verificar fila, agendamento, recarga e rollback de conflitos; 180 testes passaram
- [ ] Lembretes automáticos: aguardam autorização e configuração Meta por clínica

## Alertas de segurança selecionados
- [x] Travas da agenda exigem perfil clínico atual para leitura, criação e remoção, além do isolamento por clínica
- [x] Teste isolado das políticas reais: perfis atuais, isolamento, operador sem acesso, revogação de leitura/criação/remoção e preservação dos bloqueios
- [x] Plataforma não envia mais recuperação de senha em nome do cliente; o próprio responsável pede a troca em "Esqueci minha senha" na tela de entrada
- [x] Recuperação de senha usa somente o endereço oficial da Plena, sem confiar na origem da solicitação
- [x] Bloqueio por pagamento pendente somente após o último dia contratado, verificado no banco; portal e regras clínicas compartilham o prazo; renovação permanece disponível
- [x] Eventos de assinatura não ampliam o prazo sem pagamento confirmado; testes não alteram o acesso real
- [x] Verificação: 63 testes passaram; sete cenários de prazo conferidos no banco; atualização de prazo restrita ao processamento de pagamentos; análise básica sem alertas
- [x] Conferir convites: apenas operador autorizado cria ambientes novos e convida o responsável
- [x] Substituir links compartilháveis dos arquivos clínicos por abertura autenticada; testes cobrem nova verificação após revogação

- [x] Remoção de perfil encerra na hora o acesso aos alunos vinculados (regra no banco)
- [x] Senha temporária só no primeiro acesso; conta em uso recebe a troca no próprio e-mail
- [x] Horas contratadas do pacote só mudam pela administração/clínica (regra no banco e na tela)

## Assistente de WhatsApp para leads
- [x] Definir escopo dos orçamentos: atendimentos da clínica, não planos da Plena
- [x] Autorizar integração própria por clínica, sem número compartilhado
- [x] Confirmar existência da aplicação empresarial da Plena na Meta (informado pelo usuário)
- [x] Receber App ID da aplicação existente da Plena: 1466748204982046 (informado pelo usuário; configuração e aprovações ainda não verificadas)
- [ ] Criar configuração de cadastro incorporado (Embedded Signup) na aplicação Meta existente; usuário informou que ainda não foi configurada; aguarda config_id e verificação das aprovações
- [ ] Disponibilizar conexão independente de WhatsApp Business por clínica (aguarda configuração e aprovações da aplicação existente; WhatsApp ausente do catálogo App User Connectors)
- [x] Configurações > WhatsApp: atendimentos com preços e duração próprios, mensagens, horários e destino de transferência; dados salvos por clínica
- [x] Verificar preço e horário após recarregar a página; segunda clínica não recebe as configurações da primeira; 5 testes de regras e navegador desktop/celular
- [ ] Pacotes de múltiplos atendimentos com regras próprias (não há regras ou valores definidos)
- [ ] Atendimento automático com histórico, orçamento, reserva persistente de horário e transferência humana
- [ ] Validar mensagem real, orçamento, agendamento e transferência de ponta a ponta

## Rotina de agendamento
- [x] Reunião com os pais: tipo próprio, data, horário, duração e responsável do aluno
- [x] Sessão dupla de 90 minutos para o mesmo aluno e sessão conjunta com dois profissionais
- [x] Validar agendamento, leitura na agenda e bloqueio de conflito (conta clínica no navegador; 27 testes; demonstração em memória)

## Administração da equipe da clínica
- [x] Consulta com busca e filtros; quadro de permissões por perfil
- [x] Alteração segura de perfil e vínculos, com confirmação e retorno de erros
- [x] Verificação com administrador temporário da clínica: perfil e vínculo gravados e relidos; computador/celular; 9 testes de acesso

## Painel do terapeuta e troca de conta
- [x] Painel próprio com agenda e alunos vinculados, sem e-mails
- [x] Sair e entrar com outra conta na tela de acesso negado
- [x] Validar acesso do terapeuta e troca de conta (12 testes; navegador com terapeuta vinculado, calendário, celular e saída sem restauração de dados)

- [x] Design System e layout principal
- [x] Dashboard demonstrativo
- [x] Listagem e filtros de alunos
- [x] Cadastro demonstrativo e perfil do aluno
- [x] Navegação, testes e verificação em computador e tablet

# Segunda fase — Agenda e Sessões

- [x] Calendário por horário (dia, semana e mês), alunos e padrão de 45 minutos; testado com profissional em computador, tablet e celular
- [x] Agenda semanal, novo atendimento com bloqueio de conflito, status e frequência
- [x] Painel lê os atendimentos do dia da agenda

# Terceira fase — Registros e acesso

- [x] Anamnese multidisciplinar (demonstração)
- [x] Prontuário com sessões e linha de evolução (demonstração)
- [x] Tela de login e e-mail de teste

# Quarta fase — Usuários e perfis

- [x] Tela de Usuários (admin) e perfis admin, terapeuta, clínica com acesso por menu e alunos

# Quinta fase — Intervenções e Relatórios

- [x] Plano de Intervenção PEI/PTI com metas, prazos, progresso e situação
- [x] Relatórios (frequência por terapeuta, alunos e planos) com exportação em PDF com a marca Plena
- [x] Painel inicial com total de alunos, sessões pendentes e frequência por terapeuta

# Sexta fase — Dados persistentes (em andamento)

- [x] Serviços de alunos, sessões, registros e planos assíncronos, com carregamento e erro nas telas
- [ ] Tabelas e regras de acesso (RLS) no Lovable — ver `docs/fase-1-banco.md`
- [ ] Adaptadores Supabase para cada serviço

# Sétima fase — Confiança e conformidade (em andamento)

- [x] Consentimento do responsável por finalidade (tratamento, escola, IA), com revogação e histórico
- [x] Auditoria de acesso (admin) e exportação dos dados do aluno em JSON
- [x] Guarda mínima sugerida no prontuário
- [ ] Tabelas `consents` e `audit_log` com RLS no Lovable — ver `docs/fase-2-conformidade.md`
- [ ] Política de retenção, texto do termo e base legal, com assessoria jurídica

# Oitava fase — Rotina da clínica (em andamento)

- [x] Agenda: repetição semanal, conflito por terapeuta e aluno, lista de espera e lembrete por WhatsApp
- [x] PEI para a escola (com consentimento) e financeiro básico com relatório
- [ ] Tabelas e regras de acesso no Lovable — ver `docs/fase-3-rotina.md`
- [ ] Portal da família e salas (dependem do banco)

# Nona fase — Painel da plataforma e multi-clínica (em andamento)

- [x] Painel de clientes (clínica ou profissional autônomo) para o operador da plataforma, com separação de funções
- [x] Isolamento por clínica no banco (tenant) e criação do cliente com convite — ver `docs/fase-4-multi-clinica.md`
- [ ] Contrato, termos de uso e regra de suporte (LGPD)

Alunos, agenda, prontuários, planos de intervenção, financeiro dos pacientes, lista de espera, consentimentos e auditoria persistem em Cloud.

## Plataforma (nov/2026)
- [x] Relatório receita/custo/margem por plano no Dashboard
- [x] Cobrança integrada (teste) com renovação automática
- [ ] Lembretes de vencimento por e-mail (aguarda domínio de e-mail)
- [ ] Cadastrar clínica nova com convite real (aguarda nome/e-mail)

# Rotina clínica — pedidos de dezembro (demonstração em memória)
- [x] Foto do aluno no perfil e na lista (carômetro)
- [x] Anexos PDF no prontuário e na anamnese
- [x] Exportar histórico (PDF) e enviar aos pais (e-mail/WhatsApp) ou à escola (sem observações clínicas)
- [x] Saldo de pacote de horas descontando presenças confirmadas
- [x] Saúde e emergência em destaque na ficha
- [x] Observações do registro de sessão e resumo do plano agora opcionais
- [x] Travas de agenda por profissional e período
- [x] Guardar fotos e anexos permanentemente em arquivos privados, com acesso por clínica e aluno

## Fase 1 — Persistência real e arquivos privados
- [x] Ampliar alunos, sessões conjuntas, travas e anexos com políticas por clínica/aluno
- [x] Conectar alunos, agenda e prontuários aos serviços persistentes
- [x] Migrar dados fictícios da Clínica Piloto com vínculos válidos
- [x] Validar gravação após recarga, arquivos privados e isolamento entre contas

Validação da Fase 1: 175 testes passaram; cadastro, foto, saúde, pacote, anamnese, evolução, PDF, sessão conjunta e trava foram relidos após recarga; conta terapeuta e segunda clínica não recebem alunos/arquivos sem acesso. O script SQL de impersonação não executou porque a conexão disponível não pode assumir authenticated; as verificações foram realizadas pela API autenticada e pelo navegador.
