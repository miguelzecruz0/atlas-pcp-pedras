import { useCallback, useEffect, useMemo, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { DemoTourBar } from './components/DemoTourBar';
import { EstoqueView } from './components/EstoqueView';
import { GargalosView, type SimValues } from './components/GargalosView';
import { IntegracaoView } from './components/IntegracaoView';
import {
  ConfirmResetModal,
  NewActionModal,
  NewDemandModal,
  NewNoteModal,
  NewOpModal,
  ReportOpModal,
  StockMoveModal,
  type NewOpPrefill,
} from './components/Modals';
import { MpsView } from './components/MpsView';
import { OpsView } from './components/OpsView';
import { RelatoriosView } from './components/RelatoriosView';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { DEMO_STEPS, getStepLiveSnapshot, simulateShiftPulse, type StepImpact } from './pcp/demoTour';
import {
  STORE_KEY,
  addKaizenAction,
  addSectorNote,
  advanceRequisition,
  applyStockMovement,
  buildInventoryCsvContent,
  buildOPsCsvContent,
  computeMetrics,
  computeSimulation,
  createCommercialDemand,
  createOrderWithMRP,
  createSeedState,
  createSingleRC,
  cycleActionStatus,
  generateBatchMRP,
  moveOPStatus,
  parseStoredState,
  removeOrder,
  saveOrderReport,
} from './pcp/engine';
import type {
  AtlasState,
  InventoryItem,
  OpStatus,
  ProductionOrder,
  ToastMessage,
  ViewId,
} from './pcp/types';

function loadInitialState(): AtlasState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const validated = parseStoredState(raw);
      if (validated) return validated;
    }
  } catch {
    // Fallback to seed state if storage is unavailable or corrupted
  }
  return createSeedState();
}

export default function App() {
  const [state, setState] = useState<AtlasState>(loadInitialState);
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Controlled sub-view states for interactive demo & seamless manual control
  const [opsMode, setOpsMode] = useState<'list' | 'kanban'>('list');
  const [simValues, setSimValues] = useState<SimValues>({ smed: 0, scrapRed: 0, extraCap: 0 });

  // Interactive demo tour state
  const [tourActive, setTourActive] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);
  const [completedTourSteps, setCompletedTourSteps] = useState<Record<string, boolean>>({});
  const [stepImpacts, setStepImpacts] = useState<Record<string, StepImpact>>({});
  const [tourAutoPlay, setTourAutoPlay] = useState(false);

  // Modals state
  const [newOpOpen, setNewOpOpen] = useState(false);
  const [newOpPrefill, setNewOpPrefill] = useState<NewOpPrefill | null>(null);
  const [newDemandOpen, setNewDemandOpen] = useState(false);
  const [reportOp, setReportOp] = useState<ProductionOrder | null>(null);
  const [moveStockItem, setMoveStockItem] = useState<InventoryItem | null>(null);
  const [newActionOpen, setNewActionOpen] = useState(false);
  const [newNoteOpen, setNewNoteOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const toast = useCallback((msg: string, type: ToastMessage['type'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const metrics = useMemo(() => computeMetrics(state), [state]);
  const currentDemoStep = DEMO_STEPS[tourStepIndex] ?? DEMO_STEPS[0];
  const demoFocusId = tourActive ? currentDemoStep.id : null;
  const liveSnapshot = useMemo(
    () => (tourActive ? getStepLiveSnapshot(currentDemoStep.id, state, simValues) : ''),
    [tourActive, currentDemoStep.id, state, simValues],
  );

  // Smoothly scroll highlighted element into view during the guided demo
  useEffect(() => {
    if (!tourActive) return;
    const timer = window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>('[data-demo-focus="true"]');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 90);
    return () => window.clearTimeout(timer);
  }, [tourActive, tourStepIndex, activeView, opsMode]);

  const downloadCsv = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast(`${filename} baixado.`, 'ok');
  };

  // Interactive demo navigation & action execution
  const selectTourStep = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(DEMO_STEPS.length - 1, index));
    const step = DEMO_STEPS[clamped];
    setTourStepIndex(clamped);
    setActiveView(step.view);
    if (step.id === 'kanban-finish') {
      setOpsMode('kanban');
    }
  }, []);

  const handleToggleTour = () => {
    if (tourActive) {
      setTourActive(false);
      setTourAutoPlay(false);
    } else {
      setTourActive(true);
      setTourAutoPlay(false);
      selectTourStep(0);
    }
  };

  const handleCloseTour = () => {
    setTourActive(false);
    setTourAutoPlay(false);
  };

  const runTourStepAction = useCallback(
    (stepId: string) => {
      if (stepId === 'exec-pulse') {
        const beforeToday = state.daily[state.daily.length - 1]?.r ?? 0;
        const beforeAdh = metrics.adh;
        const nextState = simulateShiftPulse(state, 35);
        const afterToday = nextState.daily[nextState.daily.length - 1]?.r ?? beforeToday;
        const afterAdh = computeMetrics(nextState).adh;
        setState(nextState);
        setStepImpacts((prev) => ({
          ...prev,
          [stepId]: {
            before: `Hoje ${beforeToday} m² · Meta ${beforeAdh}%`,
            after: `Hoje ${afterToday} m² · Meta ${afterAdh}%`,
            summary: '+35 m² registrados no turno',
          },
        }));
        setCompletedTourSteps((prev) => ({ ...prev, [stepId]: true }));
        toast('Produção registrada: +35 m² liberados no acabamento.', 'ok');
        return;
      }

      if (stepId === 'mps-mrp') {
        const ped = metrics.dRows.find((r) => r.id === 'PED-8801');
        if (ped && ped.net > 0) {
          const { nextState, opId, rcsCreated } = createOrderWithMRP(state, {
            prod: 'PA-003',
            qty: ped.net,
            client: `${ped.client} (${ped.id})`,
            due: ped.due,
            prio: 'Alta',
            autoRC: true,
            lot: 'BL-409 · Tom A1',
          });
          setState(nextState);
          setStepImpacts((prev) => ({
            ...prev,
            [stepId]: {
              before: `PED-8801: faltam ${ped.net} m²`,
              after: `${opId} criada (${ped.net} m²)`,
              summary:
                rcsCreated > 0
                  ? `${rcsCreated} pedido(s) de compra gerado(s)`
                  : 'Chapas reservadas no estoque',
            },
          }));
          toast(
            rcsCreated > 0
              ? `${opId} criada para PED-8801 e ${rcsCreated} pedido(s) enviado(s) para Compras.`
              : `${opId} criada para PED-8801 com chapas e insumos reservados.`,
            'ok',
          );
        } else {
          setStepImpacts((prev) => ({
            ...prev,
            [stepId]: {
              before: 'PED-8801 aguardando ordem',
              after: 'Pedido coberto',
              summary: 'Quantidade já programada na fábrica',
            },
          }));
          toast('O pedido PED-8801 já está totalmente programado.', 'info');
        }
        setCompletedTourSteps((prev) => ({ ...prev, [stepId]: true }));
        return;
      }

      if (stepId === 'kanban-finish') {
        setOpsMode('kanban');
        const target = state.ops.find((o) => o.id === 'OP-1043');
        const paBefore = state.inv.find((i) => i.code === 'PA-002')?.qty ?? 0;
        if (target && target.status !== 'Concluída') {
          const res = moveOPStatus(state, 'OP-1043', 'Concluída');
          const paAfter = res.nextState.inv.find((i) => i.code === 'PA-002')?.qty ?? paBefore;
          setState(res.nextState);
          setStepImpacts((prev) => ({
            ...prev,
            [stepId]: {
              before: `OP-1043 ${target.status} · Piso pronto ${paBefore} m²`,
              after: `Concluída · Piso pronto ${paAfter} m²`,
              summary: 'Chapas e resina baixadas do estoque',
            },
          }));
          toast('OP-1043 concluída! Piso liberado no estoque e chapas baixadas.', 'ok');
        } else {
          toast('OP-1043 já está concluída no quadro.', 'info');
        }
        setCompletedTourSteps((prev) => ({ ...prev, [stepId]: true }));
        return;
      }

      if (stepId === 'rc-receive') {
        const rc = state.rcs.find((r) => r.id === 'RC-302');
        const mpBefore = state.inv.find((i) => i.code === 'MP-001')?.qty ?? 0;
        if (rc && rc.status !== 'Recebida') {
          let working = state;
          if (rc.status === 'Pendente') {
            working = advanceRequisition(working, 'RC-302').nextState;
          }
          const finalRes = advanceRequisition(working, 'RC-302');
          const mpAfter = finalRes.nextState.inv.find((i) => i.code === 'MP-001')?.qty ?? mpBefore;
          setState(finalRes.nextState);
          setStepImpacts((prev) => ({
            ...prev,
            [stepId]: {
              before: `Chapa Cinza: ${mpBefore} m²`,
              after: `Chapa Cinza: ${mpAfter} m²`,
              summary: 'Compra RC-302 recebida (+450 m²)',
            },
          }));
          toast('RC-302 recebida: +450 m² de Chapa Bruta Cinza Andorinha no pátio!', 'ok');
        } else {
          toast('RC-302 já foi recebida no estoque.', 'info');
        }
        setCompletedTourSteps((prev) => ({ ...prev, [stepId]: true }));
        return;
      }

      if (stepId === 'smed-sim') {
        const baseline = computeSimulation(metrics, 0, 0, 0);
        const nextSim: SimValues = { smed: 25, scrapRed: 40, extraCap: 15 };
        setSimValues(nextSim);
        const projected = computeSimulation(metrics, nextSim.smed, nextSim.scrapRed, nextSim.extraCap);
        setStepImpacts((prev) => ({
          ...prev,
          [stepId]: {
            before: `Eficiência ${baseline.newOee.toFixed(1)}% · ${metrics.bn.name} ${baseline.newLoadPct}%`,
            after: `Eficiência ${projected.newOee.toFixed(1)}% · ${metrics.bn.name} ${projected.newLoadPct}%`,
            summary: `+${projected.weeklyGain} m²/sem de produção extra`,
          },
        }));
        toast(
          `Simulação aplicada: eficiência sobe para ${projected.newOee.toFixed(1)}% (+${projected.weeklyGain} m²/sem).`,
          'ok',
        );
        setCompletedTourSteps((prev) => ({ ...prev, [stepId]: true }));
        return;
      }

      if (stepId === 'pareto-report') {
        setState(createSeedState());
        setSimValues({ smed: 0, scrapRed: 0, extraCap: 0 });
        setOpsMode('list');
        setCompletedTourSteps({});
        setStepImpacts({});
        setTourAutoPlay(false);
        toast('Exemplo inicial restaurado para um novo teste.', 'ok');
      }
    },
    [metrics, state, toast],
  );

  // Auto-Play sequence for interactive demo
  useEffect(() => {
    if (!tourActive || !tourAutoPlay) return;
    const currentStep = DEMO_STEPS[tourStepIndex];
    if (!currentStep) return;

    const alreadyDone = Boolean(completedTourSteps[currentStep.id]);

    if (!alreadyDone && currentStep.id !== 'pareto-report') {
      const timer = window.setTimeout(() => {
        runTourStepAction(currentStep.id);
      }, 1500);
      return () => window.clearTimeout(timer);
    }

    if (tourStepIndex < DEMO_STEPS.length - 1) {
      const timer = window.setTimeout(() => {
        selectTourStep(tourStepIndex + 1);
      }, 2400);
      return () => window.clearTimeout(timer);
    }

    const stopTimer = window.setTimeout(() => {
      setTourAutoPlay(false);
    }, 1200);
    return () => window.clearTimeout(stopTimer);
  }, [tourActive, tourAutoPlay, tourStepIndex, completedTourSteps, runTourStepAction, selectTourStep]);

  // Handlers
  const handleMoveOP = (id: string, newStatus: OpStatus) => {
    const res = moveOPStatus(state, id, newStatus);
    if (res.event === 'none') return;
    setState(res.nextState);
    if (res.event === 'completed') {
      toast(`${id} concluída! Estoque atualizado automaticamente.`, 'ok');
    } else if (res.event === 'reopened') {
      toast(`${id} reaberta em ${newStatus}. Movimento de estoque estornado.`, 'warn');
    } else {
      toast(`${id} movida para ${newStatus}.`, 'info');
    }
  };

  const handleCreateOP = (input: Parameters<typeof createOrderWithMRP>[1]) => {
    const { nextState, opId, rcsCreated } = createOrderWithMRP(state, input);
    setState(nextState);
    setNewOpOpen(false);
    setNewOpPrefill(null);
    if (rcsCreated > 0) {
      toast(`${opId} emitida + ${rcsCreated} RC(s) enviada(s) para Compras.`, 'warn');
    } else {
      toast(`${opId} emitida com materiais empenhados.`, 'ok');
    }
  };

  const handleSaveReportOP = (input: Parameters<typeof saveOrderReport>[1]) => {
    setState((prev) => saveOrderReport(prev, input));
    setReportOp(null);
    toast(`${input.id} atualizada. OEE e Pareto recalculados.`, 'ok');
  };

  const handleDeleteOP = (id: string) => {
    setState((prev) => removeOrder(prev, id));
    setReportOp(null);
    toast(`${id} removida.`, 'warn');
  };

  const handleCreateDemand = (input: Parameters<typeof createCommercialDemand>[1]) => {
    const { nextState, pedId } = createCommercialDemand(state, input);
    setState(nextState);
    setNewDemandOpen(false);
    toast(`${pedId} adicionado à carteira MPS.`, 'ok');
  };

  const handleDeleteDemand = (id: string) => {
    setState((prev) => ({
      ...prev,
      demands: prev.demands.filter((d) => d.id !== id),
    }));
  };

  const handleStockMove = (input: Parameters<typeof applyStockMovement>[1]) => {
    setState((prev) => applyStockMovement(prev, input));
    const item = state.inv.find((i) => i.code === input.code);
    setMoveStockItem(null);
    toast(`Saldo de ${item?.name ?? input.code} atualizado.`, 'ok');
  };

  const handleCreateRC = (code: string) => {
    const res = createSingleRC(state, code);
    if (!res) return;
    setState(res.nextState);
    toast(`${res.rcId} enviada para Compras.`, 'ok');
  };

  const handleBatchMRP = () => {
    const { nextState, count } = generateBatchMRP(state);
    if (count === 0) {
      toast('Todos os itens críticos já têm RC aberta ou estão OK.', 'info');
      return;
    }
    setState(nextState);
    toast(`${count} RC(s) gerada(s) em lote!`, 'ok');
  };

  const handleAdvanceRC = (rcId: string) => {
    const { nextState, newStatus } = advanceRequisition(state, rcId);
    if (!newStatus) return;
    setState(nextState);
    if (newStatus === 'Em Cotação') {
      toast(`${rcId} movida para Em Cotação.`, 'info');
    } else {
      toast(`${rcId} recebida e saldo abastecido automaticamente!`, 'ok');
    }
  };

  const handleConfirmReset = () => {
    setState(createSeedState());
    setSimValues({ smed: 0, scrapRed: 0, extraCap: 0 });
    setOpsMode('list');
    setCompletedTourSteps({});
    setStepImpacts({});
    setTourAutoPlay(false);
    setResetConfirmOpen(false);
    toast('Cenário demo restaurado.', 'ok');
  };

  return (
    <div className="flex min-h-screen bg-[#f6f6f3]">
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        badges={{
          mps: metrics.netCount,
          ops: metrics.late.length,
          est: metrics.lowStock.length,
          rc: metrics.openRCs.length,
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onRequestReset={() => setResetConfirmOpen(true)}
      />

      <div className="print-main md:ml-[248px] flex-1 min-w-0 flex flex-col">
        <Topbar
          activeView={activeView}
          tourActive={tourActive}
          onOpenMenu={() => setMobileMenuOpen(true)}
          onToggleTour={handleToggleTour}
          onOpenNewOP={() => {
            setNewOpPrefill(null);
            setNewOpOpen(true);
          }}
        />

        <main
          className={`px-4 md:px-7 pt-6 max-w-[1440px] w-full mx-auto ${
            tourActive ? 'pb-72 sm:pb-60' : 'pb-12'
          }`}
        >
          {activeView === 'dashboard' && (
            <DashboardView
              state={state}
              metrics={metrics}
              demoFocusId={demoFocusId}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'mps' && (
            <MpsView
              state={state}
              metrics={metrics}
              demoFocusId={demoFocusId}
              onOpenNewDemand={() => setNewDemandOpen(true)}
              onPlanFromDemand={(prod, qty, client, pedId, due) => {
                setNewOpPrefill({ prod, qty, client: `${client} (${pedId})`, due });
                setNewOpOpen(true);
              }}
              onDeleteDemand={handleDeleteDemand}
            />
          )}

          {activeView === 'ops' && (
            <OpsView
              state={state}
              mode={opsMode}
              demoFocusId={demoFocusId}
              onModeChange={setOpsMode}
              onMoveOP={handleMoveOP}
              onOpenReportOP={(op) => setReportOp(op)}
              onExportCSV={() => downloadCsv('Atlas_PCP_OPs.csv', buildOPsCsvContent(state))}
            />
          )}

          {activeView === 'estoque' && (
            <EstoqueView
              state={state}
              onOpenMoveStock={(item) => setMoveStockItem(item)}
              onCreateRC={handleCreateRC}
              onBatchMRP={handleBatchMRP}
              onExportCSV={() =>
                downloadCsv('Atlas_PCP_Estoque.csv', buildInventoryCsvContent(state))
              }
            />
          )}

          {activeView === 'gargalos' && (
            <GargalosView
              state={state}
              metrics={metrics}
              simValues={simValues}
              demoFocusId={demoFocusId}
              onSimChange={setSimValues}
              onOpenNewAction={() => setNewActionOpen(true)}
              onCycleAction={(id) => setState((prev) => cycleActionStatus(prev, id))}
              onDeleteAction={(id) =>
                setState((prev) => ({
                  ...prev,
                  actions: prev.actions.filter((a) => a.id !== id),
                }))
              }
            />
          )}

          {activeView === 'integracao' && (
            <IntegracaoView
              state={state}
              demoFocusId={demoFocusId}
              onAdvanceRC={handleAdvanceRC}
              onOpenNewNote={() => setNewNoteOpen(true)}
            />
          )}

          {activeView === 'relatorios' && (
            <RelatoriosView
              state={state}
              metrics={metrics}
              demoFocusId={demoFocusId}
              onExportOPsCSV={() => downloadCsv('Atlas_PCP_OPs.csv', buildOPsCsvContent(state))}
              onExportEstCSV={() =>
                downloadCsv('Atlas_PCP_Estoque.csv', buildInventoryCsvContent(state))
              }
            />
          )}
        </main>
      </div>

      {/* Floating Interactive Demo Tour Dock */}
      <DemoTourBar
        active={tourActive}
        stepIndex={tourStepIndex}
        completedSteps={completedTourSteps}
        stepImpacts={stepImpacts}
        liveSnapshot={liveSnapshot}
        autoPlay={tourAutoPlay}
        onSelectStep={(idx) => {
          setTourAutoPlay(false);
          selectTourStep(idx);
        }}
        onRunStepAction={runTourStepAction}
        onToggleAutoPlay={() => setTourAutoPlay((prev) => !prev)}
        onClose={handleCloseTour}
      />

      {/* Modals */}
      <NewOpModal
        open={newOpOpen}
        prefill={newOpPrefill}
        state={state}
        onClose={() => {
          setNewOpOpen(false);
          setNewOpPrefill(null);
        }}
        onSubmit={handleCreateOP}
      />

      <NewDemandModal
        open={newDemandOpen}
        onClose={() => setNewDemandOpen(false)}
        onSubmit={handleCreateDemand}
      />

      <ReportOpModal
        op={reportOp}
        onClose={() => setReportOp(null)}
        onSave={handleSaveReportOP}
        onDelete={handleDeleteOP}
      />

      <StockMoveModal
        item={moveStockItem}
        onClose={() => setMoveStockItem(null)}
        onSubmit={handleStockMove}
      />

      <NewActionModal
        open={newActionOpen}
        onClose={() => setNewActionOpen(false)}
        onSubmit={(data) => {
          setState((prev) => addKaizenAction(prev, data));
          setNewActionOpen(false);
          toast('Ação adicionada.', 'ok');
        }}
        onWarn={(msg) => toast(msg, 'warn')}
      />

      <NewNoteModal
        open={newNoteOpen}
        onClose={() => setNewNoteOpen(false)}
        onSubmit={(sec, msg) => {
          setState((prev) => addSectorNote(prev, sec, msg));
          setNewNoteOpen(false);
          toast('Alinhamento publicado.', 'ok');
        }}
        onWarn={(msg) => toast(msg, 'warn')}
      />

      <ConfirmResetModal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleConfirmReset}
      />

      {/* Toast stack */}
      <div
        className={`no-print fixed right-4 z-[200] flex flex-col gap-2 max-w-[350px] ${
          tourActive ? 'top-[72px]' : 'bottom-4'
        }`}
        aria-live="polite"
      >
        {toasts.map((t) => {
          const dotColor =
            t.type === 'ok'
              ? 'bg-emerald-400'
              : t.type === 'warn'
              ? 'bg-amber-400'
              : t.type === 'bad'
              ? 'bg-red-400'
              : 'bg-blue-400';
          return (
            <div
              key={t.id}
              className="bg-[#14171a] text-white px-3.5 py-2.5 rounded-xl text-[12.5px] shadow-xl flex items-center gap-2.5 border border-white/12"
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
              <span>{t.msg}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
