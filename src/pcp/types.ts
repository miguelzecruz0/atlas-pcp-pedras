export type ViewId =
  | 'dashboard'
  | 'mps'
  | 'ops'
  | 'estoque'
  | 'gargalos'
  | 'integracao'
  | 'relatorios';

export type OpStatus = 'Planejada' | 'Em Produção' | 'Gargalo' | 'Concluída';
export type OpPriority = 'Normal' | 'Alta' | 'Urgente';
export type InventoryType = 'Matéria-Prima' | 'Insumo' | 'Produto Acabado';
export type RequisitionStatus = 'Pendente' | 'Em Cotação' | 'Recebida';
export type ActionStatus = 'Planejada' | 'Em Andamento' | 'Concluída';
export type SectorChannel = 'Comercial' | 'Compras' | 'Estoque' | 'Logística';

export interface BomLine {
  code: string;
  qty: number;
}

export interface Product {
  code: string;
  name: string;
  spec?: string;
  lead: number;
  res: string;
  h: number;
  bom: BomLine[];
}

export interface DemandOrder {
  id: string;
  client: string;
  prod: string;
  qty: number;
  due: string;
}

export interface InventoryItem {
  code: string;
  name: string;
  type: InventoryType;
  unit: string;
  qty: number;
  min: number;
  avg: number;
}

export interface ProductionOrder {
  id: string;
  prod: string;
  client: string;
  qty: number;
  good: number;
  scrap: number;
  start: string;
  due: string;
  prio: OpPriority;
  status: OpStatus;
  res: string;
  stocked: boolean;
  lot?: string;
}

export interface WorkCenter {
  name: string;
  cap: number;
  base: number;
  avail: number;
  perf: number;
}

export interface DailyProduction {
  d: string;
  p: number;
  r: number;
}

export interface LossReason {
  reason: string;
  count: number;
}

export interface PurchaseRequisition {
  id: string;
  code: string;
  name: string;
  qty: number;
  unit: string;
  status: RequisitionStatus;
  origin: string;
}

export interface KaizenAction {
  id: number;
  what: string;
  why: string;
  sec: string;
  owner: string;
  gain: string;
  status: ActionStatus;
}

export interface SectorNote {
  sec: SectorChannel;
  text: string;
  time: string;
}

export interface AtlasState {
  nextOp: number;
  nextRc: number;
  nextPed: number;
  demands: DemandOrder[];
  inv: InventoryItem[];
  ops: ProductionOrder[];
  centers: WorkCenter[];
  daily: DailyProduction[];
  losses: LossReason[];
  rcs: PurchaseRequisition[];
  actions: KaizenAction[];
  feed: SectorNote[];
}

export interface CenterLoad extends WorkCenter {
  load: number;
  pct: number;
}

export interface DemandRow extends DemandOrder {
  paUse: number;
  opUse: number;
  net: number;
}

export interface PcpMetrics {
  good: number;
  scrap: number;
  qual: number;
  avail: number;
  perf: number;
  oee: number;
  active: ProductionOrder[];
  late: ProductionOrder[];
  otif: number;
  adh: number;
  lowStock: InventoryItem[];
  loads: CenterLoad[];
  bn: CenterLoad;
  openRCs: PurchaseRequisition[];
  dRows: DemandRow[];
  netCount: number;
}

export interface SimulationResult {
  newOee: number;
  newLoadPct: number;
  weeklyGain: number;
}

export interface ToastMessage {
  id: number;
  msg: string;
  type: 'info' | 'ok' | 'warn' | 'bad';
}
