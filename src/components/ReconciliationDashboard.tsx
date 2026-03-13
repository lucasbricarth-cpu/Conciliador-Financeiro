import { useState } from 'react';
import { CheckCircle2, AlertTriangle, Clock, XCircle, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { ReconciliationResult, SortField, SortOrder, StatusFilter } from '../types';
import { StatsCards } from './StatsCards';
import { SearchAndFilter } from './SearchAndFilter';
import { ComparisonView } from './ComparisonView';
import { TransactionTable } from './TransactionTable';
import { exportToExcel, exportToCSV } from '../utils/exportData';

interface ReconciliationDashboardProps {
  result: ReconciliationResult;
}

export function ReconciliationDashboard({ result }: ReconciliationDashboardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [showExportMenu, setShowExportMenu] = useState(false);

  const resultCounts = {
    all: result.reconciled.length + result.divergent.length + result.pendingInSystem.length + result.pendingInBank.length,
    reconciled: result.reconciled.length,
    divergent: result.divergent.length,
    pendingSystem: result.pendingInSystem.length,
    pendingBank: result.pendingInBank.length,
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div />
        <div className="relative">
          <button
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-800/60 hover:bg-gray-700/60 border border-gray-700/50 text-gray-300 rounded-lg text-sm font-medium transition-all"
          >
            <Download className="w-4 h-4" />
            Exportar
          </button>
          {showExportMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowExportMenu(false)} />
              <div className="absolute right-0 top-full mt-1 z-50 bg-gray-800 border border-gray-700 rounded-lg shadow-xl overflow-hidden min-w-[180px]">
                <button
                  onClick={() => { exportToExcel(result); setShowExportMenu(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-700/60 text-sm text-gray-300 transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                  Exportar Excel
                </button>
                <button
                  onClick={() => { exportToCSV(result); setShowExportMenu(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-700/60 text-sm text-gray-300 transition-colors border-t border-gray-700/50"
                >
                  <FileText className="w-4 h-4 text-blue-400" />
                  Exportar CSV
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <StatsCards summary={result.summary} />

      <SearchAndFilter
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        sortOrder={sortOrder}
        onSortOrderChange={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        resultCounts={resultCounts}
      />

      <ComparisonView
        result={result}
        searchTerm={searchTerm}
        sortBy={sortBy}
        sortOrder={sortOrder}
        statusFilter={statusFilter}
      />

      {(statusFilter === 'all' || statusFilter === 'reconciled') && (
        <TransactionTable
          title="Transações Conciliadas"
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          transactions={result.reconciled.map(m => m.system)}
          color="emerald"
        />
      )}

      {(statusFilter === 'all' || statusFilter === 'divergent') && (
        <TransactionTable
          title="Transações Divergentes"
          icon={<AlertTriangle className="w-5 h-5 text-amber-400" />}
          transactions={result.divergent.map(m => m.system)}
          matchData={result.divergent.map(m => ({ bank: m.bank, valueDifference: m.valueDifference }))}
          color="amber"
          showBankColumn
        />
      )}

      {(statusFilter === 'all' || statusFilter === 'pendingSystem') && (
        <TransactionTable
          title="Pendentes no Sistema"
          icon={<Clock className="w-5 h-5 text-blue-400" />}
          transactions={result.pendingInSystem}
          color="blue"
          subtitle="Transações no banco sem correspondência no sistema"
        />
      )}

      {(statusFilter === 'all' || statusFilter === 'pendingBank') && (
        <TransactionTable
          title="Pendentes no Banco"
          icon={<XCircle className="w-5 h-5 text-red-400" />}
          transactions={result.pendingInBank}
          color="red"
          subtitle="Transações no sistema sem correspondência no banco"
        />
      )}
    </div>
  );
}
