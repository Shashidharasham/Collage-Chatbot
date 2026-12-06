import { useMemo, useState } from 'react';
import { ArrowRight, Code2, Cpu } from 'lucide-react';
import { COLLEGE_KNOWLEDGE_BASE } from '../shared/knowledgeBaseData';
import type { KnowledgeIntent, NlpTrace } from '../shared/types';

interface NlpInspectorProps {
  trace: NlpTrace;
  onTestPattern: (pattern: string) => void;
}

const CATEGORIES = [
  'All',
  'Academics',
  'Admissions',
  'Fees & Finance',
  'Schedules',
  'Campus Life',
  'Institution',
  'Contact',
];

export default function NlpInspector({ trace, onTestPattern }: NlpInspectorProps) {
  const [activeTab, setActiveTab] = useState<'pipeline' | 'kb'>('pipeline');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [expandedIntentId, setExpandedIntentId] = useState<string>(
    COLLEGE_KNOWLEDGE_BASE.intents[0]?.id ?? 'courses_ug'
  );

  const filteredIntents = useMemo(() => {
    if (selectedCategory === 'All') return COLLEGE_KNOWLEDGE_BASE.intents;
    return COLLEGE_KNOWLEDGE_BASE.intents.filter((i) => i.category === selectedCategory);
  }, [selectedCategory]);

  const activeJsonIntent: KnowledgeIntent | null = useMemo(() => {
    return (
      filteredIntents.find((i) => i.id === expandedIntentId) ??
      filteredIntents[0] ??
      null
    );
  }, [filteredIntents, expandedIntentId]);

  return (
    <aside
      id="nlp-inspector"
      aria-label="NLP Pipeline Visualizer and JSON Knowledge Base"
      className="flex flex-col bg-white border border-[#E2D9C8] rounded-lg overflow-hidden"
    >
      {/* Inspector Header + Segmented View Switch */}
      <div className="px-5 py-4 border-b border-[#E2D9C8] bg-[#FAF7F2]/70 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-semibold text-[#1F1918]">
            NLP &amp; JSON Inspector
          </h2>
          <span className="font-mono text-xs text-[#665B54] tabular-nums">
            {COLLEGE_KNOWLEDGE_BASE.intents.length} Intents
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Inspector mode"
          className="grid grid-cols-2 gap-1 p-1 bg-[#EFE9DD] rounded-md"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pipeline'}
            onClick={() => setActiveTab('pipeline')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'pipeline'
                ? 'bg-white text-[#6B1D2A] shadow-xs'
                : 'text-[#524843] hover:text-[#1F1918]'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Live Pipeline</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'kb'}
            onClick={() => setActiveTab('kb')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'kb'
                ? 'bg-white text-[#6B1D2A] shadow-xs'
                : 'text-[#524843] hover:text-[#1F1918]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>JSON Knowledge Base</span>
          </button>
        </div>
      </div>

      {activeTab === 'pipeline' ? (
        <div className="p-5 space-y-5 overflow-y-auto max-h-[670px]">
          {/* Stage 01: Analyzed Query */}
          <div>
            <p className="text-xs font-medium text-[#665B54]">01. Raw Query Input</p>
            <p className="mt-1.5 text-sm font-medium text-[#1F1918] bg-[#FAF7F2] border border-[#E9E1D2] rounded-md px-3.5 py-2.5 leading-snug">
              &ldquo;{trace.rawQuery}&rdquo;
            </p>
          </div>

          {/* Stage 02: Tokenization & Stopword Filtering */}
          <div className="pt-4 border-t border-[#EFE9DD]">
            <div className="flex items-center justify-between text-xs text-[#665B54]">
              <span className="font-medium">02. Tokens &amp; Stopword Filter</span>
              <span className="font-mono tabular-nums">
                {trace.filteredTokens.length} kept · {trace.removedStopwords.length} filtered
              </span>
            </div>

            <div className="mt-2 font-mono text-xs leading-relaxed text-[#1F1918] bg-[#FAF7F2] border border-[#E9E1D2] rounded-md p-3">
              {trace.tokens.length > 0 ? (
                <div className="flex flex-wrap gap-x-2 gap-y-1">
                  {trace.tokens.map((tok, i) => {
                    const isRemoved = trace.removedStopwords.includes(tok);
                    return (
                      <span
                        key={`${tok}-${i}`}
                        className={
                          isRemoved
                            ? 'text-[#9B8F87] line-through decoration-[#B8ABA2]'
                            : 'text-[#6B1D2A] font-medium'
                        }
                      >
                        {tok}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <span className="text-[#8A7E76]">No tokens extracted.</span>
              )}
            </div>
          </div>

          {/* Stage 03: Stemmed Feature Vector */}
          <div className="pt-4 border-t border-[#EFE9DD]">
            <div className="flex items-center justify-between text-xs text-[#665B54]">
              <span className="font-medium">03. Normalized Stems</span>
              <span className="font-mono tabular-nums">{trace.stems.length} terms</span>
            </div>
            <p className="mt-2 font-mono text-xs text-[#2C2522] leading-relaxed">
              {trace.stems.length > 0 ? trace.stems.join(' · ') : 'No stems generated'}
            </p>
          </div>

          {/* Stage 04: TF-IDF Intent Confidence Ranking */}
          <div className="pt-4 border-t border-[#EFE9DD]">
            <div className="flex items-center justify-between text-xs text-[#665B54] mb-3">
              <span className="font-medium">04. TF-IDF Intent Confidence</span>
              <span className="font-mono font-semibold text-[#6B1D2A] tabular-nums">
                Top: {trace.confidencePercent}%
              </span>
            </div>

            <div className="space-y-3">
              {trace.rankedScores.map((item, idx) => {
                const isTop = idx === 0 && item.confidencePercent >= 18;
                return (
                  <div key={item.intentId} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span
                        className={`truncate ${
                          isTop ? 'font-semibold text-[#1F1918]' : 'text-[#524843]'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span
                        className={`font-mono tabular-nums shrink-0 ${
                          isTop ? 'font-semibold text-[#6B1D2A]' : 'text-[#665B54]'
                        }`}
                      >
                        {item.confidencePercent}%
                      </span>
                    </div>

                    <div className="h-1.5 w-full bg-[#EFE9DD] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          isTop ? 'bg-[#6B1D2A]' : 'bg-[#C7A35B]'
                        }`}
                        style={{ width: `${Math.max(item.confidencePercent, 2)}%` }}
                      />
                    </div>

                    {item.matchedTerms.length > 0 && (
                      <p className="font-mono text-[11px] text-[#7A6E66] truncate">
                        Matched stems: {item.matchedTerms.join(', ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stage 05: Matched JSON Record */}
          <div className="pt-4 border-t border-[#EFE9DD]">
            <div className="flex items-center justify-between text-xs text-[#665B54] mb-2">
              <span className="font-medium">05. Matched JSON Knowledge Node</span>
              <span className="font-mono text-[#6B1D2A]">
                {trace.matchedIntent ? trace.matchedIntent.tag : 'fallback_web'}
              </span>
            </div>

            <pre className="font-mono text-[11px] leading-relaxed bg-[#1E1A19] text-[#F2ECE1] rounded-md p-3.5 overflow-x-auto max-h-48">
              {JSON.stringify(
                trace.matchedIntent
                  ? {
                      id: trace.matchedIntent.id,
                      category: trace.matchedIntent.category,
                      confidence: `${trace.confidencePercent}%`,
                      highlights: trace.matchedIntent.highlights,
                      officialUrl: trace.matchedIntent.officialUrl,
                    }
                  : {
                      id: 'general_web_grounding',
                      note: 'Routed to live Gemini Google Search grounding on spcputtur.ac.in',
                      officialUrl: 'https://spcputtur.ac.in',
                    },
                null,
                2
              )}
            </pre>
          </div>
        </div>
      ) : (
        <div className="p-5 space-y-4 overflow-y-auto max-h-[670px]">
          {/* Category Filter Bar */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategory === category
                    ? 'bg-[#6B1D2A] text-white'
                    : 'bg-[#FAF7F2] text-[#524843] border border-[#E2D9C8] hover:text-[#6B1D2A]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Intent Directory List */}
          <div className="divide-y divide-[#EFE9DD] border border-[#E2D9C8] rounded-md bg-[#FAF7F2]/40">
            {filteredIntents.map((intent) => {
              const isSelected = activeJsonIntent?.id === intent.id;
              return (
                <button
                  key={intent.id}
                  type="button"
                  onClick={() => setExpandedIntentId(intent.id)}
                  className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer ${
                    isSelected ? 'bg-white' : 'hover:bg-white/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold truncate ${
                        isSelected ? 'text-[#6B1D2A]' : 'text-[#1F1918]'
                      }`}
                    >
                      {intent.title}
                    </span>
                    <span className="font-mono text-[11px] text-[#7A6E66] shrink-0">
                      {intent.tag}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#665B54] mt-0.5">
                    {intent.category} · {intent.keywords.length} keywords
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active JSON Node Viewer */}
          {activeJsonIntent && (
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#1F1918]">
                  Structured JSON Entry
                </p>
                <button
                  type="button"
                  onClick={() => onTestPattern(activeJsonIntent.patterns[0])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B1D2A] hover:underline whitespace-nowrap cursor-pointer"
                >
                  <span>Test in Chat</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <pre className="font-mono text-[11px] leading-relaxed bg-[#1E1A19] text-[#F2ECE1] rounded-md p-3.5 overflow-x-auto max-h-60">
                {JSON.stringify(activeJsonIntent, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
