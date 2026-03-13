import { useState, useMemo, useCallback } from 'react';
import { Minus, ChevronDown, ChevronUp } from 'lucide-react';
import { Transaction, ReconciliationResult, SortField, SortOrder, StatusFilter } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';

interface ComparisonViewProps {
  result: ReconciliationResult;
  searchTerm: string;
  sortBy: SortField;
  sortOrder: SortOrder;
  statusFilter: StatusFilter;
}

type TransactionWithStatus = Transaction & { status: 'reconciled' | 'divergent' | 'pending' };

function filterTransactions(transactions: TransactionWithStatus[], searchTerm: string): TransactionWithStatus[] {
  if (!searchTerm) return transactions;
  const term = searchTerm.toLowerCase();
  return transactions.filter(tx => {
    return tx.description?.toLowerCase().includes(term)
      || formatDate(tx.date).includes(term)
      || tx.value.toString().includes(term);
  });
}

function sortTransactions(transactions: TransactionWithStatus[], sortBy: SortField, sortOrder: SortOrder): TransactionWithStatus[] {
  return [...transactions].sort((a, b) => {
    let cmp = 0;
    if (sortBy === 'date') cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
    else if (sortBy === 'value') cmp = a.value - b.value;
    else cmp = a.description.localeCompare(b.description);
    return sortOrder === 'asc' ? cmp : -cmp;
  });
}

export function ComparisonView({ result, searchTerm, sortBy, sortOrder, statusFilter }: ComparisonViewProps) {
  const [limit, setLimit] = useState(50);
  const [isExpanded, setIsExpanded] = useState(true);
  const [selectedSystemTxs, setSelectedSystemTxs] = useState<Set<string>>(new Set());
  const [selectedBankTx, setSelectedBankTx] = useState<Transaction | null>(null);
  const [manualReconciliations, setManualReconciliations] = useState<Set<string>>(new Set());
  const [highlightedTx, setHighlightedTx] = useState<{ systemKey?: string; bankKey?: string } | null>(null);

  const transactionMatchMap = useMemo(() => {
    const map = new Map<string, string>();
    [...result.reconciled, ...result.divergent].forEach(match => {
      map.set(match.system.id, match.bank.id);
      map.set(match.bank.id, match.system.id);
    });
    return map;
  }, [result]);

  const allSystemTransactions = useMemo(() => [
    ...result.reconciled.map(m => ({ ...m.system, status: 'reconciled' as const })),
    ...result.divergent.map(m => ({ ...m.system, status: 'divergent' as const })),
    ...result.pendingInBank.map(tx => ({ ...tx, status: 'pending' as const }))
  ], [result]);

  const allBankTransactions = useMemo(() => [
    ...result.reconciled.map(m => ({ ...m.bank, status: 'reconciled' as const })),
    ...result.divergent.map(m => ({ ...m.bank, status: 'divergent' as const })),
    ...result.pendingInSystem.map(tx => ({ ...tx, status: 'pending' as const }))
  ], [result]);

  const systemTransactions = useMemo(() => {
    let filtered = allSystemTransactions;
    if (statusFilter === 'reconciled') filtered = filtered.filter(tx => tx.status === 'reconciled');
    else if (statusFilter === 'divergent') filtered = filtered.filter(tx => tx.status === 'divergent');
    else if (statusFilter === 'pendingBank') filtered = filtered.filter(tx => tx.status === 'pending');
    else if (statusFilter === 'pendingSystem') filtered = [];
    return sortTransactions(filterTransactions(filtered, searchTerm), sortBy, sortOrder);
  }, [allSystemTransactions, searchTerm, sortBy, sortOrder, statusFilter]);

  const bankTransactions = useMemo(() => {
    let filtered = allBankTransactions;
    if (statusFilter === 'reconciled') filtered = filtered.filter(tx => tx.status === 'reconciled');
    else if (statusFilter === 'divergent') filtered = filtered.filter(tx => tx.status === 'divergent');
    else if (statusFilter === 'pendingSystem') filtered = filtered.filter(tx => tx.status === 'pending');
    else if (statusFilter === 'pendingBank') filtered = [];
    return sortTransactions(filterTransactions(filtered, searchTerm), sortBy, sortOrder);
  }, [allBankTransactions, searchTerm, sortBy, sortOrder, statusFilter]);

  const maxTransactions = Math.max(systemTransactions.length, bankTransactions.length);

  const getSelectedSum = useCallback(() => {
    let sum = 0;
    allSystemTransactions.forEach(tx => {
      if (selectedSystemTxs.has(tx.id)) sum += tx.value;
    });
    return sum;
  }, [allSystemTransactions, selectedSystemTxs]);

  const handleSystemClick = useCallback((tx: TransactionWithStatus) => {
    if (manualReconciliations.has(tx.id)) {
      setManualReconciliations(prev => { const n = new Set(prev); n.delete(tx.id); return n; });
      return;
    }
    if (tx.status === 'reconciled' || tx.status === 'divergent') {
      const matchKey = transactionMatchMap.get(tx.id);
      if (!matchKey) return;
      setHighlightedTx(prev =>
        prev?.systemKey === tx.id ? null : { systemKey: tx.id, bankKey: matchKey }
      );
      return;
    }
    setSelectedSystemTxs(prev => {
      const n = new Set(prev);
      if (n.has(tx.id)) n.delete(tx.id); else n.add(tx.id);
      return n;
    });
  }, [manualReconciliations, transactionMatchMap]);

  const handleBankClick = useCallback((tx: TransactionWithStatus) => {
    if (manualReconciliations.has(tx.id)) {
      setManualReconciliations(prev => { const n = new Set(prev); n.delete(tx.id); return n; });
      return;
    }
    if (tx.status === 'reconciled' || tx.status === 'divergent') {
      const matchKey = transactionMatchMap.get(tx.id);
      if (!matchKey) return;
      setHighlightedTx(prev =>
        prev?.bankKey === tx.id ? null : { systemKey: matchKey, bankKey: tx.id }
      );
      return;
    }
    setSelectedBankTx(prev => prev?.id === tx.id ? null : tx);
  }, [manualReconciliations, transactionMatchMap]);

  const handleManualReconciliation = useCallback(() => {
    if (selectedSystemTxs.size === 0 || !selectedBankTx) return;
    const newManual = new Set(manualReconciliations);
    selectedSystemTxs.forEach(id => newManual.add(id));
    newManual.add(selectedBankTx.id);
    setManualReconciliations(newManual);
    setSelectedSystemTxs(new Set());
    setSelectedBankTx(null);
  }, [selectedSystemTxs, selectedBankTx, manualReconciliations]);

  const getRowClasses = (tx: TransactionWithStatus, side: 'system' | 'bank') => {
    const isHighlighted = side === 'system' ? highlightedTx?.systemKey === tx.id : highlightedTx?.bankKey === tx.id;
    const isManual = manualReconciliations.has(tx.id);
    const isSelected = side === 'system' ? selectedSystemTxs.has(tx.id) : selectedBankTx?.id === tx.id;

    if (isHighlighted) return 'bg-violet-600/40 ring-2 ring-violet-400/60 shadow-lg shadow-violet-500/20';
    if (isManual) return 'bg-emerald-900/30 hover:bg-red-900/20 hover:ring-1 hover:ring-red-500/30';
    if (isSelected) return 'bg-blue-900/40 ring-1 ring-blue-500/50';
    if (tx.status === 'reconciled') return 'bg-emerald-950/20 hover:bg-emerald-950/30';
    if (tx.status === 'divergent') return 'bg-amber-950/20 hover:bg-amber-950/30';
    if (side === 'system') return 'bg-red-950/10 hover:bg-red-950/20';
    return 'bg-blue-950/10 hover:bg-blue-950/20';
  };

  return (
    <div className="space-y-3">
      {selectedSystemTxs.size > 0 && (
        <div className="sticky top-0 z-50 animate-fade-in">
          <div className={`${selectedBankTx ? 'bg-blue-600/90' : 'bg-emerald-600/90'} backdrop-blur-sm text-white px-5 py-3 rounded-xl shadow-2xl flex items-center justify-between border border-white/10`}>
            <div className="flex items-center gap-4">
              <div className="text-sm">
                <p className="font-semibold">
                  {selectedBankTx ? 'Conciliar manualmente?' : 'Itens selecionados'}
                </p>
                <p className="text-white/70 text-xs mt-0.5">
                  {selectedSystemTxs.size} item(ns) | {formatCurrency(getSelectedSum())}
                  {selectedBankTx && ` | Banco: ${formatCurrency(selectedBankTx.value)}`}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              {selectedBankTx && (
                <button
                  onClick={handleManualReconciliation}
                  className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 rounded-lg text-sm font-semibold transition-colors"
                >
                  Confirmar
                </button>
              )}
              <button
                onClick={() => { setSelectedSystemTxs(new Set()); setSelectedBankTx(null); }}
                className="px-4 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-semibold transition-colors"
              >
                {selectedBankTx ? 'Cancelar' : 'Limpar'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl overflow-hidden">
        <button
          onClick={() => setIsExpanded(prev => !prev)}
          className="w-full bg-gray-900/40 px-5 py-3.5 border-b border-gray-700/50 flex items-center justify-between hover:bg-gray-900/50 transition-colors"
        >
          <h3 className="text-sm font-bold text-gray-200">Comparação: Sistema vs Banco</h3>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex gap-1" onClick={(e) => e.stopPropagation()}>
              {[50, 100, maxTransactions].filter((v, i, a) => a.indexOf(v) === i && v > 0).sort((a, b) => a - b).map(opt => (
                <button
                  key={opt}
                  onClick={(e) => { e.stopPropagation(); setLimit(opt); }}
                  className={`px-2 py-0.5 rounded text-xs transition-colors ${
                    limit === opt ? 'bg-gray-600 text-white font-semibold' : 'bg-gray-800/60 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  {opt === maxTransactions ? 'Todas' : opt}
                </button>
              ))}
            </div>
            {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
          </div>
        </button>

        {isExpanded && (
          <div className="overflow-x-auto">
            <div className="grid grid-cols-2 min-w-[900px]">
              {/* Sistema */}
              <div className="border-r border-gray-700/50">
                <div className="bg-gray-900/50 px-5 py-2 border-b border-gray-700/30">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Sistema</h4>
                </div>
                <table className="w-full">
                  <thead className="bg-gray-900/30">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Data</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Descrição</th>
                      <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/40">
                    {systemTransactions.slice(0, limit).map((tx) => (
                      <tr
                        key={tx.id}
                        onClick={() => handleSystemClick(tx)}
                        className={`cursor-pointer transition-all select-none ${getRowClasses(tx, 'system')}`}
                      >
                        <td className="px-4 py-2.5 text-sm text-gray-300 whitespace-nowrap">{formatDate(tx.date)}</td>
                        <td className="px-4 py-2.5 text-sm text-gray-300 truncate max-w-[200px]">{tx.description}</td>
                        <td className={`px-4 py-2.5 text-sm text-right font-medium whitespace-nowrap ${tx.value < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                          <span className="inline-flex items-center gap-1">
                            {tx.value < 0 && <Minus className="w-3 h-3" />}
                            {formatCurrency(Math.abs(tx.value))}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Banco */}
              <div>
                <div className="bg-gray-900/50 px-5 py-2 border-b border-gray-700/30">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Banco</h4>
                </div>
                <table className="w-full">
                  <thead className="bg-gray-900/30">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Data</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Descrição</th>
                      <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/40">
                    {bankTransactions.slice(0, limit).map((tx) => (
                      <tr
                        key={tx.id}
                        onClick={() => handleBankClick(tx)}
                        className={`cursor-pointer transition-all ${getRowClasses(tx, 'bank')}`}
                      >
                        <td className="px-4 py-2.5 text-sm text-gray-300 whitespace-nowrap">{formatDate(tx.date)}</td>
                        <td className="px-4 py-2.5 text-sm text-gray-300 truncate max-w-[200px]">{tx.description}</td>
                        <td className={`px-4 py-2.5 text-sm text-right font-medium whitespace-nowrap ${tx.value < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                          <span className="inline-flex items-center gap-1">
                            {tx.value < 0 && <Minus className="w-3 h-3" />}
                            {formatCurrency(Math.abs(tx.value))}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {maxTransactions > limit && (
              <div className="px-5 py-2 bg-gray-900/30 text-xs text-gray-500 text-center border-t border-gray-800/50">
                Exibindo {Math.min(limit, maxTransactions)} de {maxTransactions} transações
              </div>
            )}
          </div>
        )}

        <div className="bg-gray-900/40 px-5 py-3 border-t border-gray-700/50">
          <div className="flex items-center justify-center gap-4 text-xs flex-wrap">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-emerald-900/40 border border-emerald-500/40 rounded" />
              <span className="text-gray-400">Conciliado</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-amber-900/40 border border-amber-500/40 rounded" />
              <span className="text-gray-400">Divergente</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-red-900/40 border border-red-500/40 rounded" />
              <span className="text-gray-400">Pend. Banco</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-blue-900/40 border border-blue-500/40 rounded" />
              <span className="text-gray-400">Pend. Sistema</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-violet-600/40 border border-violet-400/40 rounded" />
              <span className="text-gray-400">Match destacado</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
