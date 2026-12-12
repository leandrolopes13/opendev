# Contribuindo com o OpenDev

Projeto idealizado e mantido por **Leandro Lopes (PublicidadeBH)**. Toda contribuição para fortalecer o ecossistema open-source brasileiro é bem-vinda.

## 1. Sugerir um novo repositório

Você pode fazer isso sem escrever código:

1. Abra uma nova issue usando o template **Sugerir repositório brasileiro/PT-BR**.
   O workflow automático valida se o repositório existe, está público e não está arquivado, e abre um Pull Request em `data/repos.json`.
2. Ou edite diretamente `data/repos.json` via Pull Request seguindo o formato:

```json
{
  "owner": "organizacao",
  "repo": "nome-do-projeto",
  "category": "codigo",
  "locale": "pt-BR",
  "notes": "Descrição curta do projeto e por que acolhe iniciantes."
}
```

Critérios recomendados:
- Repositório ativo nos últimos 60 dias e não arquivado.
- Documentação ou comunidade acessível em português (ou projeto brasileiro relevante).
- Licença open-source clara.

## 2. Rodar validações antes do Pull Request

Antes de enviar alterações de código ou dados:

```bash
npm run generate:feeds
npm run validate:data
npm run build
```

Todos os comandos precisam terminar sem erros para que o deploy no GitHub Pages funcione corretamente.
