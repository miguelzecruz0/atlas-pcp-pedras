import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { DEMO_STEPS, type StepImpact } from '../pcp/demoTour';

interface DemoTourBarProps {
  active: boolean;
  stepIndex: number;
  completedSteps: Record<string, boolean>;
  stepImpacts: Record<string, StepImpact>;
  liveSnapshot: string;
  autoPlay: boolean;
  onSelectStep: (index: number) => void;
  onRunStepAction: (stepId: string) => void;
  onToggleAutoPlay: () => void;
  onClose: () => void;
}

export function DemoTourBar({
  active,
  stepIndex,
  completedSteps,
  stepImpacts,
  liveSnapshot,
  autoPlay,
  onSelectStep,
  onRunStepAction,
  onToggleAutoPlay,
  onClose,
}: DemoTourBarProps) {
  if (!active) return null;

  const step = DEMO_STEPS[stepIndex] ?? DEMO_STEPS[0];
  const isDone = Boolean(completedSteps[step.id]);
  const impact = stepImpacts[step.id];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === DEMO_STEPS.length - 1;
  const progressPct = Math.round(((stepIndex + 1) / DEMO_STEPS.length) * 100);

  return (
    <section
      aria-label="Tour Guiado"
      className="no-print fixed bottom-3 left-1/2 -translate-x-1/2 md:left-[calc(50%+124px)] z-40 w-[calc(100%-24px)] max-w-[820px]"
    >
      <div className="bg-[#14171a] text-[#eef0f3] border border-white/12 rounded-2xl shadow-[0_22px_50px_rgba(20,23,26,0.45)] overflow-hidden">
        {/* Progress bar across top */}
        <div className="h-1 w-full bg-white/10">
          <div
            className={`h-full transition-[width,background-color] duration-300 ${
              autoPlay ? 'bg-[#38a3b8]' : 'bg-[#2288a1]'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="px-4 py-3.5 space-y-2.5">
          {/* Top Row: Named Stepper + Auto-Play & Close */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div
              className="flex items-center gap-1 flex-wrap"
              role="tablist"
              aria-label="Etapas do tour guiado"
            >
              {DEMO_STEPS.map((s, idx) => {
                const current = idx === stepIndex;
                const done = Boolean(completedSteps[s.id]);
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={current}
                    aria-label={`Etapa ${s.stepNumber}: ${s.title}`}
                    onClick={() => onSelectStep(idx)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      current
                        ? 'bg-[#0f4c5c] border-[#2b7a8e] text-white'
                        : done
                        ? 'bg-[#15803d]/20 border-[#22c55e]/35 text-[#86efac] hover:bg-[#15803d]/30'
                        : 'bg-white/[0.05] border-white/10 text-[#c2c7d0] hover:bg-white/10'
                    }`}
                  >
                    <span className="num">{s.stepNumber}</span>
                    <span className="hidden sm:inline">{s.shortLabel}</span>
                    {done && !current && <Check className="w-3 h-3 text-[#86efac]" />}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleAutoPlay}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  autoPlay
                    ? 'bg-[#0f4c5c] border-[#2b7a8e] text-white'
                    : 'bg-white/[0.06] border-white/15 text-[#e5e7eb] hover:bg-white/10'
                }`}
              >
                {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {autoPlay ? 'Pausar' : 'Automático'}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar tour guiado"
                className="p-1.5 rounded-lg text-[#9ca3af] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main Explanation + Action Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#7dd3e4]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  Etapa {step.stepNumber} de {DEMO_STEPS.length}
                </span>
                <h2 className="text-[15px] font-bold text-white leading-snug">{step.title}</h2>
              </div>
              <p className="text-[13px] text-[#d5d9e0] leading-relaxed">{step.summary}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => onRunStepAction(step.id)}
                disabled={isDone && step.id !== 'pareto-report'}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-semibold transition-colors whitespace-nowrap ${
                  isDone && step.id !== 'pareto-report'
                    ? 'bg-[#15803d]/25 text-[#86efac] border border-[#22c55e]/35 cursor-default'
                    : step.id === 'pareto-report'
                    ? 'bg-white/10 hover:bg-white/15 text-white border border-white/15 cursor-pointer'
                    : 'bg-[#0f4c5c] hover:bg-[#146275] text-white cursor-pointer border border-[#2b7a8e]'
                }`}
              >
                {isDone && step.id !== 'pareto-report' ? (
                  <>
                    <Check className="w-4 h-4" />
                    {step.doneLabel}
                  </>
                ) : step.id === 'pareto-report' ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    {step.actionLabel}
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    {step.actionLabel}
                  </>
                )}
              </button>

              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelectStep(Math.max(0, stepIndex - 1))}
                  disabled={isFirst}
                  aria-label="Etapa anterior"
                  className="p-2 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/12 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => (isLast ? onClose() : onSelectStep(stepIndex + 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-white/15 bg-white/10 hover:bg-white/15 text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isLast ? 'Concluir' : 'Próximo'}
                  {!isLast && <ChevronRight className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Live Reading / Before -> After Strip */}
          {impact ? (
            <div className="rounded-xl bg-[#15803d]/18 border border-[#22c55e]/30 px-3 py-2 text-[12.5px] flex items-center gap-2 flex-wrap">
              <span className="font-bold text-[#86efac] inline-flex items-center gap-1 whitespace-nowrap">
                <Check className="w-3.5 h-3.5" />
                Resultado ao vivo:
              </span>
              <span className="text-[#c2c7d0] num line-through">{impact.before}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#86efac] shrink-0" />
              <strong className="text-[#bbf7d0] num">{impact.after}</strong>
              <span className="text-[#d5d9e0]">({impact.summary})</span>
            </div>
          ) : (
            <div className="rounded-xl bg-white/[0.05] border border-white/10 px-3 py-2 text-[12.5px] flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[#d5d9e0] inline-flex items-start sm:items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#7dd3e4] shrink-0 mt-0.5 sm:mt-0" />
                <strong className="text-white whitespace-nowrap shrink-0">Em foco:</strong>
                <span>{step.watchHint}</span>
              </span>
              <span className="text-[#9be4f2] font-semibold num">{liveSnapshot}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
