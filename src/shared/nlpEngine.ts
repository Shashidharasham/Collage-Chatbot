import { COLLEGE_KNOWLEDGE_BASE } from './knowledgeBaseData';
import type { KnowledgeIntent, NlpIntentScore, NlpTrace } from './types';

export { COLLEGE_KNOWLEDGE_BASE };

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'am', 'i', 'me', 'my', 'we', 'our', 'you', 'your', 'they', 'their',
  'it', 'its', 'this', 'that', 'these', 'those', 'do', 'does', 'did',
  'have', 'has', 'had', 'can', 'could', 'will', 'would', 'shall', 'should',
  'may', 'might', 'must', 'of', 'in', 'on', 'at', 'to', 'for', 'from',
  'by', 'with', 'about', 'as', 'into', 'like', 'through', 'after', 'over',
  'between', 'out', 'against', 'during', 'without', 'before', 'under',
  'around', 'among', 'and', 'or', 'but', 'if', 'while', 'so', 'than',
  'too', 'very', 'just', 'what', 'which', 'who', 'whom', 'when', 'where',
  'why', 'how', 'please', 'tell', 'give', 'know', 'want', 'need', 'get',
  'there', 'here', 'any', 'some', 'all', 'more', 'much', 'many'
]);

const STEM_EXCEPTIONS: Record<string, string> = {
  admissions: 'admiss',
  admission: 'admiss',
  courses: 'cours',
  course: 'cours',
  fees: 'fee',
  fee: 'fee',
  schedules: 'schedul',
  schedule: 'schedul',
  semesters: 'semest',
  semester: 'semest',
  exams: 'exam',
  exam: 'exam',
  examinations: 'exam',
  examination: 'exam',
  hostels: 'hostel',
  hostel: 'hostel',
  scholarships: 'scholarship',
  scholarship: 'scholarship',
  placements: 'placement',
  placement: 'placement',
  facilities: 'facilit',
  facility: 'facilit',
  libraries: 'librar',
  library: 'librar',
  labs: 'lab',
  laboratory: 'lab',
  laboratories: 'lab',
  timings: 'time',
  timing: 'time',
  timetables: 'timetabl',
  timetable: 'timetabl',
  colleges: 'colleg',
  college: 'colleg',
  undergraduate: 'ug',
  postgraduate: 'pg',
  eligibility: 'eligib',
  eligible: 'eligib',
  applications: 'appli',
  application: 'appli',
  apply: 'appli',
  applying: 'appli',
  accredited: 'accredit',
  accreditation: 'accredit',
  degrees: 'degre',
  degree: 'degre',
  programs: 'program',
  program: 'program',
  programmes: 'program',
  programme: 'program',
  departments: 'depart',
  department: 'depart',
  tuition: 'tuition',
  contact: 'contact',
  contacts: 'contact',
  numbers: 'number',
  number: 'number',
  phones: 'phone',
  phone: 'phone',
  emails: 'email',
  email: 'email',
  addresses: 'address',
  address: 'address',
  location: 'locat',
  located: 'locat',
  bcom: 'bcom',
  bsc: 'bsc',
  bca: 'bca',
  bba: 'bba',
  bbm: 'bba',
  bsw: 'bsw',
  ba: 'ba',
  msc: 'msc',
  mcom: 'mcom',
  msw: 'msw',
  mca: 'mca',
  ma: 'ma',
  naac: 'naac',
  puc: 'puc',
  pgcet: 'pgcet',
  ssp: 'ssp',
  nsp: 'nsp'
};

export function stemToken(token: string): string {
  if (STEM_EXCEPTIONS[token]) {
    return STEM_EXCEPTIONS[token];
  }
  if (token.length <= 3) {
    return token;
  }

  let word = token;
  if (word.endsWith('ies') && word.length > 4) {
    word = `${word.slice(0, -3)}y`;
  } else if (word.endsWith('ation') && word.length > 6) {
    word = word.slice(0, -5);
  } else if (word.endsWith('tion') && word.length > 5) {
    word = word.slice(0, -4);
  } else if (word.endsWith('ment') && word.length > 5) {
    word = word.slice(0, -4);
  } else if (word.endsWith('ing') && word.length > 5) {
    word = word.slice(0, -3);
  } else if (word.endsWith('ed') && word.length > 4) {
    word = word.slice(0, -2);
  } else if (word.endsWith('es') && word.length > 4) {
    word = word.slice(0, -2);
  } else if (word.endsWith('s') && !word.endsWith('ss') && word.length > 3) {
    word = word.slice(0, -1);
  }
  return word;
}

function tokenizeNormalized(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/b\.?com\.?/g, 'bcom')
    .replace(/b\.?sc\.?/g, 'bsc')
    .replace(/b\.?c\.?a\.?/g, 'bca')
    .replace(/b\.?b\.?a\.?/g, 'bba')
    .replace(/b\.?s\.?w\.?/g, 'bsw')
    .replace(/b\.?a\.?(?=\s|$)/g, 'ba')
    .replace(/m\.?sc\.?/g, 'msc')
    .replace(/m\.?com\.?/g, 'mcom')
    .replace(/m\.?s\.?w\.?/g, 'msw')
    .replace(/m\.?c\.?a\.?/g, 'mca')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return normalized ? normalized.split(' ') : [];
}

interface IndexedIntent {
  intent: KnowledgeIntent;
  stemWeights: Map<string, number>;
  keywordStems: Set<string>;
}

function buildIntentIndex(intents: KnowledgeIntent[]): {
  indexed: IndexedIntent[];
  idf: Map<string, number>;
} {
  const docFreq = new Map<string, number>();
  const rawDocs: Array<{ intent: KnowledgeIntent; tf: Map<string, number>; keywordStems: Set<string> }> = [];

  for (const intent of intents) {
    const tf = new Map<string, number>();
    const keywordStems = new Set<string>();

    // Weight explicit keywords higher than general pattern words
    for (const kw of intent.keywords) {
      const tokens = tokenizeNormalized(kw);
      for (const tok of tokens) {
        if (!STOPWORDS.has(tok)) {
          const stem = stemToken(tok);
          keywordStems.add(stem);
          tf.set(stem, (tf.get(stem) ?? 0) + 2.4);
        }
      }
    }

    const combinedText = `${intent.title} ${intent.patterns.join(' ')}`;
    for (const tok of tokenizeNormalized(combinedText)) {
      if (!STOPWORDS.has(tok)) {
        const stem = stemToken(tok);
        tf.set(stem, (tf.get(stem) ?? 0) + 1.0);
      }
    }

    for (const stem of tf.keys()) {
      docFreq.set(stem, (docFreq.get(stem) ?? 0) + 1);
    }

    rawDocs.push({ intent, tf, keywordStems });
  }

  const totalDocs = intents.length;
  const idf = new Map<string, number>();
  for (const [stem, df] of docFreq.entries()) {
    idf.set(stem, Math.log((totalDocs + 1) / (df + 1)) + 1);
  }

  const indexed: IndexedIntent[] = rawDocs.map(({ intent, tf, keywordStems }) => {
    const stemWeights = new Map<string, number>();
    for (const [stem, freq] of tf.entries()) {
      stemWeights.set(stem, freq * (idf.get(stem) ?? 1));
    }
    return { intent, stemWeights, keywordStems };
  });

  return { indexed, idf };
}

const INDEX_CACHE = buildIntentIndex(COLLEGE_KNOWLEDGE_BASE.intents);

export function analyzeQueryWithNlp(rawQuery: string): NlpTrace {
  const trimmed = rawQuery.trim();
  const tokens = tokenizeNormalized(trimmed);
  const normalizedText = tokens.join(' ');

  const removedStopwords: string[] = [];
  const filteredTokens: string[] = [];

  for (const tok of tokens) {
    if (STOPWORDS.has(tok)) {
      removedStopwords.push(tok);
    } else {
      filteredTokens.push(tok);
    }
  }

  const stems = filteredTokens.map(stemToken);
  const queryVec = new Map<string, number>();
  for (const stem of stems) {
    const idfWeight = INDEX_CACHE.idf.get(stem) ?? 1.2;
    queryVec.set(stem, (queryVec.get(stem) ?? 0) + idfWeight);
  }

  let queryNormSq = 0;
  for (const val of queryVec.values()) {
    queryNormSq += val * val;
  }
  const queryNorm = Math.sqrt(queryNormSq);

  const rankedScores: NlpIntentScore[] = INDEX_CACHE.indexed.map(({ intent, stemWeights, keywordStems }) => {
    if (queryNorm === 0) {
      return {
        intentId: intent.id,
        tag: intent.tag,
        title: intent.title,
        category: intent.category,
        score: 0,
        confidencePercent: 0,
        matchedTerms: [],
      };
    }

    let dot = 0;
    let docNormSq = 0;
    for (const w of stemWeights.values()) {
      docNormSq += w * w;
    }

    const matchedTerms: string[] = [];
    let keywordHits = 0;

    for (const [qStem, qWeight] of queryVec.entries()) {
      const dWeight = stemWeights.get(qStem);
      if (dWeight !== undefined) {
        dot += qWeight * dWeight;
        matchedTerms.push(qStem);
        if (keywordStems.has(qStem)) {
          keywordHits += 1;
        }
      }
    }

    const cosine = docNormSq > 0 ? dot / (queryNorm * Math.sqrt(docNormSq)) : 0;
    const coverageBoost = stems.length > 0 ? (keywordHits / Math.min(stems.length, 4)) * 0.35 : 0;
    const combinedScore = Math.min(0.99, cosine * 1.45 + coverageBoost);

    return {
      intentId: intent.id,
      tag: intent.tag,
      title: intent.title,
      category: intent.category,
      score: Number(combinedScore.toFixed(4)),
      confidencePercent: Math.round(combinedScore * 100),
      matchedTerms,
    };
  });

  rankedScores.sort((a, b) => b.score - a.score);

  const top = rankedScores[0];
  const hasMatch = top && top.confidencePercent >= 18;
  const matchedIntent = hasMatch
    ? COLLEGE_KNOWLEDGE_BASE.intents.find((i) => i.id === top.intentId) ?? null
    : null;

  return {
    rawQuery: trimmed,
    normalizedText,
    tokens,
    removedStopwords,
    filteredTokens,
    stems,
    matchedIntentId: matchedIntent ? matchedIntent.id : null,
    matchedIntentTitle: matchedIntent ? matchedIntent.title : 'General Institutional Enquiry',
    matchedCategory: matchedIntent ? matchedIntent.category : 'General',
    confidencePercent: hasMatch ? top.confidencePercent : 0,
    rankedScores: rankedScores.slice(0, 5),
    matchedIntent,
  };
}
