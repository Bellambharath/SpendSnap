import React, { useState } from 'react';
import { androidSourceFiles } from '../data/sourceFiles';
import { File, Folder, Code, Copy, Check, ChevronRight } from 'lucide-react';

export default function CodeExplorer() {
  const [selectedFile, setSelectedFile] = useState(androidSourceFiles[1]); // Default to listener
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[720px] bg-[#050505] rounded-xl overflow-hidden border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
      {/* File Tree Sidebar */}
      <div className="col-span-1 border-r border-white/10 p-4 bg-black/40 flex flex-col h-full overflow-y-auto">
        <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-4 px-2 font-mono">Project Source</h3>
        
        <div className="space-y-1">
          {/* Root directory */}
          <div className="flex items-center gap-1.5 px-2 py-1 text-xs text-white/55 font-mono">
            <Folder className="w-4 h-4 text-emerald-500 fill-emerald-500/20" />
            <span>SpendSnap</span>
          </div>

          <div className="pl-3 space-y-1 border-l border-white/5 ml-3">
            {androidSourceFiles.map((file) => {
              const isSelected = selectedFile.path === file.path;
              return (
                <button
                  key={file.path}
                  onClick={() => setSelectedFile(file)}
                  className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-mono transition-all border cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.1)]'
                      : 'text-white/40 hover:bg-white/5 hover:text-white/80 border-transparent'
                  }`}
                >
                  <File className={`w-3.5 h-3.5 ${isSelected ? 'text-emerald-400' : 'text-white/30'}`} />
                  <span className="truncate">{file.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Code Display Area */}
      <div className="col-span-3 flex flex-col h-full overflow-hidden bg-black/20">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-white/10 bg-white/5">
          <div className="flex items-center gap-2.5">
            <Code className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-mono text-white/60">{selectedFile.path}</span>
            <span className="text-[10px] uppercase font-bold tracking-wider bg-white/10 text-white/60 px-1.5 py-0.5 rounded font-mono">
              {selectedFile.language}
            </span>
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 text-xs bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-medium">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="font-medium">Copy Code</span>
              </>
            )}
          </button>
        </div>

        {/* Source Code Container */}
        <div className="flex-1 overflow-auto p-6 font-mono text-xs leading-relaxed text-white/80 bg-black">
          <pre className="whitespace-pre">
            <code>
              {selectedFile.content.split('\n').map((line, idx) => (
                <div key={idx} className="table-row">
                  <span className="table-cell text-right pr-6 select-none text-white/20 w-8 font-mono">{idx + 1}</span>
                  <span className="table-cell">{line}</span>
                </div>
              ))}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
}
