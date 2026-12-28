import { useState } from 'react';
import { Plus } from 'lucide-react';
import { brDate, diffDays, formatNum } from '../pcp/engine';
import type { AtlasState, SectorChannel } from '../pcp/types';
import { OpStatusBadge, RequisitionBadge } from './ui';

interface IntegracaoViewProps {
  state: AtlasState;
  demoFocusId?: string | null;
  onAdvanceRC: (rcId: string) => void;
  onOpenNewNote: () => void;
}

const CHANNELS: { value: 'ALL' | SectorChannel; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'Comercial', label: 'Comercial' },
  { value: 'Compras', label: 'Compras' },
  { value: 'Estoque', label: 'Estoque' },
  { value: 'Logística', label: 'Logística' },
];

const SECTOR_AVATAR: Record<SectorChannel, { bg: string; fg: string; abbr: string }> = {
  Comercial: { bg: '#edf5f7', fg: '#0f4c5c', abbr: 'CM' },
  Compras: { bg: '#fef8ec', fg: '#b45309', abbr: 'CP' },
  Estoque: { bg: '#eef9f2', fg: '#15803d', abbr: 'ES' },
  Logística: { bg: '#f1f2ee', fg: '#3f4650', abbr: 'LG' },
};

export function IntegracaoView({ state, demoFocusId, onAdvanceRC, onOpenNewNote }: IntegracaoViewProps) {
  const [feedFilter, setFeedFilter] = useState<'ALL' | SectorChannel>('ALL');

  const minD = -4;
  const maxD = 6;
  const span = maxD - minD;
  const todayP = ((0 - minD) / span) * 100;

  const sortedOps = [...state.ops].sort((a, b) => a.due.localeCompare(b.due));
  const filteredFeed = state.feed.filter((f) => feedFilter === 'ALL' || f.sec === feedFilter);

  return (
    <div className="view-enter space-y-5">
      {/* Timeline */}
      <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
        <div className="mb-4">
          <h2 className="text-[15.5px] font-bold text-[#16181c]">
            Linha do tempo de entregas
          </h2>
          <p className="text-[13px] text-[#5d6470] mt-0.5">
            A linha vermelha marca hoje. Barras em vermelho indicam atraso ou parada no gargalo.
          </p>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            <div className="grid grid-cols-[196px_1fr_132px] gap-3 items-center text-[12px] font-semibold text-[#5d6470] pb-2.5 border-b border-[#e6e5df]">
              <span>Ordem / Cliente</span>
              <div className="flex justify-between">
                <span>4d atrás</span>
                <span>2d atrás</span>
                <span className="text-[#be123c] font-bold">Hoje</span>
                <span>+2 dias</span>
                <span>+4 dias</span>
                <span>+6 dias</span>
              </div>
              <span className="text-right">Situação</span>
            </div>

            {sortedOps.map((o) => {
              const s = Math.max(minD, diffDays(o.start));
              const e = Math.min(maxD, Math.max(s + 0.7, diffDays(o.due)));
              const left = ((s - minD) / span) * 100;
              const width = Math.max(7, ((e - s) / span) * 100);
              const barColor =
                o.status === 'Concluída'
                  ? '#15803d'
                  : diffDays(o.due) < 0 || o.status === 'Gargalo'
                  ? '#be123c'
                  : o.status === 'Em Produção'
                  ? '#0f4c5c'
                  : '#7b8390';

              return (
                <div
                  key={o.id}
                  className="grid grid-cols-[196px_1fr_132px] gap-3 items-center py-2.5 border-b border-[#ecebe5] last:border-b-0 text-[13px]"
                >
                  <div className="truncate">
                    <strong className="num text-[#16181c]">{o.id}</strong>{' '}
                    <span className="text-[12px] text-[#5d6470]">{o.client}</span>
                  </div>
                  <div className="relative h-[24px] bg-[#f1f0eb] rounded-lg overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 w-[2px] bg-[#be123c] z-10"
                      style={{ left: `${todayP}%` }}
                    />
                    <div
                      className="absolute top-[3px] bottom-[3px] rounded-[5px] text-white text-[10.5px] font-semibold flex items-center px-2 whitespace-nowrap overflow-hidden num"
                      style={{ left: `${left}%`, width: `${width}%`, background: barColor }}
                    >
                      {brDate(o.start)} → {brDate(o.due)}
                    </div>
                  </div>
                  <div className="text-right">
                    <OpStatusBadge status={o.status} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Purchase Requisitions + Interdepartmental Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          data-demo-focus={demoFocusId === 'rc-receive' ? 'true' : undefined}
          className="bg-white border border-[#e6e5df] rounded-2xl p-5"
        >
          <div className="mb-4">
            <h2 className="text-[15.5px] font-bold text-[#16181c]">
              Pedidos de compra de materiais
            </h2>
            <p className="text-[13px] text-[#5d6470] mt-0.5">
              Ao marcar como recebido, a quantidade entra automaticamente no estoque
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#e6e5df] bg-[#f6f6f3] text-[12px] text-[#5d6470]">
                  <th className="text-left font-semibold px-2.5 py-2.5">Pedido / Origem</th>
                  <th className="text-left font-semibold px-2.5 py-2.5">Material</th>
                  <th className="text-right font-semibold px-2.5 py-2.5">Qtd.</th>
                  <th className="text-left font-semibold px-2.5 py-2.5">Situação</th>
                  <th className="text-left font-semibold px-2.5 py-2.5">Ação</th>
                </tr>
              </thead>
              <tbody>
                {state.rcs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-7 text-[#5d6470]">
                      Nenhum pedido de compra em aberto.
                    </td>
                  </tr>
                ) : (
                  state.rcs.map((r) => {
                    const nextLabel =
                      r.status === 'Pendente'
                        ? 'Cotar'
                        : r.status === 'Em Cotação'
                        ? 'Receber'
                        : null;
                    return (
                      <tr
                        key={r.id}
                        className={`border-b border-[#ecebe5] last:border-b-0 ${
                          demoFocusId === 'rc-receive' && r.id === 'RC-302'
                            ? 'bg-[#edf5f7]'
                            : 'hover:bg-[#fafaf8]'
                        }`}
                      >
                        <td className="px-2.5 py-2.5">
                          <strong className="num text-[#16181c]">{r.id}</strong>
                          <div className="text-[11px] text-[#5d6470]">{r.origin}</div>
                        </td>
                        <td className="px-2.5 py-2.5 text-[#16181c] font-medium">{r.name}</td>
                        <td className="px-2.5 py-2.5 text-right num whitespace-nowrap">
                          {formatNum(r.qty)} {r.unit}
                        </td>
                        <td className="px-2.5 py-2.5">
                          <RequisitionBadge status={r.status} />
                        </td>
                        <td className="px-2.5 py-2.5">
                          {nextLabel ? (
                            <button
                              type="button"
                              onClick={() => onAdvanceRC(r.id)}
                              className={`px-2.5 py-1.5 rounded-lg text-white text-[12px] font-semibold transition-colors cursor-pointer ${
                                r.status === 'Em Cotação'
                                  ? 'bg-[#15803d] hover:bg-[#166534]'
                                  : 'bg-[#0f4c5c] hover:bg-[#0c3d4a]'
                              }`}
                            >
                              {nextLabel}
                            </button>
                          ) : (
                            <span className="text-[12px] text-[#15803d] font-medium">No estoque</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
          <div className="flex items-start justify-between gap-2 mb-3.5">
            <div>
              <h2 className="text-[15.5px] font-bold text-[#16181c]">Avisos entre setores</h2>
              <p className="text-[13px] text-[#5d6470] mt-0.5">
                Recados de Comercial, Compras, Estoque e Logística
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenNewNote}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[12.5px] font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo aviso
            </button>
          </div>

          <div
            className="inline-flex bg-[#eeede8] p-[3px] rounded-lg gap-0.5 mb-3 flex-wrap"
            role="group"
            aria-label="Filtrar setor"
          >
            {CHANNELS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setFeedFilter(c.value)}
                className={`px-2.5 py-1 rounded-md text-[12px] font-semibold cursor-pointer transition-colors ${
                  feedFilter === c.value
                    ? 'bg-white text-[#16181c] shadow-sm'
                    : 'text-[#5d6470] hover:text-[#16181c]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="max-h-[330px] overflow-y-auto divide-y divide-[#ecebe5]">
            {filteredFeed.length === 0 ? (
              <div className="text-center py-7 text-[12.5px] text-[#5d6470]">
                Nenhum aviso registrado neste setor.
              </div>
            ) : (
              filteredFeed.map((f, idx) => {
                const st = SECTOR_AVATAR[f.sec] ?? { bg: '#f1f2ee', fg: '#4b525c', abbr: 'PC' };
                return (
                  <div key={idx} className="flex gap-3 py-3">
                    <div
                      className="w-8 h-8 rounded-lg grid place-items-center text-[11px] font-bold shrink-0"
                      style={{ background: st.bg, color: st.fg }}
                    >
                      {st.abbr}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between text-[12px] gap-2">
                        <strong className="text-[#16181c]">{f.sec}</strong>
                        <span className="text-[#5d6470]">{f.time}</span>
                      </div>
                      <p className="text-[12.5px] text-[#3f4650] mt-0.5 leading-snug">{f.text}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
