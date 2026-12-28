import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_STEPS, getStepLiveSnapshot, simulateShiftPulse } from './demoTour';
import {
  advanceRequisition,
  applyStockMovement,
  buildOPsCsvContent,
  computeDemandRows,
  computeMetrics,
  computeReservedQty,
  computeSimulation,
  createOrderWithMRP,
  createSeedState,
  generateBatchMRP,
  moveOPStatus,
  parseStoredState,
  sanitizeCsvCell,
} from './engine';

const FIXED_BASE = new Date('2026-12-21T12:00:00');

test('seed metrics identify Politriz bottleneck, low stock, and net demand in m²', () => {
  const state = createSeedState(FIXED_BASE);
  const m = computeMetrics(state, FIXED_BASE);

  assert.equal(m.bn.name, 'Politriz');
  assert.ok(m.bn.pct > 100, `Expected Politriz load > 100%, got ${m.bn.pct}%`);
  assert.ok(m.oee > 60 && m.oee < 90);
  assert.ok(m.netCount > 0);
  assert.ok(m.lowStock.length > 0);
});

test('MPS netting subtracts PA stock and open OPs sequentially by due date', () => {
  const state = createSeedState(FIXED_BASE);
  const rows = computeDemandRows(state);

  const ped8801 = rows.find((r) => r.id === 'PED-8801');
  assert.ok(ped8801);
  // PA-003: qty=220 m², PA stock=30 m², OP-1042 open remaining = 120 - 50 = 70 m² => net = 120 m²
  assert.equal(ped8801.paUse, 30);
  assert.equal(ped8801.opUse, 70);
  assert.equal(ped8801.net, 120);
});

test('completing an OP updates PA stock, consumes stone slabs & resin, and reopening reverts it', () => {
  const state = createSeedState(FIXED_BASE);
  const initialPa002 = state.inv.find((i) => i.code === 'PA-002')!.qty;
  const initialMp002 = state.inv.find((i) => i.code === 'MP-002')!.qty;

  // OP-1043 is PA-002 (Mármore Branco Paraná), qty=160 m², good=110 m² -> completing sets good=160
  const { nextState: completed, event } = moveOPStatus(state, 'OP-1043', 'Concluída');
  assert.equal(event, 'completed');
  assert.equal(completed.inv.find((i) => i.code === 'PA-002')!.qty, initialPa002 + 160);
  assert.equal(
    completed.inv.find((i) => i.code === 'MP-002')!.qty,
    Math.round((initialMp002 - 1.1 * 160) * 10) / 10,
  );

  const { nextState: reopened, event: reopenEvent } = moveOPStatus(completed, 'OP-1043', 'Em Produção');
  assert.equal(reopenEvent, 'reopened');
  assert.equal(reopened.inv.find((i) => i.code === 'PA-002')!.qty, initialPa002);
  assert.equal(reopened.inv.find((i) => i.code === 'MP-002')!.qty, initialMp002);
});

test('createOrderWithMRP reserves BOM items and auto-creates RCs for items below minimum', () => {
  const state = createSeedState(FIXED_BASE);
  const beforeReserved = computeReservedQty(state, 'IN-003');

  const { nextState, opId, rcsCreated } = createOrderWithMRP(
    state,
    {
      prod: 'PA-003',
      qty: 120,
      client: 'Teste Obra',
      due: '2026-12-26',
      prio: 'Alta',
      autoRC: true,
      lot: 'BL-409 · Tom A1',
    },
    FIXED_BASE,
  );

  assert.equal(opId, 'OP-1047');
  assert.ok(rcsCreated >= 1);
  const afterReserved = computeReservedQty(nextState, 'IN-003');
  assert.equal(afterReserved, Math.round((beforeReserved + 120 * 1.05) * 10) / 10);
});

test('advancing RC to Recebida increments physical slab inventory automatically', () => {
  const state = createSeedState(FIXED_BASE);
  const mp001Before = state.inv.find((i) => i.code === 'MP-001')!.qty;

  // RC-302 is Em Cotação for 450 m² of MP-001 (Chapa Bruta Granito Cinza Andorinha)
  const { nextState, newStatus } = advanceRequisition(state, 'RC-302');
  assert.equal(newStatus, 'Recebida');
  assert.equal(nextState.inv.find((i) => i.code === 'MP-001')!.qty, mp001Before + 450);
});

test('batch MRP only generates RCs for non-PA items below minimum without open RC', () => {
  const state = createSeedState(FIXED_BASE);
  const { count } = generateBatchMRP(state);
  assert.equal(count, 0);

  const afterMove = applyStockMovement(state, {
    code: 'IN-004',
    opType: 'set',
    qty: 5,
    note: 'Teste ruptura paletes',
  });
  const batch = generateBatchMRP(afterMove);
  assert.ok(batch.count >= 1);
  assert.ok(batch.nextState.rcs.some((r) => r.code === 'IN-004' && r.status === 'Pendente'));
});

test('SMED simulator projects higher OEE and lower Politriz bottleneck load', () => {
  const state = createSeedState(FIXED_BASE);
  const m = computeMetrics(state, FIXED_BASE);
  const baseline = computeSimulation(m, 0, 0, 0);
  const improved = computeSimulation(m, 30, 50, 20);

  assert.ok(improved.newOee > baseline.newOee);
  assert.ok(improved.newLoadPct < baseline.newLoadPct);
  assert.ok(improved.weeklyGain > 0);
});

test('interactive demo steps cover 6 distinct views, simulateShiftPulse, and live snapshots', () => {
  assert.equal(DEMO_STEPS.length, 6);
  const state = createSeedState(FIXED_BASE);
  const beforeToday = state.daily[state.daily.length - 1].r;
  const next = simulateShiftPulse(state, 35);
  const afterToday = next.daily[next.daily.length - 1].r;

  assert.equal(afterToday, beforeToday + 35);
  assert.equal(next.feed[0].sec, 'Estoque');
  for (const step of DEMO_STEPS) {
    const snap = getStepLiveSnapshot(step.id, state, { smed: 0, scrapRed: 0, extraCap: 0 });
    assert.ok(snap.length > 10);
  }
});

test('CSV export neutralizes spreadsheet formula prefixes while keeping numbers and plain dashes intact', () => {
  assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), '"\'=SUM(A1:A2)"');
  assert.equal(sanitizeCsvCell(' +1+1'), '"\' +1+1"');
  assert.equal(sanitizeCsvCell('@SUM(1,2)'), '"\'@SUM(1,2)"');
  assert.equal(sanitizeCsvCell('-2+3'), '"\'-2+3"');
  assert.equal(sanitizeCsvCell('-'), '"-"');
  assert.equal(sanitizeCsvCell(-15), '"-15"');

  const seed = createSeedState(FIXED_BASE);
  const { nextState } = createOrderWithMRP(
    seed,
    {
      prod: 'PA-001',
      qty: Number.NaN,
      client: '=HYPERLINK("https://example.com","Clique")',
      due: '2026-12-28',
      prio: 'Normal',
      autoRC: false,
      lot: '+LOTE-1',
    },
    FIXED_BASE,
  );
  assert.equal(nextState.ops[0].qty, 1);
  const csv = buildOPsCsvContent(nextState);
  assert.ok(csv.includes('"\'=HYPERLINK(""https://example.com"",""Clique"")"'));
  assert.ok(csv.includes('"\'+LOTE-1"'));
});

test('parseStoredState accepts valid state and rejects corrupted or incomplete payloads', () => {
  const validJson = JSON.stringify(createSeedState(FIXED_BASE));
  assert.ok(parseStoredState(validJson) !== null);

  assert.equal(parseStoredState('{invalid json'), null);
  assert.equal(parseStoredState('null'), null);
  assert.equal(parseStoredState('[]'), null);
  assert.equal(parseStoredState(JSON.stringify({ ops: [] })), null);
  const emptyCenters = { ...createSeedState(FIXED_BASE), centers: [] };
  assert.equal(parseStoredState(JSON.stringify(emptyCenters)), null);
});
