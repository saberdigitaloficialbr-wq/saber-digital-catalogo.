# Fase 1 — Base técnica da nova plataforma

## Estado
Esta implementação está na branch `redesign-2027` e ainda não está publicada em produção.

## O que foi preparado
- Migração SQL inicial para Cloudflare D1.
- API v2 em Worker separado, com cadastro, login, logout e sessão por token.
- Senhas armazenadas com PBKDF2-SHA-256 e salt individual.
- Sessões persistidas somente como hash do token.
- Rotas autenticadas para biblioteca, progresso de leitura, favoritos, destaques e anotações.
- Estrutura para assinaturas mensais de R$ 14,90 e eventos de pagamento idempotentes.
- Nenhum preço individual de livro é exposto pela nova rota de biblioteca.

## Dependências que ainda impedem ativação
1. **D1:** a conta consultada ainda não tem banco D1 criado. A migração está pronta, mas não foi aplicada.
2. **R2:** a API da conta informa que R2 precisa ser habilitado no Dashboard. Não habilitamos o produto nem criamos bucket, pois isso pode exigir ativação/condições de cobrança.
3. **Arquivos dos livros:** os PDFs e capas não estão presentes na árvore deste repositório. O catálogo lista caminhos de arquivos, mas precisamos recuperar os assets atuais antes de migrar a leitura protegida.
4. **Pagamento:** o provedor ainda não foi escolhido. Não existe checkout nem confirmação automática de pagamento; a tabela de assinaturas é apenas a base para integração futura.
5. **E-mail e recuperação de senha:** ainda não há provedor de e-mail configurado. A primeira versão não deve ser considerada pronta para abertura pública sem definir verificação de e-mail, recuperação de conta e proteção contra abuso.

## Importante
O Worker v2 não foi implantado e não possui binding D1. O site atual e a API antiga permanecem sem alterações. O token de sessão usa Authorization Bearer para permitir a integração entre origens distintas durante a etapa de testes; a interface deverá mantê-lo apenas em memória/sessionStorage e enviar o cabeçalho Authorization em cada chamada. Antes de produção, preferir servir a API sob a mesma origem do site e acrescentar rate limiting, proteção de abuso e testes de segurança.

## Próximos passos técnicos
1. Recuperar e inventariar os arquivos reais dos 8 livros.
2. Decidir a estratégia de armazenamento privado dos PDFs e capas.
3. Criar o D1 e aplicar a migração.
4. Ligar o Worker v2 ao banco e executar testes de cadastro/login.
5. Integrar a interface nova com a API.
6. Definir provedor de pagamento antes de ativar assinaturas Premium.
7. Fazer revisão de segurança e só então planejar a publicação.
