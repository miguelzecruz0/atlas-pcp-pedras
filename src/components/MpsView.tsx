import { Plus, Trash2 } from 'lucide-react';
import { PRODUCTS, brDate, invOf, prodOf } from '../pcp/engine';
import type { AtlasState, PcpMetrics } from '../pcp/types';

interface MpsViewProps {
  state: AtlasState;
  metrics: PcpMetrics;
  demoFocusId?: string | null;
  onOpenNewDemand: () => void;
  onPlanFromDemand: (prod: string, qty: number, client: string, pedId: string, due: string) => void;
  onDeleteDemand: (id: string) => void;
}

export function MpsView({
  state,
  metrics,
  demoFocusId,
  onOpenNewDemand,
  onPlanFromDemand,
  onDeleteDemand,
}: MpsViewProps) {
  return (
    <div className="view-enter space-y-5">
      <div
        data-demo-focus={demoFocusId === 'mps-mrp' ? 'true' : undefined}
        className="bg-white border border-[#e6e5df] rounded-2xl p-5"
      >
        <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
          <div>
            <h2 className="text-[15.5px] font-bold text-[#16181c]">
              Pedidos de clientes e o que falta produzir
            </h2>
            <p className="text-[13px] text-[#5d6470] mt-0.5">
              Cálculo automático: pedido do cliente menos o piso pronto em estoque e o que já está em produção
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewDemand}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo pedido de cliente
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e6e5df] bg-[#f6f6f3] text-[12px] text-[#5d6470]">
                <th className="text-left font-semibold px-3 py-2.5">Pedido / Cliente</th>
                <th className="text-left font-semibold px-3 py-2.5">Piso ou revestimento</th>
                <th className="text-left font-semibold px-3 py-2.5">Entrega</th>
                <th className="text-right font-semibold px-3 py-2.5">Pedido</th>
                <th className="text-right font-semibold px-3 py-2.5">Piso pronto</th>
                <th className="text-right font-semibold px-3 py-2.5">Em produção</th>
                <th className="text-left font-semibold px-3 py-2.5">Falta produzir</th>
                <th className="text-left font-semibold px-3 py-2.5">Ação</th>
              </tr>
            </thead>
            <tbody>
              {metrics.dRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-7 text-[#5d6470]">
                    Nenhum pedido na carteira no momento.
                  </td>
                </tr>
              ) : (
                metrics.dRows.map((d) => {
                  const p = prodOf(d.prod);
                  return (
                    <tr
                      key={d.id}
                      className={`border-b border-[#ecebe5] last:border-b-0 ${
                        demoFocusId === 'mps-mrp' && d.id === 'PED-8801'
                          ? 'bg-[#edf5f7]'
                          : 'hover:bg-[#fafaf8]'
                      }`}
                    >
                      <td className="px-3 py-3">
                        <strong className="num text-[#16181c]">{d.id}</strong>
                        <div className="text-[12px] text-[#5d6470]">{d.client}</div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-[#16181c]">{p?.name ?? d.prod}</div>
                        {p?.spec && <div className="text-[11.5px] text-[#5d6470]">{p.spec}</div>}
                      </td>
                      <td className="px-3 py-3 num">{brDate(d.due)}</td>
                      <td className="px-3 py-3 text-right num font-bold text-[#16181c]">{d.qty} m²</td>
                      <td className="px-3 py-3 text-right num text-[#4b525c]">{d.paUse} m²</td>
                      <td className="px-3 py-3 text-right num text-[#4b525c]">{d.opUse} m²</td>
                      <td className="px-3 py-3">
                        {d.net > 0 ? (
                          <span className="inline-flex px-2 py-0.5 rounded-md text-[11.5px] font-semibold bg-[#fef8ec] text-[#b45309] num">
                            Faltam {d.net} m²
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-0.5 rounded-md text-[11.5px] font-semibold bg-[#eef9f2] text-[#15803d]">
                            Já coberto
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {d.net > 0 ? (
                            <button
                              type="button"
                              onClick={() => onPlanFromDemand(d.prod, d.net, d.client, d.id, d.due)}
                              className="px-3 py-1.5 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                            >
                              Criar ordem
                            </button>
                          ) : (
                            <span className="text-[12px] text-[#15803d] font-medium px-1">Em dia</span>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteDemand(d.id)}
                            aria-label={`Remover pedido ${d.id}`}
                            className="p-1.5 rounded-lg border border-[#d3d2ca] text-[#5d6470] hover:text-[#be123c] hover:bg-[#fef2f4] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
        <div className="mb-4">
          <h2 className="text-[15.5px] font-bold text-[#16181c]">
            Resumo por tipo de piso e revestimento
          </h2>
          <p className="text-[13px] text-[#5d6470] mt-0.5">
            Visão consolidada do total pedido, estoque pronto e ordens abertas
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e6e5df] bg-[#f6f6f3] text-[12px] text-[#5d6470]">
                <th className="text-left font-semibold px-3 py-2.5">Produto</th>
                <th className="text-left font-semibold px-3 py-2.5">Prazo médio</th>
                <th className="text-left font-semibold px-3 py-2.5">Setor principal</th>
                <th className="text-right font-semibold px-3 py-2.5">Total pedido</th>
                <th className="text-right font-semibold px-3 py-2.5">Estoque pronto</th>
                <th className="text-right font-semibold px-3 py-2.5">Em produção</th>
                <th className="text-left font-semibold px-3 py-2.5">Saldo final</th>
              </tr>
            </thead>
            <tbody>
              {PRODUCTS.map((p) => {
                const dem = state.demands
                  .filter((d) => d.prod === p.code)
                  .reduce((a, b) => a + b.qty, 0);
                const pa = invOf(state, p.code)?.qty || 0;
                const inOp = state.ops
                  .filter((o) => o.prod === p.code && o.status !== 'Concluída')
                  .reduce((a, o) => a + Math.max(0, o.qty - o.good), 0);
                const bal = pa + inOp - dem;
                const balCls =
                  bal < 0
                    ? 'bg-[#fef2f4] text-[#be123c]'
                    : bal < 5
                    ? 'bg-[#fef8ec] text-[#b45309]'
                    : 'bg-[#eef9f2] text-[#15803d]';
                return (
                  <tr key={p.code} className="border-b border-[#ecebe5] last:border-b-0 hover:bg-[#fafaf8]">
                    <td className="px-3 py-3">
                      <strong className="text-[#16181c]">{p.name}</strong>
                      <div className="num text-[11.5px] text-[#5d6470]">{p.code}</div>
                    </td>
                    <td className="px-3 py-3 text-[#4b525c]">{p.lead} dias</td>
                    <td className="px-3 py-3 text-[#4b525c] font-medium">{p.res}</td>
                    <td className="px-3 py-3 text-right num">{dem} m²</td>
                    <td className="px-3 py-3 text-right num">{pa} m²</td>
                    <td className="px-3 py-3 text-right num">{inOp} m²</td>
                    <td className="px-3 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-md text-[11.5px] font-semibold num ${balCls}`}>
                        {bal >= 0 ? `+${bal}` : bal} m²
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
