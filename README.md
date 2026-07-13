# model-router-mini

Roteador de modelos minimo para sistemas com LLM. Em vez de mandar toda requisicao para o modelo mais caro, ele casa cada tarefa com o modelo mais barato que ainda resolve e escala para um modelo mais forte apenas quando a tarefa realmente pede.

A ideia: a maioria das requisicoes de um produto real e trivial (classificar intencao, extrair campo, responder FAQ) e roda bem em um modelo pequeno e barato. A minoria dificil (analise de documento, raciocinio de varias etapas) continua no modelo forte. Roteando essa distribuicao desigual, voce corta uma fatia grande da fatura sem degradar a qualidade nas tarefas que importam.

Este repositorio acompanha o artigo [Roteamento de modelos: modelo certo para cada tarefa](https://joaovictorsouza.dev/blog/roteamento-modelos-modelo-certo-cada-tarefa).

## Como funciona

1. **Classificar a tarefa** (`src/classify.js`): decide o tier (`small` ou `large`) por complexidade, risco e custo aceitavel. E conservador de proposito: risco alto e entrada longa vao direto para o modelo forte.
2. **Rotear com fallback** (`src/router.js`): tenta o modelo barato primeiro, valida a resposta e, se ela nao passar na validacao, escala para o modelo forte. Assim o roteador nao precisa de classificacao perfeita.
3. **Medir** (`src/metrics.js`): coleta economia real, taxa de escalonamento e distribuicao por tier, os sinais que dizem se o roteamento esta economizando sem degradar.

```
requisicao -> classifica -> [small] tenta barato -> valida? -> sim: devolve
                                                             -> nao: escala (fallback) -> forte
                         -> [large] vai direto ao forte
```

## Uso

```js
import { createRouter } from './src/router.js';

const route = createRouter({
  callSmall: async (req) => modeloBarato(req),
  callLarge: async (req) => modeloForte(req),
  validate: (answer) => Boolean(answer && answer.text && !answer.incomplete),
});

const { answer, model, escalated } = await route({ kind: 'intent', text: 'quero cancelar' });
// model: 'small' | 'large', escalated: true quando o fallback disparou
```

## Rodar a demo

Sem nenhuma dependencia externa (usa modelos falsos deterministicos):

```bash
npm start
```

A saida mostra cada requisicao roteada e as metricas ao final: distribuicao por tier, taxa de escalonamento e economia frente a rodar tudo no modelo forte.

## Testes

```bash
npm test
```

Cobrem a classificacao, o fallback validado e a garantia de que uma tarefa `large` vai direto ao forte sem tentar o barato.

## O que trocar em producao

- `callSmall` / `callLarge`: substitua os modelos falsos pelas chamadas reais aos seus modelos.
- Custo relativo em `src/metrics.js`: use os precos reais dos seus modelos no lugar do `1x` / `15x` ilustrativo.
- `validate`: para tarefas estruturadas, valide o schema; para tarefas abertas, considere um modelo pequeno como juiz.
- Tarefas de risco alto (cobranca, juridico, saude) devem ir direto ao modelo forte, fora do roteamento barato.

## Licenca

MIT. Veja [LICENSE](LICENSE).
