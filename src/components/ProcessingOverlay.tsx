import { BarChart3 } from 'lucide-react';

interface ProcessingOverlayProps {
  systemCount: number;
  bankCount: number;
}

export function ProcessingOverlay({ systemCount, bankCount }: ProcessingOverlayProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
      <div className="relative">
        <div className="w-20 h-20 rounded-2xl bg-blue-600/20 flex items-center justify-center">
          <BarChart3 className="w-10 h-10 text-blue-400 animate-pulse" />
        </div>
        <div className="absolute -inset-4 rounded-3xl border-2 border-blue-500/20 animate-ping" style={{ animationDuration: '2s' }} />
      </div>
      <h2 className="mt-8 text-xl font-bold text-white">Processando Conciliação</h2>
      <p className="mt-2 text-sm text-gray-400">
        Comparando {systemCount.toLocaleString('pt-BR')} transações do sistema com {bankCount.toLocaleString('pt-BR')} do banco
      </p>
      <div className="mt-6 flex items-center gap-2">
        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  );
}
