import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { PRODUCTS, addDays, computeReservedQty, invOf, prodOf } from '../pcp/engine';
import type {
  AtlasState,
  InventoryItem,
  OpPriority,
  OpStatus,
  ProductionOrder,
  SectorChannel,
} from '../pcp/types';

function ModalShell({
  open,
  title,
  maxWidth = 'max-w-[560px]',
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  maxWidth?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-[#14171a]/55 backdrop-blur-[2px] flex items-center justify-center p-4 z-50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`bg-white border border-[#e6e5df] rounded-2xl w-full ${maxWidth} max-h-[92vh] overflow-y-auto shadow-[0_22px_48px_rgba(20,23,26,0.22)]`}
      >
        <div className="px-5 py-4 border-b border-[#e6e5df] flex justify-between items-center">
          <h3 className="text-[16px] font-bold text-[#16181c]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-1.5 rounded-lg text-[#5d6470] hover:text-[#16181c] hover:bg-[#f6f6f3] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-4 space-y-3.5">{children}</div>
        <div className="px-5 py-3.5 border-t border-[#e6e5df] bg-[#f6f6f3] flex justify-end gap-2">
          {footer}
        </div>
      </div>
    </div>
  );
}

/* ==================== NEW OP MODAL ==================== */
export interface NewOpPrefill {
  prod: string;
  qty: number;
  client: string;
  due: string;
}

export function NewOpModal({
  open,
  prefill,
  state,
  onClose,
  onSubmit,
}: {
  open: boolean;
  prefill: NewOpPrefill | null;
  state: AtlasState;
  onClose: () => void;
  onSubmit: (data: {
    prod: string;
    qty: number;
    client: string;
    due: string;
    prio: OpPriority;
    autoRC: boolean;
    lot?: string;
  }) => void;
}) {
  const [prod, setProd] = useState(PRODUCTS[0].code);
  const [qty, setQty] = useState(120);
  const [client, setClient] = useState('Pedido Interno');
  const [lot, setLot] = useState('BL-610 · Tom Padrão');
  const [due, setDue] = useState(addDays(4));
  const [prio, setPrio] = useState<OpPriority>('Normal');
  const [autoRC, setAutoRC] = useState(true);

  useEffect(() => {
    if (!open) return;
    if (prefill) {
      setProd(prefill.prod);
      setQty(prefill.qty);
      setClient(prefill.client);
      setDue(prefill.due);
    } else {
      setProd(PRODUCTS[0].code);
      setQty(120);
      setClient('Pedido Interno');
      setDue(addDays(4));
    }
    setLot('BL-610 · Tom Padrão');
    setPrio('Normal');
    setAutoRC(true);
  }, [open, prefill]);

  const product = prodOf(prod) ?? PRODUCTS[0];
  const safeQty = Math.max(1, qty || 1);
  let hasMissing = false;

  const bomRows = product.bom.map((b) => {
    const item = invOf(state, b.code);
    const need = Math.round(b.qty * safeQty * 10) / 10;
    const avail = item ? Math.round((item.qty - computeReservedQty(state, b.code)) * 10) / 10 : 0;
    const ok = avail >= need;
    if (!ok) hasMissing = true;
    return { code: b.code, name: item?.name ?? b.code, unit: item?.unit ?? 'un', need, avail, ok };
  });

  return (
    <ModalShell
      open={open}
      title="Nova ordem de produção"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onSubmit({ prod, qty: safeQty, client, due, prio, autoRC, lot })}
            className="px-4 py-2 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Criar ordem
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="nop-prod" className="text-[12px] font-semibold text-[#3f4650]">
            Piso ou revestimento
          </label>
          <select
            id="nop-prod"
            value={prod}
            onChange={(e) => setProd(e.target.value)}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
          >
            {PRODUCTS.map((p) => (
              <option key={p.code} value={p.code}>
                {p.code} · {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="nop-qty" className="text-[12px] font-semibold text-[#3f4650]">
            Quantidade (m²)
          </label>
          <input
            id="nop-qty"
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px] num"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="nop-cli" className="text-[12px] font-semibold text-[#3f4650]">
            Cliente ou obra
          </label>
          <input
            id="nop-cli"
            type="text"
            value={client}
            onChange={(e) => setClient(e.target.value)}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="nop-due" className="text-[12px] font-semibold text-[#3f4650]">
            Data prometida
          </label>
          <input
            id="nop-due"
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px] num"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="nop-lot" className="text-[12px] font-semibold text-[#3f4650]">
          Bloco e tonalidade
        </label>
        <input
          id="nop-lot"
          type="text"
          value={lot}
          onChange={(e) => setLot(e.target.value)}
          placeholder="Ex: BL-610 · Tom Padrão"
          className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="nop-pr" className="text-[12px] font-semibold text-[#3f4650]">
            Prioridade
          </label>
          <select
            id="nop-pr"
            value={prio}
            onChange={(e) => setPrio(e.target.value as OpPriority)}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
          >
            <option value="Normal">Normal</option>
            <option value="Alta">Alta</option>
            <option value="Urgente">Urgente</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="nop-res" className="text-[12px] font-semibold text-[#3f4650]">
            Setor principal e tempo estimado
          </label>
          <input
            id="nop-res"
            type="text"
            readOnly
            value={`${product.res} (${(product.h * safeQty).toFixed(1)}h est.)`}
            className="border border-[#e6e5df] bg-[#f6f6f3] rounded-lg px-3 py-2 text-[13px] num"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="text-[12px] font-semibold text-[#3f4650]">
          Materiais necessários (chapas e insumos)
        </div>
        <div className="bg-[#f6f6f3] border border-[#e6e5df] rounded-xl p-3 text-[12.5px] space-y-2">
          {bomRows.map((r) => (
            <div
              key={r.code}
              className="flex justify-between items-center pb-2 last:pb-0 border-b border-[#e6e5df] last:border-b-0 gap-2"
            >
              <span>
                <strong className="text-[#16181c]">{r.name}</strong> ({r.need} {r.unit})
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[11.5px] font-semibold num ${
                  r.ok ? 'bg-[#eef9f2] text-[#15803d]' : 'bg-[#fef2f4] text-[#be123c]'
                }`}
              >
                {r.ok
                  ? `Tem ${r.avail} livre`
                  : `Faltam ${Math.round((r.need - r.avail) * 10) / 10} ${r.unit}`}
              </span>
            </div>
          ))}
          {hasMissing && (
            <div className="pt-1 text-[12px] text-[#be123c] font-semibold">
              Estoque livre insuficiente para toda esta ordem.
            </div>
          )}
        </div>
      </div>

      <label className="flex items-center gap-2 text-[12.5px] cursor-pointer text-[#3f4650]">
        <input
          type="checkbox"
          checked={autoRC}
          onChange={(e) => setAutoRC(e.target.checked)}
          className="accent-[#0f4c5c]"
        />
        Criar pedido de compra automático para materiais que ficarem abaixo do mínimo
      </label>
    </ModalShell>
  );
}

/* ==================== NEW DEMAND MODAL ==================== */
export function NewDemandModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { client: string; prod: string; qty: number; due: string }) => void;
}) {
  const [client, setClient] = useState('');
  const [prod, setProd] = useState(PRODUCTS[0].code);
  const [qty, setQty] = useState(140);
  const [due, setDue] = useState(addDays(4));

  useEffect(() => {
    if (!open) return;
    setClient('');
    setProd(PRODUCTS[0].code);
    setQty(140);
    setDue(addDays(4));
  }, [open]);

  return (
    <ModalShell
      open={open}
      title="Novo pedido de cliente"
      maxWidth="max-w-[440px]"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onSubmit({ client, prod, qty: Math.max(1, qty || 1), due })}
            className="px-4 py-2 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Salvar pedido
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="nd-cli" className="text-[12px] font-semibold text-[#3f4650]">
          Cliente ou obra
        </label>
        <input
          id="nd-cli"
          type="text"
          value={client}
          onChange={(e) => setClient(e.target.value)}
          placeholder="Ex: Construtora Atlântica"
          className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="nd-prod" className="text-[12px] font-semibold text-[#3f4650]">
            Piso ou revestimento
          </label>
          <select
            id="nd-prod"
            value={prod}
            onChange={(e) => setProd(e.target.value)}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
          >
            {PRODUCTS.map((p) => (
              <option key={p.code} value={p.code}>
                {p.code} · {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="nd-qty" className="text-[12px] font-semibold text-[#3f4650]">
            Quantidade (m²)
          </label>
          <input
            id="nd-qty"
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px] num"
          />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="nd-due" className="text-[12px] font-semibold text-[#3f4650]">
          Data desejada de entrega
        </label>
        <input
          id="nd-due"
          type="date"
          value={due}
          onChange={(e) => setDue(e.target.value)}
          className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px] num"
        />
      </div>
    </ModalShell>
  );
}

/* ==================== REPORT OP MODAL ==================== */
export function ReportOpModal({
  op,
  onClose,
  onSave,
  onDelete,
}: {
  op: ProductionOrder | null;
  onClose: () => void;
  onSave: (data: {
    id: string;
    good: number;
    scrap: number;
    status: OpStatus;
    lossReason: string;
  }) => void;
  onDelete: (id: string) => void;
}) {
  const [good, setGood] = useState(0);
  const [scrap, setScrap] = useState(0);
  const [status, setStatus] = useState<OpStatus>('Planejada');
  const [lossReason, setLossReason] = useState('Trinca / Fissura Natural');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!op) return;
    setGood(op.good);
    setScrap(op.scrap);
    setStatus(op.status);
    setLossReason('Trinca / Fissura Natural');
    setConfirmDelete(false);
  }, [op]);

  if (!op) return null;

  return (
    <ModalShell
      open={Boolean(op)}
      title={`Registrar produção · ${op.id}`}
      maxWidth="max-w-[440px]"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between w-full gap-2">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="px-3 py-1.5 rounded-lg border border-[#f5b7c2] bg-[#fef2f4] hover:bg-[#fce2e7] text-[#be123c] text-[12.5px] font-semibold transition-colors cursor-pointer"
            >
              Excluir ordem
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onDelete(op.id)}
                className="px-3 py-1.5 rounded-lg bg-[#be123c] text-white text-[12.5px] font-semibold cursor-pointer"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1.5 rounded-lg border border-[#d3d2ca] bg-white text-[12px] font-semibold cursor-pointer"
              >
                Voltar
              </button>
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => onSave({ id: op.id, good, scrap, status, lossReason })}
              className="px-4 py-1.5 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Salvar
            </button>
          </div>
        </div>
      }
    >
      <div className="text-[12.5px] text-[#5d6470]">
        {prodOf(op.prod)?.name} · Meta: {op.qty} m² · {op.client}
        {op.lot ? ` · ${op.lot}` : ''}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="ap-good" className="text-[12px] font-semibold text-[#3f4650]">
            Área aprovada (m²)
          </label>
          <input
            id="ap-good"
            type="number"
            min={0}
            max={op.qty}
            value={good}
            onChange={(e) => setGood(Number(e.target.value))}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px] num"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="ap-scrap" className="text-[12px] font-semibold text-[#3f4650]">
            Perda / quebra (m²)
          </label>
          <input
            id="ap-scrap"
            type="number"
            min={0}
            value={scrap}
            onChange={(e) => setScrap(Number(e.target.value))}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px] num"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="ap-st" className="text-[12px] font-semibold text-[#3f4650]">
            Situação
          </label>
          <select
            id="ap-st"
            value={status}
            onChange={(e) => setStatus(e.target.value as OpStatus)}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
          >
            <option value="Planejada">Planejada</option>
            <option value="Em Produção">Em produção</option>
            <option value="Gargalo">Travada no gargalo</option>
            <option value="Concluída">Concluída</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="ap-reason" className="text-[12px] font-semibold text-[#3f4650]">
            Motivo da perda
          </label>
          <select
            id="ap-reason"
            value={lossReason}
            onChange={(e) => setLossReason(e.target.value)}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
          >
            <option value="Trinca / Fissura Natural">Trinca / Fissura Natural</option>
            <option value="Risco / Falha Polimento">Risco / Falha Polimento</option>
            <option value="Desbitolamento / Corte">Desbitolamento / Corte</option>
            <option value="Variação de Tonalidade">Variação de Tonalidade</option>
            <option value="Quebra no Manuseio">Quebra no Manuseio</option>
          </select>
        </div>
      </div>
    </ModalShell>
  );
}

/* ==================== STOCK MOVEMENT MODAL ==================== */
export function StockMoveModal({
  item,
  onClose,
  onSubmit,
}: {
  item: InventoryItem | null;
  onClose: () => void;
  onSubmit: (data: { code: string; opType: 'in' | 'out' | 'set'; qty: number; note: string }) => void;
}) {
  const [opType, setOpType] = useState<'in' | 'out' | 'set'>('in');
  const [qty, setQty] = useState(10);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!item) return;
    setOpType('in');
    setQty(item.min > 50 ? 100 : 10);
    setNote('');
  }, [item]);

  if (!item) return null;

  return (
    <ModalShell
      open={Boolean(item)}
      title={`Ajustar estoque · ${item.name}`}
      maxWidth="max-w-[420px]"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onSubmit({ code: item.code, opType, qty, note })}
            className="px-4 py-2 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Confirmar ajuste
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="est-type" className="text-[12px] font-semibold text-[#3f4650]">
          Tipo de movimentação
        </label>
        <select
          id="est-type"
          value={opType}
          onChange={(e) => setOpType(e.target.value as 'in' | 'out' | 'set')}
          className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
        >
          <option value="in">Entrada no pátio (+)</option>
          <option value="out">Saída do pátio (−)</option>
          <option value="set">Definir quantidade exata (=)</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="est-qty" className="text-[12px] font-semibold text-[#3f4650]">
          Quantidade ({item.unit})
        </label>
        <input
          id="est-qty"
          type="number"
          step="0.1"
          min={0}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px] num"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="est-note" className="text-[12px] font-semibold text-[#3f4650]">
          Observação
        </label>
        <input
          id="est-note"
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ex: Nota fiscal 1420 ou conferência do pátio"
          className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
        />
      </div>
    </ModalShell>
  );
}

/* ==================== NEW IMPROVEMENT ACTION MODAL ==================== */
export function NewActionModal({
  open,
  onClose,
  onSubmit,
  onWarn,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { what: string; why: string; sec: string; owner: string; gain: string }) => void;
  onWarn: (msg: string) => void;
}) {
  const [what, setWhat] = useState('');
  const [why, setWhy] = useState('');
  const [sec, setSec] = useState('Politriz');
  const [owner, setOwner] = useState('');
  const [gain, setGain] = useState('');

  useEffect(() => {
    if (!open) return;
    setWhat('');
    setWhy('');
    setSec('Politriz');
    setOwner('');
    setGain('');
  }, [open]);

  const handleConfirm = () => {
    if (!what.trim()) {
      onWarn('Descreva o que será feito na melhoria.');
      return;
    }
    onSubmit({ what, why, sec, owner, gain });
  };

  return (
    <ModalShell
      open={open}
      title="Nova ação de melhoria"
      maxWidth="max-w-[460px]"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-4 py-2 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Salvar melhoria
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="ac-what" className="text-[12px] font-semibold text-[#3f4650]">
          O que fazer
        </label>
        <input
          id="ac-what"
          type="text"
          value={what}
          onChange={(e) => setWhat(e.target.value)}
          placeholder="Ex: Cabeçote satélite de troca rápida"
          className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="ac-why" className="text-[12px] font-semibold text-[#3f4650]">
          Motivo
        </label>
        <input
          id="ac-why"
          type="text"
          value={why}
          onChange={(e) => setWhy(e.target.value)}
          placeholder="Ex: Troca entre granito e mármore leva 46 min"
          className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="ac-sec" className="text-[12px] font-semibold text-[#3f4650]">
            Setor
          </label>
          <select
            id="ac-sec"
            value={sec}
            onChange={(e) => setSec(e.target.value)}
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
          >
            <option value="Politriz">Politriz</option>
            <option value="Teares / Fio">Teares / Fio</option>
            <option value="Resinagem">Resinagem</option>
            <option value="Corte Ponte">Corte Ponte</option>
            <option value="Seleção / Palet.">Seleção / Palet.</option>
            <option value="PCP / Logística">PCP / Logística</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="ac-own" className="text-[12px] font-semibold text-[#3f4650]">
            Responsável
          </label>
          <input
            id="ac-own"
            type="text"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            placeholder="Ex: Líder da Politriz"
            className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
          />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="ac-gain" className="text-[12px] font-semibold text-[#3f4650]">
          Ganho previsto
        </label>
        <input
          id="ac-gain"
          type="text"
          value={gain}
          onChange={(e) => setGain(e.target.value)}
          placeholder="Ex: Menos 18% no tempo de troca"
          className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
        />
      </div>
    </ModalShell>
  );
}

/* ==================== NEW NOTE MODAL ==================== */
export function NewNoteModal({
  open,
  onClose,
  onSubmit,
  onWarn,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (sec: SectorChannel, msg: string) => void;
  onWarn: (msg: string) => void;
}) {
  const [sec, setSec] = useState<SectorChannel>('Comercial');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setSec('Comercial');
    setMsg('');
  }, [open]);

  const handleConfirm = () => {
    if (!msg.trim()) {
      onWarn('Escreva uma mensagem para publicar.');
      return;
    }
    onSubmit(sec, msg);
  };

  return (
    <ModalShell
      open={open}
      title="Novo aviso entre setores"
      maxWidth="max-w-[440px]"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-4 py-2 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Publicar aviso
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="nt-sec" className="text-[12px] font-semibold text-[#3f4650]">
          Setor
        </label>
        <select
          id="nt-sec"
          value={sec}
          onChange={(e) => setSec(e.target.value as SectorChannel)}
          className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
        >
          <option value="Comercial">Comercial</option>
          <option value="Compras">Compras</option>
          <option value="Estoque">Estoque</option>
          <option value="Logística">Logística</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="nt-msg" className="text-[12px] font-semibold text-[#3f4650]">
          Recado
        </label>
        <textarea
          id="nt-msg"
          rows={3}
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          placeholder="Ex: Caminhão munck confirmou coleta da OP-1041 às 15h."
          className="border border-[#d3d2ca] rounded-lg px-3 py-2 text-[13px]"
        />
      </div>
    </ModalShell>
  );
}

/* ==================== RESET CONFIRMATION MODAL ==================== */
export function ConfirmResetModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <ModalShell
      open={open}
      title="Restaurar exemplo inicial"
      maxWidth="max-w-[400px]"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#d3d2ca] bg-white hover:bg-[#f6f6f3] text-[#16181c] text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-[#0f4c5c] hover:bg-[#0c3d4a] text-white text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Restaurar
          </button>
        </>
      }
    >
      <p className="text-[13.5px] text-[#3f4650]">
        Deseja voltar ao cenário inicial de demonstração? Todas as alterações feitas neste navegador
        serão substituídas pelos dados padrão.
      </p>
    </ModalShell>
  );
}
