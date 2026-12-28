import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { computeSimulation } from '../pcp/engine';
import type { AtlasState, PcpMetrics } from '../pcp/types';
import { ActionStatusBadge, CapacityBars } from './ui';

export interface SimValues {
  smed: number;
  scrapRed: number;
  extraCap: number;
}

interface GargalosViewProps {
  state: AtlasState;
  metrics: PcpMetrics;
  simValues?: SimValues;
  demoFocusId?: string | null;
  onSimChange?: (next: SimValues) => void;
  onOpenNewAction: () => void;
  onCycleAction: (id: number) => void;
  onDeleteAction: (id: number) => void;
}

export function GargalosView({
  state,
  metrics,
  simValues,
  demoFocusId,
  onSimChange,
  onOpenNewAction,
  onCycleAction,
  onDeleteAction,
}: GargalosViewProps) {
  const [localSim, setLocalSim] = useState<SimValues>({ smed: 0, scrapRed: 0, extraCap: 0 });
  const currentSim = simValues ?? localSim;
  const updateSim = (patch: Partial<SimValues>) => {
    const next = { ...currentSim, ...patch };
    setLocalSim(next);
    onSimChange?.(next);
  };
  const { smed, scrapRed, extraCap } = currentSim;

  const sim = computeSimulation(metrics, smed, scrapRed, extraCap);
  const simLoadColor =
    sim.newLoadPct > 100 ? '#be123c' : sim.newLoadPct > 85 ? '#b45309' : '#15803d';

  return (
    <div className="view-enter space-y-5">
      {/* 3 Efficiency Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
          <div className="text-[13px] font-semibold text-[#5d6470]">Máquinas ativas (Disponibilidade)</div>
          <div className="text-[30px] font-extrabold text-[#16181c] my-1.5 num leading-none">
            {metrics.avail.toFixed(1)}%
          </div>
          <div className="h-[7px] bg-[#ecebe5] rounded-full overflow-hidden mt-3">
            <div className="h-full rounded-full bg-[#0f4c5c]" style={{ width: `${metrics.avail}%` }} />
          </div>
        </div>
        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
          <div className="text-[13px] font-semibold text-[#5d6470]">Ritmo de produção (Performance)</div>
          <div className="text-[30px] font-extrabold text-[#16181c] my-1.5 num leading-none">
            {metrics.perf.toFixed(1)}%
          </div>
          <div className="h-[7px] bg-[#ecebe5] rounded-full overflow-hidden mt-3">
            <div className="h-full rounded-full bg-[#2b6f80]" style={{ width: `${metrics.perf}%` }} />
          </div>
        </div>
        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
          <div className="text-[13px] font-semibold text-[#5d6470]">Peças sem defeito (Qualidade)</div>
          <div className="text-[30px] font-extrabold text-[#16181c] my-1.5 num leading-none">
            {metrics.qual.toFixed(1)}%
          </div>
          <div className="h-[7px] bg-[#ecebe5] rounded-full overflow-hidden mt-3">
            <div className="h-full rounded-full bg-[#15803d]" style={{ width: `${metrics.qual}%` }} />
          </div>
        </div>
      </div>

      {/* Bottleneck Capacity + What-if Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 mb-4 flex-wrap">
              <div>
                <h2 className="text-[15.5px] font-bold text-[#16181c]">
                  Uso das máquinas por setor
                </h2>
                <p className="text-[13px] text-[#5d6470] mt-0.5">
                  O setor mais cheio limita quanto a fábrica inteira consegue entregar
                </p>
              </div>
              <span className="text-[12.5px] font-bold text-[#be123c] num whitespace-nowrap">
                Gargalo: {metrics.bn.name} ({metrics.bn.pct}%)
              </span>
            </div>

            <CapacityBars loads={metrics.loads} />
          </div>

          <div className="mt-4 pt-3.5 border-t border-[#e6e5df] text-[13px] text-[#4b525c]">
            {metrics.bn.pct > 100 ? (
              <>
                <strong className="text-[#16181c]">Resumo prático:</strong> o setor{' '}
                <strong>{metrics.bn.name}</strong> está{' '}
                <strong className="num text-[#be123c]">
                  {metrics.bn.load - metrics.bn.cap}h acima do limite
                </strong>
                . Cada hora liberada aqui aumenta a entrega da fábrica inteira.
              </>
            ) : (
              <>
                <strong className="text-[#16181c]">Resumo prático:</strong> nenhum setor passou de
                100%. Maior ocupação hoje:{' '}
                <strong className="num text-[#16181c]">
                  {metrics.bn.name} ({metrics.bn.pct}%)
                </strong>
                .
              </>
            )}
          </div>
        </div>

        <div
          data-demo-focus={demoFocusId === 'smed-sim' ? 'true' : undefined}
          className="rounded-2xl p-5 border border-[#c5dce2] bg-[#f1f7f8]"
        >
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[15.5px] font-bold text-[#16181c]">
                Simulador de melhorias (&quot;E se?&quot;)
              </h2>
              <p className="text-[13px] text-[#4b525c] mt-0.5">
                Arraste os controles para testar o ganho antes de investir
              </p>
            </div>
            <button
              type="button"
              onClick={() => updateSim({ smed: 0, scrapRed: 0, extraCap: 0 })}
              className="px-3 py-1.5 rounded-lg border border-[#b8d4dc] bg-white hover:bg-[#edf5f7] text-[#16181c] text-[12px] font-semibold transition-colors cursor-pointer"
            >
              Zerar
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="sim-smed"
                className="flex justify-between text-[13px] font-semibold text-[#16181c] mb-1.5"
              >
                <span>Troca mais rápida de cabeçotes e chapas (SMED)</span>
                <span className="num text-[#0f4c5c]">{smed}%</span>
              </label>
              <input
                id="sim-smed"
                type="range"
                min={0}
                max={40}
                value={smed}
                onChange={(e) => updateSim({ smed: Number(e.target.value) })}
                className="w-full accent-[#0f4c5c] cursor-pointer"
              />
            </div>

            <div>
              <label
                htmlFor="sim-scrap"
                className="flex justify-between text-[13px] font-semibold text-[#16181c] mb-1.5"
              >
                <span>Menos trincas e retrabalho no acabamento</span>
                <span className="num text-[#0f4c5c]">{scrapRed}%</span>
              </label>
              <input
                id="sim-scrap"
                type="range"
                min={0}
                max={80}
                value={scrapRed}
                onChange={(e) => updateSim({ scrapRed: Number(e.target.value) })}
                className="w-full accent-[#0f4c5c] cursor-pointer"
              />
            </div>

            <div>
              <label
                htmlFor="sim-cap"
                className="flex justify-between text-[13px] font-semibold text-[#16181c] mb-1.5"
              >
                <span>Horas extras ou turno adicional no gargalo</span>
                <span className="num text-[#0f4c5c]">+{extraCap}%</span>
              </label>
              <input
                id="sim-cap"
                type="range"
                min={0}
                max={35}
                value={extraCap}
                onChange={(e) => updateSim({ extraCap: Number(e.target.value) })}
                className="w-full accent-[#0f4c5c] cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#cfe2e7] bg-white rounded-xl border border-[#d6e5e9] mt-5 py-3">
            <div className="px-2 text-center">
              <div className="text-[11.5px] font-semibold text-[#5d6470]">Eficiência (OEE)</div>
              <strong className="block text-[21px] mt-0.5 num text-[#0f4c5c]" data-testid="sim-oee">
                {sim.newOee.toFixed(1)}%
              </strong>
            </div>
            <div className="px-2 text-center">
              <div className="text-[11.5px] font-semibold text-[#5d6470]">Uso do gargalo</div>
              <strong
                className="block text-[21px] mt-0.5 num"
                style={{ color: simLoadColor }}
                data-testid="sim-load"
              >
                {sim.newLoadPct}%
              </strong>
            </div>
            <div className="px-2 text-center">
              <div className="text-[11.5px] font-semibold text-[#5d6470]">Produção extra</div>
              <strong className="block text-[21px] mt-0.5 num text-[#15803d]" data-testid="sim-gain">
                +{sim.weeklyGain} m²/sem
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Improvement Action Plan */}
      <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
        <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
          <div>
            <h2 className="text-[15.5px] font-bold text-[#16181c]">
              Plano de melhorias da fábrica
            </h2>
            <p className="text-[13px] text-[#5d6470] mt-0.5">
              Ações práticas para reduzir paradas, quebras e tempo de troca
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewAction}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[13px] font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nova melhoria
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e6e5df] bg-[#f6f6f3] text-[12px] text-[#5d6470]">
                <th className="text-left font-semibold px-3 py-2.5">O que fazer</th>
                <th className="text-left font-semibold px-3 py-2.5">Motivo</th>
                <th className="text-left font-semibold px-3 py-2.5">Setor</th>
                <th className="text-left font-semibold px-3 py-2.5">Responsável</th>
                <th className="text-left font-semibold px-3 py-2.5">Ganho previsto</th>
                <th className="text-left font-semibold px-3 py-2.5">Situação</th>
                <th className="text-left font-semibold px-3 py-2.5">Ações</th>
              </tr>
            </thead>
            <tbody>
              {state.actions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-7 text-[#5d6470]">
                    Nenhuma ação de melhoria cadastrada.
                  </td>
                </tr>
              ) : (
                state.actions.map((a) => (
                  <tr key={a.id} className="border-b border-[#ecebe5] last:border-b-0 hover:bg-[#fafaf8]">
                    <td className="px-3 py-3 font-semibold text-[#16181c]">{a.what}</td>
                    <td className="px-3 py-3 text-[#5d6470]">{a.why}</td>
                    <td className="px-3 py-3 text-[#4b525c] whitespace-nowrap">{a.sec}</td>
                    <td className="px-3 py-3 text-[#4b525c]">{a.owner}</td>
                    <td className="px-3 py-3 font-semibold text-[#0f4c5c] whitespace-nowrap">
                      {a.gain}
                    </td>
                    <td className="px-3 py-3">
                      <ActionStatusBadge status={a.status} />
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onCycleAction(a.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[12px] font-semibold transition-colors cursor-pointer"
                        >
                          Avançar
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAction(a.id)}
                          aria-label={`Remover melhoria ${a.what}`}
                          className="p-1.5 rounded-lg border border-[#d3d2ca] text-[#5d6470] hover:text-[#be123c] hover:bg-[#fef2f4] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
