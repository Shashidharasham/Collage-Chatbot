import { COLLEGE_KNOWLEDGE_BASE } from '../shared/knowledgeBaseData';

interface FooterProps {
  onNavigate: (sectionId: string) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  const { institution } = COLLEGE_KNOWLEDGE_BASE;

  return (
    <footer className="border-t border-[#E2D9C8] bg-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <p className="font-serif text-base font-semibold text-[#6B1D2A]">
            {institution.name}
          </p>
          <p className="text-xs text-[#665B54]">
            Philonagar, Darbe, Puttur – 574202, Dakshina Kannada, Karnataka · Est.{' '}
            {institution.established}
          </p>
        </div>

        <nav aria-label="Footer links" className="flex flex-wrap items-center gap-6 text-xs text-[#524843]">
          <button
            type="button"
            onClick={() => onNavigate('enquiry-desk')}
            className="hover:text-[#6B1D2A] transition-colors cursor-pointer"
          >
            Enquiry Desk
          </button>
          <button
            type="button"
            onClick={() => onNavigate('nlp-inspector')}
            className="hover:text-[#6B1D2A] transition-colors cursor-pointer"
          >
            NLP Inspector
          </button>
          <button
            type="button"
            onClick={() => onNavigate('python-pack')}
            className="hover:text-[#6B1D2A] transition-colors cursor-pointer"
          >
            Python Pack
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admissions-form')}
            className="hover:text-[#6B1D2A] transition-colors cursor-pointer"
          >
            Admissions
          </button>
          <a
            href={institution.website}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#6B1D2A] hover:underline"
          >
            spcputtur.ac.in
          </a>
        </nav>
      </div>
    </footer>
  );
}
