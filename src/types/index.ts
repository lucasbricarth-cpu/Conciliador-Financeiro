export interface Transaction {
  id: string;
  date: string;
  value: number;
  description: string;
  rawData?: Record<string, unknown>;
}

export interface ReconciliationMatch {
  system: Transaction;
  bank: Transaction;
  valueDifference?: number;
  confidence: number;
}

export interface ReconciliationResult {
  reconciled: ReconciliationMatch[];
  divergent: ReconciliationMatch[];
  pendingInSystem: Transaction[];
  pendingInBank: Transaction[];
  summary: ReconciliationSummary;
}

export interface ReconciliationSummary {
  totalSystem: number;
  totalBank: number;
  totalReconciled: number;
  totalDivergent: number;
  totalPendingSystem: number;
  totalPendingBank: number;
  reconciledValue: number;
  divergentValue: number;
  pendingSystemValue: number;
  pendingBankValue: number;
  reconciledPercentage: number;
  divergentPercentage: number;
}

export type FileType = 'system' | 'bank';

export type SortField = 'date' | 'value' | 'description';
export type SortOrder = 'asc' | 'desc';
export type StatusFilter = 'all' | 'reconciled' | 'divergent' | 'pendingSystem' | 'pendingBank';

export type AppStep = 'select-mode' | 'upload' | 'processing' | 'results';
export type ReconciliationMode = 'bank' | 'financial';

export interface ExcelParseResult {
  transactions: Transaction[];
  source: FileType;
}
