import { XMLParser } from 'fast-xml-parser';
import { Transaction } from '../types';
import { generateId } from './generateId';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  allowBooleanAttributes: true,
});

function normalizeDate(dateStr: string): string {
  const ddmmyyyy = dateStr.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;

  const iso = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return dateStr;

  const compact = dateStr.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compact) return `${compact[1]}-${compact[2]}-${compact[3]}`;

  return dateStr;
}

function normalizeValue(value: unknown): number {
  if (typeof value === 'number') return value;

  const str = String(value).trim();
  const isNegative = str.includes('-') || (str.startsWith('(') && str.endsWith(')'));
  const cleaned = str.replace(/[R$\s]/g, '').replace(/[^\d,.]/g, '').replace(',', '.');
  const num = parseFloat(cleaned);

  if (isNaN(num)) return 0;
  return isNegative ? -Math.abs(num) : Math.abs(num);
}

function findValueInObject(obj: Record<string, unknown>, possibleKeys: string[]): unknown {
  for (const key of possibleKeys) {
    if (obj[key] !== undefined) return obj[key];
    const lowerKey = Object.keys(obj).find(k => k.toLowerCase() === key.toLowerCase());
    if (lowerKey) return obj[lowerKey];
  }
  return null;
}

const POSSIBLE_ARRAY_KEYS = [
  'lancamento', 'lancamentos', 'transaction', 'transactions',
  'STMTTRN', 'movimentacao', 'movimentacoes', 'entry', 'entries',
  'item', 'items', 'registro', 'registros', 'row', 'rows',
  'record', 'records', 'linha', 'linhas'
];

function extractTransactionsFromObject(obj: unknown): Record<string, unknown>[] {
  function searchForArrays(node: unknown, depth = 0): Record<string, unknown>[] {
    if (depth > 15) return [];

    if (Array.isArray(node)) {
      if (node.length > 0 && typeof node[0] === 'object') return node;
    }

    if (typeof node === 'object' && node !== null) {
      const nodeObj = node as Record<string, unknown>;

      for (const key of POSSIBLE_ARRAY_KEYS) {
        const lowerKey = Object.keys(nodeObj).find(k => k.toLowerCase() === key.toLowerCase());
        const actualKey = lowerKey || key;

        if (nodeObj[actualKey]) {
          if (Array.isArray(nodeObj[actualKey])) return nodeObj[actualKey] as Record<string, unknown>[];
          if (typeof nodeObj[actualKey] === 'object') {
            const innerResult = searchForArrays(nodeObj[actualKey], depth + 1);
            if (innerResult.length > 0) return innerResult;
            return [nodeObj[actualKey] as Record<string, unknown>];
          }
        }
      }

      const allArrays: Record<string, unknown>[][] = [];
      for (const value of Object.values(nodeObj)) {
        const result = searchForArrays(value, depth + 1);
        if (result.length > 0) allArrays.push(result);
      }

      if (allArrays.length > 0) {
        return allArrays.reduce((a, b) => a.length > b.length ? a : b);
      }
    }

    return [];
  }

  return searchForArrays(obj);
}

const DATE_KEYS = [
  'dt_lanc', 'DTPOSTED', 'data', 'date',
  'data_lancamento', 'dt_lancamento', 'dataLancamento',
  'dt_movimentacao', 'data_movimento', 'dataMovimento',
  'dt', 'dt_movimento'
];

const VALUE_KEYS = [
  'valor_total', 'TRNAMT', 'valor', 'value',
  'vl_lancamento', 'amount', 'vlLancamento',
  'vl_movimentacao', 'vlMovimento', 'vl_total'
];

const DESC_KEYS = [
  'memo', 'MEMO', 'NAME', 'descricao', 'description',
  'historico', 'desc'
];

function parseXML(xmlContent: string, source: 'system' | 'bank'): Transaction[] {
  try {
    const parsed = parser.parse(xmlContent);
    const transactions = extractTransactionsFromObject(parsed);

    if (transactions.length === 0) {
      throw new Error('Nenhuma transação encontrada no XML. Verifique se o arquivo está no formato correto.');
    }

    const result = transactions.map((item) => {
      const date = findValueInObject(item, DATE_KEYS) || '';
      const value = findValueInObject(item, VALUE_KEYS) || 0;
      const description = findValueInObject(item, DESC_KEYS) || '';

      return {
        id: generateId(),
        date: normalizeDate(String(date)),
        value: normalizeValue(value),
        description: String(description),
        rawData: item,
      };
    });

    const filtered = result.filter((t: Transaction) => {
      if (!t.date || t.value === 0) return false;
      if (t.description.toLowerCase().includes('saldo')) return false;
      return true;
    });

    if (filtered.length === 0) {
      throw new Error('Nenhuma transação válida encontrada. Verifique se o XML contém campos de data e valor.');
    }

    return filtered;
  } catch (error) {
    if (error instanceof Error && error.message.includes('transação')) throw error;
    const sourceLabel = source === 'system' ? 'Sistema' : 'Banco';
    throw new Error(`Erro ao processar XML do ${sourceLabel}. Verifique o formato do arquivo.`);
  }
}

export function parseSystemXML(xmlContent: string): Transaction[] {
  return parseXML(xmlContent, 'system');
}

export function parseBankXML(xmlContent: string): Transaction[] {
  return parseXML(xmlContent, 'bank');
}
