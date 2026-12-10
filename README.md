# Pilares: Investimentos

Guia pessoal de investimentos fora da bolsa (imóveis, energia, negócios, franquias, empresas, royalties, créditos, ativos reais, digitais, exterior e capital humano), com calculadoras.

## Estrutura

```
index.html                 página única (roteamento por #)
assets/style.css           visual
assets/app.js              navegação, fichas, catálogo
assets/calc.js             calculadoras (payback, TIR/VPL, CDI, SAC x Price)
content/investimentos/
  catalogo.json            lista de seções e itens (ordem do menu)
  <secao>/<item>.md        conteúdo de cada investimento
```

## Como adicionar ou editar um investimento

1. O item precisa existir em `catalogo.json` (o `id` é o nome do arquivo).
2. Crie `content/investimentos/<secao>/<id>.md` começando com a ficha:

```
---
titulo: Aluguel residencial tradicional
resumo: Uma frase explicando o investimento.
capital: R$ 250 mil a R$ 500 mil
retorno: 4% a 6% ao ano + valorização
payback: 16 a 22 anos
impostos: Carnê-leão (tabela do IR)
risco: 2
liquidez: 1
trabalho: 2
atualizado: dez/2026
---
```

`risco`, `liquidez` e `trabalho` vão de 1 a 5. Itens sem arquivo aparecem como "em construção".

3. Caixas especiais no texto: `> [!EXEMPLO]`, `> [!ARMADILHA]`, `> [!GOLPE]`, `> [!DICA]`, `> [!LEGAL]`, `> [!CINZA]`, `> [!CRIME]`.

## Rodar

O site usa `fetch`, então precisa de um servidor (não abre direto pelo arquivo):

```
python -m http.server
```

No GitHub: Settings → Pages → Deploy from branch → `main` / raiz.

Material de estudo. Não é recomendação de investimento.
