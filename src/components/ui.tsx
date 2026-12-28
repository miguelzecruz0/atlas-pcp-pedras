import type { ActionStatus, CenterLoad, OpPriority, OpStatus, RequisitionStatus } from '../pcp/types';

export function OpStatusBadge({ status }: { status: OpStatus }) {
  const styles: Record<OpStatus, string> = {
    Planejada: 'bg-[#f1f2ee] text-[#4b525c]',
    'Em Produção': 'bg-[#edf5f7] text-[#0f4c5c]',
    Gargalo: 'bg-[#fef2f4] text-[#be123c]',
    Concluída: 'bg-[#eef9f2] text-[#15803d]',
  };
  const labels: Record<OpStatus, string> = {
    Planejada: 'Planejada',
    'Em Produção': 'Em produção',
    Gargalo: 'Travada no gargalo',
    Concluída: 'Concluída',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11.5px] font-semibold whitespace-nowrap ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

export function PriorityBadge({ prio }: { prio: OpPriority }) {
  const styles: Record<OpPriority, string> = {
    Urgente: 'bg-[#fef2f4] text-[#be123c]',
    Alta: 'bg-[#fef8ec] text-[#b45309]',
    Normal: 'bg-[#f1f2ee] text-[#4b525c]',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11.5px] font-semibold whitespace-nowrap ${styles[prio]}`}
    >
      {prio}
    </span>
  );
}

export function RequisitionBadge({ status }: { status: RequisitionStatus }) {
  const styles: Record<RequisitionStatus, string> = {
    Pendente: 'bg-[#fef8ec] text-[#b45309]',
    'Em Cotação': 'bg-[#edf5f7] text-[#0f4c5c]',
    Recebida: 'bg-[#eef9f2] text-[#15803d]',
  };
  const labels: Record<RequisitionStatus, string> = {
    Pendente: 'Aguardando compra',
    'Em Cotação': 'Em cotação',
    Recebida: 'Recebida no estoque',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11.5px] font-semibold whitespace-nowrap ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

export function ActionStatusBadge({ status }: { status: ActionStatus }) {
  const styles: Record<ActionStatus, string> = {
    Planejada: 'bg-[#f1f2ee] text-[#4b525c]',
    'Em Andamento': 'bg-[#fef8ec] text-[#b45309]',
    Concluída: 'bg-[#eef9f2] text-[#15803d]',
  };
  const labels: Record<ActionStatus, string> = {
    Planejada: 'Planejada',
    'Em Andamento': 'Em andamento',
    Concluída: 'Concluída',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11.5px] font-semibold whitespace-nowrap ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

export function CapacityBars({ loads }: { loads: CenterLoad[] }) {
  const max = Math.max(125, ...loads.map((l) => l.pct));
  const mark = (85 / max) * 100;

  return (
    <div className="space-y-3.5">
      {loads.map((l) => {
        const barColor = l.pct > 100 ? '#be123c' : l.pct >= 85 ? '#d97706' : '#0f4c5c';
        const textColor = l.pct > 100 ? '#be123c' : l.pct >= 85 ? '#b45309' : '#15803d';
        return (
          <div key={l.name}>
            <div className="flex justify-between items-center text-[13px] mb-1.5 gap-2">
              <span className="flex items-center gap-2">
                <span className="font-semibold text-[#16181c]">{l.name}</span>
                {l.pct > 100 && (
                  <span className="text-[11.5px] font-semibold text-[#be123c]">
                    · Acima do limite
                  </span>
                )}
              </span>
              <span className="num text-[12px] font-semibold" style={{ color: textColor }}>
                {l.load}h / {l.cap}h ({l.pct}%)
              </span>
            </div>
            <div className="relative h-[9px] bg-[#ecebe5] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-300 ease-out"
                style={{ width: `${Math.min(100, (l.pct / max) * 100)}%`, background: barColor }}
              />
              <div
                className="absolute top-0 bottom-0 w-[2px] bg-[#16181c]/40"
                style={{ left: `${mark}%` }}
                title="Limite ideal: 85%"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
