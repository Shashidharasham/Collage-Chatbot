import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  Loader2,
  RotateCcw,
  Send,
  AlertCircle,
} from 'lucide-react';
import type { ChatMessage, NlpTrace } from '../shared/types';

interface ChatWorkspaceProps {
  messages: ChatMessage[];
  isLoading: boolean;
  errorMessage: string | null;
  selectedTraceId: string | null;
  onSendMessage: (text: string) => void;
  onSelectTrace: (messageId: string, trace: NlpTrace) => void;
  onClearChat: () => void;
  onRetryLast: () => void;
}

const QUICK_TOPICS = [
  {
    label: 'UG & PG Courses',
    prompt: 'What UG and PG courses are offered at St. Philomena College, Puttur?',
  },
  {
    label: 'Admissions & Eligibility',
    prompt: 'What is the admission process and eligibility criteria for UG and PG courses?',
  },
  {
    label: 'Fee Structure',
    prompt: 'How is the fee structure organized for aided and self-financed courses?',
  },
  {
    label: 'Academic Schedule',
    prompt: 'Explain the autonomous semester schedule, internal assessments, and exam calendar.',
  },
  {
    label: 'Hostel & Residence',
    prompt: 'Tell me about hostel facilities and contact details at St. Philomena College, Puttur.',
  },
  {
    label: 'Scholarships',
    prompt: 'What government SSP, NSP, and merit scholarships are available for students?',
  },
];

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

/**
 * Safely renders assistant text into structured paragraphs and bullet lists
 * without using dangerouslySetInnerHTML.
 */
function FormattedReply({ text }: { text: string }) {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const renderInlineBold = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={idx} className="font-semibold text-[#1F1918]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-[#2C2522]">
      {blocks.map((block, bIdx) => {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        const isList = lines.length > 1 && lines.every((l) => /^[-*•]\s+/.test(l));

        if (isList) {
          return (
            <ul key={bIdx} className="space-y-1.5 pl-4 list-disc marker:text-[#A67C2E]">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInlineBold(line.replace(/^[-*•]\s+/, ''))}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={bIdx} className="whitespace-pre-line">
            {lines.map((line, lIdx) => (
              <span key={lIdx}>
                {renderInlineBold(line)}
                {lIdx < lines.length - 1 ? '\n' : ''}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export default function ChatWorkspace({
  messages,
  isLoading,
  errorMessage,
  selectedTraceId,
  onSendMessage,
  onSelectTrace,
  onClearChat,
  onRetryLast,
}: ChatWorkspaceProps) {
  const [input, setInput] = useState('');
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, isLoading]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput('');
  };

  return (
    <div className="flex flex-col bg-white border border-[#E2D9C8] rounded-lg overflow-hidden">
      {/* Desk Header */}
      <div className="px-5 py-4 border-b border-[#E2D9C8] bg-[#FAF7F2]/70 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-serif text-xl font-semibold text-[#1F1918] truncate">
            Student Enquiry Desk
          </h2>
          <p className="text-xs text-[#665B54] mt-0.5 truncate">
            Live Gemini grounding on spcputtur.ac.in · Paired with structured JSON NLP trace
          </p>
        </div>

        <button
          type="button"
          onClick={onClearChat}
          disabled={isLoading || messages.length <= 1}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#524843] hover:text-[#6B1D2A] disabled:opacity-40 disabled:cursor-not-allowed rounded-md hover:bg-[#F2ECE1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Chat</span>
        </button>
      </div>

      {/* Quick-Topic Interactive Buttons */}
      <div className="px-5 py-3 border-b border-[#E2D9C8] bg-[#FAF7F2]/40">
        <p className="text-xs font-medium text-[#665B54] mb-2">Common Student Enquiries</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_TOPICS.map((topic) => (
            <button
              key={topic.label}
              type="button"
              disabled={isLoading}
              onClick={() => onSendMessage(topic.prompt)}
              className="px-3 py-1.5 text-xs font-medium text-[#2C2522] bg-white hover:bg-[#F2ECE1] hover:text-[#6B1D2A] border border-[#DFD5C5] rounded-md transition-colors duration-150 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A67C2E]"
            >
              {topic.label}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Thread */}
      <div
        role="log"
        aria-live="polite"
        aria-label="College enquiry conversation"
        className="flex-1 overflow-y-auto px-5 py-6 space-y-6 min-h-[420px] max-h-[560px] bg-[#FAF7F2]/30"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isInspected = selectedTraceId === msg.id;

          if (isUser) {
            return (
              <div key={msg.id} className="flex flex-col items-end">
                <div className="max-w-[85%] bg-[#6B1D2A] text-white px-4 py-3 rounded-lg">
                  <p className="text-[15px] leading-relaxed">{msg.content}</p>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-[#665B54] font-mono tabular-nums">
                  <span>{formatTime(msg.timestamp)}</span>
                  {msg.nlpTrace && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => onSelectTrace(msg.id, msg.nlpTrace!)}
                        className={`font-sans text-xs underline underline-offset-2 transition-colors cursor-pointer ${
                          isInspected
                            ? 'text-[#6B1D2A] font-semibold'
                            : 'text-[#665B54] hover:text-[#6B1D2A]'
                        }`}
                      >
                        {isInspected ? 'Inspecting NLP trace' : 'Inspect NLP trace'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex flex-col items-start">
              <div className="w-full max-w-[94%] bg-white border border-[#E2D9C8] rounded-lg px-5 py-4">
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#EFE9DD] text-xs text-[#665B54]">
                  <span className="font-medium text-[#6B1D2A]">
                    St. Philomena Enquiry Assistant
                  </span>
                  <span className="font-mono tabular-nums">{formatTime(msg.timestamp)}</span>
                </div>

                <FormattedReply text={msg.content} />

                {/* Grounding Source Citations */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-[#EFE9DD]">
                    <p className="text-xs font-medium text-[#665B54] mb-2">
                      Verified Grounding Sources
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {msg.citations.map((cite, idx) => (
                        <a
                          key={`${cite.url}-${idx}`}
                          href={cite.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-[#6B1D2A] hover:underline w-fit max-w-full"
                        >
                          <ExternalLink className="w-3 h-3 text-[#A67C2E] shrink-0" />
                          <span className="truncate">{cite.title}</span>
                          <span className="text-[#7A6E66] shrink-0">({cite.domain})</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Contextual Follow-Up Questions */}
                {msg.followUps && msg.followUps.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-[#EFE9DD]">
                    <p className="text-xs font-medium text-[#665B54] mb-2">Suggested Follow-ups</p>
                    <div className="flex flex-col gap-1.5">
                      {msg.followUps.map((question) => (
                        <button
                          key={question}
                          type="button"
                          disabled={isLoading}
                          onClick={() => onSendMessage(question)}
                          className="group inline-flex items-center gap-1.5 text-left text-xs font-medium text-[#3D3530] hover:text-[#6B1D2A] transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#A67C2E] shrink-0 transition-transform group-hover:translate-x-0.5" />
                          <span>{question}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start">
            <div className="bg-white border border-[#E2D9C8] rounded-lg px-5 py-4 flex items-center gap-3 text-sm text-[#524843]">
              <Loader2 className="w-4 h-4 text-[#6B1D2A] animate-spin shrink-0" />
              <span>Searching spcputtur.ac.in and analyzing your enquiry...</span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="bg-[#FDF4F4] border border-[#E6B8BC] rounded-lg px-4 py-3.5 flex items-start justify-between gap-4 text-sm text-[#6B1D2A]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Enquiry request could not be completed</p>
                <p className="text-xs mt-0.5 text-[#7A2A37]">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetryLast}
              className="px-3 py-1.5 text-xs font-semibold text-[#6B1D2A] border border-[#6B1D2A]/30 hover:bg-[#6B1D2A] hover:text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-[#E2D9C8] bg-white flex flex-col sm:flex-row gap-3"
      >
        <label htmlFor="college-chat-input" className="sr-only">
          Ask a question about St. Philomena College, Puttur
        </label>
        <input
          id="college-chat-input"
          type="text"
          value={input}
          maxLength={600}
          disabled={isLoading}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about UG/PG courses, admission eligibility, fees, semester schedule, or hostel..."
          className="flex-1 min-h-[44px] px-4 py-2.5 text-sm text-[#1F1918] placeholder:text-[#8A7E76] bg-[#FAF7F2] border border-[#D7CBB8] rounded-md focus:outline-none focus:border-[#6B1D2A] focus:ring-2 focus:ring-[#A67C2E]/30 transition-colors"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#6B1D2A] hover:bg-[#4F131E] disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#A67C2E]"
        >
          <span>Ask Desk</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
