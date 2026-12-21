# 📦 NexGestor — Sistema de Controle de Estoque (TCC UNISAL)

Sistema web para **controle de estoque**: cadastro de produtos e armazéns, registro de entradas e saídas, dashboard com indicadores e gráficos, e login com recuperação de senha.

Desenvolvido como Trabalho de Conclusão de Curso de Engenharia da Computação no **Centro Universitário Salesiano de São Paulo (UNISAL) — Lorena**.


![Painel do NexGestor no tema escuro](Doc/prints/painel-escuro.jpg)

---

## 🚀 Funcionalidades

- **🔐 Login e cadastro** com senha criptografada (bcrypt) e sessão em cookie seguro; as páginas internas e a API só funcionam com login.
- **👥 Papéis**: administrador (gerencia usuários e pode excluir produtos) e operador.
- **🔑 Recuperação de senha** por e-mail (link válido por 1 hora).
- **📦 Produtos**: cadastrar, editar, excluir, buscar, filtrar por armazém/quantidade e ordenar.
- **🏭 Armazéns**: cadastro com tipo, capacidade e responsável.
- **🔁 Movimentações**: entradas e saídas com atualização automática do estoque (bloqueia saída sem estoque suficiente).
- **📊 Dashboard e gráficos**: total de produtos, itens em estoque, valor em estoque (custo × quantidade), alerta de estoque baixo, gráfico de barras, heatmap e gráficos de pizza por armazém.
- **🧾 Histórico**: toda criação, edição e remoção de produto fica registrada.
- **✉️ Página de contato** que envia a mensagem por e-mail.

---

## 🖼️ Telas

| Painel (tema claro) | Painel Avançado — curva ABC e previsão de reposição |
| --- | --- |
| ![Painel no tema claro](Doc/prints/painel-claro.jpg) | ![Painel Avançado](Doc/prints/analises-claro.jpg) |
| **Produtos** | **Movimentações (entradas e saídas)** |
| ![Lista de produtos](Doc/prints/produtos-claro.jpg) | ![Registro de movimentações](Doc/prints/movimentacoes-claro.jpg) |
| **Cadastro de produto** | **Usuários e papéis** |
| ![Cadastro de produto](Doc/prints/novo-produto-claro.jpg) | ![Gestão de usuários](Doc/prints/usuarios-claro.jpg) |
| **Página inicial** | **Login** |
| ![Página inicial](Doc/prints/inicio-claro.jpg) | ![Tela de login](Doc/prints/login-claro.jpg) |

**Tema escuro e versão para celular**

![Tema escuro e celular](Doc/prints/escuro-e-celular.jpg)

> Os prints usam os dados de demonstração (`npm run reset`). Mais imagens em [`Doc/prints`](Doc/prints).

---

## 🛠️ Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Front-end | Next.js 15, React 19, TypeScript, Tailwind CSS 4, Recharts |
| Back-end | Node.js 22+, Express 4 |
| Banco de dados | SQLite (arquivo local, módulo nativo `node:sqlite`) |
| Autenticação | JWT em cookie httpOnly + bcrypt |
| Segurança | Helmet, express-rate-limit, CSP |
| E-mail | Nodemailer |

```
UNISAL-TCC/
├── package.json        atalhos: npm run dev sobe tudo
├── BackEnd/            API Express (porta 4000)
│   ├── data/           banco SQLite (criado sozinho na 1ª execução)
│   └── src/
│       ├── server.js   inicia a API
│       ├── db.js       tabelas do banco
│       ├── config.js   configurações (.env opcional)
│       ├── seguranca.js, middleware/auth.js
│       └── routes/     auth.js (login, usuários) e estoque.js (produtos, movimentações, armazéns)
└── FrontEnd/           Next.js (porta 3000)
    └── src/app/        páginas, componentes e lib/api.ts
```

---

## 📌 Como executar

**Pré-requisito:** [Node.js 22.13 ou mais novo](https://nodejs.org) (recomendado: a versão LTS). Não precisa instalar nem configurar banco de dados.

Na pasta raiz do projeto:

```bash
npm run instalar   # só na 1ª vez: instala as dependências do BackEnd e do FrontEnd
c      # sobe a API (porta 4000) e o site (porta 3000) juntos
```

Abra **http://localhost:3000** e entre com um dos usuários de demonstração, criados automaticamente na primeira execução:

| Papel | E-mail | Senha |
| --- | --- | --- |
| Gerente (administrador) | `demo@nexgestor.com` | `demo1234` |
| Operador | `operador@nexgestor.com` | `demo1234` |

Os dados de demonstração simulam uma distribuidora fictícia de informática com 3 locais (CD Lorena, Loja Guaratinguetá e Depósito Aparecida), 41 produtos e 180 dias de vendas e reposições.

Os logs aparecem com o prefixo `[API]` ou `[WEB]`, e **Ctrl+C** encerra os dois.

### Comandos úteis

| Comando (na raiz) | O que faz |
| --- | --- |
| `npm run dev` | Sobe back-end e front-end |
| `npm run seed` | Recria os dados de demonstração que estiverem faltando |
| `npm run reset` | **Apaga todos os dados** e recria os de demonstração |
| `npm run admin --prefix BackEnd -- email@exemplo.com` | Torna um usuário administrador |

O banco fica em `BackEnd/data/nexgestor.db` (fora do Git). Para começar do zero, também dá para apagar a pasta `BackEnd/data`.

### Configuração (opcional)

Tudo funciona sem configurar nada. Para mudar porta, ativar envio de e-mail etc., copie `BackEnd/.env.example` para `BackEnd/.env`. Sem e-mail configurado, os links de redefinição de senha aparecem no terminal.

> O primeiro usuário cadastrado num banco vazio vira **administrador**; os seguintes entram como **operador**.

---

## 🔌 Rotas da API

| Método | Rota | Login? | Descrição |
| --- | --- | --- | --- |
| POST | `/auth/register` | não | Cria usuário (`nome`, `email`, `password`) |
| POST | `/auth/login` | não | Cria a sessão (cookie) e retorna `user` |
| POST | `/auth/logout` | sim | Encerra a sessão |
| GET | `/auth/me` | sim | Usuário logado |
| POST | `/auth/forgot` | não | Envia link de redefinição de senha |
| POST | `/auth/reset` | não | Define nova senha (`token`, `password`) |
| POST | `/contato` | não | Envia mensagem do formulário de contato |
| GET | `/auth/users` | admin | Lista usuários |
| PATCH | `/auth/users/:id/role` | admin | Muda o papel (`admin`/`operador`) |
| GET/POST | `/items` | sim | Lista / cria produtos |
| PUT | `/items/:id` | sim | Edita produto |
| DELETE | `/items/:id` | admin | Remove produto |
| GET/POST | `/movimentacoes` | sim | Lista / registra entrada ou saída |
| GET/POST | `/armazens` | sim | Lista / cria armazéns |
| GET | `/dashboard/stats` | sim | Indicadores do estoque |

As rotas com login usam o cookie de sessão (navegador) ou o header `Authorization: Bearer <token>`.

---

## 🛡️ Segurança

| Risco | Proteção |
| --- | --- |
| Senhas vazadas | bcrypt (custo 12); política de 8+ caracteres com letras e números |
| Roubo de sessão por XSS | Token em cookie `httpOnly` (o JavaScript não lê); CSP no front-end |
| CSRF | Cookie `SameSite`, CORS restrito ao front-end e checagem do cabeçalho `Origin` |
| Força bruta | Limite de tentativas: login (10/15 min), cadastro, redefinição de senha e contato |
| Sessão que não acaba | Logout invalida o token no servidor; trocar a senha derruba todas as sessões |
| Injeção de SQL | Todas as consultas usam parâmetros (prepared statements); campos com tipo e tamanho fixos |
| Acesso indevido | Papéis admin/operador verificados na API (não só na tela) |
| Descobrir e-mails cadastrados | Login e "esqueci a senha" respondem igual com e sem conta |
| Link de redefinição | Token aleatório de uso único, válido por 1 hora, guardado só como hash |
| Cabeçalhos HTTP | Helmet na API; CSP, `X-Frame-Options`, `Referrer-Policy` no front-end |
| Segredos | `.env` e banco fora do Git; segredo do JWT gerado automaticamente (ou via `JWT_SECRET`) |

Para publicar: use `NODE_ENV=production` (desliga os dados de demonstração), HTTPS e `PERMITIR_CADASTRO=false` se o cadastro não deve ser público.

---

## 📖 Próximos passos

- [ ] Verificação de e-mail no cadastro e autenticação em dois fatores.
- [ ] Sugestão automática de compras quando o estoque estiver baixo.
- [ ] Exportar relatórios em CSV/PDF.
- [ ] Testes automatizados.

---

## 👨‍💻 Autor

Desenvolvido por **Lucas Neves da Silva** — Engenharia da Computação, UNISAL Lorena.
