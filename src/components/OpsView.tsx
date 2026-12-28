import { useState } from 'react';
import { Download } from 'lucide-react';
import { brDate, diffDays, prodOf } from '../pcp/engine';
import type { AtlasState, OpPriority, OpStatus, ProductionOrder } from '../pcp/types';
import { OpStatusBadge, PriorityBadge } from './ui';

interface OpsViewProps {
  state: AtlasState;
  mode?: 'list' | 'kanban';
  demoFocusId?: string | null;
  onModeChange?: (mode: 'list' | 'kanban') => void;
  onMoveOP: (id: string, status: OpStatus) => void;
  onOpenReportOP: (op: ProductionOrder) => void;
  onExportCSV: () => void;
}

const KANBAN_COLS: { status: OpStatus; label: string }[] = [
  { status: 'Planejada', label: 'Planejadas' },
  { status: 'Em Produção', label: 'Em produção' },
  { status: 'Gargalo', label: 'Travadas no gargalo' },
  { status: 'Concluída', label: 'Concluídas' },
];

export function OpsView({
  state,
  mode: controlledMode,
  demoFocusId,
  onModeChange,
  onMoveOP,
  onOpenReportOP,
  onExportCSV,
}: OpsViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [prioFilter, setPrioFilter] = useState<string>('ALL');
  const [localMode, setLocalMode] = useState<'list' | 'kanban'>('list');
  const [dragOpId, setDragOpId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<OpStatus | null>(null);

  const mode = controlledMode ?? localMode;
  const setMode = (next: 'list' | 'kanban') => {
    setLocalMode(next);
    onModeChange?.(next);
  };

  const q = query.trim().toLowerCase();
  const filtered = state.ops.filter((o) => {
    const p = prodOf(o.prod);
    const matchText =
      !q ||
      o.id.toLowerCase().includes(q) ||
      o.client.toLowerCase().includes(q) ||
      (p?.name ?? '').toLowerCase().includes(q);
    const matchSt = statusFilter === 'ALL' || o.status === statusFilter;
    const matchPr = prioFilter === 'ALL' || o.prio === prioFilter;
    return matchText && matchSt && matchPr;
  });

  return (
    <div className="view-enter">
      <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar ordem, cliente ou pedra..."
              aria-label="Buscar ordem, cliente ou pedra"
              className="border border-[#d3d2ca] bg-white px-3 py-1.5 rounded-lg text-[13px] min-w-[225px]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filtrar por situação"
              className="border border-[#d3d2ca] bg-white px-3 py-1.5 rounded-lg text-[13px]"
            >
              <option value="ALL">Todas situações</option>
              <option value="Planejada">Planejada</option>
              <option value="Em Produção">Em produção</option>
              <option value="Gargalo">Travada no gargalo</option>
              <option value="Concluída">Concluída</option>
            </select>
            <select
              value={prioFilter}
              onChange={(e) => setPrioFilter(e.target.value)}
              aria-label="Filtrar por prioridade"
              className="border border-[#d3d2ca] bg-white px-3 py-1.5 rounded-lg text-[13px]"
            >
              <option value="ALL">Todas prioridades</option>
              <option value="Urgente">Urgente</option>
              <option value="Alta">Alta</option>
              <option value="Normal">Normal</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="inline-flex bg-[#eeede8] p-[3px] rounded-lg gap-0.5"
              role="group"
              aria-label="Modo de visualização"
            >
              <button
                type="button"
                onClick={() => setMode('list')}
                className={`px-3 py-1 rounded-md text-[12.5px] font-semibold cursor-pointer transition-colors ${
                  mode === 'list' ? 'bg-white text-[#16181c] shadow-sm' : 'text-[#5d6470] hover:text-[#16181c]'
                }`}
              >
                Lista
              </button>
              <button
                type="button"
                onClick={() => setMode('kanban')}
                className={`px-3 py-1 rounded-md text-[12.5px] font-semibold cursor-pointer transition-colors ${
                  mode === 'kanban' ? 'bg-white text-[#16181c] shadow-sm' : 'text-[#5d6470] hover:text-[#16181c]'
                }`}
              >
                Quadro Kanban
              </button>
            </div>
            <button
              type="button"
              onClick={onExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[12.5px] font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Excel
            </button>
          </div>
        </div>

        {/* List View */}
        {mode === 'list' ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#e6e5df] bg-[#f6f6f3] text-[12px] text-[#5d6470]">
                  <th className="text-left font-semibold px-3 py-2.5">Ordem</th>
                  <th className="text-left font-semibold px-3 py-2.5">Produto, obra e lote</th>
                  <th className="text-left font-semibold px-3 py-2.5">Setor</th>
                  <th className="text-left font-semibold px-3 py-2.5">Avanço e perda</th>
                  <th className="text-left font-semibold px-3 py-2.5">Prazo</th>
                  <th className="text-left font-semibold px-3 py-2.5">Prioridade</th>
                  <th className="text-left font-semibold px-3 py-2.5">Situação</th>
                  <th className="text-left font-semibold px-3 py-2.5">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-7 text-[#5d6470]">
                      Nenhuma ordem encontrada com esses filtros.
                    </td>
                  </tr>
                ) : (
                  filtered.map((o) => {
                    const p = prodOf(o.prod);
                    const pct = Math.min(100, Math.round((o.good / o.qty) * 100));
                    const d = diffDays(o.due);
                    const barColor =
                      o.status === 'Gargalo'
                        ? '#be123c'
                        : o.status === 'Concluída'
                        ? '#15803d'
                        : '#0f4c5c';
                    return (
                      <tr key={o.id} className="border-b border-[#ecebe5] last:border-b-0 hover:bg-[#fafaf8]">
                        <td className="px-3 py-3 num font-bold text-[#16181c]">{o.id}</td>
                        <td className="px-3 py-3">
                          <strong className="text-[#16181c]">{p?.name ?? o.prod}</strong>
                          <div className="text-[11.5px] text-[#5d6470]">
                            {o.client}
                            {o.lot ? ` · ${o.lot}` : ''}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-[#4b525c]">{o.res}</td>
                        <td className="px-3 py-3 min-w-[168px]">
                          <div className="flex justify-between text-[12px] num gap-2">
                            <span className="text-[#16181c] font-medium">
                              {o.good}/{o.qty} m² ({pct}%)
                            </span>
                            <span className={o.scrap > 0 ? 'text-[#be123c] font-semibold' : 'text-[#5d6470]'}>
                              {o.scrap} m² perda
                            </span>
                          </div>
                          <div className="h-[7px] bg-[#ecebe5] rounded-full overflow-hidden mt-1.5">
                            <div
                              className="h-full rounded-full transition-[width] duration-300"
                              style={{ width: `${pct}%`, background: barColor }}
                            />
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          {o.status === 'Concluída' ? (
                            <span className="num text-[#4b525c]">{brDate(o.due)}</span>
                          ) : d < 0 ? (
                            <span className="px-2 py-0.5 rounded-md text-[11.5px] font-semibold bg-[#fef2f4] text-[#be123c] num">
                              {brDate(o.due)} ({d}d)
                            </span>
                          ) : d === 0 ? (
                            <span className="px-2 py-0.5 rounded-md text-[11.5px] font-semibold bg-[#fef8ec] text-[#b45309]">
                              Hoje
                            </span>
                          ) : (
                            <span className="num text-[#4b525c]">{brDate(o.due)}</span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <PriorityBadge prio={o.prio as OpPriority} />
                        </td>
                        <td className="px-3 py-3">
                          <OpStatusBadge status={o.status} />
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenReportOP(o)}
                              className="px-2.5 py-1.5 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[12px] font-semibold transition-colors cursor-pointer"
                            >
                              Registrar
                            </button>
                            {o.status !== 'Concluída' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onMoveOP(o.id, o.status === 'Em Produção' ? 'Concluída' : 'Em Produção')
                                }
                                aria-label={`Avançar ${o.id}`}
                                className="px-2.5 py-1.5 rounded-lg bg-[#15803d] hover:bg-[#166534] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                              >
                                →
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* Kanban View */
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5 pb-1">
            {KANBAN_COLS.map(({ status: col, label }) => {
              const items = filtered.filter((o) => o.status === col);
              const isOver = dragOverCol === col;
              return (
                <div
                  key={col}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverCol(col);
                  }}
                  onDragLeave={() => setDragOverCol(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverCol(null);
                    if (dragOpId) {
                      onMoveOP(dragOpId, col);
                      setDragOpId(null);
                    }
                  }}
                  className={`rounded-xl p-3 min-h-[300px] flex flex-col gap-2.5 border transition-colors ${
                    isOver
                      ? 'bg-[#edf5f7] border-[#0f4c5c]'
                      : 'bg-[#f4f3ef] border-[#e6e5df]'
                  }`}
                >
                  <div className="flex justify-between items-center text-[13px] font-bold px-1 py-0.5 text-[#16181c]">
                    <span>{label}</span>
                    <span className="text-[12px] text-[#5d6470] font-semibold num">{items.length}</span>
                  </div>

                  {items.length === 0 ? (
                    <div className="text-center py-8 text-[12px] text-[#5d6470]">
                      Arraste uma ordem para cá
                    </div>
                  ) : (
                    items.map((o) => {
                      const p = prodOf(o.prod);
                      const pct = Math.min(100, Math.round((o.good / o.qty) * 100));
                      const barColor =
                        col === 'Gargalo'
                          ? '#be123c'
                          : col === 'Concluída'
                          ? '#15803d'
                          : '#0f4c5c';
                      return (
                        <div
                          key={o.id}
                          data-demo-focus={
                            demoFocusId === 'kanban-finish' && o.id === 'OP-1043' ? 'true' : undefined
                          }
                          draggable
                          onDragStart={(e) => {
                            setDragOpId(o.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDragOpId(null);
                            setDragOverCol(null);
                          }}
                          className={`bg-white border border-[#e6e5df] rounded-xl p-3.5 cursor-grab active:cursor-grabbing ${
                            dragOpId === o.id ? 'opacity-50' : ''
                          }`}
                        >
                          <div className="flex justify-between items-center gap-2">
                            <strong className="num text-[12.5px] text-[#16181c]">{o.id}</strong>
                            <PriorityBadge prio={o.prio} />
                          </div>
                          <h3 className="text-[13.5px] font-bold text-[#16181c] mt-1.5 leading-snug">
                            {p?.name ?? o.prod}
                          </h3>
                          <div className="text-[12px] text-[#5d6470] mt-0.5">
                            {o.client} · {o.res}
                          </div>
                          {o.lot && (
                            <div className="text-[11.5px] font-semibold text-[#3f4650] mt-1 num">
                              Lote: {o.lot}
                            </div>
                          )}
                          <div className="h-[6px] bg-[#ecebe5] rounded-full overflow-hidden mt-2.5">
                            <div
                              className="h-full rounded-full transition-[width] duration-300"
                              style={{ width: `${pct}%`, background: barColor }}
                            />
                          </div>
                          <div className="flex justify-between text-[11.5px] text-[#5d6470] mt-1.5 num">
                            <span>
                              {o.good}/{o.qty} m²
                            </span>
                            <span>Prazo {brDate(o.due)}</span>
                          </div>
                          <div className="flex gap-2 mt-3 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onOpenReportOP(o)}
                              className="px-2.5 py-1 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[12px] font-semibold transition-colors cursor-pointer"
                            >
                              Registrar
                            </button>
                            {col !== 'Concluída' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onMoveOP(o.id, col === 'Em Produção' ? 'Concluída' : 'Em Produção')
                                }
                                className="px-2.5 py-1 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                              >
                                Avançar →
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
