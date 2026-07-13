// Coletor minimo das quatro metricas do roteamento:
//   - distribuicao por tier: quanto do trafego cai em cada modelo
//   - taxa de escalonamento: fracao do barato que escalou para o forte
//   - economia real: custo com roteamento vs rodar tudo no forte
//
// Custo relativo ilustrativo (small = 1x, large = 15x), so para a conta
// de economia. Troque pelos numeros reais dos seus modelos.

const COST = { small: 1, large: 15 };

export function createMetrics(cost = COST) {
  let total = 0;
  let small = 0;
  let large = 0;
  let escalated = 0;
  let spent = 0; // custo real acumulado com roteamento

  return {
    // Passe como onEvent do createRouter.
    record(event) {
      total += 1;
      if (event.escalated) {
        // Escalonamento: pagou o barato E o forte na mesma requisicao.
        escalated += 1;
        small += 1;
        large += 1;
        spent += cost.small + cost.large;
      } else if (event.tier === 'large') {
        large += 1;
        spent += cost.large;
      } else {
        small += 1;
        spent += cost.small;
      }
    },

    summary() {
      const wouldSpendAllLarge = total * cost.large;
      const savings = wouldSpendAllLarge - spent;
      return {
        total,
        distribution: { small, large },
        escalationRate: total ? escalated / total : 0,
        spent,
        wouldSpendAllLarge,
        savings,
        savingsPct: wouldSpendAllLarge ? savings / wouldSpendAllLarge : 0,
      };
    },
  };
}
