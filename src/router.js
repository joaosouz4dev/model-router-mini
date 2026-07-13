// Roteia para o modelo mais barato que resolve. Se o barato falhar
// na validacao, escala para o forte. O fallback corrige erro de classificacao,
// entao o roteador nao precisa de classificacao perfeita.

import { classifyTask } from './classify.js';

/**
 * Cria um roteador de modelos com fallback validado.
 *
 * @param {object} deps
 * @param {(req:object)=>Promise<any>} deps.callSmall  chama o modelo barato
 * @param {(req:object)=>Promise<any>} deps.callLarge  chama o modelo forte
 * @param {(answer:any, req:object)=>boolean} deps.validate  valida a resposta do barato
 * @param {(event:object)=>void} [deps.onEvent]  hook opcional de metrica
 */
export function createRouter({ callSmall, callLarge, validate, onEvent }) {
  const emit = (event) => {
    if (typeof onEvent === 'function') onEvent(event);
  };

  return async function route(req) {
    const { tier, reason } = classifyTask(req);

    if (tier === 'large') {
      // Tarefa ja classificada como dificil: vai direto ao modelo forte.
      const answer = await callLarge(req);
      emit({ tier: 'large', escalated: false, reason });
      return { answer, model: 'large', escalated: false, reason };
    }

    // Tenta o modelo barato primeiro.
    const small = await callSmall(req);
    if (validate(small, req)) {
      emit({ tier: 'small', escalated: false, reason });
      return { answer: small, model: 'small', escalated: false, reason };
    }

    // Barato nao passou na validacao: escala para o forte (fallback).
    const large = await callLarge(req);
    emit({ tier: 'small', escalated: true, reason });
    return { answer: large, model: 'large', escalated: true, reason };
  };
}
