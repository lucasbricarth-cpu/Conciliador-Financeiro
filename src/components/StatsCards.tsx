import { CheckCircle2, AlertTriangle, Clock, XCircle, TrendingUp } from 'lucide-react';
import { ReconciliationSummary } from '../types';
import { formatCurrency, formatPercentage } from '../utils/formatters';

interface StatsCardsProps {
  summary: ReconciliationSummary;
}

export function StatsCards({ summary }: StatsCardsProps) {
  const stats = [
    {
      label: 'Conciliados',
      count: summary.totalReconciled,
      value: summary.reconciledValue,
      icon: CheckCircle2,
      color: 'emerald',
      percentage: summary.reconciledPercentage,
    },
    {
      label: 'Divergentes',
      count: summary.totalDivergent,
      value: summary.divergentValue,
      icon: AlertTriangle,
      color: 'amber',
      percentage: summary.divergentPercentage,
    },
    {
      label: 'Pendentes Sistema',
      count: summary.totalPendingSystem,
      value: summary.pendingSystemValue,
      icon: Clock,
      color: 'blue',
    },
    {
      label: 'Pendentes Banco',
      count: summary.totalPendingBank,
      value: summary.pendingBankValue,
      icon: XCircle,
      color: 'red',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`bg-${stat.color}-950/30 border border-${stat.color}-500/30 rounded-xl p-4 hover:border-${stat.color}-500/50 transition-all duration-300 group`}
          >
            <div className="flex items-start justify-between mb-2">
              <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">{stat.label}</span>
              <stat.icon className={`w-5 h-5 text-${stat.color}-400 opacity-60 group-hover:opacity-100 transition-opacity`} />
            </div>
            <p className={`text-2xl font-bold text-${stat.color}-400`}>{stat.count}</p>
            <p className="text-xs text-gray-400 mt-1">{formatCurrency(stat.value)}</p>
            {stat.percentage !== undefined && (
              <div className="mt-2 flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-gray-500" />
                <span className="text-xs text-gray-500">{formatPercentage(stat.percentage)}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6 text-sm">
            <div>
              <span className="text-gray-500 text-xs">Total Sistema</span>
              <p className="font-semibold text-gray-300">{summary.totalSystem.toLocaleString('pt-BR')}</p>
            </div>
            <div className="w-px h-8 bg-gray-700" />
            <div>
              <span className="text-gray-500 text-xs">Total Banco</span>
              <p className="font-semibold text-gray-300">{summary.totalBank.toLocaleString('pt-BR')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-full bg-gray-700 rounded-full h-2 w-32 overflow-hidden">
              <div
                className="bg-emerald-500 h-2 rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${Math.min(100, summary.reconciledPercentage)}%` }}
              />
            </div>
            <span className="text-xs font-medium text-emerald-400">
              {formatPercentage(summary.reconciledPercentage)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
