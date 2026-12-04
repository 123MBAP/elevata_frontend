import React from 'react';
import {
  FileText,
  FileCheck,
  FileSpreadsheet,
  FileBadge,
  Download,
  ExternalLink,
  Trash2,
  File,
  Eye,
  CheckCircle2
} from 'lucide-react';

export interface GuideDocumentData {
  name: string;
  url?: string;
  fileData?: string;
  size?: number;
  type?: string;
  uploadedAt?: string;
}

interface GuideDocumentCardProps {
  document: GuideDocumentData;
  onRemove?: () => void;
  className?: string;
  isEditable?: boolean;
}

const formatFileSize = (bytes?: number) => {
  if (!bytes || bytes <= 0) return 'Guide Document';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getFileTypeInfo = (docName: string, mimeType?: string) => {
  const lowerName = docName.toLowerCase();
  const lowerMime = (mimeType || '').toLowerCase();

  if (lowerName.endsWith('.pdf') || lowerMime.includes('pdf')) {
    return {
      badge: 'PDF',
      color: 'bg-danger-soft text-danger-ink border-danger-line',
      icon: <FileText className="w-5 h-5 text-danger" />
    };
  }
  if (lowerName.endsWith('.doc') || lowerName.endsWith('.docx') || lowerMime.includes('word') || lowerMime.includes('msword')) {
    return {
      badge: 'DOCX',
      color: 'bg-brand-soft text-brand-strong border-brand-line',
      icon: <FileCheck className="w-5 h-5 text-brand" />
    };
  }
  if (lowerName.endsWith('.xls') || lowerName.endsWith('.xlsx') || lowerName.endsWith('.csv') || lowerMime.includes('spreadsheet') || lowerMime.includes('excel')) {
    return {
      badge: 'SHEET',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
    };
  }
  if (lowerName.endsWith('.ppt') || lowerName.endsWith('.pptx') || lowerMime.includes('presentation')) {
    return {
      badge: 'SLIDES',
      color: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: <FileBadge className="w-5 h-5 text-amber-600" />
    };
  }
  return {
    badge: 'DOC',
    color: 'bg-info-soft text-info-ink border-info-line',
    icon: <File className="w-5 h-5 text-info" />
  };
};

export default function GuideDocumentCard({
  document,
  onRemove,
  className = '',
  isEditable = false
}: GuideDocumentCardProps) {
  const typeInfo = getFileTypeInfo(document.name, document.type);

  const handleDownloadOrOpen = () => {
    if (document.fileData) {
      const link = window.document.createElement('a');
      link.href = document.fileData;
      link.download = document.name;
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
    } else if (document.url) {
      window.open(document.url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className={`flex flex-col items-stretch border border-slate-400 bg-white sm:flex-row ${className}`}>
      {/* Type cell */}
      <div className={`flex shrink-0 items-center justify-center gap-2 border-b px-4 py-3 sm:w-24 sm:flex-col sm:gap-1 sm:border-b-0 sm:border-r ${typeInfo.color}`}>
        {typeInfo.icon}
        <span className="text-xs font-bold">{typeInfo.badge}</span>
      </div>

      {/* Name cell */}
      <div className="min-w-0 flex-1 px-4 py-3">
        <span className="block truncate text-sm font-semibold text-ink" title={document.name}>
          {document.name}
        </span>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-600">
          <span className="font-mono">{formatFileSize(document.size)}</span>
          <span aria-hidden="true">·</span>
          <span className="flex items-center gap-1 font-semibold text-success">
            <CheckCircle2 className="h-3 w-3" />
            Verified guide document
          </span>
        </div>
      </div>

      {/* Action cells */}
      {((document.fileData || document.url) || (isEditable && onRemove)) && (
        <div className="flex shrink-0 items-stretch border-t border-slate-300 sm:border-l sm:border-t-0">
          {(document.fileData || document.url) && (
            <button
              type="button"
              onClick={handleDownloadOrOpen}
              className="cell-btn cell-btn-primary flex-1"
              title="Download or view the guide document"
            >
              {document.fileData ? <Download /> : <ExternalLink />}
              {document.fileData ? 'Download' : 'Open'}
            </button>
          )}
          {isEditable && onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="cell-btn cell-btn-danger"
              title="Remove guide document"
              aria-label="Remove guide document"
            >
              <Trash2 />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
