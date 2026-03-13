import { Upload, FileText, X, FileSpreadsheet, FileCode } from 'lucide-react';
import { useState, useCallback } from 'react';

interface FileUploadProps {
  label: string;
  description: string;
  onFileSelect: (file: File) => void;
  onClear: () => void;
  accept?: string;
  icon?: React.ReactNode;
  accentColor: string;
  transactionCount?: number;
  isLoading?: boolean;
}

export function FileUpload({
  label,
  description,
  onFileSelect,
  onClear,
  accept = '.xml,.xlsx,.xls,.ofx',
  icon,
  accentColor,
  transactionCount,
  isLoading = false,
}: FileUploadProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileSize, setFileSize] = useState<string>('');

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (name: string) => {
    const ext = name.toLowerCase().split('.').pop();
    if (ext === 'xlsx' || ext === 'xls') return <FileSpreadsheet className="w-8 h-8 text-emerald-400" />;
    if (ext === 'xml' || ext === 'ofx') return <FileCode className="w-8 h-8 text-blue-400" />;
    return <FileText className="w-8 h-8 text-gray-400" />;
  };

  const handleFile = useCallback((file: File) => {
    onFileSelect(file);
    setFileName(file.name);
    setFileSize(formatFileSize(file.size));
  }, [onFileSelect]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleClear = useCallback(() => {
    setFileName(null);
    setFileSize('');
    onClear();
  }, [onClear]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {icon}
        <div>
          <h3 className="text-base font-semibold text-white">{label}</h3>
          <p className="text-xs text-gray-400">{description}</p>
        </div>
      </div>

      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        className={`
          relative rounded-xl transition-all duration-300 overflow-hidden
          ${fileName
            ? `bg-${accentColor}-950/30 border-2 border-${accentColor}-500/40`
            : isDragging
              ? 'border-2 border-blue-400 bg-blue-950/30 shadow-lg shadow-blue-500/10'
              : 'border-2 border-dashed border-gray-600/60 bg-gray-900/30 hover:border-gray-500 hover:bg-gray-800/30'
          }
        `}
      >
        {isLoading && (
          <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-10">
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-blue-300">Processando arquivo...</span>
            </div>
          </div>
        )}

        {fileName ? (
          <div className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                {getFileIcon(fileName)}
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-100 truncate">{fileName}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{fileSize}</p>
                </div>
              </div>
              <button
                onClick={handleClear}
                className="p-2 hover:bg-red-900/40 rounded-lg transition-colors group flex-shrink-0"
                aria-label="Remover arquivo"
              >
                <X className="w-4 h-4 text-gray-400 group-hover:text-red-400 transition-colors" />
              </button>
            </div>

            {transactionCount !== undefined && transactionCount > 0 && (
              <div className={`mt-3 flex items-center gap-2 px-3 py-2 bg-${accentColor}-900/30 border border-${accentColor}-500/20 rounded-lg`}>
                <div className={`w-2 h-2 rounded-full bg-${accentColor}-400 animate-pulse`} />
                <span className={`text-sm font-medium text-${accentColor}-300`}>
                  {transactionCount.toLocaleString('pt-BR')} transações carregadas
                </span>
              </div>
            )}
          </div>
        ) : (
          <label className="block cursor-pointer p-8">
            <input
              type="file"
              accept={accept}
              onChange={handleFileChange}
              className="sr-only"
              aria-label={`Upload ${label}`}
            />
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-gray-800/60 flex items-center justify-center">
                <Upload className="w-6 h-6 text-gray-400" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-gray-300">
                  Clique para selecionar ou arraste o arquivo
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  XML, OFX ou Excel (.xlsx, .xls)
                </p>
              </div>
            </div>
          </label>
        )}
      </div>
    </div>
  );
}
