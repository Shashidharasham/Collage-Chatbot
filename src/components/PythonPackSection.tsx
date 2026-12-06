import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { BookOpen, Check, Copy, Download, FileCode2 } from 'lucide-react';
import { buildPythonFlaskPack } from '../shared/pythonPack';
import type { PythonPackFile } from '../shared/types';

const LIBRARY_IMAGE_URL = '/src/assets/images/spc_academic_library_1796569218146.jpg';

export default function PythonPackSection() {
  const [files, setFiles] = useState<PythonPackFile[]>(() => buildPythonFlaskPack());
  const [activeFilename, setActiveFilename] = useState<string>('app.py');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const [isZipping, setIsZipping] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/python-pack')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.files) && data.files.length > 0) {
          setFiles(data.files as PythonPackFile[]);
        }
      })
      .catch(() => {
        // Local synchronized pack already loaded as initial state
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeFile = files.find((f) => f.filename === activeFilename) ?? files[0];
  const codeLines = activeFile ? activeFile.content.split('\n') : [];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedFile(activeFile.filename);
      window.setTimeout(() => setCopiedFile(null), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleDownloadZip = async () => {
    if (isZipping) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder('spc-puttur-flask-chatbot');
      if (folder) {
        for (const file of files) {
          folder.file(file.filename, file.content);
        }
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'spc-puttur-flask-chatbot.zip';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <section
      id="python-pack"
      className="py-16 lg:py-20 border-b border-[#E2D9C8] bg-[#F2ECE1]/55"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Editorial Intro + Collegiate Library Visual */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium tracking-wider text-[#665B54]">
                Python · Flask · Structured JSON · NLP Basics
              </p>
              <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold text-[#1F1918] leading-tight [text-wrap:balance]">
                Exportable Python Flask &amp; JSON Starter Pack
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[#4C433E] max-w-2xl">
                Alongside the live Gemini-grounded portal, every intent in St. Philomena
                College&rsquo;s structured JSON knowledge base is packaged into a clean,
                self-contained Python and Flask project. Inspect the tokenization, stopword
                filtering, suffix stemming, and TF-IDF cosine matcher below or download the
                complete archive to run locally.
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-[#DFD5C5] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="font-mono font-semibold text-[#6B1D2A]">app.py</p>
                <p className="text-[#524843] mt-1">
                  Flask routes for chat, intents &amp; callback enquiries
                </p>
              </div>
              <div>
                <p className="font-mono font-semibold text-[#6B1D2A]">nlp_engine.py</p>
                <p className="text-[#524843] mt-1">
                  Zero-bloat NLP tokenizer, stemmer &amp; TF-IDF scorer
                </p>
              </div>
              <div>
                <p className="font-mono font-semibold text-[#6B1D2A]">knowledge_base.json</p>
                <p className="text-[#524843] mt-1">
                  Synced St. Philomena College, Puttur dataset
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col">
            <figure className="flex-1 flex flex-col">
              <div className="relative flex-1 min-h-[210px] rounded-lg overflow-hidden border border-[#E2D9C8] bg-[#EAE2D3]">
                {!imgFailed ? (
                  <img
                    src={LIBRARY_IMAGE_URL}
                    alt="Sunlit heritage collegiate reading hall with timber bookshelves and study tables"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                    <BookOpen className="w-8 h-8 text-[#6B1D2A] mb-2" />
                    <p className="font-serif text-base text-[#1F1918]">
                      Central Academic Archive
                    </p>
                  </div>
                )}
              </div>
              <figcaption className="mt-2 text-xs font-serif italic text-[#665B54]">
                Fig. 2 — Structured institutional knowledge modeled for instant query retrieval
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Code Workbench */}
        <div className="bg-white border border-[#E2D9C8] rounded-lg overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2D9C8] bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-4">
            {/* File Tabs */}
            <div role="tablist" aria-label="Python pack source files" className="flex flex-wrap gap-1.5">
              {files.map((file) => {
                const isActive = activeFile?.filename === file.filename;
                return (
                  <button
                    key={file.filename}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilename(file.filename)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#6B1D2A] text-white'
                        : 'text-[#4C433E] hover:text-[#6B1D2A] hover:bg-[#EFE9DD]'
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    <span>{file.filename}</span>
                  </button>
                );
              })}
            </div>

            {/* Copy & Download Actions */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F1918] bg-white hover:bg-[#F2ECE1] border border-[#D7CBB8] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A67C2E]"
              >
                {copiedFile === activeFile?.filename ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#6B1D2A]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#665B54]" />
                    <span>Copy File</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={isZipping}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6B1D2A] hover:bg-[#4F131E] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#A67C2E]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isZipping ? 'Packaging...' : 'Download ZIP Pack'}</span>
              </button>
            </div>
          </div>

          {activeFile && (
            <>
              <div className="px-5 py-2.5 border-b border-[#EFE9DD] bg-white flex items-center justify-between gap-4 text-xs text-[#665B54]">
                <span className="truncate">{activeFile.description}</span>
                <span className="font-mono tabular-nums shrink-0">
                  {codeLines.length} lines
                </span>
              </div>

              <div className="bg-[#1E1A19] text-[#F4EDE3] overflow-auto max-h-[440px]">
                <pre className="p-4 sm:p-5 font-mono text-xs leading-6">
                  <code>
                    {codeLines.map((line, index) => (
                      <div key={index} className="table-row">
                        <span className="table-cell pr-5 text-right select-none text-[#7E726A] tabular-nums w-10">
                          {index + 1}
                        </span>
                        <span className="table-cell whitespace-pre">{line}</span>
                      </div>
                    ))}
                  </code>
                </pre>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
