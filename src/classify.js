// Classifica a tarefa antes de escolher o modelo.
// Barato de proposito: a classificacao nao pode custar mais do que economiza.
//
// Eixos de decisao:
//   - complexidade: tarefa padrao (small) ou raciocinio de varias etapas (large)
//   - risco: erro tolerado (small) ou caro de errar (large)
//   - custo aceitavel: implicito no volume/tipo do endpoint

const SMALL_KINDS = new Set(['intent', 'extract', 'faq']);
const LARGE_KINDS = new Set(['analysis', 'reasoning']);

/**
 * @param {{ kind?: string, text?: string, risk?: 'low'|'high' }} req
 * @returns {{ tier: 'small'|'large', reason: string }}
 */
export function classifyTask(req = {}) {
  // Muitas vezes a rota ja esta implicita no tipo do endpoint.
  if (SMALL_KINDS.has(req.kind)) {
    return { tier: 'small', reason: 'tarefa padrao de rotina' };
  }
  if (LARGE_KINDS.has(req.kind)) {
    return { tier: 'large', reason: 'exige raciocinio de varias etapas' };
  }

  // Quando o mesmo endpoint recebe dificuldade variavel, uma heuristica leve
  // (tamanho, palavras-chave) escolhe a rota sem custo de inferencia.
  const long = (req.text || '').length > 2000;
  const sensitive = req.risk === 'high';
  if (long || sensitive) {
    return { tier: 'large', reason: 'entrada longa ou risco alto' };
  }

  // Na duvida, erra para o lado seguro do custo, mas o fallback protege
  // a qualidade se o barato nao der conta.
  return { tier: 'small', reason: 'padrao' };
}
