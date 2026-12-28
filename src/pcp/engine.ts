import type {
  ActionStatus,
  AtlasState,
  CenterLoad,
  DemandRow,
  InventoryItem,
  OpPriority,
  OpStatus,
  PcpMetrics,
  Product,
  ProductionOrder,
  SectorChannel,
  SimulationResult,
} from './types';

export const STORE_KEY = 'atlas_pcp_granito_v1';

export const PRODUCTS: Product[] = [
  {
    code: 'PA-001',
    name: 'Piso Granito Cinza Andorinha 60×60',
    spec: 'Polido · 2cm · Caixa 1,44 m²',
    lead: 3,
    res: 'Corte Ponte',
    h: 0.25,
    bom: [
      { code: 'MP-001', qty: 1.08 },
      { code: 'IN-002', qty: 0.15 },
      { code: 'IN-004', qty: 0.05 },
    ],
  },
  {
    code: 'PA-002',
    name: 'Revest. Mármore Branco Paraná 40×80',
    spec: 'Levigado · 2cm · Caixa 1,28 m²',
    lead: 4,
    res: 'Politriz',
    h: 0.35,
    bom: [
      { code: 'MP-002', qty: 1.1 },
      { code: 'IN-001', qty: 0.35 },
      { code: 'IN-003', qty: 1.05 },
    ],
  },
  {
    code: 'PA-003',
    name: 'Piso Granito Preto São Gabriel 80×80',
    spec: 'Escovado · 2cm · Caixa 1,92 m²',
    lead: 5,
    res: 'Politriz',
    h: 0.4,
    bom: [
      { code: 'MP-003', qty: 1.08 },
      { code: 'IN-001', qty: 0.25 },
      { code: 'IN-003', qty: 1.05 },
    ],
  },
  {
    code: 'PA-004',
    name: 'Revest. Travertino Bege 30×60',
    spec: 'Resinado · 1,5cm · Caixa 1,08 m²',
    lead: 2,
    res: 'Resinagem',
    h: 0.2,
    bom: [
      { code: 'MP-002', qty: 1.08 },
      { code: 'IN-001', qty: 0.45 },
      { code: 'IN-004', qty: 0.05 },
    ],
  },
];

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDays(n: number, baseDate?: Date): string {
  const d = baseDate ? new Date(baseDate) : new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function diffDays(iso: string, baseDate?: Date): number {
  const t = baseDate ? new Date(baseDate) : new Date();
  t.setHours(12, 0, 0, 0);
  return Math.round((new Date(`${iso}T12:00:00`).getTime() - t.getTime()) / 86400000);
}

export function brDate(iso: string): string {
  if (!iso) return '-';
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

export function formatNum(n: number): string {
  return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

function safeFinite(n: number, fallback = 0): number {
  return Number.isFinite(n) ? n : fallback;
}

function clampText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function sanitizeCsvCell(value: string | number): string {
  const str = String(value);
  const needsPrefix =
    typeof value === 'string' &&
    /^[\t\r\n ]*[=+@-]/.test(str) &&
    str.trim() !== '-';
  const neutralized = needsPrefix ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function parseStoredState(raw: string): AtlasState | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const candidate = parsed as Record<string, unknown>;
    const requiredArrays = [
      'demands',
      'inv',
      'ops',
      'centers',
      'daily',
      'losses',
      'rcs',
      'actions',
      'feed',
    ] as const;

    for (const key of requiredArrays) {
      if (!Array.isArray(candidate[key])) return null;
    }

    if (
      typeof candidate.nextOp !== 'number' ||
      !Number.isFinite(candidate.nextOp) ||
      typeof candidate.nextRc !== 'number' ||
      !Number.isFinite(candidate.nextRc) ||
      typeof candidate.nextPed !== 'number' ||
      !Number.isFinite(candidate.nextPed)
    ) {
      return null;
    }

    if ((candidate.centers as unknown[]).length === 0) {
      return null;
    }

    return candidate as unknown as AtlasState;
  } catch {
    return null;
  }
}

export function createSeedState(baseDate?: Date): AtlasState {
  const d = (offset: number) => addDays(offset, baseDate);
  return {
    nextOp: 1047,
    nextRc: 303,
    nextPed: 8805,
    demands: [
      { id: 'PED-8801', client: 'Construtora Atlântica', prod: 'PA-003', qty: 220, due: d(2) },
      { id: 'PED-8802', client: 'Marmoraria Casa Bela', prod: 'PA-002', qty: 260, due: d(5) },
      { id: 'PED-8803', client: 'Shopping Vila Verde', prod: 'PA-004', qty: 320, due: d(3) },
      { id: 'PED-8804', client: 'Arquitetura Horizonte', prod: 'PA-001', qty: 380, due: d(6) },
    ],
    inv: [
      { code: 'MP-001', name: 'Chapa Bruta Granito Cinza Andorinha 2cm', type: 'Matéria-Prima', unit: 'm²', qty: 520, min: 450, avg: 75 },
      { code: 'MP-002', name: 'Chapa Bruta Mármore Branco Paraná 2cm', type: 'Matéria-Prima', unit: 'm²', qty: 680, min: 320, avg: 65 },
      { code: 'MP-003', name: 'Chapa Bruta Granito Preto São Gabriel 2cm', type: 'Matéria-Prima', unit: 'm²', qty: 340, min: 200, avg: 42 },
      { code: 'IN-001', name: 'Resina Epóxi Transparente', type: 'Insumo', unit: 'kg', qty: 280, min: 140, avg: 28 },
      { code: 'IN-002', name: 'Jogo Abrasivos Politriz (60–3000)', type: 'Insumo', unit: 'un', qty: 120, min: 50, avg: 10 },
      { code: 'IN-003', name: 'Tela Fibra de Vidro Anti-Trinca', type: 'Insumo', unit: 'm²', qty: 260, min: 180, avg: 45 },
      { code: 'IN-004', name: 'Palete / Grade Madeira Tratada', type: 'Insumo', unit: 'un', qty: 52, min: 24, avg: 4 },
      { code: 'PA-001', name: 'Piso Granito Cinza Andorinha 60×60', type: 'Produto Acabado', unit: 'm²', qty: 110, min: 80, avg: 25 },
      { code: 'PA-002', name: 'Revest. Mármore Branco Paraná 40×80', type: 'Produto Acabado', unit: 'm²', qty: 40, min: 70, avg: 22 },
      { code: 'PA-003', name: 'Piso Granito Preto São Gabriel 80×80', type: 'Produto Acabado', unit: 'm²', qty: 30, min: 60, avg: 18 },
      { code: 'PA-004', name: 'Revest. Travertino Bege 30×60', type: 'Produto Acabado', unit: 'm²', qty: 140, min: 70, avg: 24 },
    ],
    ops: [
      { id: 'OP-1041', prod: 'PA-001', client: 'Obra Torre Paulista', qty: 160, good: 160, scrap: 2, start: d(-4), due: d(-1), prio: 'Alta', status: 'Concluída', res: 'Corte Ponte', stocked: true, lot: 'BL-598 · Tom P1' },
      { id: 'OP-1042', prod: 'PA-003', client: 'Construtora Atlântica', qty: 120, good: 50, scrap: 12, start: d(-3), due: d(-1), prio: 'Urgente', status: 'Gargalo', res: 'Politriz', stocked: false, lot: 'BL-408 · Tom A1' },
      { id: 'OP-1043', prod: 'PA-002', client: 'Residencial Jardins', qty: 160, good: 110, scrap: 8, start: d(-2), due: d(1), prio: 'Alta', status: 'Em Produção', res: 'Politriz', stocked: false, lot: 'BL-392 · Tom Claro' },
      { id: 'OP-1044', prod: 'PA-004', client: 'Shopping Vila Verde', qty: 200, good: 120, scrap: 6, start: d(-1), due: d(2), prio: 'Normal', status: 'Em Produção', res: 'Resinagem', stocked: false, lot: 'BL-515 · Poroso' },
      { id: 'OP-1045', prod: 'PA-001', client: 'Arquitetura Horizonte', qty: 180, good: 0, scrap: 0, start: d(1), due: d(4), prio: 'Normal', status: 'Planejada', res: 'Corte Ponte', stocked: false, lot: 'BL-601 · Tom P1' },
      { id: 'OP-1046', prod: 'PA-002', client: 'Marmoraria Casa Bela', qty: 80, good: 0, scrap: 0, start: d(2), due: d(5), prio: 'Alta', status: 'Planejada', res: 'Politriz', stocked: false, lot: 'BL-395 · Tom Claro' },
    ],
    centers: [
      { name: 'Teares / Fio', cap: 80, base: 60, avail: 92, perf: 91 },
      { name: 'Resinagem', cap: 80, base: 51, avail: 90, perf: 89 },
      { name: 'Politriz', cap: 82, base: 11, avail: 78, perf: 82 },
      { name: 'Corte Ponte', cap: 76, base: 12, avail: 88, perf: 90 },
      { name: 'Seleção / Palet.', cap: 80, base: 54, avail: 93, perf: 92 },
    ],
    daily: [
      { d: 'D-6', p: 280, r: 260 },
      { d: 'D-5', p: 300, r: 290 },
      { d: 'D-4', p: 320, r: 250 },
      { d: 'D-3', p: 280, r: 270 },
      { d: 'D-2', p: 340, r: 310 },
      { d: 'Ontem', p: 320, r: 290 },
      { d: 'Hoje', p: 300, r: 240 },
    ],
    losses: [
      { reason: 'Trinca / Fissura Natural', count: 14 },
      { reason: 'Risco / Falha Polimento', count: 9 },
      { reason: 'Desbitolamento / Corte', count: 6 },
      { reason: 'Variação de Tonalidade', count: 4 },
      { reason: 'Quebra no Manuseio', count: 2 },
    ],
    rcs: [
      { id: 'RC-301', code: 'IN-003', name: 'Tela Fibra de Vidro Anti-Trinca', qty: 300, unit: 'm²', status: 'Pendente', origin: 'OP-1042' },
      { id: 'RC-302', code: 'MP-001', name: 'Chapa Bruta Granito Cinza Andorinha 2cm', qty: 450, unit: 'm²', status: 'Em Cotação', origin: 'MRP Semanal' },
    ],
    actions: [
      { id: 1, what: 'Implantar SMED na troca de cabeçotes da Politriz', why: 'Troca de abrasivos entre granito e mármore leva 46 min', sec: 'Politriz', owner: 'Carlos Mendes', gain: '+16% capacidade', status: 'Em Andamento' },
      { id: 2, what: 'Elevar ponto de pedido de Tela Fibra de Vidro', why: 'Lead time da resina e tela subiu para 8 dias', sec: 'PCP / Logística', owner: 'Ana Paula', gain: 'Zero rupturas', status: 'Planejada' },
      { id: 3, what: 'Inspeção de veios e fissuras antes da Resinagem', why: 'Reduzir quebra de chapas de Mármore na Politriz', sec: 'Resinagem', owner: 'Marcos Oliveira', gain: '-35% refugo', status: 'Concluída' },
    ],
    feed: [
      { sec: 'Compras', text: 'RC-301 (300 m² Tela Fibra de Vidro) em prioridade. Fornecedor previu entrega para D+2.', time: 'Hoje, 09:40' },
      { sec: 'Comercial', text: 'Construtora Atlântica pediu confirmação de lote e tonalidade da OP-1042 (Preto São Gabriel 80×80).', time: 'Hoje, 08:55' },
      { sec: 'Logística', text: 'Caminhão munck agendado às 14h para Obra Torre Paulista (OP-1041 paletizada).', time: 'Ontem, 17:15' },
      { sec: 'Estoque', text: 'Inventário rotativo de chapas brutas e caixas de piso com acuracidade de 99,4%.', time: 'Ontem, 15:20' },
    ],
  };
}

export function prodOf(code: string): Product | undefined {
  return PRODUCTS.find((p) => p.code === code);
}

export function invOf(state: AtlasState, code: string): InventoryItem | undefined {
  return state.inv.find((i) => i.code === code);
}

export function computeReservedQty(state: AtlasState, code: string): number {
  let sum = 0;
  for (const o of state.ops) {
    if (o.status === 'Concluída' || o.stocked) continue;
    const p = prodOf(o.prod);
    const bomLine = p?.bom.find((x) => x.code === code);
    if (bomLine) {
      sum += bomLine.qty * Math.max(0, o.qty - o.good);
    }
  }
  return Math.round(sum * 10) / 10;
}

export function computeCenterLoads(state: AtlasState): CenterLoad[] {
  return state.centers.map((c) => {
    let opH = 0;
    for (const o of state.ops) {
      if (o.status === 'Concluída') continue;
      const p = prodOf(o.prod);
      if (p && o.res === c.name) {
        opH += Math.max(0, o.qty - o.good) * p.h;
      }
    }
    const load = Math.round(c.base + opH);
    return { ...c, load, pct: Math.round((load / c.cap) * 100) };
  });
}

export function computeDemandRows(state: AtlasState): DemandRow[] {
  const opPool: Record<string, number> = {};
  for (const o of state.ops) {
    if (o.status === 'Concluída') continue;
    opPool[o.prod] = (opPool[o.prod] || 0) + Math.max(0, o.qty - o.good);
  }
  const paPool: Record<string, number> = {};
  for (const i of state.inv) {
    if (i.type === 'Produto Acabado') {
      paPool[i.code] = i.qty;
    }
  }

  return [...state.demands]
    .sort((a, b) => a.due.localeCompare(b.due))
    .map((d) => {
      const paStart = paPool[d.prod] || 0;
      const opStart = opPool[d.prod] || 0;
      const takePA = Math.min(paStart, d.qty);
      const takeOP = Math.min(opStart, d.qty - takePA);
      paPool[d.prod] = paStart - takePA;
      opPool[d.prod] = opStart - takeOP;
      const net = Math.max(0, d.qty - takePA - takeOP);
      return { ...d, paUse: takePA, opUse: takeOP, net };
    });
}

export function computeMetrics(state: AtlasState, baseDate?: Date): PcpMetrics {
  const good = state.ops.reduce((a, o) => a + o.good, 0);
  const scrap = state.ops.reduce((a, o) => a + o.scrap, 0);
  const qual = good + scrap > 0 ? (good / (good + scrap)) * 100 : 98;
  const avail = state.centers.reduce((a, c) => a + c.avail, 0) / state.centers.length;
  const perf = state.centers.reduce((a, c) => a + c.perf, 0) / state.centers.length;
  const oee = (avail / 100) * (perf / 100) * (qual / 100) * 100;

  const active = state.ops.filter((o) => o.status !== 'Concluída');
  const late = active.filter((o) => diffDays(o.due, baseDate) < 0);
  const otif = state.ops.length
    ? Math.round(((state.ops.length - late.length) / state.ops.length) * 100)
    : 100;

  const sP = state.daily.reduce((a, x) => a + x.p, 0);
  const sR = state.daily.reduce((a, x) => a + x.r, 0);
  const adh = sP ? Math.round((sR / sP) * 100) : 100;

  const lowStock = state.inv.filter((i) => i.qty - computeReservedQty(state, i.code) < i.min);
  const loads = computeCenterLoads(state);
  const bn = [...loads].sort((a, b) => b.pct - a.pct)[0];
  const openRCs = state.rcs.filter((r) => r.status !== 'Recebida');
  const dRows = computeDemandRows(state);
  const netCount = dRows.filter((x) => x.net > 0).length;

  return { good, scrap, qual, avail, perf, oee, active, late, otif, adh, lowStock, loads, bn, openRCs, dRows, netCount };
}

export function computeSimulation(
  metrics: PcpMetrics,
  smedPct: number,
  scrapReductionPct: number,
  extraCapPct: number,
): SimulationResult {
  const newAvail = Math.min(98, metrics.avail + smedPct * 0.23);
  const newQual = Math.min(99.8, metrics.qual + (100 - metrics.qual) * (scrapReductionPct / 100));
  const newOee = (newAvail / 100) * (metrics.perf / 100) * (newQual / 100) * 100;
  const effCap = metrics.bn.cap * (1 + extraCapPct / 100 + smedPct * 0.004);
  const newLoadPct = Math.round((metrics.bn.load / effCap) * 100);
  const weeklyGain = Math.max(0, Math.round(((newOee - metrics.oee) / 100) * 1450 + extraCapPct * 2.5));
  return { newOee, newLoadPct, weeklyGain };
}

function applyStockFinishInPlace(state: AtlasState, o: ProductionOrder): void {
  if (o.stocked) return;
  const p = prodOf(o.prod);
  if (!p) return;
  for (const b of p.bom) {
    const item = state.inv.find((i) => i.code === b.code);
    if (item) {
      item.qty = Math.max(0, Math.round((item.qty - b.qty * o.qty) * 10) / 10);
    }
  }
  const pa = state.inv.find((i) => i.code === p.code);
  if (pa) {
    pa.qty = Math.round((pa.qty + o.good) * 10) / 10;
  }
  o.stocked = true;
  state.feed.unshift({
    sec: 'Estoque',
    text: `${o.id} finalizada: +${o.good} m² de ${p.name} no PA e baixa de chapas/insumos.`,
    time: 'Agora',
  });
}

function revertStockFinishInPlace(state: AtlasState, o: ProductionOrder): void {
  if (!o.stocked) return;
  const p = prodOf(o.prod);
  if (!p) return;
  for (const b of p.bom) {
    const item = state.inv.find((i) => i.code === b.code);
    if (item) {
      item.qty = Math.round((item.qty + b.qty * o.qty) * 10) / 10;
    }
  }
  const pa = state.inv.find((i) => i.code === p.code);
  if (pa) {
    pa.qty = Math.max(0, Math.round((pa.qty - o.good) * 10) / 10);
  }
  o.stocked = false;
  state.feed.unshift({
    sec: 'Estoque',
    text: `Estorno de ${o.id}: OP reaberta, saldos devolvidos ao físico.`,
    time: 'Agora',
  });
}

export function cloneState(state: AtlasState): AtlasState {
  return structuredClone(state);
}

export function moveOPStatus(
  state: AtlasState,
  opId: string,
  newStatus: OpStatus,
): { nextState: AtlasState; event: 'none' | 'completed' | 'reopened' | 'moved' } {
  const next = cloneState(state);
  const o = next.ops.find((x) => x.id === opId);
  if (!o || o.status === newStatus) return { nextState: state, event: 'none' };

  const oldStatus = o.status;
  o.status = newStatus;
  if (newStatus === 'Concluída') {
    o.good = o.qty;
    applyStockFinishInPlace(next, o);
    return { nextState: next, event: 'completed' };
  }
  if (oldStatus === 'Concluída') {
    revertStockFinishInPlace(next, o);
    return { nextState: next, event: 'reopened' };
  }
  return { nextState: next, event: 'moved' };
}

export function createOrderWithMRP(
  state: AtlasState,
  input: {
    prod: string;
    qty: number;
    client: string;
    due: string;
    prio: OpPriority;
    autoRC: boolean;
    lot?: string;
  },
  baseDate?: Date,
): { nextState: AtlasState; opId: string; rcsCreated: number } {
  const next = cloneState(state);
  const p = prodOf(input.prod);
  if (!p) throw new Error(`Produto desconhecido: ${input.prod}`);
  const opNum = next.nextOp++;
  const opId = `OP-${opNum}`;
  const qty = Math.max(1, Math.round(safeFinite(input.qty, 1)));
  const client = clampText(input.client, 120) || 'Interno';
  const lot = clampText(input.lot ?? '', 80) || `BL-${opNum - 400} · Tom Padrão`;

  next.ops.unshift({
    id: opId,
    prod: input.prod,
    client,
    qty,
    good: 0,
    scrap: 0,
    start: addDays(0, baseDate),
    due: input.due,
    prio: input.prio,
    status: 'Planejada',
    res: p.res,
    stocked: false,
    lot,
  });

  let rcsCreated = 0;
  if (input.autoRC) {
    for (const b of p.bom) {
      const item = next.inv.find((i) => i.code === b.code);
      if (!item) continue;
      const available = item.qty - computeReservedQty(next, b.code);
      if (available < item.min) {
        const buyQty = Math.ceil((item.min - available) * 1.4);
        next.rcs.unshift({
          id: `RC-${next.nextRc++}`,
          code: item.code,
          name: item.name,
          qty: buyQty,
          unit: item.unit,
          status: 'Pendente',
          origin: opId,
        });
        rcsCreated++;
      }
    }
  }

  next.feed.unshift({
    sec: 'Comercial',
    text: `${opId} emitida: ${qty} m² de ${p.name} (${lot}) p/ ${client} (Entrega ${brDate(input.due)}).`,
    time: 'Agora',
  });
  if (rcsCreated > 0) {
    next.feed.unshift({
      sec: 'Compras',
      text: `${rcsCreated} RC(s) criada(s) pelo MRP para suportar ${opId}.`,
      time: 'Agora',
    });
  }

  return { nextState: next, opId, rcsCreated };
}

export function saveOrderReport(
  state: AtlasState,
  input: {
    id: string;
    good: number;
    scrap: number;
    status: OpStatus;
    lossReason: string;
  },
): AtlasState {
  const next = cloneState(state);
  const o = next.ops.find((x) => x.id === input.id);
  if (!o) return state;

  const nextGood = Math.max(0, Math.min(o.qty, safeFinite(input.good, o.good)));
  const nextScrap = Math.max(0, safeFinite(input.scrap, o.scrap));
  const deltaScrap = Math.max(0, nextScrap - o.scrap);

  o.good = nextGood;
  o.scrap = nextScrap;

  if (deltaScrap > 0) {
    const existing = next.losses.find((l) => l.reason === input.lossReason);
    if (existing) existing.count += deltaScrap;
    else next.losses.push({ reason: input.lossReason, count: deltaScrap });
  }

  const oldStatus = o.status;
  o.status = input.status;
  if (input.status === 'Concluída' && oldStatus !== 'Concluída') {
    applyStockFinishInPlace(next, o);
  } else if (input.status !== 'Concluída' && oldStatus === 'Concluída') {
    revertStockFinishInPlace(next, o);
  }

  return next;
}

export function removeOrder(state: AtlasState, opId: string): AtlasState {
  const next = cloneState(state);
  const o = next.ops.find((x) => x.id === opId);
  if (o?.stocked) revertStockFinishInPlace(next, o);
  next.ops = next.ops.filter((x) => x.id !== opId);
  return next;
}

export function createCommercialDemand(
  state: AtlasState,
  input: { client: string; prod: string; qty: number; due: string },
): { nextState: AtlasState; pedId: string } {
  const next = cloneState(state);
  const pedId = `PED-${next.nextPed++}`;
  const client = clampText(input.client, 120) || 'Novo Cliente';
  const qty = Math.max(1, Math.round(safeFinite(input.qty, 1)));
  next.demands.push({ id: pedId, client, prod: input.prod, qty, due: input.due });
  next.feed.unshift({
    sec: 'Comercial',
    text: `Novo pedido ${pedId}: ${qty} m² de ${prodOf(input.prod)?.name ?? input.prod} para ${client} (Entrega ${brDate(input.due)}).`,
    time: 'Agora',
  });
  return { nextState: next, pedId };
}

export function applyStockMovement(
  state: AtlasState,
  input: { code: string; opType: 'in' | 'out' | 'set'; qty: number; note: string },
): AtlasState {
  const next = cloneState(state);
  const item = next.inv.find((i) => i.code === input.code);
  if (!item) return state;

  const q = Math.max(0, safeFinite(input.qty, 0));
  if (input.opType === 'in') item.qty = Math.round((item.qty + q) * 10) / 10;
  else if (input.opType === 'out') item.qty = Math.max(0, Math.round((item.qty - q) * 10) / 10);
  else item.qty = Math.round(q * 10) / 10;

  const symbol = input.opType === 'in' ? '+' : input.opType === 'out' ? '−' : '=';
  next.feed.unshift({
    sec: 'Estoque',
    text: `Ajuste (${symbol}${q} ${item.unit}) em ${item.name}. ${clampText(input.note, 240)}`.trim(),
    time: 'Agora',
  });
  return next;
}

export function createSingleRC(
  state: AtlasState,
  code: string,
): { nextState: AtlasState; rcId: string } | null {
  const next = cloneState(state);
  const item = next.inv.find((i) => i.code === code);
  if (!item) return null;
  const available = item.qty - computeReservedQty(next, code);
  const qty = Math.max(Math.ceil(item.min * 1.2), Math.ceil((item.min - available) * 1.5));
  const rcId = `RC-${next.nextRc++}`;
  next.rcs.unshift({
    id: rcId,
    code: item.code,
    name: item.name,
    qty,
    unit: item.unit,
    status: 'Pendente',
    origin: 'MRP / Estoque',
  });
  next.feed.unshift({
    sec: 'Compras',
    text: `${rcId} aberta: ${qty} ${item.unit} de ${item.name}.`,
    time: 'Agora',
  });
  return { nextState: next, rcId };
}

export function generateBatchMRP(state: AtlasState): { nextState: AtlasState; count: number } {
  const next = cloneState(state);
  const targets = next.inv.filter(
    (i) =>
      i.type !== 'Produto Acabado' &&
      i.qty - computeReservedQty(next, i.code) < i.min &&
      !next.rcs.some((r) => r.code === i.code && r.status !== 'Recebida'),
  );
  if (targets.length === 0) return { nextState: state, count: 0 };

  for (const item of targets) {
    const available = item.qty - computeReservedQty(next, item.code);
    const qty = Math.max(Math.ceil(item.min * 1.2), Math.ceil((item.min - available) * 1.5));
    next.rcs.unshift({
      id: `RC-${next.nextRc++}`,
      code: item.code,
      name: item.name,
      qty,
      unit: item.unit,
      status: 'Pendente',
      origin: 'MRP / Estoque',
    });
  }
  next.feed.unshift({
    sec: 'Compras',
    text: `Lote MRP gerado com ${targets.length} RC(s) para chapas e insumos abaixo do ponto de pedido.`,
    time: 'Agora',
  });
  return { nextState: next, count: targets.length };
}

export function advanceRequisition(
  state: AtlasState,
  rcId: string,
): { nextState: AtlasState; newStatus: 'Em Cotação' | 'Recebida' | null } {
  const next = cloneState(state);
  const rc = next.rcs.find((x) => x.id === rcId);
  if (!rc) return { nextState: state, newStatus: null };

  if (rc.status === 'Pendente') {
    rc.status = 'Em Cotação';
    next.feed.unshift({
      sec: 'Compras',
      text: `${rc.id} (${rc.name}) entrou em cotação com fornecedores.`,
      time: 'Agora',
    });
    return { nextState: next, newStatus: 'Em Cotação' };
  }
  if (rc.status === 'Em Cotação') {
    rc.status = 'Recebida';
    const item = next.inv.find((i) => i.code === rc.code);
    if (item) {
      item.qty = Math.round((item.qty + rc.qty) * 10) / 10;
    }
    next.feed.unshift({
      sec: 'Estoque',
      text: `${rc.id} recebida! +${rc.qty} ${rc.unit} de ${rc.name} lançados no estoque físico.`,
      time: 'Agora',
    });
    return { nextState: next, newStatus: 'Recebida' };
  }
  return { nextState: state, newStatus: null };
}

export function cycleActionStatus(state: AtlasState, actionId: number): AtlasState {
  const next = cloneState(state);
  const action = next.actions.find((a) => a.id === actionId);
  if (!action) return state;
  const seq: ActionStatus[] = ['Planejada', 'Em Andamento', 'Concluída'];
  action.status = seq[(seq.indexOf(action.status) + 1) % seq.length];
  return next;
}

export function addKaizenAction(
  state: AtlasState,
  input: { what: string; why: string; sec: string; owner: string; gain: string },
): AtlasState {
  const next = cloneState(state);
  next.actions.unshift({
    id: Date.now(),
    what: clampText(input.what, 160),
    why: clampText(input.why, 200) || 'Redução de perdas',
    sec: clampText(input.sec, 60),
    owner: clampText(input.owner, 80) || 'PCP',
    gain: clampText(input.gain, 80) || 'A medir',
    status: 'Planejada',
  });
  return next;
}

export function addSectorNote(
  state: AtlasState,
  sec: SectorChannel,
  msg: string,
): AtlasState {
  const next = cloneState(state);
  next.feed.unshift({ sec, text: clampText(msg, 400), time: 'Agora' });
  return next;
}

export function buildOPsCsvContent(state: AtlasState): string {
  const rows: (string | number)[][] = [
    ['OP', 'Produto', 'Bloco/Tonalidade', 'Cliente', 'Setor', 'Qtd (m2)', 'Boas (m2)', 'Refugo (m2)', 'Inicio', 'Prazo', 'Prioridade', 'Status'],
  ];
  for (const o of state.ops) {
    rows.push([
      o.id,
      prodOf(o.prod)?.name ?? o.prod,
      o.lot ?? '-',
      o.client,
      o.res,
      o.qty,
      o.good,
      o.scrap,
      o.start,
      o.due,
      o.prio,
      o.status,
    ]);
  }
  return '\uFEFF' + rows.map((r) => r.map((v) => sanitizeCsvCell(v)).join(';')).join('\r\n');
}

export function buildInventoryCsvContent(state: AtlasState): string {
  const rows: (string | number)[][] = [
    ['Codigo', 'Item', 'Tipo', 'Unidade', 'Fisico', 'Empenhado', 'Disponivel', 'PontoPedido'],
  ];
  for (const i of state.inv) {
    const res = computeReservedQty(state, i.code);
    rows.push([
      i.code,
      i.name,
      i.type,
      i.unit,
      i.qty,
      res,
      Math.round((i.qty - res) * 10) / 10,
      i.min,
    ]);
  }
  return '\uFEFF' + rows.map((r) => r.map((v) => sanitizeCsvCell(v)).join(';')).join('\r\n');
}
