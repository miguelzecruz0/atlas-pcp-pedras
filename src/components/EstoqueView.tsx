import { useState } from 'react';
import { Download } from 'lucide-react';
import { computeReservedQty, formatNum } from '../pcp/engine';
import type { AtlasState, InventoryItem, InventoryType } from '../pcp/types';

interface EstoqueViewProps {
  state: AtlasState;
  onOpenMoveStock: (item: InventoryItem) => void;
  onCreateRC: (code: string) => void;
  onBatchMRP: () => void;
  onExportCSV: () => void;
}

const CATEGORIES: { value: 'ALL' | InventoryType; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'Matéria-Prima', label: 'Chapas brutas' },
  { value: 'Insumo', label: 'Insumos' },
  { value: 'Produto Acabado', label: 'Pisos prontos' },
];

export function EstoqueView({
  state,
  onOpenMoveStock,
  onCreateRC,
  onBatchMRP,
  onExportCSV,
}: EstoqueViewProps) {
  const [cat, setCat] = useState<'ALL' | InventoryType>('ALL');
  const [query, setQuery] = useState('');

  const crit = state.inv.filter((i) => i.qty - computeReservedQty(state, i.code) < i.min * 0.6).length;
  const rep = state.inv.filter((i) => {
    const a = i.qty - computeReservedQty(state, i.code);
    return a >= i.min * 0.6 && a < i.min;
  }).length;
  const healthy = state.inv.length - crit - rep;

  const q = query.trim().toLowerCase();
  const rows = state.inv.filter(
    (i) =>
      (cat === 'ALL' || i.type === cat) &&
      (!q || i.code.toLowerCase().includes(q) || i.name.toLowerCase().includes(q)),
  );

  const friendlyType = (t: InventoryType) =>
    t === 'Matéria-Prima' ? 'Chapa bruta' : t === 'Produto Acabado' ? 'Piso pronto' : 'Insumo';

  return (
    <div className="view-enter space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
          <div className="text-[13px] font-semibold text-[#5d6470]">Itens controlados</div>
          <div className="text-[30px] font-extrabold text-[#16181c] my-1.5 num leading-none">
            {state.inv.length}
          </div>
          <div className="text-[12.5px] text-[#5d6470]">Chapas, insumos e pisos prontos</div>
        </div>
        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
          <div className="text-[13px] font-semibold text-[#5d6470]">Em dia</div>
          <div className="text-[30px] font-extrabold text-[#15803d] my-1.5 num leading-none">
            {healthy}
          </div>
          <div className="text-[12.5px] text-[#5d6470]">Acima do mínimo ideal</div>
        </div>
        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
          <div className="text-[13px] font-semibold text-[#5d6470]">Hora de comprar</div>
          <div className="text-[30px] font-extrabold text-[#b45309] my-1.5 num leading-none">{rep}</div>
          <div className="text-[12.5px] text-[#5d6470]">Abaixo do ponto de reposição</div>
        </div>
        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
          <div className="text-[13px] font-semibold text-[#5d6470]">Estoque crítico</div>
          <div className="text-[30px] font-extrabold text-[#be123c] my-1.5 num leading-none">
            {crit}
          </div>
          <div className="text-[12.5px] text-[#5d6470]">Risco de faltar na produção</div>
        </div>
      </div>

      <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex bg-[#eeede8] p-[3px] rounded-lg gap-0.5 flex-wrap"
              role="group"
              aria-label="Filtrar tipo de item"
            >
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCat(c.value)}
                  className={`px-3 py-1 rounded-md text-[12.5px] font-semibold cursor-pointer transition-colors ${
                    cat === c.value ? 'bg-white text-[#16181c] shadow-sm' : 'text-[#5d6470] hover:text-[#16181c]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar código ou material..."
              aria-label="Buscar código ou material"
              className="border border-[#d3d2ca] bg-white px-3 py-1.5 rounded-lg text-[13px] min-w-[205px]"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onBatchMRP}
              className="px-3.5 py-1.5 rounded-lg border border-[#e9c88a] bg-[#fef8ec] hover:bg-[#fcefd4] text-[#b45309] text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Pedir compra de todos críticos
            </button>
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

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e6e5df] bg-[#f6f6f3] text-[12px] text-[#5d6470]">
                <th className="text-left font-semibold px-3 py-2.5">Material</th>
                <th className="text-left font-semibold px-3 py-2.5">Categoria</th>
                <th className="text-right font-semibold px-3 py-2.5">Total no pátio</th>
                <th className="text-right font-semibold px-3 py-2.5">Reservado</th>
                <th className="text-right font-semibold px-3 py-2.5">Livre agora</th>
                <th className="text-right font-semibold px-3 py-2.5">Mínimo ideal</th>
                <th className="text-right font-semibold px-3 py-2.5">Dura cerca de</th>
                <th className="text-left font-semibold px-3 py-2.5">Situação</th>
                <th className="text-left font-semibold px-3 py-2.5">Ações</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-7 text-[#5d6470]">
                    Nenhum item encontrado.
                  </td>
                </tr>
              ) : (
                rows.map((i) => {
                  const res = computeReservedQty(state, i.code);
                  const av = Math.round((i.qty - res) * 10) / 10;
                  const cov = i.avg > 0 ? Math.max(0, Math.round(av / i.avg)) : 0;
                  const isCrit = av < i.min * 0.6;
                  const isWarn = !isCrit && av < i.min;

                  return (
                    <tr key={i.code} className="border-b border-[#ecebe5] last:border-b-0 hover:bg-[#fafaf8]">
                      <td className="px-3 py-3">
                        <span className="num text-[11.5px] text-[#5d6470]">{i.code}</span>
                        <div className="font-semibold text-[#16181c]">{i.name}</div>
                      </td>
                      <td className="px-3 py-3 text-[#4b525c] whitespace-nowrap">
                        {friendlyType(i.type)}
                      </td>
                      <td className="px-3 py-3 text-right num whitespace-nowrap">
                        {formatNum(i.qty)} {i.unit}
                      </td>
                      <td className="px-3 py-3 text-right num whitespace-nowrap text-[#5d6470]">
                        {formatNum(res)} {i.unit}
                      </td>
                      <td
                        className={`px-3 py-3 text-right num font-bold whitespace-nowrap ${
                          av < i.min ? 'text-[#be123c]' : 'text-[#16181c]'
                        }`}
                      >
                        {formatNum(av)} {i.unit}
                      </td>
                      <td className="px-3 py-3 text-right num whitespace-nowrap text-[#5d6470]">
                        {formatNum(i.min)} {i.unit}
                      </td>
                      <td className="px-3 py-3 text-right num whitespace-nowrap">{cov} dias</td>
                      <td className="px-3 py-3">
                        {isCrit ? (
                          <span className="inline-flex px-2 py-0.5 rounded-md text-[11.5px] font-semibold bg-[#fef2f4] text-[#be123c]">
                            Crítico
                          </span>
                        ) : isWarn ? (
                          <span className="inline-flex px-2 py-0.5 rounded-md text-[11.5px] font-semibold bg-[#fef8ec] text-[#b45309]">
                            Repor
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-0.5 rounded-md text-[11.5px] font-semibold bg-[#eef9f2] text-[#15803d]">
                            Em dia
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenMoveStock(i)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[12px] font-semibold transition-colors cursor-pointer"
                          >
                            Ajustar
                          </button>
                          {i.type !== 'Produto Acabado' && (
                            <button
                              type="button"
                              onClick={() => onCreateRC(i.code)}
                              className="px-2.5 py-1.5 rounded-lg border border-[#e9c88a] bg-[#fef8ec] hover:bg-[#fcefd4] text-[#b45309] text-[12px] font-semibold transition-colors cursor-pointer"
                            >
                              Comprar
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
      </div>
    </div>
  );
}
