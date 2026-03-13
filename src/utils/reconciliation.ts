import { Transaction, ReconciliationResult, ReconciliationMatch, ReconciliationSummary } from '../types';

interface ReconciliationOptions {
  dateTolerance?: number;
  valueTolerance?: number;
}

const STOP_WORDS = new Set([
  'PIX', 'BOLETO', 'TED', 'PAGAMENTO', 'TRANSFERENCIA', 'RECEBIMENTO',
  'DEPOSITO', 'DOC', 'TRANSF', 'PGTO', 'PAG', 'REC', 'DEP', 'ENVIO',
  'ENVIADO', 'RECEBIDO', 'PAGO', 'DE', 'PARA', 'EM', 'DO', 'DA', 'DOS', 'DAS'
]);

function normalizeString(str: string): string {
  if (!str) return '';

  const normalized = str
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return normalized
    .split(' ')
    .filter(word => !STOP_WORDS.has(word))
    .join(' ');
}

function stringSimilarity(str1: string, str2: string): number {
  const normalized1 = normalizeString(str1);
  const normalized2 = normalizeString(str2);

  if (!normalized1 || !normalized2) return 0;
  if (normalized1 === normalized2) return 1;
  if (normalized1.includes(normalized2) || normalized2.includes(normalized1)) return 0.8;

  const words1 = normalized1.split(' ').filter(w => w.length > 2);
  const words2 = new Set(normalized2.split(' ').filter(w => w.length > 2));

  if (words1.length === 0 || words2.size === 0) return 0;

  let matchCount = 0;
  for (const word1 of words1) {
    for (const word2 of words2) {
      if (word1 === word2 || word1.includes(word2) || word2.includes(word1)) {
        matchCount++;
        break;
      }
    }
  }

  return matchCount / Math.max(words1.length, words2.size);
}

function normalizeDate(dateStr: string): Date {
  const date = new Date(dateStr + 'T00:00:00');
  date.setHours(0, 0, 0, 0);
  return date;
}

function getDateDifferenceInDays(date1: Date, date2: Date): number {
  return Math.abs(date1.getTime() - date2.getTime()) / (1000 * 60 * 60 * 24);
}

function normalizeValue(value: number): number {
  return Math.round(value * 100) / 100;
}

function computeSummary(
  systemTransactions: Transaction[],
  bankTransactions: Transaction[],
  reconciled: ReconciliationMatch[],
  divergent: ReconciliationMatch[],
  pendingInSystem: Transaction[],
  pendingInBank: Transaction[]
): ReconciliationSummary {
  const totalTransactions = systemTransactions.length + bankTransactions.length;

  const reconciledValue = reconciled.reduce((sum, m) => sum + Math.abs(m.system.value), 0);
  const divergentValue = divergent.reduce((sum, m) => sum + Math.abs(m.system.value), 0);
  const pendingSystemValue = pendingInSystem.reduce((sum, tx) => sum + Math.abs(tx.value), 0);
  const pendingBankValue = pendingInBank.reduce((sum, tx) => sum + Math.abs(tx.value), 0);

  const matchedCount = (reconciled.length + divergent.length) * 2;

  return {
    totalSystem: systemTransactions.length,
    totalBank: bankTransactions.length,
    totalReconciled: reconciled.length,
    totalDivergent: divergent.length,
    totalPendingSystem: pendingInSystem.length,
    totalPendingBank: pendingInBank.length,
    reconciledValue,
    divergentValue,
    pendingSystemValue,
    pendingBankValue,
    reconciledPercentage: totalTransactions > 0 ? (matchedCount / totalTransactions) * 100 : 0,
    divergentPercentage: totalTransactions > 0 ? ((divergent.length * 2) / totalTransactions) * 100 : 0,
  };
}

export function reconcileTransactions(
  systemTransactions: Transaction[],
  bankTransactions: Transaction[],
  options: ReconciliationOptions = {}
): ReconciliationResult {
  const { dateTolerance = 1, valueTolerance = 0.01 } = options;

  const reconciled: ReconciliationMatch[] = [];
  const divergent: ReconciliationMatch[] = [];
  const usedBankIndices = new Set<number>();
  const usedSystemIndices = new Set<number>();

  // Pre-compute normalized values and dates for bank transactions
  const bankData = bankTransactions.map(tx => ({
    value: normalizeValue(tx.value),
    date: normalizeDate(tx.date),
  }));

  for (let i = 0; i < systemTransactions.length; i++) {
    const systemTx = systemTransactions[i];
    let bestMatch: {
      index: number;
      score: number;
      nameSimilarity: number;
    } | null = null;

    const systemValue = normalizeValue(systemTx.value);
    const systemDate = normalizeDate(systemTx.date);

    for (let j = 0; j < bankTransactions.length; j++) {
      if (usedBankIndices.has(j)) continue;

      const { value: bankValue, date: bankDate } = bankData[j];
      const dateDiff = getDateDifferenceInDays(systemDate, bankDate);

      if (dateDiff > dateTolerance) continue;

      const valueDiff = Math.abs(systemValue - bankValue);
      const absoluteValueDiff = Math.abs(Math.abs(systemValue) - Math.abs(bankValue));

      if (valueDiff > valueTolerance && absoluteValueDiff > valueTolerance) continue;

      const nameSimilarity = stringSimilarity(systemTx.description, bankTransactions[j].description);
      const effectiveValueDiff = Math.min(valueDiff, absoluteValueDiff);
      const score = (dateDiff * 10) + (effectiveValueDiff * 1000) - (nameSimilarity * 100);

      if (!bestMatch || score < bestMatch.score) {
        bestMatch = { index: j, score, nameSimilarity };
      }
    }

    if (bestMatch !== null) {
      const bankTx = bankTransactions[bestMatch.index];
      const valueDiff = Math.abs(systemTx.value - bankTx.value);
      const absoluteValueDiff = Math.abs(Math.abs(systemTx.value) - Math.abs(bankTx.value));

      if (valueDiff <= valueTolerance || absoluteValueDiff <= valueTolerance) {
        reconciled.push({
          system: systemTx,
          bank: bankTx,
          confidence: Math.min(1, bestMatch.nameSimilarity + 0.5),
        });
      } else {
        divergent.push({
          system: systemTx,
          bank: bankTx,
          valueDifference: systemTx.value - bankTx.value,
          confidence: Math.min(1, bestMatch.nameSimilarity + 0.3),
        });
      }

      usedBankIndices.add(bestMatch.index);
      usedSystemIndices.add(i);
    }
  }

  const pendingInSystem = bankTransactions
    .filter((_, index) => !usedBankIndices.has(index));

  const pendingInBank = systemTransactions
    .filter((_, index) => !usedSystemIndices.has(index));

  const summary = computeSummary(
    systemTransactions, bankTransactions,
    reconciled, divergent, pendingInSystem, pendingInBank
  );

  return { reconciled, divergent, pendingInSystem, pendingInBank, summary };
}
