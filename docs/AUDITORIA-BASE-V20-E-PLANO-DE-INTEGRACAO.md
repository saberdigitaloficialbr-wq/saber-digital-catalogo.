# Auditoria da base Saber Digital v2.0

Data da análise: 30/12/2026  
Pacote analisado: `saber-digital-v20-publicar.zip`  
Destino: branch de reforma `redesign-2027`. Esta auditoria não altera a produção.

## 1. Resultado do inventário

O pacote contém 68 arquivos, aproximadamente 1,72 MB descompactados, incluindo páginas HTML, CSS, JavaScript, ícones PWA, logo, capas e conteúdos JSON de leitura.

Foram encontrados oito diretórios de livros e oito arquivos `preview.json`. Todos os oito JSONs declaram `status: "prévia"`; portanto, não devem ser tratados como livros completos.

| Livro | Capítulos no JSON | Palavras declaradas | Situação |
|---|---:|---:|---|
| Primeiros Passos com IA | 8 | 642 | Prévia |
| Primeiro Negócio Digital | 17 | 3.195 | Prévia |
| Organização Financeira Pessoal | 8 | 541 | Prévia |
| Produtividade e Organização | 8 | 425 | Prévia |
| Segurança Digital para Iniciantes | 7 | 912 | Prévia + PDF encontrado |
| Prompts que Funcionam | 13 | 1.683 | Prévia |
| Vendas pelo WhatsApp | 13 | 1.009 | Prévia |
| Estudar com Eficiência | 13 | 1.094 | Prévia |

O único PDF encontrado no pacote é `livros/seguranca-digital-para-iniciantes/seguranca-digital-para-iniciantes.pdf`. Os demais livros têm capas e JSONs de prévia, mas não foram encontrados PDFs completos correspondentes.

## 2. Componentes existentes na v2.0

- `index.html`: vitrine, busca, filtros, carrinho e explicações de compra via WhatsApp/Pix manual.
- `catalogo.js`: catálogo estático com oito livros visíveis e três itens de exemplo ocultos; contém preços individuais.
- `reader.html` e `livro.html`: experiência de leitura e páginas de livro.
- `admin.html`: painel administrativo da versão anterior.
- `legal.html`: páginas legais.
- `sw.js`, `manifest.webmanifest` e `icons/`: recursos PWA.
- Arquivos CSS/JS adicionais de efeitos, estante, leitor e apresentação.

## 3. Diferenças em relação ao produto aprovado para 2027

A experiência atual foi concebida como uma loja de e-books: há preços por livro, carrinho e pedido encaminhado ao WhatsApp, com confirmação manual de Pix e entrega posterior.

O produto planejado para 2027 é diferente:
- cadastro obrigatório para acessar a plataforma;
- catálogo gratuito, sem preço individual;
- assinatura Premium mensal de R$ 14,90;
- Premium libera recursos avançados de leitura e acesso conforme a assinatura;
- identidade visual azul-marinho e dourado;
- progresso de leitura, favoritos, marcações e notas vinculados à conta.

O valor de R$ 14,90 é a decisão de produto registrada no planejamento, não uma cobrança implementada. O provedor de pagamento, renovação, cancelamento e confirmação automática ainda precisam ser definidos.

## 4. Riscos técnicos que impedem publicação direta

1. **Modelo comercial incompatível:** a v2.0 mantém carrinho, preços individuais e fluxo de pedido via WhatsApp.
2. **Catálogo de exemplo:** `catalogo.js` contém itens ocultos de demonstração; é necessário eliminar essa fonte de dados e consolidar os oito livros reais.
3. **Conteúdo incompleto:** os oito JSONs são prévias, não livros completos. O leitor não pode anunciar conteúdo completo onde só há amostra.
4. **Autenticação:** o pacote analisado não demonstra uma integração funcional com cadastro, login e sessão persistente.
5. **Assinaturas:** não há evidência de cobrança recorrente, webhooks ou reconciliação de pagamentos.
6. **Entrega de conteúdo:** arquivos e rotas de leitura precisam ser protegidos no servidor para que recursos Premium não sejam liberados apenas por JavaScript no navegador.
7. **Compatibilidade:** os arquivos da v2.0 precisam ser integrados e testados com a API v2 preparada na branch de reforma; não basta copiar o frontend para produção.

## 5. Plano de integração

### Etapa A — preparar a experiência visual
- aproveitar logo, capas, ícones e identidade de conteúdo já existentes;
- redesenhar a interface em azul-marinho e dourado;
- substituir textos de loja/carrinho por biblioteca, conta e planos;
- manter estados claros de prévia e conteúdo completo;
- manter a interface responsiva e acessível, com respeito a movimento reduzido.

### Etapa B — integrar conta e biblioteca
- conectar cadastro, login, logout e sessão à API v2;
- carregar catálogo a partir de uma única fonte confiável;
- implementar progresso de leitura, favoritos, marcações e notas;
- validar no servidor a permissão de cada recurso.

### Etapa C — Premium e pagamentos
- manter Premium de R$ 14,90 como plano definido;
- escolher o provedor e o fluxo de Pix/recorrência antes de implementar cobranças;
- validar pagamentos por evento assinado no servidor;
- nunca ativar Premium com base em confirmação enviada pelo navegador;
- implementar cancelamento, expiração, falhas e histórico.

### Etapa D — validação
- testar cadastro, login, logout e sessões expiradas;
- testar acesso gratuito e Premium com contas de teste;
- testar leitor em Android e desktop;
- testar indisponibilidade da API, rede lenta e modo offline;
- revisar segurança, privacidade, termos e backups;
- só então preparar uma implantação separada e reversível.

## 6. Estado desta entrega

Esta auditoria foi adicionada somente à branch `redesign-2027`. Não houve merge, deploy, alteração do Worker de produção, criação de banco D1, ativação de R2 ou configuração de pagamentos.

**Dependência de conteúdo:** para disponibilizar os oito livros completos, ainda serão necessários os arquivos finais dos sete livros sem PDF, ou a confirmação de que o conteúdo integral deve ser produzido a partir de outro material aprovado. As prévias atuais devem permanecer identificadas como prévias até essa validação.
