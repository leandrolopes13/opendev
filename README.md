# OpenDev

Radar open-source de **good first issues** em português e projetos brasileiros que **realmente ainda estão livres** — sem Pull Request aberto vinculado, sem responsável atribuído e com detecção de interesse recente nos comentários.

**Desenvolvido por [Leandro Lopes](https://github.com/leandrolopes13) — PublicidadeBH.**

[![Issues livres no OpenDev](https://img.shields.io/endpoint?url=https%3A%2F%2Fleandrolopes13.github.io%2Fopendev%2Fbadges%2Fsummary.json)](https://leandrolopes13.github.io/opendev/)

---

## Arquitetura 100% dentro do GitHub

Sem servidor externo, banco de dados pago ou chaves privadas:

- **GitHub Pages** hospeda toda a aplicação estática (`base: './'`) com roteamento por hash (`#issues`, `#panorama`, `#repositorios`, `#salvas`).
- **GitHub Actions** consulta a GraphQL API oficial do GitHub a cada 6 horas usando apenas `GITHUB_TOKEN`, combina a lista curada em [repos.json](data/repos.json) com descoberta automática de até 60 repositórios brasileiros ativos (`topic:brasil`, `topic:brazil`, `topic:pt-br`, `topic:portugues`, `topic:dados-abertos`, ignorando itens de [blocklist.json](data/blocklist.json)), atualiza [radar.json](public/data/radar.json), gera o feed RSS [feed.xml](public/feed.xml) e atualiza os endpoints de badges em `public/badges/`.
- **GitHub Issue Forms → PR automático** permite que qualquer pessoa sugira um novo repositório via formulário e gere um Pull Request validado em `data/repos.json`.
- **`localStorage` no navegador** guarda sua fila pessoal, checklist de 3 etapas, anotações e texto pronto para compartilhar seu PR.

---

## Recursos para a comunidade

1. **Verificação real de disponibilidade**: exclui issues com PR aberto/mergeado ou *assignee* e sinaliza **Interesse recente** quando alguém comentou pedindo a issue nos últimos 14 dias.
2. **Sinais de manutenção ativa**: mostra quantidade de PRs aceitos nos últimos 30 dias e link direto para o `CONTRIBUTING.md` de cada projeto.
3. **Kit do Primeiro PR no Inspetor**: comandos `git clone` / `git checkout -b`, mensagem educada em PT-BR para pedir a issue nos comentários e template de PR com `Closes #<numero>`.
4. **Filtros rápidos para iniciantes**: filtrar por linguagem, categoria (`Código` ou `Documentação`), texto livre (`/`), **Somente sem PR** e **Zero comentários**.
5. **Feed RSS público**: assine `https://leandrolopes13.github.io/opendev/feed.xml` em leitores RSS ou bots de Discord/Telegram.
6. **Badge Shields.io para READMEs**: na aba **Repositórios**, clique em **Badge** para copiar o Markdown pronto do projeto.

---

## Badge no README do seu projeto

Qualquer projeto listado em `data/repos.json` ganha um endpoint dinâmico atualizado a cada 6h em `https://leandrolopes13.github.io/opendev/badges/<owner>--<repo>.json`. Exemplo:

```markdown
[![Issues livres no OpenDev](https://img.shields.io/endpoint?url=https%3A%2F%2Fleandrolopes13.github.io%2Fopendev%2Fbadges%2FBrasilAPI--BrasilAPI.json)](https://leandrolopes13.github.io/opendev/)
```

---

## Rodar localmente

Requisitos: Node.js 22+ e npm.

```bash
npm install
npm run dev
```

### Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento Vite |
| `npm run generate:feeds` | Gera `public/feed.xml` e `public/badges/*.json` a partir de `public/data/radar.json` |
| `npm run validate:data` | Valida catálogo, snapshot, RSS e badges |
| `npm run build` | Verifica TypeScript (`tsc -b`) e gera o build estático em `dist/` |
| `npm run preview` | Pré-visualiza localmente o build gerado em `dist/` |
| `npm run fetch:data` | Atualiza `public/data/radar.json`, RSS e badges via GitHub GraphQL API (requer `GITHUB_TOKEN`) |

---

## Como publicar seu próprio fork no GitHub Pages

1. Faça push para a branch `main` no GitHub.
2. Em **Settings → Pages → Build and deployment**, selecione **Source: GitHub Actions**.
3. *(Opcional)* Em **Settings → Actions → General → Workflow permissions**, habilite **Read and write permissions** para permitir que `update-radar.yml` e `auto-pr-repo.yml` façam commit e abram PRs automaticamente.

---

## Créditos e Licença

Idealizado e desenvolvido por **Leandro Lopes (PublicidadeBH)** ([GitHub](https://github.com/leandrolopes13)).  
Licenciado sob a licença [MIT](LICENSE). Veja também [CONTRIBUTING.md](CONTRIBUTING.md).
