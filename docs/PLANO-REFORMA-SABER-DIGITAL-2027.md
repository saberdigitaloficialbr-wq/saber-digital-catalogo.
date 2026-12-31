# Saber Digital — Plano de reforma 2027

## Decisões aprovadas

- Marca: Saber Digital.
- Identidade visual: azul-marinho e dourado, aparência premium.
- Todos os livros publicados serão gratuitos para leitura.
- Cadastro obrigatório para acessar a plataforma.
- Premium: R$ 14,90 por mês.
- O Premium venderá recursos avançados de leitura, não acesso exclusivo aos livros.
- Forma de cobrança e renovação: ainda em aberto.
- A versão atual deve continuar funcionando durante o desenvolvimento.

## Objetivo do produto

Transformar o catálogo atual em uma plataforma de leitura digital responsiva, com contas de usuário, biblioteca, leitor integrado, recursos pessoais de leitura e assinatura Premium.

## Experiência do usuário

1. Visitante conhece a plataforma e cria uma conta.
2. Usuário entra e acessa a biblioteca completa.
3. Todos os livros publicados podem ser lidos gratuitamente dentro do site.
4. O usuário pode ativar o Premium para desbloquear ferramentas avançadas.
5. A conta mostra o estado da assinatura, data de vencimento e instruções de renovação.

## Planos

### Gratuito — R$ 0

- Cadastro e login.
- Acesso a todos os livros publicados.
- Leitura no próprio site.
- Pesquisa, categorias e filtros.
- Favoritos.
- Histórico e progresso básico de leitura.
- Ajuste básico de fonte e tema.

### Premium — R$ 14,90/mês

- Todos os recursos gratuitos.
- Anotações pessoais por livro e posição.
- Destaques de trechos.
- Marcadores avançados.
- Temas adicionais do leitor.
- Ajustes avançados de tipografia, espaçamento e largura de leitura.
- Estatísticas e metas de leitura.
- Sincronização do progresso entre dispositivos.

Os recursos Premium só devem ser anunciados depois de implementados e testados. Não haverá bloqueio de livros por plano.

## Áreas da plataforma

1. Página inicial e apresentação.
2. Cadastro, login e recuperação de conta.
3. Biblioteca com busca, filtros e categorias.
4. Página de detalhes de cada livro.
5. Leitor digital integrado.
6. Favoritos e histórico.
7. Área da conta e assinatura.
8. Página de planos e contratação.
9. Painel administrativo.
10. Páginas de ajuda, privacidade e termos.

## Painel administrativo

- Visão geral com métricas reais.
- Criar, editar, publicar e arquivar livros.
- Gerenciar capas, metadados e arquivos.
- Gerenciar usuários e estado de contas.
- Consultar assinaturas e transações.
- Ativar Premium manualmente apenas com registro e justificativa.
- Configurar preço e benefícios.
- Consultar logs de ações administrativas.
- Nunca exibir receita simulada como se fosse real.

## Modelo técnico proposto

A arquitetura final será confirmada após a inspeção dos recursos já existentes na conta.

- Front-end responsivo servido pelo Worker de site.
- Worker de API para autenticação, biblioteca, leitor, favoritos, progresso e assinaturas.
- D1 para usuários, sessões, metadados de livros, anotações, destaques, progresso, assinaturas e pagamentos.
- R2 ou armazenamento privado equivalente para arquivos de livros e capas, se necessário.
- GitHub para versionamento e revisão.
- Segredos de autenticação e pagamento somente em Secrets/variáveis seguras, nunca no repositório.

Não criar recursos pagos, não habilitar cobrança e não substituir Workers de produção sem testes e plano de reversão.

## Modelo de dados inicial

- users: identidade, e-mail normalizado, hash de senha, status e datas.
- sessions: hash do token, usuário, expiração e revogação.
- books: metadados, slug, capa, arquivo, status de publicação e direitos de distribuição.
- reading_progress: usuário, livro, posição e atualização.
- bookmarks: usuário, livro, posição e rótulo.
- highlights: usuário, livro, trecho/posição, cor e data.
- notes: usuário, livro, posição, conteúdo e datas.
- subscriptions: usuário, plano, status, início, fim e origem.
- payments: usuário, valor em centavos, provedor, identificador externo, status e datas.
- admin_audit_log: administrador, ação, recurso, data e metadados seguros.

Senhas devem ser armazenadas com hash forte e sal; sessões devem usar tokens aleatórios com armazenamento apenas do hash, expiração e logout/revogação.

## Pagamentos e renovação — decisão pendente

A implementação deve ser independente do provedor escolhido. A aplicação deverá suportar:

- criação de cobrança;
- confirmação exclusivamente por webhook autenticado ou verificação server-to-server;
- idempotência para não ativar duas vezes o mesmo pagamento;
- registro de transação;
- ativação e expiração de assinatura;
- cancelamento e reembolso conforme o provedor;
- histórico visível ao usuário.

Não considerar print, comprovante enviado pelo usuário ou retorno do navegador como confirmação definitiva. A renovação pode ser manual via Pix ou automática, decisão ainda não aprovada.

## Segurança e privacidade

- Senhas com hash moderno (Argon2id ou alternativa suportada e revisada).
- Cookies de sessão HttpOnly, Secure e SameSite.
- Proteção contra força bruta, abuso de cadastro e enumeração de e-mails.
- Validação de entrada no servidor e consultas parametrizadas.
- CORS restrito aos domínios oficiais.
- Proteção CSRF quando aplicável.
- Rate limiting para login, cadastro e endpoints sensíveis.
- Controle de acesso administrativo no servidor.
- Arquivos privados entregues por rotas autorizadas ou URLs assinadas de curta duração.
- Não armazenar dados de cartão.
- LGPD: política de privacidade, finalidade, minimização, canal de contato e fluxo de exclusão/exportação de dados.
- Publicar apenas livros com direitos/licenças de distribuição confirmados.

## Migração e preservação

- Manter a branch principal e os Workers atuais intactos.
- Preservar o catálogo atual de 8 livros e seus identificadores/metadados.
- Revisar os caminhos de capas e PDFs antes da migração.
- Remover a lógica de preço individual dos livros somente na nova aplicação; manter compatibilidade do catálogo antigo até a troca validada.
- Criar cópia de segurança e plano de reversão antes de qualquer migração de produção.

## Critérios de aceite

- Cadastro, login, logout e recuperação funcionam em celular.
- Todos os livros publicados são acessíveis a contas gratuitas.
- Premium não altera a disponibilidade dos livros.
- Recursos Premium são autorizados no servidor.
- Progresso, favoritos, notas e destaques persistem entre sessões.
- Pagamentos só ativam assinatura após confirmação segura.
- Expiração e renovação são consistentes.
- Painel administrativo exige autorização em cada operação.
- Não há segredos no código ou nos logs.
- Testes cobrem fluxos felizes, erros, permissões e tentativas de acesso indevido.
- Site antigo permanece disponível até aprovação do novo.

## Ordem de execução

1. Completar inventário dos arquivos e ativos da aplicação publicada.
2. Criar cópia de segurança e confirmar a origem/licença dos livros.
3. Definir e criar banco de dados e migrações.
4. Implementar autenticação e perfis.
5. Implementar biblioteca e leitor.
6. Implementar recursos Premium.
7. Implementar painel administrativo.
8. Escolher provedor e política de renovação.
9. Integrar pagamentos e webhooks.
10. Testar em ambiente separado.
11. Fazer revisão de segurança e validação do proprietário.
12. Planejar publicação e reversão.

## Estado

Este documento registra as decisões do produto. Não representa publicação em produção, integração de pagamentos ou criação de contas. A branch de reforma é isolada para proteger a versão atual.
