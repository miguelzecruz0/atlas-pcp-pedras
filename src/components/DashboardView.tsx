import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { computeReservedQty, diffDays, formatNum, prodOf } from '../pcp/engine';
import type { AtlasState, PcpMetrics, ViewId } from '../pcp/types';
import { CapacityBars } from './ui';

interface DashboardViewProps {
  state: AtlasState;
  metrics: PcpMetrics;
  demoFocusId?: string | null;
  onNavigate: (view: ViewId) => void;
}

export function DashboardView({ state, metrics, demoFocusId, onNavigate }: DashboardViewProps) {
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);

  const maxDaily = Math.max(360, ...state.daily.flatMap((x) => [x.p, x.r]));
  const W = 600;
  const H = 208;
  const pL = 36;
  const pR = 14;
  const pT = 16;
  const pB = 30;
  const pw = W - pL - pR;
  const ph = H - pT - pB;
  const slot = pw / state.daily.length;
  const bw = Math.min(21, slot * 0.28);

  // OEE Gauge math
  const oeeVal = Math.min(100, Math.max(0, metrics.oee));
  const R = 74;
  const cx = 110;
  const cy = 96;
  const circ = Math.PI * R;
  const dashOffset = circ * (1 - oeeVal / 100);
  const gaugeColor = oeeVal >= 78 ? '#15803d' : oeeVal >= 66 ? '#0f4c5c' : '#b45309';

  // Priority alerts
  const alerts: { tone: 'bad' | 'warn' | 'ok'; title: string; desc: string; target?: ViewId; btnLabel?: string }[] = [];
  if (metrics.bn.pct > 100) {
    alerts.push({
      tone: 'bad',
      title: `Setor sobrecarregado: ${metrics.bn.name} (${metrics.bn.pct}%)`,
      desc: `${metrics.bn.load}h programadas para ${metrics.bn.cap}h disponíveis na semana.`,
      target: 'gargalos',
      btnLabel: 'Simular melhoria',
    });
  }
  metrics.late.slice(0, 2).forEach((o) => {
    alerts.push({
      tone: 'bad',
      title: `Ordem ${o.id} atrasada há ${Math.abs(diffDays(o.due))} dia(s)`,
      desc: `${prodOf(o.prod)?.name ?? o.prod} · ${o.client}`,
      target: 'ops',
      btnLabel: 'Abrir ordem',
    });
  });
  metrics.lowStock.slice(0, 2).forEach((i) => {
    const avail = i.qty - computeReservedQty(state, i.code);
    alerts.push({
      tone: 'warn',
      title: `Estoque baixo: ${i.name}`,
      desc: `Livre: ${formatNum(avail)} ${i.unit} (mínimo ideal: ${i.min} ${i.unit})`,
      target: 'estoque',
      btnLabel: 'Ver estoque',
    });
  });
  if (alerts.length === 0) {
    alerts.push({
      tone: 'ok',
      title: 'Fábrica em dia',
      desc: 'Sem atrasos nas obras, falta de chapas ou setores acima do limite.',
    });
  }

  return (
    <div className="view-enter space-y-5">
      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('mps')}
          className="group text-left bg-white border border-[#e6e5df] hover:border-[#b8d4dc] rounded-2xl p-5 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="flex justify-between items-center gap-2">
            <span className="text-[13px] font-semibold text-[#5d6470]">Pedidos sem ordem</span>
            <ArrowUpRight className="w-4 h-4 text-[#9aa1ad] group-hover:text-[#0f4c5c] transition-colors shrink-0" />
          </div>
          <div className="text-[30px] font-extrabold tracking-tight text-[#16181c] my-1.5 num leading-none">
            {metrics.netCount}
          </div>
          <div className="text-[12.5px] text-[#5d6470] flex items-center gap-1.5">
            <span className={`font-semibold ${metrics.netCount > 0 ? 'text-[#b45309]' : 'text-[#15803d]'}`}>
              {metrics.netCount > 0 ? 'Falta programar' : 'Todos atendidos'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Carteira atual</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('integracao')}
          className="group text-left bg-white border border-[#e6e5df] hover:border-[#b8d4dc] rounded-2xl p-5 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="flex justify-between items-center gap-2">
            <span className="text-[13px] font-semibold text-[#5d6470]">Entregas no prazo</span>
            <ArrowUpRight className="w-4 h-4 text-[#9aa1ad] group-hover:text-[#0f4c5c] transition-colors shrink-0" />
          </div>
          <div className="text-[30px] font-extrabold tracking-tight text-[#16181c] my-1.5 num leading-none">
            {metrics.otif}%
          </div>
          <div className="text-[12.5px] text-[#5d6470] flex items-center gap-1.5">
            <span className={`font-semibold ${metrics.late.length > 0 ? 'text-[#be123c]' : 'text-[#15803d]'}`}>
              {metrics.late.length} atrasada(s)
            </span>
            <span aria-hidden="true">·</span>
            <span>Meta ≥ 95%</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('ops')}
          className="group text-left bg-white border border-[#e6e5df] hover:border-[#b8d4dc] rounded-2xl p-5 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="flex justify-between items-center gap-2">
            <span className="text-[13px] font-semibold text-[#5d6470]">Ordens em andamento</span>
            <ArrowUpRight className="w-4 h-4 text-[#9aa1ad] group-hover:text-[#0f4c5c] transition-colors shrink-0" />
          </div>
          <div className="text-[30px] font-extrabold tracking-tight text-[#16181c] my-1.5 num leading-none">
            {metrics.active.length}
          </div>
          <div className="text-[12.5px] text-[#5d6470] flex items-center gap-1.5 num">
            <span className="font-semibold text-[#0f4c5c]">{formatNum(metrics.good)} m² bons</span>
            <span aria-hidden="true">·</span>
            <span>{formatNum(metrics.scrap)} m² perda</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('estoque')}
          className="group text-left bg-white border border-[#e6e5df] hover:border-[#b8d4dc] rounded-2xl p-5 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="flex justify-between items-center gap-2">
            <span className="text-[13px] font-semibold text-[#5d6470]">Alertas de estoque</span>
            <ArrowUpRight className="w-4 h-4 text-[#9aa1ad] group-hover:text-[#0f4c5c] transition-colors shrink-0" />
          </div>
          <div
            className={`text-[30px] font-extrabold tracking-tight my-1.5 num leading-none ${
              metrics.lowStock.length > 0 ? 'text-[#be123c]' : 'text-[#15803d]'
            }`}
          >
            {metrics.lowStock.length}
          </div>
          <div className="text-[12.5px] text-[#5d6470] flex items-center gap-1.5 whitespace-nowrap">
            <span className={`font-semibold ${metrics.openRCs.length > 0 ? 'text-[#b45309]' : 'text-[#15803d]'}`}>
              {metrics.openRCs.length} em compra
            </span>
            <span aria-hidden="true">·</span>
            <span>Abaixo do mínimo</span>
          </div>
        </button>
      </div>

      {/* Main Chart + Efficiency Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4">
        <div
          data-demo-focus={demoFocusId === 'exec-pulse' ? 'true' : undefined}
          className="bg-white border border-[#e6e5df] rounded-2xl p-5"
        >
          <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
            <div>
              <h2 className="text-[15.5px] font-bold text-[#16181c]">
                Produção dos últimos 7 dias (m²)
              </h2>
              <p className="text-[13px] text-[#5d6470] mt-0.5">
                Comparação entre a meta planejada e o piso entregue em cada dia
              </p>
            </div>
            <span className="text-[13px] font-bold text-[#0f4c5c] num whitespace-nowrap">
              Meta cumprida: {metrics.adh}%
            </span>
          </div>

          <div className="relative" onMouseLeave={() => setTooltip(null)}>
            {tooltip && (
              <div
                className="absolute z-20 pointer-events-none bg-[#14171a] text-white px-3 py-1.5 rounded-lg text-[12px] shadow-lg whitespace-nowrap"
                style={{ left: tooltip.x, top: tooltip.y }}
              >
                {tooltip.text}
              </div>
            )}
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
              {[0, 1, 2, 3, 4].map((i) => {
                const v = Math.round((maxDaily / 4) * i);
                const y = pT + ph - (v / maxDaily) * ph;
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
                    <text x={pL - 8} y={y + 3.5} textAnchor="end" fontSize="10.5" fill="#6b7280">
                      {v}
                    </text>
                  </g>
                );
              })}

              {state.daily.map((x, i) => {
                const barCx = pL + i * slot + slot / 2;
                const hp = (x.p / maxDaily) * ph;
                const hr = (x.r / maxDaily) * ph;
                const pct = Math.round((x.r / x.p) * 100);
                const col = pct >= 92 ? '#0f4c5c' : pct >= 82 ? '#d97706' : '#be123c';

                const handleTip = (e: React.MouseEvent<SVGRectElement>, msg: string) => {
                  const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                  if (!rect) return;
                  setTooltip({
                    text: msg,
                    x: Math.min(rect.width - 185, Math.max(6, e.clientX - rect.left + 10)),
                    y: Math.max(4, e.clientY - rect.top - 34),
                  });
                };

                return (
                  <g key={x.d}>
                    <rect
                      x={barCx - bw - 2.5}
                      y={pT + ph - hp}
                      width={bw}
                      height={hp}
                      rx="4"
                      fill="#d7d6cf"
                      onMouseMove={(e) => handleTip(e, `${x.d} · Meta: ${x.p} m²`)}
                    />
                    <rect
                      x={barCx + 2.5}
                      y={pT + ph - hr}
                      width={bw}
                      height={hr}
                      rx="4"
                      fill={col}
                      onMouseMove={(e) => handleTip(e, `${x.d} · Produzido: ${x.r} m² (${pct}%)`)}
                    />
                    <text
                      x={barCx}
                      y={H - 10}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#4b525c"
                      fontWeight="600"
                    >
                      {x.d}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="flex gap-5 justify-center text-[12px] text-[#5d6470] mt-2">
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 bg-[#d7d6cf] rounded-[3px] inline-block" />
                Meta do dia
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 bg-[#0f4c5c] rounded-[3px] inline-block" />
                Dentro da meta (≥ 92%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 bg-[#d97706] rounded-[3px] inline-block" />
                Atenção
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h2 className="text-[15.5px] font-bold text-[#16181c]">Eficiência da fábrica (OEE)</h2>
              <p className="text-[13px] text-[#5d6470] mt-0.5">
                Resultado de máquinas ativas, ritmo e qualidade
              </p>
            </div>
            <span className="text-[12.5px] font-semibold text-[#5d6470] num whitespace-nowrap">
              Meta: 80%
            </span>
          </div>

          <div className="flex flex-col items-center my-1">
            <svg viewBox="0 0 220 112" className="w-[224px] max-w-full">
              <path
                d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
                fill="none"
                stroke="#ecebe5"
                strokeWidth="15"
                strokeLinecap="round"
              />
              <path
                d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
                fill="none"
                stroke={gaugeColor}
                strokeWidth="15"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
              <text x={cx} y={cy - 16} textAnchor="middle" fontSize="30" fontWeight="800" fill="#16181c">
                {oeeVal.toFixed(1)}%
              </text>
              <text x={cx} y={cy + 3} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#5d6470">
                Índice atual
              </text>
            </svg>

            {/* Clean unboxed 3-column summary separated by hairline dividers */}
            <div className="grid grid-cols-3 divide-x divide-[#e6e5df] w-full mt-3 pt-3 border-t border-[#e6e5df]">
              <div className="px-2 text-center">
                <div className="text-[11.5px] text-[#5d6470] font-medium">Máquinas ativas</div>
                <strong className="num text-[15px] text-[#16181c] mt-0.5 block">
                  {metrics.avail.toFixed(0)}%
                </strong>
              </div>
              <div className="px-2 text-center">
                <div className="text-[11.5px] text-[#5d6470] font-medium">Ritmo</div>
                <strong className="num text-[15px] text-[#16181c] mt-0.5 block">
                  {metrics.perf.toFixed(0)}%
                </strong>
              </div>
              <div className="px-2 text-center">
                <div className="text-[11.5px] text-[#5d6470] font-medium">Qualidade</div>
                <strong className="num text-[15px] text-[#16181c] mt-0.5 block">
                  {metrics.qual.toFixed(1)}%
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Priority Alerts + Capacity by Work Center */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="text-[15.5px] font-bold text-[#16181c]">O que precisa de atenção hoje</h2>
            <p className="text-[13px] text-[#5d6470] mt-0.5">
              Principais pendências para evitar atraso nas obras
            </p>
          </div>
          <div className="divide-y divide-[#ecebe5]">
            {alerts.slice(0, 4).map((a, idx) => {
              const titleColor =
                a.tone === 'bad'
                  ? 'text-[#be123c]'
                  : a.tone === 'warn'
                  ? 'text-[#b45309]'
                  : 'text-[#15803d]';
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 text-[13px]"
                >
                  <div className="min-w-0">
                    <strong className={`block text-[13.5px] font-semibold ${titleColor}`}>
                      {a.title}
                    </strong>
                    <span className="text-[#5d6470] text-[12.5px]">{a.desc}</span>
                  </div>
                  {a.target && a.btnLabel && (
                    <button
                      type="button"
                      onClick={() => onNavigate(a.target!)}
                      className="px-3 py-1.5 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[12px] font-semibold shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {a.btnLabel}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-[#e6e5df] rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[15.5px] font-bold text-[#16181c]">Uso das máquinas por setor</h2>
              <p className="text-[13px] text-[#5d6470] mt-0.5">
                Traço indica o ritmo ideal (85%). Acima de 100% forma fila.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('gargalos')}
              className="px-3 py-1.5 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[12px] font-semibold shrink-0 transition-colors cursor-pointer whitespace-nowrap"
            >
              Ver detalhes →
            </button>
          </div>
          <CapacityBars loads={metrics.loads} />
        </div>
      </div>
    </div>
  );
}
