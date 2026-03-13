import * as XLSX from 'xlsx';
import { Transaction, ExcelParseResult } from '../types';
import { generateId } from './generateId';

export function parseExcelFile(file: File): Promise<ExcelParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) throw new Error('Erro ao ler arquivo');

        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData: Record<string, unknown>[] = XLSX.utils.sheet_to_json(worksheet);

        if (jsonData.length === 0) throw new Error('A planilha está vazia');

        const firstRow = jsonData[0];
        const headers = Object.keys(firstRow).map(h => h.toLowerCase().trim());
        const source = detectSource(headers, file.name);

        const transactions = jsonData
          .map(row => parseRow(row))
          .filter((t): t is Transaction => t !== null);

        if (transactions.length === 0) {
          const availableColumns = Object.keys(firstRow).join(', ');
          throw new Error(
            `Nenhuma transação válida encontrada. Verifique se a planilha possui as colunas necessárias (Data, Descrição/Lançamento e Valor). Colunas encontradas: ${availableColumns}`
          );
        }

        resolve({ transactions, source });
      } catch (error) {
        reject(error instanceof Error ? error : new Error('Erro ao processar planilha'));
      }
    };

    reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
    reader.readAsBinaryString(file);
  });
}

function detectSource(headers: string[], filename: string): 'system' | 'bank' {
  const filenameLower = filename.toLowerCase();
  if (filenameLower.includes('banco') || filenameLower.includes('bank')) return 'bank';
  if (filenameLower.includes('sistema') || filenameLower.includes('system')) return 'system';

  const bankKeywords = ['lançamento', 'lancamento', 'cpf/cnpj', 'cpf', 'cnpj', 'conta', 'agencia', 'extrato', 'saldo'];
  const systemKeywords = ['situação', 'situacao', 'conta corrente', 'categoria', 'pedido', 'vendedor', 'projeto', 'nota fiscal', 'tipo de documento', 'documento', 'parcela', 'nosso número', 'nosso numero', 'ordem', 'nf'];

  const hasSystemKeywords = headers.some(h => systemKeywords.some(kw => h.includes(kw)));
  if (hasSystemKeywords) return 'system';

  const hasBankKeywords = headers.some(h => bankKeywords.some(kw => h.includes(kw)));
  if (hasBankKeywords) return 'bank';

  return 'system';
}

function parseRow(row: Record<string, unknown>): Transaction | null {
  try {
    const date = extractDate(row);
    const description = extractDescription(row) || '';
    const value = extractValue(row);

    if (!date || value === null || value === 0) return null;
    if (description.toLowerCase().includes('saldo')) return null;

    return { id: generateId(), date, description, value };
  } catch {
    return null;
  }
}

function extractDate(row: Record<string, unknown>): string | null {
  const dateFields = ['data', 'date', 'dt', 'data_transacao', 'data_lancamento', 'data do lançamento', 'data do lancamento'];

  for (const field of dateFields) {
    const key = Object.keys(row).find(k => k.toLowerCase().trim() === field);
    if (key && row[key]) {
      const normalized = normalizeDate(row[key]);
      if (normalized) return normalized;
    }
  }

  for (const key in row) {
    const normalizedKey = key.toLowerCase().trim();
    if (normalizedKey.includes('data') || normalizedKey.includes('date')) {
      if (row[key]) {
        const normalized = normalizeDate(row[key]);
        if (normalized) return normalized;
      }
    }
  }

  return null;
}

function extractDescription(row: Record<string, unknown>): string | null {
  const descFields = [
    'descricao', 'descrição', 'description', 'desc', 'historico',
    'histórico', 'observacao', 'observação', 'obs', 'memo', 'texto',
    'lançamento', 'lancamento', 'razão social', 'razao social',
    'cliente ou fornecedor', 'cliente ou fornecedor (razão social)',
    'cliente ou fornecedor (razao social)'
  ];

  for (const field of descFields) {
    const key = Object.keys(row).find(k => k.toLowerCase().trim() === field);
    if (key && row[key]) return String(row[key]).trim();
  }

  for (const key in row) {
    const k = key.toLowerCase().trim();
    if (k.includes('descri') || k.includes('histor') || k.includes('lançamento') || k.includes('lancamento') || k.includes('razão social') || k.includes('razao social') || k.includes('cliente') || k.includes('fornecedor')) {
      if (row[key] && String(row[key]).trim()) return String(row[key]).trim();
    }
  }

  return null;
}

function extractValue(row: Record<string, unknown>): number | null {
  const valueFields = ['valor', 'value', 'amount', 'total', 'montante', 'vlr', 'valor (r$)', 'valor(r$)', 'valor r$'];

  for (const field of valueFields) {
    const key = Object.keys(row).find(k => k.toLowerCase().trim() === field);
    if (key && row[key] !== undefined && row[key] !== null) return normalizeValue(row[key]);
  }

  for (const key in row) {
    const k = key.toLowerCase().trim();
    if ((k.includes('valor') && !k.includes('saldo')) || k === 'vl') {
      if (row[key] !== undefined && row[key] !== null) return normalizeValue(row[key]);
    }
  }

  return null;
}

function normalizeDate(value: unknown): string {
  if (typeof value === 'number') {
    const excelEpoch = new Date(1899, 11, 30);
    const date = new Date(excelEpoch.getTime() + value * 24 * 60 * 60 * 1000);
    return date.toISOString().split('T')[0];
  }

  if (value instanceof Date) return value.toISOString().split('T')[0];

  const str = String(value).trim();

  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  const brMatch = str.match(/^(\d{2})[/\-](\d{2})[/\-](\d{4})/);
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;

  try {
    const date = new Date(str);
    if (!isNaN(date.getTime())) return date.toISOString().split('T')[0];
  } catch { /* ignore */ }

  return str;
}

function normalizeValue(value: unknown): number {
  if (typeof value === 'number') return value;

  const str = String(value).trim();
  const isNegative = str.includes('-') || (str.startsWith('(') && str.endsWith(')'));
  let cleaned = str.replace(/[^\d,.]/g, '');

  const commaCount = (cleaned.match(/,/g) || []).length;
  const dotCount = (cleaned.match(/\./g) || []).length;

  if (commaCount === 1 && dotCount === 0) {
    cleaned = cleaned.replace(',', '.');
  } else if (commaCount > 1 || dotCount > 1) {
    cleaned = cleaned.replace(/\./g, '').replace(/,/g, '').replace(/(\d)(\d{2})$/, '$1.$2');
  } else if (commaCount === 1 && dotCount === 1) {
    if (cleaned.indexOf('.') < cleaned.indexOf(',')) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  }

  const num = parseFloat(cleaned);
  if (isNaN(num)) return 0;
  return isNegative ? -Math.abs(num) : Math.abs(num);
}
