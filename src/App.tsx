import { useState, useCallback } from 'react';
import { FileUpload } from './components/FileUpload';
import { ReconciliationDashboard } from './components/ReconciliationDashboard';
import { ProcessingOverlay } from './components/ProcessingOverlay';
import { parseSystemXML, parseBankXML } from './utils/xmlParser';
import { parseExcelFile } from './utils/excelParser';
import { reconcileTransactions } from './utils/reconciliation';
import { Transaction, ReconciliationResult, AppStep, ReconciliationMode } from './types';
import { BarChart3, RefreshCw, Database, Building2, ArrowRight, AlertCircle, Shield, ArrowLeft, Landmark, FileStack } from 'lucide-react';

const MODE_CONFIG = {
  bank: {
    title: 'Conciliação Bancária',
    subtitle: 'Compare lançamentos do ERP com extratos bancários',
    fileA: { label: 'Sistema ERP', description: 'Arquivo de lançamentos do sistema', icon: 'database', color: 'blue' },
    fileB: { label: 'Extrato Bancário', description: 'Arquivo do extrato do banco', icon: 'bank', color: 'emerald' },
    buttonLabel: 'Iniciar Conciliação Bancária',
  },
  financial: {
    title: 'Conciliação Financeira',
    subtitle: 'Compare balancetes ou documentos financeiros entre fontes',
    fileA: { label: 'Documento Fonte A', description: 'Primeiro documento financeiro / balancete', icon: 'database', color: 'violet' },
    fileB: { label: 'Documento Fonte B', description: 'Segundo documento financeiro / balancete', icon: 'filestack', color: 'amber' },
    buttonLabel: 'Iniciar Conciliação Financeira',
  },
} as const;

function App() {
  const [step, setStep] = useState<AppStep>('select-mode');
  const [mode, setMode] = useState<ReconciliationMode>('bank');
  const [systemTransactions, setSystemTransactions] = useState<Transaction[]>([]);
  const [bankTransactions, setBankTransactions] = useState<Transaction[]>([]);
  const [result, setResult] = useState<ReconciliationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [systemFileLoading, setSystemFileLoading] = useState(false);
  const [bankFileLoading, setBankFileLoading] = useState(false);
  const [hasSystemFile, setHasSystemFile] = useState(false);
  const [hasBankFile, setHasBankFile] = useState(false);

  const isExcelFile = (file: File): boolean => {
    const ext = file.name.toLowerCase().split('.').pop();
    return ext === 'xlsx' || ext === 'xls';
  };

  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = () => reject(new Error('Erro ao ler o arquivo'));
      reader.readAsText(file);
    });
  };

  const handleSystemFile = useCallback(async (file: File) => {
    setError(null);
    setSystemFileLoading(true);
    setHasSystemFile(true);
    try {
      if (isExcelFile(file)) {
        const result = await parseExcelFile(file);
        setSystemTransactions(result.transactions);
      } else {
        const content = await readFileAsText(file);
        setSystemTransactions(parseSystemXML(content));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar arquivo do sistema');
      setHasSystemFile(false);
      setSystemTransactions([]);
    } finally {
      setSystemFileLoading(false);
    }
  }, []);

  const handleBankFile = useCallback(async (file: File) => {
    setError(null);
    setBankFileLoading(true);
    setHasBankFile(true);
    try {
      if (isExcelFile(file)) {
        const result = await parseExcelFile(file);
        setBankTransactions(result.transactions);
      } else {
        const content = await readFileAsText(file);
        setBankTransactions(parseBankXML(content));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar arquivo do banco');
      setHasBankFile(false);
      setBankTransactions([]);
    } finally {
      setBankFileLoading(false);
    }
  }, []);

  const handleReconcile = useCallback(() => {
    if (!systemTransactions.length || !bankTransactions.length) {
      setError('Por favor, carregue ambos os arquivos antes de continuar.');
      return;
    }

    setStep('processing');
    setError(null);

    requestAnimationFrame(() => {
      setTimeout(() => {
        try {
          const reconciliationResult = reconcileTransactions(systemTransactions, bankTransactions);
          setResult(reconciliationResult);
          setStep('results');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Erro ao realizar conciliação');
          setStep('upload');
        }
      }, 100);
    });
  }, [systemTransactions, bankTransactions]);

  const handleReset = useCallback(() => {
    setHasSystemFile(false);
    setHasBankFile(false);
    setSystemTransactions([]);
    setBankTransactions([]);
    setResult(null);
    setError(null);
    setStep('select-mode');
  }, []);

  const handleSelectMode = useCallback((selectedMode: ReconciliationMode) => {
    setMode(selectedMode);
    setStep('upload');
  }, []);

  const handleBackToSelect = useCallback(() => {
    setHasSystemFile(false);
    setHasBankFile(false);
    setSystemTransactions([]);
    setBankTransactions([]);
    setError(null);
    setStep('select-mode');
  }, []);

  const handleClearSystem = useCallback(() => {
    setHasSystemFile(false);
    setSystemTransactions([]);
  }, []);

  const handleClearBank = useCallback(() => {
    setHasBankFile(false);
    setBankTransactions([]);
  }, []);

  const config = MODE_CONFIG[mode];

  const fileAIcon = mode === 'bank'
    ? <Database className="w-8 h-8 text-blue-400" />
    : <Database className="w-8 h-8 text-violet-400" />;

  const fileBIcon = mode === 'bank'
    ? <Building2 className="w-8 h-8 text-emerald-400" />
    : <FileStack className="w-8 h-8 text-amber-400" />;

  return (
    <div className="min-h-screen bg-gray-950">
      <div className="fixed inset-0 bg-gradient-to-br from-blue-950/20 via-gray-950 to-emerald-950/10 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                {step === 'select-mode' ? 'Conciliador' : config.title}
              </h1>
              <p className="text-xs text-gray-500">
                {step === 'select-mode' ? 'Selecione o tipo de conciliação' : config.subtitle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {step === 'upload' && (
              <button
                onClick={handleBackToSelect}
                className="flex items-center gap-2 px-4 py-2 bg-gray-800/60 hover:bg-gray-700/60 border border-gray-700/50 text-gray-300 rounded-lg text-sm font-medium transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </button>
            )}
            {step === 'results' && (
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2 bg-gray-800/60 hover:bg-gray-700/60 border border-gray-700/50 text-gray-300 rounded-lg text-sm font-medium transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                Nova Conciliação
              </button>
            )}
          </div>
        </header>

        {/* Error */}
        {error && (
          <div className="mb-6 bg-red-950/40 border border-red-500/30 rounded-xl p-4 flex items-start gap-3 animate-fade-in">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-300">{error}</p>
              <button
                onClick={() => setError(null)}
                className="text-xs text-red-400/60 hover:text-red-400 mt-1 transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        )}

        {/* Mode Selection Step */}
        {step === 'select-mode' && (
          <div className="animate-fade-in max-w-3xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold text-white">Qual conciliação deseja realizar?</h2>
              <p className="text-sm text-gray-400 mt-2">Selecione o tipo para prosseguir</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Conciliação Bancária */}
              <button
                onClick={() => handleSelectMode('bank')}
                className="group bg-gray-900/40 border-2 border-gray-800/60 hover:border-blue-500/50 rounded-2xl p-8 text-left transition-all duration-300 hover:bg-blue-950/20 hover:shadow-lg hover:shadow-blue-500/5"
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-600/15 flex items-center justify-center mb-5 group-hover:bg-blue-600/25 transition-colors">
                  <Landmark className="w-7 h-7 text-blue-400" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Conciliação Bancária</h3>
                <p className="text-sm text-gray-400 leading-relaxed">
                  Compare os lançamentos do seu Sistema ERP com o extrato bancário para identificar divergências e pendências.
                </p>
                <div className="mt-5 flex items-center gap-2 text-sm text-blue-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  Selecionar
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>

              {/* Conciliação Financeira */}
              <button
                onClick={() => handleSelectMode('financial')}
                className="group bg-gray-900/40 border-2 border-gray-800/60 hover:border-violet-500/50 rounded-2xl p-8 text-left transition-all duration-300 hover:bg-violet-950/20 hover:shadow-lg hover:shadow-violet-500/5"
              >
                <div className="w-14 h-14 rounded-2xl bg-violet-600/15 flex items-center justify-center mb-5 group-hover:bg-violet-600/25 transition-colors">
                  <FileStack className="w-7 h-7 text-violet-400" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Conciliação Financeira</h3>
                <p className="text-sm text-gray-400 leading-relaxed">
                  Compare balancetes, relatórios contábeis ou documentos financeiros de fontes diferentes para conferência.
                </p>
                <div className="mt-5 flex items-center gap-2 text-sm text-violet-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  Selecionar
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Upload Step */}
        {step === 'upload' && (
          <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-900/40 border border-gray-800/60 rounded-xl p-5">
                <FileUpload
                  label={config.fileA.label}
                  description={config.fileA.description}
                  onFileSelect={handleSystemFile}
                  onClear={handleClearSystem}
                  icon={fileAIcon}
                  accentColor={config.fileA.color}
                  transactionCount={systemTransactions.length}
                  isLoading={systemFileLoading}
                />
              </div>

              <div className="bg-gray-900/40 border border-gray-800/60 rounded-xl p-5">
                <FileUpload
                  label={config.fileB.label}
                  description={config.fileB.description}
                  onFileSelect={handleBankFile}
                  onClear={handleClearBank}
                  icon={fileBIcon}
                  accentColor={config.fileB.color}
                  transactionCount={bankTransactions.length}
                  isLoading={bankFileLoading}
                />
              </div>
            </div>

            <div className="flex justify-center">
              <button
                onClick={handleReconcile}
                disabled={!hasSystemFile || !hasBankFile || systemFileLoading || bankFileLoading || systemTransactions.length === 0 || bankTransactions.length === 0}
                className="
                  group px-8 py-3.5 bg-blue-600 text-white font-semibold rounded-xl
                  hover:bg-blue-500 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed
                  transition-all duration-300 shadow-lg shadow-blue-600/20 hover:shadow-blue-500/30
                  disabled:shadow-none flex items-center gap-3 text-base
                "
              >
                <BarChart3 className="w-5 h-5" />
                {config.buttonLabel}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        )}

        {/* Processing Step */}
        {step === 'processing' && (
          <ProcessingOverlay
            systemCount={systemTransactions.length}
            bankCount={bankTransactions.length}
          />
        )}

        {/* Results Step */}
        {step === 'results' && result && (
          <ReconciliationDashboard result={result} />
        )}

        {/* Footer */}
        <footer className="mt-12 pb-6 flex items-center justify-center gap-2 text-xs text-gray-600">
          <Shield className="w-3 h-3" />
          <span>Processamento 100% local - seus dados nunca saem do navegador</span>
        </footer>
      </div>
    </div>
  );
}

export default App;
