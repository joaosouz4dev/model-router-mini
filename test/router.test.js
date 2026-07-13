import { test } from 'node:test';
import assert from 'node:assert/strict';

import { classifyTask } from '../src/classify.js';
import { createRouter } from '../src/router.js';

test('classifica tarefa padrao como small', () => {
  assert.equal(classifyTask({ kind: 'intent' }).tier, 'small');
  assert.equal(classifyTask({ kind: 'extract' }).tier, 'small');
});

test('classifica raciocinio e risco alto como large', () => {
  assert.equal(classifyTask({ kind: 'analysis' }).tier, 'large');
  assert.equal(classifyTask({ kind: 'generic', risk: 'high' }).tier, 'large');
  assert.equal(classifyTask({ kind: 'generic', text: 'x'.repeat(3000) }).tier, 'large');
});

test('resposta valida do barato nao escala', async () => {
  const route = createRouter({
    callSmall: async () => ({ ok: true }),
    callLarge: async () => ({ from: 'large' }),
    validate: () => true,
  });
  const r = await route({ kind: 'intent', text: 'oi' });
  assert.equal(r.model, 'small');
  assert.equal(r.escalated, false);
});

test('resposta invalida do barato escala para o forte', async () => {
  let largeCalled = false;
  const route = createRouter({
    callSmall: async () => ({ bad: true }),
    callLarge: async () => {
      largeCalled = true;
      return { from: 'large' };
    },
    validate: (a) => !a.bad,
  });
  const r = await route({ kind: 'faq', text: 'oi' });
  assert.equal(r.model, 'large');
  assert.equal(r.escalated, true);
  assert.equal(largeCalled, true);
});

test('tarefa large vai direto ao forte sem tentar o barato', async () => {
  let smallCalled = false;
  const route = createRouter({
    callSmall: async () => {
      smallCalled = true;
      return {};
    },
    callLarge: async () => ({ from: 'large' }),
    validate: () => true,
  });
  const r = await route({ kind: 'analysis', text: 'analise' });
  assert.equal(r.model, 'large');
  assert.equal(smallCalled, false);
});
