import { useState } from 'react';
import { ArrowDownRight, ExternalLink, Landmark } from 'lucide-react';
import { COLLEGE_KNOWLEDGE_BASE } from '../shared/knowledgeBaseData';

interface HeroSectionProps {
  onStartEnquiry: () => void;
  onQuickPrompt: (prompt: string) => void;
}

const HERO_IMAGE_URL = '/src/assets/images/spc_heritage_campus_1796569218428.jpg';

export default function HeroSection({ onStartEnquiry, onQuickPrompt }: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const { institution } = COLLEGE_KNOWLEDGE_BASE;

  return (
    <section id="top" className="border-b border-[#E2D9C8] bg-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Editorial Institutional Introduction */}
          <div className="lg:col-span-6 flex flex-col justify-between py-1">
            <div>
              <p className="text-xs font-medium tracking-wider text-[#665B54] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Est. {institution.established}</span>
                <span aria-hidden="true">·</span>
                <span>NAAC &lsquo;A&rsquo; Grade</span>
                <span aria-hidden="true">·</span>
                <span>Autonomous</span>
                <span aria-hidden="true">·</span>
                <span>Darbe, Puttur, Karnataka</span>
              </p>

              <h1 className="mt-4 font-serif text-4xl sm:text-5xl font-semibold leading-[1.12] tracking-tight text-[#1F1918] [text-wrap:balance]">
                Academic Enquiry Desk for St. Philomena College
              </h1>

              <p className="mt-5 text-base leading-relaxed text-[#4C433E] max-w-xl">
                Get immediate, verified guidance on undergraduate and postgraduate degrees,
                admission eligibility, fee guidelines, autonomous semester schedules, and campus
                residences—grounded directly on{' '}
                <a
                  href={institution.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#6B1D2A] underline decoration-[#A67C2E]/60 underline-offset-4 hover:decoration-[#6B1D2A] transition-colors"
                >
                  spcputtur.ac.in
                </a>{' '}
                and paired with a transparent NLP pipeline over our structured JSON knowledge base.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E2D9C8] flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartEnquiry}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#6B1D2A] hover:bg-[#4F131E] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#A67C2E]"
              >
                <span>Open Enquiry Desk</span>
                <ArrowDownRight className="w-4 h-4" />
              </button>

              <a
                href={institution.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#1F1918] hover:text-[#6B1D2A] border border-[#D7CBB8] hover:border-[#6B1D2A]/40 bg-white rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A67C2E]"
              >
                <span>Official Website</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#A67C2E]" />
              </a>

              <button
                type="button"
                onClick={() =>
                  onQuickPrompt(
                    'What UG and PG courses are offered at St. Philomena College, Puttur?'
                  )
                }
                className="text-sm font-medium text-[#6B1D2A] hover:text-[#4F131E] underline decoration-[#A67C2E]/50 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ask about courses
              </button>
            </div>
          </div>

          {/* Framed Campus Architecture Visual */}
          <div className="lg:col-span-6 flex flex-col">
            <figure className="flex-1 flex flex-col">
              <div className="relative flex-1 min-h-[260px] lg:min-h-[340px] rounded-lg overflow-hidden border border-[#E2D9C8] bg-[#F2ECE1]">
                {!imgFailed ? (
                  <img
                    src={HERO_IMAGE_URL}
                    alt="Heritage architecture and landscaped courtyard of St. Philomena College campus in coastal Karnataka at golden hour"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F2ECE1] to-[#E6DAC7]">
                    <Landmark className="w-10 h-10 text-[#6B1D2A] mb-3" />
                    <p className="font-serif text-lg font-medium text-[#1F1918]">
                      St. Philomena College (Autonomous), Puttur
                    </p>
                    <p className="text-xs text-[#665B54] mt-1">Philonagar, Darbe · Dakshina Kannada</p>
                  </div>
                )}
              </div>
              <figcaption className="mt-2.5 text-xs font-serif italic text-[#665B54] flex items-center justify-between gap-4">
                <span>Fig. 1 — Philonagar Campus Tradition, Darbe, Puttur</span>
                <span className="font-sans not-italic text-[#7A6E66]">Mangalore University</span>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Full-Width Operational Utility Ribbon */}
        <div className="mt-10 pt-6 border-t border-[#E2D9C8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium text-[#665B54]">UG Admission Office</p>
            <p className="mt-1 font-mono text-sm font-medium text-[#1F1918] tabular-nums">
              08251-230340 · +91 9901380340
            </p>
          </div>
          <div className="sm:border-l sm:border-[#E2D9C8] sm:pl-6">
            <p className="text-xs font-medium text-[#665B54]">PG Centre Office</p>
            <p className="mt-1 font-mono text-sm font-medium text-[#1F1918] tabular-nums">
              08251-231640 · +91 8050601640
            </p>
          </div>
          <div className="lg:border-l lg:border-[#E2D9C8] lg:pl-6">
            <p className="text-xs font-medium text-[#665B54]">Academic Offerings</p>
            <p className="mt-1 text-sm font-medium text-[#1F1918] tabular-nums">
              6 UG Degrees · 5 PG Programs · Diplomas
            </p>
          </div>
          <div className="sm:border-l sm:border-[#E2D9C8] sm:pl-6">
            <p className="text-xs font-medium text-[#665B54]">Accreditation &amp; Portal</p>
            <p className="mt-1 text-sm font-medium text-[#1F1918]">
              ISO 9001:2015 ·{' '}
              <a
                href={institution.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#6B1D2A] hover:underline"
              >
                spcputtur.ac.in
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
