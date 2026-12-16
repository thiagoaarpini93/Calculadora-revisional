# Calculadoras bancárias

Página estática (HTML + JavaScript puro, sem build) com duas abas:

- **Revisional** (`#revisional`): compara a taxa contratada com a taxa média do Bacen, exclui tarifas financiadas, recalcula pela Price ou Gauss e mostra o indébito (simples, em dobro e corrigido), com demonstrativo parcela a parcela.
- **Pronampe — negociação** (`#pronampe`): confere o teto Selic + 6% a.a., simula alongamento com nova carência e calcula acordo com desconto após a honra do FGO.

Nas duas abas há a área **Documentos do contrato**: anexe o contrato, extrato ou boleto (PDF com texto, PDF escaneado, foto ou texto colado). Os campos encontrados são preenchidos automaticamente, com o trecho e a página de onde cada valor saiu e opção de desfazer; o documento abre num painel ao lado, com busca. Tudo roda no navegador (pdf.js e OCR tesseract.js embutidos em `vendor/`); nada é enviado a servidor.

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
js/documentos.js    anexos, OCR, painel de leitura e preenchimento a partir dos documentos
vendor/             pdf.js e tesseract.js (com modelo de português) embutidos
CLAUDE.md           contexto e regras para o Claude Code
```

Os dados digitados ficam no `localStorage` do navegador (chaves `revisional-bancaria-v1` e `pronampe-negociacao-v1`).

## Deploy

Qualquer hospedagem estática serve: Vercel, Netlify, GitHub Pages ou Cloudflare Pages. Não há variáveis de ambiente nem backend.
