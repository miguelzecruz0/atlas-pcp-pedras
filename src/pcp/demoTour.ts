import { cloneState, computeMetrics, computeSimulation, formatNum } from './engine';
import type { AtlasState, ViewId } from './types';

export interface DemoStep {
  id: string;
  stepNumber: number;
  shortLabel: string;
  title: string;
  view: ViewId;
  summary: string;
  watchHint: string;
  actionLabel: string;
  doneLabel: string;
}

export interface StepImpact {
  before: string;
  after: string;
  summary: string;
}

export const DEMO_STEPS: DemoStep[] = [
  {
    id: 'exec-pulse',
    stepNumber: 1,
    shortLabel: 'Resumo',
    title: 'Resumo da produção ao vivo',
    view: 'dashboard',
    summary:
      'Veja em segundos quantos m² saíram hoje, a eficiência da fábrica e onde há fila. Simule um avanço de turno para ver o gráfico subir na hora.',
    watchHint: 'Gráfico "Produção dos últimos 7 dias" (barra Hoje)',
    actionLabel: 'Simular +35 m² no turno',
    doneLabel: 'Turno registrado (+35 m²)',
  },
  {
    id: 'mps-mrp',
    stepNumber: 2,
    shortLabel: 'Pedidos',
    title: 'Pedidos e cálculo do que produzir',
    view: 'mps',
    summary:
      'O sistema desconta o piso pronto e o que já está em fabricação para mostrar o que falta. Crie a ordem do pedido PED-8801 com reserva automática de chapas.',
    watchHint: 'Linha PED-8801 (Construtora Atlântica)',
    actionLabel: 'Criar ordem (PED-8801)',
    doneLabel: 'Pedido PED-8801 programado',
  },
  {
    id: 'kanban-finish',
    stepNumber: 3,
    shortLabel: 'Quadro',
    title: 'Controle por bloco e tonalidade',
    view: 'ops',
    summary:
      'Cada ordem acompanha bloco e tom para evitar diferença de cor na obra. Conclua a OP-1043 para liberar o piso pronto e dar baixa nas chapas.',
    watchHint: 'Cartão OP-1043 no Quadro Kanban',
    actionLabel: 'Concluir OP-1043',
    doneLabel: 'OP-1043 concluída',
  },
  {
    id: 'rc-receive',
    stepNumber: 4,
    shortLabel: 'Compras',
    title: 'Compra de chapas atualiza o estoque',
    view: 'integracao',
    summary:
      'Quando o fornecedor entrega o pedido RC-302 (Chapa Bruta Cinza Andorinha), o saldo no pátio sobe na hora e um aviso aparece para os setores.',
    watchHint: 'Linha RC-302 em Pedidos de compra de materiais',
    actionLabel: 'Receber RC-302 (+450 m²)',
    doneLabel: 'RC-302 recebida no estoque',
  },
  {
    id: 'smed-sim',
    stepNumber: 5,
    shortLabel: 'Simulador',
    title: 'Simulador de melhorias na Politriz',
    view: 'gargalos',
    summary:
      'Teste antes de investir: combine 25% menos tempo de troca, 40% menos trincas e +15% de turno para ver o alívio na Politriz e o ganho em m².',
    watchHint: 'Painel "Simulador de melhorias" à direita',
    actionLabel: 'Testar cenário de melhoria',
    doneLabel: 'Cenário de melhoria aplicado',
  },
  {
    id: 'pareto-report',
    stepNumber: 6,
    shortLabel: 'Relatório',
    title: 'Relatório final e motivos de perda',
    view: 'relatorios',
    summary:
      'Feche a reunião com os números finais em m², as principais causas de trinca e polimento e os botões prontos para baixar em Excel ou PDF.',
    watchHint: 'Gráfico "Principais motivos de perda" à direita',
    actionLabel: 'Restaurar exemplo inicial',
    doneLabel: 'Exemplo restaurado',
  },
];

export function simulateShiftPulse(state: AtlasState, areaDelta = 35): AtlasState {
  const next = cloneState(state);
  const todayBar = next.daily[next.daily.length - 1];
  if (todayBar) {
    todayBar.r = Math.min(todayBar.p + 30, todayBar.r + areaDelta);
  }
  const activeOp =
    next.ops.find((o) => o.id === 'OP-1044') ?? next.ops.find((o) => o.status === 'Em Produção');
  if (activeOp && activeOp.good < activeOp.qty) {
    const added = Math.min(areaDelta, activeOp.qty - activeOp.good);
    activeOp.good += added;
  }
  next.feed.unshift({
    sec: 'Estoque',
    text: `Produção do turno registrada: +${areaDelta} m² liberados no acabamento.`,
    time: 'Agora',
  });
  return next;
}

export function getStepLiveSnapshot(
  stepId: string,
  state: AtlasState,
  simValues: { smed: number; scrapRed: number; extraCap: number },
): string {
  const m = computeMetrics(state);

  if (stepId === 'exec-pulse') {
    const today = state.daily[state.daily.length - 1];
    return `Hoje: ${today?.r ?? 0}/${today?.p ?? 0} m² · Meta cumprida: ${m.adh}% · Gargalo: ${m.bn.name} (${m.bn.pct}%)`;
  }

  if (stepId === 'mps-mrp') {
    const ped = m.dRows.find((r) => r.id === 'PED-8801');
    return ped
      ? ped.net > 0
        ? `PED-8801 (Preto São Gabriel): faltam ${ped.net} m² para programar`
        : 'PED-8801 totalmente coberto por estoque e ordens'
      : `Pedidos aguardando ordem: ${m.netCount}`;
  }

  if (stepId === 'kanban-finish') {
    const op = state.ops.find((o) => o.id === 'OP-1043');
    return op
      ? `OP-1043 (Mármore Branco): ${op.status} · ${op.good}/${op.qty} m² · ${op.lot ?? ''}`
      : `Ordens em andamento: ${m.active.length}`;
  }

  if (stepId === 'rc-receive') {
    const rc = state.rcs.find((r) => r.id === 'RC-302');
    const mp = state.inv.find((i) => i.code === 'MP-001');
    return `RC-302: ${rc?.status ?? 'Recebida'} · Saldo Chapa Cinza Andorinha: ${formatNum(mp?.qty ?? 0)} m²`;
  }

  if (stepId === 'smed-sim') {
    const sim = computeSimulation(m, simValues.smed, simValues.scrapRed, simValues.extraCap);
    return `Eficiência: ${sim.newOee.toFixed(1)}% · Uso ${m.bn.name}: ${sim.newLoadPct}% · Extra: +${sim.weeklyGain} m²/sem`;
  }

  const totalLoss = state.losses.reduce((a, b) => a + b.count, 0);
  return `Eficiência: ${m.oee.toFixed(1)}% · No prazo: ${m.otif}% · Perdas registradas: ${totalLoss} m²`;
}
