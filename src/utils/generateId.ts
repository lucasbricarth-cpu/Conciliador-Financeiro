let counter = 0;

export function generateId(): string {
  counter++;
  return `tx_${Date.now()}_${counter}_${Math.random().toString(36).substring(2, 8)}`;
}
