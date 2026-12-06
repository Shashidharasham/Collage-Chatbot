import { useCallback, useState } from 'react';
import AdmissionsSection from './components/AdmissionsSection';
import ChatWorkspace from './components/ChatWorkspace';
import Footer from './components/Footer';
import HeroSection from './components/HeroSection';
import Navbar from './components/Navbar';
import NlpInspector from './components/NlpInspector';
import PythonPackSection from './components/PythonPackSection';
import { analyzeQueryWithNlp } from './shared/nlpEngine';
import type { ChatMessage, GroundingCitation, NlpTrace } from './shared/types';

const SAMPLE_INITIAL_QUERY =
  'What UG and PG courses and fee guidelines are offered at St. Philomena College, Puttur?';

const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  role: 'assistant',
  timestamp: new Date().toISOString(),
  content:
    'Welcome to the **St. Philomena College (Autonomous), Puttur** Academic Enquiry Desk.\n\nAsk any question about our undergraduate (B.A., B.Sc., B.Com., B.B.A., B.C.A., B.S.W.) and postgraduate (M.Sc. Physics, M.Sc. Mathematics, M.Com., M.S.W., M.C.A.) programs, admission eligibility, fee structure, autonomous semester schedules, hostel facilities, or scholarships.\n\nEach answer is verified using live search grounding on **spcputtur.ac.in**, while the adjacent NLP Inspector displays the live tokenization, stemming, and TF-IDF confidence scores against our structured JSON knowledge base.',
  citations: [
    {
      title: 'St. Philomena College (Autonomous), Puttur — Official Portal',
      url: 'https://spcputtur.ac.in',
      domain: 'spcputtur.ac.in',
    },
  ],
  followUps: [
    'What UG and PG courses are offered at St. Philomena College, Puttur?',
    'How do I apply for BCA or MCA admission and what is the eligibility?',
    'Tell me about hostel accommodation and office contact numbers.',
  ],
};

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_WELCOME_MESSAGE]);
  const [activeTrace, setActiveTrace] = useState<NlpTrace>(() =>
    analyzeQueryWithNlp(SAMPLE_INITIAL_QUERY)
  );
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState<string | null>(null);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isLoading) return;

      setErrorMessage(null);
      setLastQuery(text);

      // Compute deterministic NLP trace immediately so the visualizer responds with zero latency
      const localTrace = analyzeQueryWithNlp(text);
      const userMsgId = `user-${Date.now()}`;
      const userMsg: ChatMessage = {
        id: userMsgId,
        role: 'user',
        content: text,
        timestamp: new Date().toISOString(),
        nlpTrace: localTrace,
      };

      const historyPayload = messages
        .filter((m) => m.id !== 'welcome-msg' && !m.isError)
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((prev) => [...prev, userMsg]);
      setActiveTrace(localTrace);
      setSelectedTraceId(userMsgId);
      setIsLoading(true);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: historyPayload,
          }),
        });

        const data = await res.json();

        if (data?.nlpTrace) {
          setActiveTrace(data.nlpTrace as NlpTrace);
        }

        if (!res.ok) {
          setErrorMessage(
            data?.error ||
              'Unable to complete your enquiry right now. Please try again shortly.'
          );
          return;
        }

        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: String(data.reply ?? ''),
          timestamp: data.timestamp || new Date().toISOString(),
          citations: Array.isArray(data.citations)
            ? (data.citations as GroundingCitation[])
            : [],
          followUps: Array.isArray(data.followUps) ? (data.followUps as string[]) : [],
          nlpTrace: (data.nlpTrace as NlpTrace) ?? localTrace,
        };

        setMessages((prev) => [...prev, assistantMsg]);
      } catch {
        setErrorMessage(
          'Could not reach the St. Philomena enquiry server. Please verify your connection and retry.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, messages]
  );

  const handleQuickPromptFromHero = useCallback(
    (prompt: string) => {
      scrollToSection('enquiry-desk');
      void handleSendMessage(prompt);
    },
    [handleSendMessage, scrollToSection]
  );

  const handleSelectTrace = useCallback((messageId: string, trace: NlpTrace) => {
    setSelectedTraceId(messageId);
    setActiveTrace(trace);
  }, []);

  const handleClearChat = useCallback(() => {
    setMessages([INITIAL_WELCOME_MESSAGE]);
    setActiveTrace(analyzeQueryWithNlp(SAMPLE_INITIAL_QUERY));
    setSelectedTraceId(null);
    setErrorMessage(null);
    setLastQuery(null);
  }, []);

  const handleRetryLast = useCallback(() => {
    if (lastQuery && !isLoading) {
      void handleSendMessage(lastQuery);
    }
  }, [handleSendMessage, isLoading, lastQuery]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1F1918]">
      <Navbar onNavigate={scrollToSection} />

      <main className="flex-1">
        <HeroSection
          onStartEnquiry={() => scrollToSection('enquiry-desk')}
          onQuickPrompt={handleQuickPromptFromHero}
        />

        {/* Core Integrated Workspace: Grounded AI Chat + Live NLP Pipeline Visualizer */}
        <section
          id="enquiry-desk"
          className="py-12 lg:py-16 border-b border-[#E2D9C8] bg-[#FAF7F2]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium tracking-wider text-[#665B54]">
                  Interactive Enquiry Workspace
                </p>
                <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1F1918]">
                  Ask the College Desk &amp; Inspect the NLP Pipeline
                </h2>
              </div>
              <p className="text-xs text-[#665B54] max-w-sm">
                Click any sent question in the thread to inspect its live tokenization, stem
                extraction, and TF-IDF intent confidence scores.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-7">
                <ChatWorkspace
                  messages={messages}
                  isLoading={isLoading}
                  errorMessage={errorMessage}
                  selectedTraceId={selectedTraceId}
                  onSendMessage={handleSendMessage}
                  onSelectTrace={handleSelectTrace}
                  onClearChat={handleClearChat}
                  onRetryLast={handleRetryLast}
                />
              </div>

              <div className="lg:col-span-5">
                <NlpInspector
                  trace={activeTrace}
                  onTestPattern={(pattern) => {
                    scrollToSection('enquiry-desk');
                    void handleSendMessage(pattern);
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        <PythonPackSection />

        <AdmissionsSection />
      </main>

      <Footer onNavigate={scrollToSection} />
    </div>
  );
}
