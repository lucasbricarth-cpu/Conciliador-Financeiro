import { Search, X, ArrowUpDown } from 'lucide-react';
import { SortField, SortOrder, StatusFilter } from '../types';

interface SearchAndFilterProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  sortBy: SortField;
  onSortByChange: (value: SortField) => void;
  sortOrder: SortOrder;
  onSortOrderChange: () => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  resultCounts: {
    all: number;
    reconciled: number;
    divergent: number;
    pendingSystem: number;
    pendingBank: number;
  };
}

const FILTER_OPTIONS: { value: StatusFilter; label: string; color: string; activeColor: string }[] = [
  { value: 'all', label: 'Todos', color: 'text-gray-400', activeColor: 'bg-gray-600 text-white' },
  { value: 'reconciled', label: 'Conciliados', color: 'text-emerald-400', activeColor: 'bg-emerald-600 text-white' },
  { value: 'divergent', label: 'Divergentes', color: 'text-amber-400', activeColor: 'bg-amber-600 text-white' },
  { value: 'pendingBank', label: 'Pend. Banco', color: 'text-red-400', activeColor: 'bg-red-600 text-white' },
  { value: 'pendingSystem', label: 'Pend. Sistema', color: 'text-blue-400', activeColor: 'bg-blue-600 text-white' },
];

export function SearchAndFilter({
  searchTerm,
  onSearchChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderChange,
  statusFilter,
  onStatusFilterChange,
  resultCounts,
}: SearchAndFilterProps) {
  return (
    <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-4 space-y-3">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
          <input
            type="text"
            placeholder="Buscar por descrição, data ou valor..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-9 py-2.5 bg-gray-900/50 border border-gray-700/50 rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as SortField)}
            className="px-3 py-2.5 bg-gray-900/50 border border-gray-700/50 rounded-lg text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent cursor-pointer"
          >
            <option value="date">Data</option>
            <option value="value">Valor</option>
            <option value="description">Descrição</option>
          </select>
          <button
            onClick={onSortOrderChange}
            className="px-3 py-2.5 bg-gray-900/50 border border-gray-700/50 rounded-lg text-gray-200 hover:bg-gray-800/80 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
            title={sortOrder === 'asc' ? 'Crescente' : 'Decrescente'}
          >
            <ArrowUpDown className={`w-4 h-4 transition-transform ${sortOrder === 'asc' ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {FILTER_OPTIONS.map(option => (
          <button
            key={option.value}
            onClick={() => onStatusFilterChange(option.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              statusFilter === option.value
                ? option.activeColor
                : 'bg-gray-800/60 text-gray-400 hover:bg-gray-700/60 hover:text-gray-300'
            }`}
          >
            {option.label}
            <span className="ml-1 opacity-70">
              ({resultCounts[option.value === 'all' ? 'all' : option.value === 'pendingSystem' ? 'pendingSystem' : option.value === 'pendingBank' ? 'pendingBank' : option.value]})
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
