import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Copy, Check } from 'lucide-react';

interface ResultDisplayProps {
  title: string;
  content: string;
  icon: React.ReactNode;
  className?: string;
  maxHeight?: string;
}

export const ResultDisplay: React.FC<ResultDisplayProps> = ({ 
  title, 
  content, 
  icon, 
  className = "",
  maxHeight = "max-h-[500px]"
}) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!content) return null;

  return (
    <div className={`w-full bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden flex flex-col ${className}`}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-700 bg-zinc-800/50 shrink-0">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="font-medium text-zinc-200">{title}</h3>
        </div>
        <button
          onClick={handleCopy}
          className="text-zinc-400 hover:text-zinc-100 transition-colors flex items-center gap-1.5 text-sm"
        >
          {copied ? (
            <>
              <Check size={14} /> Copied
            </>
          ) : (
            <>
              <Copy size={14} /> Copy
            </>
          )}
        </button>
      </div>
      <div className={`p-6 prose prose-invert prose-indigo max-w-none overflow-y-auto custom-scrollbar ${maxHeight}`}>
        <ReactMarkdown
          components={{
            h1: ({node, ...props}) => <h1 className="text-xl font-bold text-white mb-3" {...props} />,
            h2: ({node, ...props}) => <h2 className="text-lg font-bold text-white mt-4 mb-2" {...props} />,
            h3: ({node, ...props}) => <h3 className="text-base font-semibold text-white mt-3 mb-1" {...props} />,
            p: ({node, ...props}) => <p className="text-zinc-300 leading-relaxed mb-3 text-sm sm:text-base" {...props} />,
            ul: ({node, ...props}) => <ul className="list-disc list-inside space-y-1 mb-3 text-zinc-300 text-sm sm:text-base" {...props} />,
            ol: ({node, ...props}) => <ol className="list-decimal list-inside space-y-1 mb-3 text-zinc-300 text-sm sm:text-base" {...props} />,
            blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-indigo-500 pl-4 italic text-zinc-400 my-3" {...props} />,
            code: ({node, ...props}) => <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-indigo-300 text-xs font-mono" {...props} />,
            pre: ({node, ...props}) => <pre className="bg-zinc-950 p-3 rounded-lg overflow-x-auto my-3 border border-zinc-800" {...props} />,
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
};
