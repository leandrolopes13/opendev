# OpenDev

Radar open-source de **good first issues** em português e projetos brasileiros que **realmente ainda estão livres** — sem Pull Request aberto vinculado e sem responsável atribuído.

Projetado para rodar **100% dentro do GitHub**, sem servidor externo, banco de dados pago ou chaves privadas:

- **GitHub Pages** hospeda toda a aplicação estática com caminho relativo (`base: './'`) e roteamento por hash (`#issues`, `#panorama`, `#repositorios`, `#salvas`).
- **GitHub Actions** consulta a GraphQL API oficial do GitHub a cada 6 horas usando apenas o `GITHUB_TOKEN` nativo e atualiza `public/data/radar.json`.
- **GitHub Issue Forms & PRs** permitem que a própria comunidade sugira novos repositórios em `data/repos.json`.
- **`localStorage` no navegador** guarda sua fila pessoal de issues e anotações de progresso com privacidade total.

---

## O que o painel resolve

1. **Verificação real de disponibilidade**: evita que iniciantes percam horas em uma issue que já tem PR aberto aguardando revisão.
2. **Bloco de prontidão para contribuir**: para cada issue selecionada, exibe checagens objetivas (`Sem PR vinculado`, `Sem responsável`, `Repo ativo (<30d)`, `Guia CONTRIBUTING`).
3. **Comandos iniciais prontos**: gera os comandos `git clone` e `git checkout -b contrib/issue-<numero>` com cópia em um clique.
4. **Filtros práticos**: filtre por linguagem, categoria (`Código` ou `Documentação`), texto livre (`/`), ordenação ou oculte issues com PR em andamento.

---

## Publicar no seu GitHub Pages (2 passos)

1. Suba este repositório para o GitHub na branch `main`:
   ```bash
   git init
   git add .
   git commit -m "feat: publicar radar OpenDev"
   git branch -M main
   git remote add origin https://github.com/<seu-usuario>/<seu-repo>.git
   git push -u origin main
   ```
2. No GitHub, abra **Settings → Pages → Build and deployment** e selecione **Source: GitHub Actions**.

A partir daí:
- O workflow `.github/workflows/deploy.yml` publica o site automaticamente a cada push na `main`.
- O workflow `.github/workflows/update-radar.yml` atualiza `public/data/radar.json` a cada 6 horas (e também pode ser disparado manualmente pela aba **Actions**).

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
| `npm run build` | Verifica tipos TypeScript (`tsc -b`) e gera o build estático em `dist/` |
| `npm run preview` | Pré-visualiza localmente o build gerado em `dist/` |
| `npm run validate:data` | Valida estrutura e soma exata dos números entre `data/repos.json` e `public/data/radar.json` |
| `npm run fetch:data` | Atualiza `public/data/radar.json` via GitHub GraphQL API (requer `GITHUB_TOKEN`) |

---

## Estrutura do projeto

```text
├── .github/
│   ├── ISSUE_TEMPLATE/sugerir-repositorio.yml
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/
│       ├── deploy.yml
│       └── update-radar.yml
├── data/
│   └── repos.json               # Lista curada de repositórios brasileiros/PT-BR
├── public/
│   ├── .nojekyll
│   └── data/radar.json          # Snapshot estático consumido pelo GitHub Pages
├── scripts/
│   ├── fetch-issues.mjs         # Coletor Node nativo via GraphQL API
│   └── validate-data.mjs        # Auditoria matemática e de esquema do snapshot
└── src/
    ├── components/              # Views, inspetor lateral, gráficos SVG e toast
    ├── hooks/                   # Roteamento por hash e fila local em localStorage
    ├── styles/                  # Tokens e layout framed-sheet responsivo
    └── utils/                   # Formatação pt-BR e geração de comandos git
```

---

## Como contribuir

Veja o guia em [CONTRIBUTING.md](CONTRIBUTING.md) para sugerir novos repositórios via Issue Form ou enviar melhorias diretamente via Pull Request.

Licenciado sob a licença [MIT](LICENSE).
