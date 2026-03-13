import * as XLSX from 'xlsx';
import { ReconciliationResult } from '../types';
import { formatDate } from './formatters';

export function exportToExcel(result: ReconciliationResult, filename = 'conciliacao') {
  const wb = XLSX.utils.book_new();

  if (result.reconciled.length > 0) {
    const reconciledData = result.reconciled.map(m => ({
      'Data Sistema': formatDate(m.system.date),
      'Descrição Sistema': m.system.description,
      'Valor Sistema': m.system.value,
      'Data Banco': formatDate(m.bank.date),
      'Descrição Banco': m.bank.description,
      'Valor Banco': m.bank.value,
      'Confiança': `${(m.confidence * 100).toFixed(0)}%`,
    }));
    const ws = XLSX.utils.json_to_sheet(reconciledData);
    XLSX.utils.book_append_sheet(wb, ws, 'Conciliados');
  }

  if (result.divergent.length > 0) {
    const divergentData = result.divergent.map(m => ({
      'Data Sistema': formatDate(m.system.date),
      'Descrição Sistema': m.system.description,
      'Valor Sistema': m.system.value,
      'Data Banco': formatDate(m.bank.date),
      'Descrição Banco': m.bank.description,
      'Valor Banco': m.bank.value,
      'Diferença': m.valueDifference ?? 0,
    }));
    const ws = XLSX.utils.json_to_sheet(divergentData);
    XLSX.utils.book_append_sheet(wb, ws, 'Divergentes');
  }

  if (result.pendingInSystem.length > 0) {
    const pendingSystemData = result.pendingInSystem.map(tx => ({
      'Data': formatDate(tx.date),
      'Descrição': tx.description,
      'Valor': tx.value,
    }));
    const ws = XLSX.utils.json_to_sheet(pendingSystemData);
    XLSX.utils.book_append_sheet(wb, ws, 'Pendentes Sistema');
  }

  if (result.pendingInBank.length > 0) {
    const pendingBankData = result.pendingInBank.map(tx => ({
      'Data': formatDate(tx.date),
      'Descrição': tx.description,
      'Valor': tx.value,
    }));
    const ws = XLSX.utils.json_to_sheet(pendingBankData);
    XLSX.utils.book_append_sheet(wb, ws, 'Pendentes Banco');
  }

  const summaryData = [{
    'Métrica': 'Total Conciliados',
    'Quantidade': result.reconciled.length,
    'Valor': result.summary.reconciledValue,
  }, {
    'Métrica': 'Total Divergentes',
    'Quantidade': result.divergent.length,
    'Valor': result.summary.divergentValue,
  }, {
    'Métrica': 'Pendentes no Sistema',
    'Quantidade': result.pendingInSystem.length,
    'Valor': result.summary.pendingSystemValue,
  }, {
    'Métrica': 'Pendentes no Banco',
    'Quantidade': result.pendingInBank.length,
    'Valor': result.summary.pendingBankValue,
  }];
  const summaryWs = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Resumo');

  XLSX.writeFile(wb, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportToCSV(result: ReconciliationResult) {
  const lines: string[] = [];
  lines.push('Tipo,Data Sistema,Descrição Sistema,Valor Sistema,Data Banco,Descrição Banco,Valor Banco,Diferença');

  result.reconciled.forEach(m => {
    lines.push(`Conciliado,"${formatDate(m.system.date)}","${m.system.description}",${m.system.value},"${formatDate(m.bank.date)}","${m.bank.description}",${m.bank.value},0`);
  });

  result.divergent.forEach(m => {
    lines.push(`Divergente,"${formatDate(m.system.date)}","${m.system.description}",${m.system.value},"${formatDate(m.bank.date)}","${m.bank.description}",${m.bank.value},${m.valueDifference ?? 0}`);
  });

  result.pendingInSystem.forEach(tx => {
    lines.push(`Pendente Sistema,,,,"${formatDate(tx.date)}","${tx.description}",${tx.value},`);
  });

  result.pendingInBank.forEach(tx => {
    lines.push(`Pendente Banco,"${formatDate(tx.date)}","${tx.description}",${tx.value},,,,`);
  });

  const csv = lines.join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `conciliacao_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
