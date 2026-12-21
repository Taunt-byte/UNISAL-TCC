# Post do LinkedIn — NexGestor (TCC)

## Como publicar

- **Opção 1 (recomendada): carrossel em PDF.** No LinkedIn, clique em "Começar uma publicação", depois em "+" → "Adicionar um documento" e envie `NexGestor-carrossel-linkedin.pdf`. Dê um título ao documento, por exemplo: "NexGestor — meu TCC em 11 slides".
- **Opção 2: imagens.** Envie os arquivos `slide-01.jpg` a `slide-11.jpg` (até 20 imagens por post) e cole o texto alternativo de cada uma (logo abaixo).
- Coloque o link do GitHub no texto do post ou no primeiro comentário.

---

## Texto do post — versão completa

Concluí o desenvolvimento do meu TCC em Engenharia da Computação na UNISAL: o NexGestor, um sistema web de controle de estoque para pequenas empresas. 📦

Muitos pequenos negócios ainda controlam o estoque no caderno ou na planilha. O resultado aparece no caixa: produto que falta na hora da venda, compra em excesso e dinheiro parado em mercadoria que não gira.

O NexGestor registra cada entrada e saída e transforma esses dados em decisões:

🔹 Painel com valor em estoque, giro e itens que precisam de reposição
🔹 Curva ABC: quais poucos produtos concentram a maior parte do capital investido
🔹 Previsão de reposição: por quantos dias cada item ainda dura e quanto comprar para os próximos 30 dias
🔹 Vários armazéns, alertas de estoque baixo e histórico de movimentações
🔹 Perfis de administrador e operador
🔹 Tema claro e escuro, funcionando também no celular

Por baixo:
⚙️ Next.js, React, TypeScript, Tailwind CSS e Recharts no front-end
⚙️ Node.js, Express e SQLite no back-end
🔐 Sessão em cookie httpOnly, senhas com bcrypt, limite de tentativas de login, cabeçalhos de segurança e consultas parametrizadas

Um dos maiores aprendizados foi ir além do "funciona na minha máquina": revisar a segurança, simplificar a arquitetura para qualquer pessoa conseguir rodar o projeto com um comando e pensar em quem vai usar o sistema no dia a dia.

Agradeço ao meu orientador, Prof. Me. Carlos Henrique Loureiro Feichas, pelo acompanhamento.

O código está aberto no GitHub: github.com/Taunt-byte/UNISAL-TCC
Os dados das imagens são fictícios, criados para demonstração.

O que você adicionaria nesse sistema? 👇

#TCC #EngenhariaDaComputacao #DesenvolvimentoWeb #NextJS #React #NodeJS #TypeScript #GestaoDeEstoque #UNISAL

---

## Texto do post — versão curta

Meu TCC de Engenharia da Computação na UNISAL virou sistema: o NexGestor, um controle de estoque web para pequenas empresas. 📦

Ele registra entradas e saídas, mostra o valor parado em estoque, monta a curva ABC e calcula quando cada produto vai acabar e quanto comprar para os próximos 30 dias.

Feito com Next.js, React, TypeScript, Node.js, Express e SQLite, com atenção especial à segurança (sessão em cookie httpOnly, bcrypt, limite de tentativas e papéis de acesso).

Arraste para ver as telas → (dados fictícios de demonstração)
Código: github.com/Taunt-byte/UNISAL-TCC

#TCC #EngenhariaDaComputacao #NextJS #NodeJS #DesenvolvimentoWeb

---

## Texto alternativo das imagens (para acessibilidade)

1. Capa: "Um sistema web de controle de estoque para pequenas empresas", com o painel do NexGestor no tema escuro.
2. Slide de texto sobre o problema: falta de produto, compras em excesso e falta de visão do estoque em pequenas empresas, e a proposta do sistema.
3. Painel de estoque com indicadores de valor em estoque, unidades, saídas do mês e itens para repor, e um gráfico de entradas e saídas por dia.
4. Gráfico de rosca com o valor do estoque por armazém, barras semanais de entradas e saídas, barras de cobertura dos itens críticos e lista de atividade recente.
5. Gráfico de curva ABC: barras com o valor de cada produto e uma linha com o percentual acumulado, separando as classes A, B e C.
6. Tabela de previsão de reposição com estoque, saídas, média por dia, dias de cobertura, situação e quantidade sugerida de compra.
7. Tela de registro de entradas e saídas com o histórico de movimentações, e a lista de alertas de estoque baixo aberta por cima.
8. O mesmo painel exibido no tema claro e no tema escuro, um acima do outro.
9. Três telas do sistema em um celular: painel, análises e menu lateral aberto.
10. Slide com as tecnologias usadas: Next.js, React, TypeScript, Tailwind CSS, Recharts, Node.js, Express, SQLite e os recursos de segurança.
11. Slide final de agradecimento com o endereço do repositório no GitHub e a pergunta "O que você adicionaria nesse sistema?".

---

## Prints avulsos (pasta `prints`)

Para usar em comentários, no portfólio ou em outro post:

| Arquivo | O que mostra |
| --- | --- |
| `painel-janela-escuro.jpg` / `painel-janela-claro.jpg` | Tela inteira do painel, com barra lateral |
| `painel-topo-escuro.jpg` / `painel-topo-claro.jpg` | Indicadores e gráfico de movimentação |
| `painel-armazem-semanas.jpg` | Valor por armazém e entradas x saídas por semana |
| `painel-cobertura-atividade.jpg` | Cobertura dos itens críticos e atividade recente |
| `curva-abc.jpg` | Curva ABC do valor em estoque |
| `previsao-topo.jpg` | Previsão de reposição e sugestão de compra |
| `movimentacoes.jpg` | Registro de entradas e saídas |
| `alertas.jpg` | Lista de alertas de estoque baixo |
| `editar-produto.jpg` | Janela de edição de produto |
| `celular-painel.jpg`, `celular-analises.jpg`, `celular-menu.jpg` | Versão para celular |
| `inicio-escuro.jpg` | Página inicial pública do sistema |
