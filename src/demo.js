// Demo executavel: simula um fluxo de requisicoes com modelos falsos
// (sem depender de nenhuma API) para mostrar o roteador economizando.
//
//   node src/demo.js

import { createRouter } from './router.js';
import { createMetrics } from './metrics.js';

// Modelos falsos deterministicos, so para a demo. Em producao troque
// callSmall/callLarge por chamadas reais aos seus modelos.
const callSmall = async (req) => {
  // O barato "erra" tarefas cujo texto pede raciocinio explicito.
  if (/analise|explique por que|passo a passo/i.test(req.text || '')) {
    return { text: '', incomplete: true };
  }
  return { text: `[small] ${req.kind}: ok`, incomplete: false };
};

const callLarge = async (req) => ({ text: `[large] ${req.kind}: ok`, incomplete: false });

// Validacao objetiva: resposta vazia ou marcada incompleta reprova.
const validate = (answer) => Boolean(answer && answer.text && !answer.incomplete);

const metrics = createMetrics();
const route = createRouter({ callSmall, callLarge, validate, onEvent: metrics.record });

// Trafego ilustrativo: maioria trivial, minoria dificil.
const traffic = [
  { kind: 'intent', text: 'quero cancelar' },
  { kind: 'extract', text: 'meu cep e 01311-000' },
  { kind: 'faq', text: 'qual o prazo de entrega?' },
  { kind: 'intent', text: 'segunda via de boleto' },
  { kind: 'faq', text: 'como troco a senha?' },
  { kind: 'analysis', text: 'analise este contrato de 30 paginas', risk: 'high' },
  { kind: 'generic', text: 'explique por que a fatura subiu passo a passo' },
  { kind: 'extract', text: 'valor total: R$ 249,90' },
];

const run = async () => {
  for (const req of traffic) {
    const r = await route(req);
    const flag = r.escalated ? ' (escalou)' : '';
    console.log(`${req.kind.padEnd(9)} -> ${r.model}${flag}`);
  }

  const s = metrics.summary();
  console.log('\n--- metricas ---');
  console.log(`total de requisicoes:    ${s.total}`);
  console.log(`distribuicao:            small=${s.distribution.small} large=${s.distribution.large}`);
  console.log(`taxa de escalonamento:   ${(s.escalationRate * 100).toFixed(1)}%`);
  console.log(`custo com roteamento:    ${s.spent}`);
  console.log(`custo tudo no forte:     ${s.wouldSpendAllLarge}`);
  console.log(`economia:                ${s.savings} (${(s.savingsPct * 100).toFixed(1)}%)`);
};

run();
