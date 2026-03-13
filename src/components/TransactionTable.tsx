import { useState, useMemo, useCallback } from 'react';
import { ChevronDown, ChevronUp, Minus } from 'lucide-react';
import { Transaction } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';

interface TransactionTableProps {
  title: string;
  icon: React.ReactNode;
  transactions: Transaction[];
  color: string;
  subtitle?: string;
  showBankColumn?: boolean;
  matchData?: { bank: Transaction; valueDifference?: number }[];
  defaultLimit?: number;
}

export function TransactionTable({
  title,
  icon,
  transactions,
  color,
  subtitle,
  showBankColumn = false,
  matchData,
  defaultLimit = 10,
}: TransactionTableProps) {
  const [limit, setLimit] = useState(defaultLimit);
  const [isExpanded, setIsExpanded] = useState(true);

  const visibleTransactions = useMemo(() =>
    transactions.slice(0, limit),
    [transactions, limit]
  );

  const limitOptions = useMemo(() => {
    const opts = [10, 50, transactions.length];
    return [...new Set(opts)].filter(n => n > 0).sort((a, b) => a - b);
  }, [transactions.length]);

  const toggleExpand = useCallback(() => setIsExpanded(prev => !prev), []);

  if (transactions.length === 0) return null;

  return (
    <div className={`bg-gray-800/30 border border-${color}-500/30 rounded-xl overflow-hidden transition-all duration-300`}>
      <button
        onClick={toggleExpand}
        className={`w-full bg-${color}-950/30 px-5 py-3.5 border-b border-${color}-500/20 flex items-center justify-between hover:bg-${color}-950/40 transition-colors`}
      >
        <div className="flex items-center gap-3">
          {icon}
          <div className="text-left">
            <h3 className={`text-sm font-bold text-${color}-300`}>
              {title} ({transactions.length})
            </h3>
            {subtitle && <p className={`text-xs text-${color}-400/60 mt-0.5`}>{subtitle}</p>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex gap-1" onClick={(e) => e.stopPropagation()}>
            {limitOptions.map(opt => (
              <button
                key={opt}
                onClick={(e) => { e.stopPropagation(); setLimit(opt); }}
                className={`px-2 py-0.5 rounded text-xs transition-colors ${
                  limit === opt
                    ? 'bg-gray-600 text-white font-semibold'
                    : 'bg-gray-800/60 text-gray-400 hover:bg-gray-700 hover:text-gray-300'
                }`}
              >
                {opt === transactions.length ? 'Todas' : opt}
              </button>
            ))}
          </div>
          {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </div>
      </button>

      {isExpanded && (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-900/40">
              <tr>
                <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Data</th>
                <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Descrição</th>
                <th className="px-5 py-2.5 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {showBankColumn ? 'Sistema' : 'Valor'}
                </th>
                {showBankColumn && (
                  <>
                    <th className="px-5 py-2.5 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Banco</th>
                    <th className="px-5 py-2.5 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Diferença</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/50">
              {visibleTransactions.map((tx, idx) => {
                const match = matchData?.[idx];
                return (
                  <tr key={tx.id} className="hover:bg-gray-700/20 transition-colors">
                    <td className="px-5 py-3 text-sm text-gray-300 whitespace-nowrap">{formatDate(tx.date)}</td>
                    <td className="px-5 py-3 text-sm text-gray-300 max-w-xs truncate">{tx.description}</td>
                    <td className={`px-5 py-3 text-sm text-right font-medium whitespace-nowrap ${tx.value < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                      <span className="inline-flex items-center gap-1">
                        {tx.value < 0 && <Minus className="w-3 h-3" />}
                        {formatCurrency(Math.abs(tx.value))}
                      </span>
                    </td>
                    {showBankColumn && match && (
                      <>
                        <td className={`px-5 py-3 text-sm text-right font-medium whitespace-nowrap ${match.bank.value < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                          <span className="inline-flex items-center gap-1">
                            {match.bank.value < 0 && <Minus className="w-3 h-3" />}
                            {formatCurrency(Math.abs(match.bank.value))}
                          </span>
                        </td>
                        <td className={`px-5 py-3 text-sm text-right font-bold whitespace-nowrap ${
                          (match.valueDifference ?? 0) < 0 ? 'text-red-400' : (match.valueDifference ?? 0) > 0 ? 'text-amber-400' : 'text-gray-500'
                        }`}>
                          {match.valueDifference ? (
                            <span className="inline-flex items-center gap-1">
                              {match.valueDifference < 0 && <Minus className="w-3 h-3" />}
                              {formatCurrency(Math.abs(match.valueDifference))}
                            </span>
                          ) : '-'}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {transactions.length > limit && (
            <div className="px-5 py-2.5 bg-gray-900/30 text-xs text-gray-500 text-center border-t border-gray-800/50">
              Mostrando {limit} de {transactions.length} transações
            </div>
          )}
        </div>
      )}
    </div>
  );
}
