import { Menu, Play, Plus } from 'lucide-react';
import type { ViewId } from '../pcp/types';

const VIEW_META: Record<ViewId, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Resumo Geral',
    subtitle: 'Produção diária em m², prazos das obras e uso das máquinas em tempo real',
  },
  mps: {
    title: 'Pedidos e Plano',
    subtitle: 'Veja o que os clientes pediram e quanto falta produzir descontando o estoque pronto',
  },
  ops: {
    title: 'Ordens na Fábrica',
    subtitle: 'Acompanhe lotes por bloco e tonalidade na lista ou arrastando no quadro',
  },
  estoque: {
    title: 'Estoque e Chapas',
    subtitle: 'Saldo livre de chapas brutas, resina, insumos e pisos prontos com aviso de compra',
  },
  gargalos: {
    title: 'Gargalos e Eficiência',
    subtitle: 'Onde a fábrica aperta, simulador de melhorias na Politriz e plano de ações',
  },
  integracao: {
    title: 'Prazos e Compras',
    subtitle: 'Linha do tempo de entrega das obras, pedidos de compra e avisos entre setores',
  },
  relatorios: {
    title: 'Relatórios e Perdas',
    subtitle: 'Resumo pronto para reunião, principais causas de quebra e exportação em Excel ou PDF',
  },
};

interface TopbarProps {
  activeView: ViewId;
  tourActive: boolean;
  onOpenMenu: () => void;
  onToggleTour: () => void;
  onOpenNewOP: () => void;
}

export function Topbar({
  activeView,
  tourActive,
  onOpenMenu,
  onToggleTour,
  onOpenNewOP,
}: TopbarProps) {
  const meta = VIEW_META[activeView];
  const todayFormatted = new Date().toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });

  return (
    <header className="print-topbar bg-white/95 backdrop-blur-sm border-b border-[#e6e5df] px-4 md:px-7 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          className="no-print md:hidden inline-flex items-center justify-center border border-[#e6e5df] bg-[#f6f6f3] p-2 rounded-lg text-[#16181c] hover:bg-[#ecebe5] cursor-pointer"
          aria-label="Abrir menu"
        >
          <Menu className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <h1 className="text-[18px] font-bold tracking-tight text-[#16181c] truncate leading-tight">
            {meta.title}
          </h1>
          <p className="text-[12.5px] text-[#5d6470] truncate mt-0.5">{meta.subtitle}</p>
        </div>
      </div>

      <div className="no-print flex items-center gap-2 sm:gap-2.5 shrink-0">
        <span className="hidden lg:inline-block text-[12.5px] font-medium text-[#5d6470] num whitespace-nowrap mr-1">
          {todayFormatted}
        </span>
        <button
          type="button"
          onClick={onToggleTour}
          className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border text-[12.5px] sm:text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tourActive
              ? 'border-[#0f4c5c] bg-[#0f4c5c] text-white'
              : 'border-[#b8d4dc] bg-[#edf5f7] text-[#0f4c5c] hover:bg-[#dfeef2]'
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{tourActive ? 'Tour Ativo' : 'Tour Guiado'}</span>
          <span className="sm:hidden">Tour</span>
        </button>
        <button
          type="button"
          onClick={onOpenNewOP}
          className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[12.5px] sm:text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Nova Ordem</span>
          <span className="sm:hidden">Ordem</span>
        </button>
      </div>
    </header>
  );
}
