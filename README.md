# Calculadoras bancárias

Página estática (HTML + JavaScript puro, sem build) com duas abas:

- **Revisional** (`#revisional`): compara a taxa contratada com a taxa média do Bacen, exclui tarifas financiadas, recalcula pela Price ou Gauss e mostra o indébito (simples, em dobro e corrigido), com demonstrativo parcela a parcela.
- **Pronampe — negociação** (`#pronampe`): confere o teto Selic + 6% a.a., simula alongamento com nova carência e calcula acordo com desconto após a honra do FGO.

## Rodar

Abra `index.html` direto no navegador, ou sirva localmente:

```bash
npm run dev
# http://localhost:3000
```

## Estrutura

```
index.html          layout, estilos e formulários das duas abas
js/revisional.js    cálculos e renderização da aba Revisional
js/pronampe.js      cálculos da aba Pronampe + troca de abas (hash)
CLAUDE.md           contexto e regras para o Claude Code
```

Os dados digitados ficam no `localStorage` do navegador (chaves `revisional-bancaria-v1` e `pronampe-negociacao-v1`).

## Deploy

Qualquer hospedagem estática serve: Vercel, Netlify, GitHub Pages ou Cloudflare Pages. Não há variáveis de ambiente nem backend.
