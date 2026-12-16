# Calculadoras bancárias

Página estática (HTML + JavaScript puro, sem build) com duas abas:

- **Revisional** (`#revisional`): compara a taxa contratada com a taxa média do Bacen, exclui tarifas financiadas, recalcula pela Price ou Gauss e mostra o indébito (simples, em dobro e corrigido), com demonstrativo parcela a parcela.
- **Pronampe — negociação** (`#pronampe`): confere o teto Selic + 6% a.a., simula alongamento com nova carência e calcula acordo com desconto após a honra do FGO.

Nas duas abas há a área **Documentos do contrato**: anexe o contrato, extrato ou boleto (PDF, imagem ou texto) para ler num painel ao lado enquanto preenche, buscar termos no documento e, nos PDFs com texto, receber sugestões de preenchimento com o trecho e a página de onde cada valor saiu. A leitura é toda no navegador (pdf.js via cdnjs); nada é enviado a servidor. PDF digitalizado (sem texto) só é exibido para leitura.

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
js/documentos.js    anexos, painel de leitura e extração de dados dos PDFs
CLAUDE.md           contexto e regras para o Claude Code
```

Os dados digitados ficam no `localStorage` do navegador (chaves `revisional-bancaria-v1` e `pronampe-negociacao-v1`).

## Deploy

Qualquer hospedagem estática serve: Vercel, Netlify, GitHub Pages ou Cloudflare Pages. Não há variáveis de ambiente nem backend.
