import {
  ClipboardCheck,
  FileText,
  Gauge,
  LayoutGrid,
  Package,
  RotateCcw,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import type { ViewId } from '../pcp/types';

interface SidebarProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  badges: {
    mps: number;
    ops: number;
    est: number;
    rc: number;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onRequestReset: () => void;
}

export function Sidebar({
  activeView,
  onNavigate,
  badges,
  mobileOpen,
  onCloseMobile,
  onRequestReset,
}: SidebarProps) {
  const navBtn = (
    id: ViewId,
    label: string,
    icon: React.ReactNode,
    badge?: { count: number; tone: 'red' | 'amber' },
  ) => {
    const isActive = activeView === id;
    return (
      <button
        type="button"
        onClick={() => {
          onNavigate(id);
          onCloseMobile();
        }}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-left mb-0.5 transition-colors cursor-pointer ${
          isActive
            ? 'bg-[#0f4c5c] text-white font-semibold shadow-[0_2px_12px_rgba(15,76,92,0.42)]'
            : 'text-[#c2c7d0] hover:bg-[#1f2429] hover:text-white'
        }`}
      >
        <span className={`shrink-0 ${isActive ? 'text-white' : 'text-[#8c94a1]'}`}>{icon}</span>
        <span className="truncate">{label}</span>
        {badge && badge.count > 0 && (
          <span
            className={`ml-auto text-[11px] font-bold px-1.5 py-0.5 rounded-md num ${
              isActive
                ? 'bg-white/20 text-white'
                : badge.tone === 'amber'
                ? 'bg-[#b45309]/25 text-[#fbbf24]'
                : 'bg-[#be123c]/25 text-[#fda4af]'
            }`}
          >
            {badge.count}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-[#14171a]/55 z-40 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`no-print w-[248px] bg-[#14171a] text-[#c2c7d0] flex flex-col fixed inset-y-0 left-0 z-50 border-r border-white/[0.06] transition-transform duration-200 ease-out md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Navegação principal"
      >
        <div className="px-4 py-4 border-b border-white/[0.08] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            {/* Minimalist architectural stone slab monogram */}
            <div className="w-9 h-9 rounded-xl bg-[#0f4c5c] border border-white/15 grid place-items-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
                <rect x="3" y="4" width="8" height="16" rx="1.5" fill="#ffffff" fillOpacity="0.92" />
                <rect x="13" y="4" width="8" height="9" rx="1.5" fill="#7dd3e4" fillOpacity="0.85" />
                <rect x="13" y="15" width="8" height="5" rx="1.5" fill="#ffffff" fillOpacity="0.45" />
              </svg>
            </div>
            <div>
              <div className="text-[15px] text-white font-bold tracking-tight leading-tight">
                Atlas Pedras
              </div>
              <div className="text-[11.5px] text-[#8c94a1]">Granito, Mármore e Pisos</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-lg text-[#9ca3af] hover:text-white hover:bg-white/10"
            aria-label="Fechar menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="px-3 py-4 flex-1 overflow-y-auto">
          <div className="text-[11.5px] font-semibold text-[#7b8390] px-3 pt-1 pb-2">
            Dia a dia
          </div>
          {navBtn('dashboard', 'Resumo Geral', <LayoutGrid className="w-[17px] h-[17px]" />)}
          {navBtn(
            'mps',
            'Pedidos e Plano',
            <ShoppingBag className="w-[17px] h-[17px]" />,
            { count: badges.mps, tone: 'amber' },
          )}

          <div className="text-[11.5px] font-semibold text-[#7b8390] px-3 pt-5 pb-2">
            Chão de fábrica
          </div>
          {navBtn(
            'ops',
            'Ordens na Fábrica',
            <ClipboardCheck className="w-[17px] h-[17px]" />,
            { count: badges.ops, tone: 'red' },
          )}
          {navBtn(
            'estoque',
            'Estoque e Chapas',
            <Package className="w-[17px] h-[17px]" />,
            { count: badges.est, tone: 'amber' },
          )}

          <div className="text-[11.5px] font-semibold text-[#7b8390] px-3 pt-5 pb-2">
            Análise e entregas
          </div>
          {navBtn('gargalos', 'Gargalos e Eficiência', <Gauge className="w-[17px] h-[17px]" />)}
          {navBtn(
            'integracao',
            'Prazos e Compras',
            <Truck className="w-[17px] h-[17px]" />,
            { count: badges.rc, tone: 'red' },
          )}
          {navBtn('relatorios', 'Relatórios e Perdas', <FileText className="w-[17px] h-[17px]" />)}
        </nav>

        <div className="px-4 py-3.5 border-t border-white/[0.08] text-[12px] text-[#8c94a1]">
          <div className="text-[#e5e7eb] font-semibold text-[12.5px] mb-0.5">Ambiente de teste</div>
          <p className="leading-snug">Suas alterações ficam salvas neste navegador.</p>
          <button
            type="button"
            onClick={onRequestReset}
            className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-[#e5e7eb] py-1.5 px-3 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar exemplo inicial
          </button>
        </div>
      </aside>
    </>
  );
}
