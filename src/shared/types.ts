export interface KnowledgeIntent {
  id: string;
  tag: string;
  category: string;
  title: string;
  patterns: string[];
  keywords: string[];
  response: string;
  highlights: string[];
  officialUrl: string;
  officialLabel: string;
}

export interface CollegeKnowledgeBase {
  institution: {
    name: string;
    shortName: string;
    established: number;
    founder: string;
    accreditation: string;
    affiliation: string;
    isoCertification: string;
    website: string;
    address: string;
    phones: {
      ugOffice: string;
      pgOffice: string;
      principalOffice: string;
      mensHostel: string;
    };
    emails: {
      general: string;
      pg: string;
      principal: string;
    };
  };
  intents: KnowledgeIntent[];
}

export interface NlpIntentScore {
  intentId: string;
  tag: string;
  title: string;
  category: string;
  score: number;
  confidencePercent: number;
  matchedTerms: string[];
}

export interface NlpTrace {
  rawQuery: string;
  normalizedText: string;
  tokens: string[];
  removedStopwords: string[];
  filteredTokens: string[];
  stems: string[];
  matchedIntentId: string | null;
  matchedIntentTitle: string;
  matchedCategory: string;
  confidencePercent: number;
  rankedScores: NlpIntentScore[];
  matchedIntent: KnowledgeIntent | null;
}

export interface GroundingCitation {
  title: string;
  url: string;
  domain: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: GroundingCitation[];
  nlpTrace?: NlpTrace;
  followUps?: string[];
  isError?: boolean;
}

export type ProgramLevel = 'UG' | 'PG' | 'Diploma';

export interface AdmissionEnquiryInput {
  studentName: string;
  phone: string;
  email: string;
  programLevel: ProgramLevel;
  courseInterest: string;
  topic: string;
  notes: string;
}

export interface AdmissionEnquiry extends AdmissionEnquiryInput {
  referenceId: string;
  submittedAt: string;
}

export interface PythonPackFile {
  filename: string;
  language: string;
  description: string;
  content: string;
}
