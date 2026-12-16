# Contexto para o Claude Code

Ferramenta jurídica do escritório para revisionais bancárias e negociação de Pronampe. Público: advogados. Idioma da interface: português do Brasil.

## Stack
- HTML/CSS/JS puro, sem framework e sem build. Manter assim salvo pedido expresso.
- Fonte Manrope (Google Fonts). Tema claro/escuro via `light-dark()` e `data-theme` no `<html>`.
- Entrada numérica em formato brasileiro: `num()` aceita "52.000,00" e "2,89".
- Datas: sempre locais (`pDate`), nunca `toISOString`.

## Regras de cálculo — Revisional (`js/revisional.js`)
- Price: `PMT = PV·i / (1 − (1+i)^−n)`.
- Gauss: `PMT = PV·(1 + i·n) / (n·(1 + i·(n−1)/2))`.
- Taxa implícita na parcela: bisseção sobre a Price (`irr`).
- Abusividade: taxa contratada ÷ taxa média Bacen > limite (padrão 1,5×). O STJ não fixa múltiplo; é parâmetro editável.
- Capitalização (Súmula 541/STJ): taxa anual > 12 × taxa mensal.
- Tarifas marcadas como "excluir" saem da base financiada antes do recálculo.
- Indébito: (parcela contratada − recalculada) × parcelas pagas; correção por % a.m. médio composto do vencimento até hoje; dobro opcional (art. 42, p.u., CDC).

## Regras de cálculo — Pronampe (`js/pronampe.js`)
- Taxa anual = Selic + spread (somados); mensal = (1 + a.a.)^(1/12) − 1.
- Teto legal: spread ≤ 6% a.a. (Lei 13.999/2020, art. 3º, I, red. Lei 14.161/2021).
- Saldo sem extrato: estimado com juros capitalizados na carência original e Price no restante.
- Alongamento: carência com juros capitalizados ou pagos; depois Price no prazo informado. Alerta se prazo total desde a contratação > máximo (padrão 72).
- Acordo pós-honra FGO: (saldo + atraso) × (1 − desconto), à vista ou Price na taxa do acordo.

## Documentos anexados (`js/documentos.js`)
- Bibliotecas embutidas em `vendor/` (sem CDN): pdf.js 3.11.174 rodando na própria página (worker carregado como script) e tesseract.js 5.1.1 para OCR em português.
- O modelo de português do OCR fica em `vendor/tesseract/lang/por.js` (base64) e é entregue ao worker sem fetch: quadros isolados (artefato do Claude) bloqueiam fetch por CORS.
- PDF com texto: extração direta. PDF escaneado ou foto: OCR página a página. Também aceita texto colado.
- Extração por regex sobre o texto em minúsculas e sem acento (`fold`, mesmo comprimento do original para os trechos).
- Ao anexar, preenche automaticamente o que encontrar (limpa o exemplo antes), mostra valor + trecho + página e oferece "Desfazer". Avisa os campos que o contrato não traz (taxa média Bacen, parcelas pagas).
- Arquivos ficam só em memória; não persistem nem saem do navegador.

## Ideias de próximos passos
- Buscar a taxa média do Bacen pela API do SGS (`api.bcb.gov.br/dados/serie/bcdata.sgs.{codigo}/dados`) por modalidade e mês do contrato — exige conferir os códigos das séries.
- Buscar a Selic vigente automaticamente (série SGS 432).
- Correção por índice oficial mês a mês (IPCA/INPC) e juros de mora a partir da citação.
- Exportar laudo em PDF (`window.print()` com CSS de impressão funciona fora do sandbox do Claude).
- Extrair os cálculos para funções puras e criar testes (ex.: Vitest) antes de mexer nas fórmulas.
- Marca do escritório (logo, cores) e aba para outras calculadoras (prescrição intercorrente, transação PGFN).
