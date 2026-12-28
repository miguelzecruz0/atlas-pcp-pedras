import { Download, Printer } from 'lucide-react';
import { brDate, computeReservedQty, formatNum, prodOf } from '../pcp/engine';
import type { AtlasState, PcpMetrics } from '../pcp/types';

interface RelatoriosViewProps {
  state: AtlasState;
  metrics: PcpMetrics;
  demoFocusId?: string | null;
  onExportOPsCSV: () => void;
  onExportEstCSV: () => void;
}

export function RelatoriosView({
  state,
  metrics,
  demoFocusId,
  onExportOPsCSV,
  onExportEstCSV,
}: RelatoriosViewProps) {
  const dt = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // Pareto SVG math
  const sortedLosses = [...state.losses].sort((a, b) => b.count - a.count);
  const totalLosses = sortedLosses.reduce((a, b) => a + b.count, 0) || 1;
  const maxLoss = Math.max(10, (sortedLosses[0]?.count || 10) * 1.18);
  const W = 600;
  const H = 224;
  const pL = 32;
  const pR = 40;
  const pT = 22;
  const pB = 54;
  const pw = W - pL - pR;
  const ph = H - pT - pB;
  const slot = pw / Math.max(1, sortedLosses.length);
  const bw = Math.min(44, slot * 0.52);

  const shortReason = (r: string): [string, string] => {
    const words = r.split(' ');
    if (words.length <= 2 && r.length <= 13) return [r, ''];
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  };

  let cumulative = 0;
  const paretoItems = sortedLosses.map((item, idx) => {
    cumulative += item.count;
    const pct = (cumulative / totalLosses) * 100;
    const cx = pL + idx * slot + slot / 2;
    const bh = (item.count / maxLoss) * ph;
    const ly = pT + ph - (pct / 100) * ph;
    const [line1, line2] = shortReason(item.reason);
    return { ...item, pct, cx, bh, ly, line1, line2 };
  });
  const polylinePoints = paretoItems.map((p) => `${p.cx},${p.ly}`).join(' ');

  return (
    <div className="view-enter">
      <div className="print-card bg-white border border-[#e6e5df] rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
          <div>
            <h2 className="text-[16px] font-bold text-[#16181c]">
              Relatório gerencial de produção
            </h2>
            <p className="text-[13px] text-[#5d6470] mt-0.5">
              Resumo atualizado em {dt} · Granito, Mármore e Pisos
            </p>
          </div>
          <div className="no-print flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onExportOPsCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[12.5px] font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar ordens (Excel)
            </button>
            <button
              type="button"
              onClick={onExportEstCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[12.5px] font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar estoque (Excel)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[12.5px] font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / PDF
            </button>
          </div>
        </div>

        {/* 4 Summary Metrics separated by subtle surface strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#e6e5df] bg-[#f6f6f3] rounded-xl border border-[#e6e5df] mb-6">
          <div className="p-4">
            <div className="text-[12px] text-[#5d6470] font-semibold">Eficiência (OEE)</div>
            <div className="text-[22px] font-extrabold text-[#16181c] mt-0.5 num">
              {metrics.oee.toFixed(1)}%
            </div>
          </div>
          <div className="p-4">
            <div className="text-[12px] text-[#5d6470] font-semibold">Entregas no prazo</div>
            <div className="text-[22px] font-extrabold text-[#16181c] mt-0.5 num">
              {metrics.otif}%
            </div>
          </div>
          <div className="p-4">
            <div className="text-[12px] text-[#5d6470] font-semibold">Meta diária cumprida</div>
            <div className="text-[22px] font-extrabold text-[#16181c] mt-0.5 num">{metrics.adh}%</div>
          </div>
          <div className="p-4">
            <div className="text-[12px] text-[#5d6470] font-semibold">Principal gargalo</div>
            <div
              className={`text-[18px] font-extrabold mt-1 num ${
                metrics.bn.pct > 100 ? 'text-[#be123c]' : 'text-[#16181c]'
              }`}
            >
              {metrics.bn.name} ({metrics.bn.pct}%)
            </div>
          </div>
        </div>

        {/* Summary + Pareto Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div>
            <h3 className="text-[14px] font-bold text-[#16181c] mb-2">Resumo da operação</h3>
            <p className="text-[13.5px] text-[#3f4650] leading-relaxed">
              Hoje a fábrica tem <strong>{metrics.active.length} ordens em andamento</strong> (
              {metrics.late.length} atrasada(s)), qualidade de{' '}
              <strong>{metrics.qual.toFixed(1)}%</strong> e{' '}
              <strong>{metrics.lowStock.length} material(is)</strong> abaixo do estoque mínimo (
              {metrics.openRCs.length} pedido(s) de compra em aberto). Prioridade do turno: aliviar o
              setor de <strong>{metrics.bn.name}</strong> ({metrics.bn.load}h / {metrics.bn.cap}h) e
              acompanhar a entrega das chapas em falta.
            </p>
          </div>

          <div
            data-demo-focus={demoFocusId === 'pareto-report' ? 'true' : undefined}
            className="rounded-xl p-3 -m-3 border border-transparent"
          >
            <h3 className="text-[14px] font-bold text-[#16181c] mb-1">
              Principais motivos de perda (m²)
            </h3>
            <p className="text-[12px] text-[#5d6470] mb-2">
              Gráfico de Pareto: causas que mais geram perda e percentual acumulado
            </p>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
              {[0, 1, 2, 3, 4].map((i) => {
                const y = pT + ph - (ph / 4) * i;
                return (
                  <g key={i}>
                    <line
                      x1={pL}
                      y1={y}
                      x2={W - pR}
                      y2={y}
                      stroke="#ecebe5"
                      strokeDasharray="3,3"
                    />
                    <text x={W - pR + 6} y={y + 3.5} fontSize="9.5" fill="#6b7280">
                      {i * 25}%
                    </text>
                  </g>
                );
              })}

              {paretoItems.map((item) => (
                <g key={item.reason}>
                  <rect
                    x={item.cx - bw / 2}
                    y={pT + ph - item.bh}
                    width={bw}
                    height={item.bh}
                    rx="4"
                    fill={item.pct <= 82 ? '#0f4c5c' : '#a8a79f'}
                  />
                  <text x={item.cx} y={H - 31} textAnchor="middle" fontSize="9.5" fill="#3f4650" fontWeight="600">
                    {item.line1}
                  </text>
                  {item.line2 && (
                    <text x={item.cx} y={H - 20} textAnchor="middle" fontSize="9.5" fill="#3f4650" fontWeight="600">
                      {item.line2}
                    </text>
                  )}
                  <text x={item.cx} y={H - 7} textAnchor="middle" fontSize="9" fill="#5d6470">
                    {Math.round(item.pct)}% acum.
                  </text>
                </g>
              ))}

              <polyline points={polylinePoints} fill="none" stroke="#be123c" strokeWidth="2.2" />
              {paretoItems.map((item) => (
                <g key={item.reason}>
                  <circle cx={item.cx} cy={item.ly} r="3.5" fill="#be123c" />
                  <text
                    x={item.cx}
                    y={item.bh >= 22 ? pT + ph - item.bh + 15 : pT + ph - item.bh - 6}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill={item.bh >= 22 ? '#ffffff' : '#16181c'}
                  >
                    {item.count}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* All OPs Table */}
        <h3 className="text-[14px] font-bold text-[#16181c] mb-2.5">Ordens na fábrica</h3>
        <div className="overflow-x-auto mb-6">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e6e5df] bg-[#f6f6f3] text-[12px] text-[#5d6470]">
                <th className="text-left font-semibold px-3 py-2.5">Ordem</th>
                <th className="text-left font-semibold px-3 py-2.5">Produto e lote</th>
                <th className="text-left font-semibold px-3 py-2.5">Cliente</th>
                <th className="text-right font-semibold px-3 py-2.5">Pedido (m²)</th>
                <th className="text-right font-semibold px-3 py-2.5">Bons (m²)</th>
                <th className="text-right font-semibold px-3 py-2.5">Perda (m²)</th>
                <th className="text-left font-semibold px-3 py-2.5">Prazo</th>
                <th className="text-left font-semibold px-3 py-2.5">Situação</th>
              </tr>
            </thead>
            <tbody>
              {state.ops.map((o) => (
                <tr key={o.id} className="border-b border-[#ecebe5] last:border-b-0">
                  <td className="px-3 py-2.5 num font-semibold text-[#16181c]">{o.id}</td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-[#16181c]">{prodOf(o.prod)?.name ?? o.prod}</div>
                    {o.lot && <div className="text-[11.5px] text-[#5d6470] num">{o.lot}</div>}
                  </td>
                  <td className="px-3 py-2.5 text-[#4b525c]">{o.client}</td>
                  <td className="px-3 py-2.5 text-right num">{o.qty}</td>
                  <td className="px-3 py-2.5 text-right num">{o.good}</td>
                  <td className="px-3 py-2.5 text-right num">{o.scrap}</td>
                  <td className="px-3 py-2.5 num">{brDate(o.due)}</td>
                  <td className="px-3 py-2.5 text-[#4b525c]">{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Critical Stock Table */}
        <h3 className="text-[14px] font-bold text-[#16181c] mb-2.5">Materiais com estoque baixo</h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e6e5df] bg-[#f6f6f3] text-[12px] text-[#5d6470]">
                <th className="text-left font-semibold px-3 py-2.5">Código</th>
                <th className="text-left font-semibold px-3 py-2.5">Material</th>
                <th className="text-right font-semibold px-3 py-2.5">No pátio</th>
                <th className="text-right font-semibold px-3 py-2.5">Reservado</th>
                <th className="text-right font-semibold px-3 py-2.5">Livre agora</th>
                <th className="text-right font-semibold px-3 py-2.5">Mínimo ideal</th>
              </tr>
            </thead>
            <tbody>
              {metrics.lowStock.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-6 text-[#5d6470]">
                    Nenhum material abaixo do mínimo no momento.
                  </td>
                </tr>
              ) : (
                metrics.lowStock.map((i) => {
                  const r = computeReservedQty(state, i.code);
                  return (
                    <tr key={i.code} className="border-b border-[#ecebe5] last:border-b-0">
                      <td className="px-3 py-2.5 num text-[#5d6470]">{i.code}</td>
                      <td className="px-3 py-2.5 font-medium text-[#16181c]">{i.name}</td>
                      <td className="px-3 py-2.5 text-right num">
                        {formatNum(i.qty)} {i.unit}
                      </td>
                      <td className="px-3 py-2.5 text-right num text-[#5d6470]">
                        {formatNum(r)} {i.unit}
                      </td>
                      <td className="px-3 py-2.5 text-right num text-[#be123c] font-bold">
                        {formatNum(i.qty - r)} {i.unit}
                      </td>
                      <td className="px-3 py-2.5 text-right num text-[#5d6470]">
                        {formatNum(i.min)} {i.unit}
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
