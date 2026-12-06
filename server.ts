import 'dotenv/config';
import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { COLLEGE_KNOWLEDGE_BASE } from './src/shared/knowledgeBaseData';
import { analyzeQueryWithNlp } from './src/shared/nlpEngine';
import { buildPythonFlaskPack } from './src/shared/pythonPack';
import type {
  AdmissionEnquiry,
  GroundingCitation,
  ProgramLevel,
} from './src/shared/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Server-only Gemini SDK client with required User-Agent header
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Persistent local store for student admission callback requests
const DATA_DIR = path.resolve(__dirname, 'data');
const ENQUIRIES_FILE = path.resolve(DATA_DIR, 'enquiries.json');
let memoryEnquiries: AdmissionEnquiry[] = [];

function loadEnquiries(): AdmissionEnquiry[] {
  try {
    if (fs.existsSync(ENQUIRIES_FILE)) {
      const raw = fs.readFileSync(ENQUIRIES_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        memoryEnquiries = parsed as AdmissionEnquiry[];
      }
    }
  } catch {
    // Keep in-memory store if file cannot be read
  }
  return memoryEnquiries;
}

function saveEnquiries(list: AdmissionEnquiry[]): void {
  memoryEnquiries = list.slice(0, 100);
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(ENQUIRIES_FILE, JSON.stringify(memoryEnquiries, null, 2), 'utf-8');
  } catch {
    // Non-fatal in read-only runtimes; memoryEnquiries still holds session records
  }
}

loadEnquiries();

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'spcputtur.ac.in';
  }
}

function buildFollowUpSuggestions(matchedIntentId: string | null): string[] {
  switch (matchedIntentId) {
    case 'courses_ug':
      return [
        'What is the eligibility criteria for BCA and B.Sc. admissions?',
        'How are fees structured for aided vs. self-financed UG courses?',
        'What postgraduate programs are offered at the PG Centre?',
      ];
    case 'courses_pg':
      return [
        'Is Karnataka PGCET required for MCA admission?',
        'What is the PG office contact number and email?',
        'Are hostel facilities available for outstation PG students?',
      ];
    case 'admissions':
      return [
        'What documents do I need for admission verification?',
        'Tell me about the fee structure and scholarships available.',
        'When does the odd semester academic schedule begin?',
      ];
    case 'fees_structure':
      return [
        'What SSP and NSP scholarships are available at the college?',
        'How can I contact the UG or PG office for the fee brochure?',
        'Tell me about hostel facilities and mess accommodation.',
      ];
    case 'academic_schedule':
      return [
        'How does Continuous Internal Assessment (CIA) work?',
        'What UG and PG courses follow the autonomous syllabus?',
        'How can I contact the campus office in Darbe, Puttur?',
      ];
    case 'hostel_facilities':
      return [
        'What is the direct contact number for St. Philomena Men’s Hostel?',
        'Tell me about the campus library, labs, and sports facilities.',
        'How do I apply for UG or PG admissions?',
      ];
    default:
      return [
        'Which UG and PG courses are offered at St. Philomena College?',
        'How do I apply for admission and what is the eligibility?',
        'What is the autonomous semester schedule and exam pattern?',
      ];
  }
}

const SYSTEM_INSTRUCTION = `You are the official Academic Enquiry Assistant for St. Philomena College (Autonomous), Puttur, Karnataka, India (Official Website: https://spcputtur.ac.in).

Institution facts you can always rely on:
- Established: 1958 by Msgr. Antony Patrao
- Status: Autonomous College under Mangalore University, Re-accredited by NAAC with 'A' Grade, ISO 9001:2015 Certified
- Address: Philonagar, Post Box No. 203, Darbe, Puttur - 574202, Dakshina Kannada, Karnataka, India
- UG Office: 08251-230340 / +91 9901380340 | PG Office: 08251-231640 / +91 8050601640 | Principal Office: 08251-236460 / +91 9449990644 | Men's Hostel: 08251-230540
- Emails: info@spcputtur.ac.in, pg@spcputtur.ac.in, principal@spcputtur.ac.in
- Official Website: https://spcputtur.ac.in

Response guidelines:
1. Always use Google Search grounding to check the official website spcputtur.ac.in and verified institutional details for the student's question.
2. Answer clearly, warmly, and concisely (around 100–200 words) using short paragraphs or clean bullet lines.
3. Cover courses, fees, admissions, eligibility, academic schedules, hostels, scholarships, campus facilities, and office contacts accurately.
4. Never fabricate exact rupee fee tables or specific exam dates if not confirmed from spcputtur.ac.in or the provided structured JSON knowledge base—explicitly guide the student to confirm the current academic year circular on https://spcputtur.ac.in or via the UG/PG office numbers.
5. Stay strictly focused on St. Philomena College (Autonomous), Puttur (do not confuse it with St. Philomena's College, Mysuru!). If a question is unrelated to college admissions, academics, or campus life, politely steer back to St. Philomena College, Puttur enquiries.`;

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, institution: COLLEGE_KNOWLEDGE_BASE.institution.name });
  });

  app.get('/api/knowledge-base', (_req: Request, res: Response) => {
    res.json(COLLEGE_KNOWLEDGE_BASE);
  });

  app.get('/api/python-pack', (_req: Request, res: Response) => {
    res.json({ files: buildPythonFlaskPack() });
  });

  app.get('/api/enquiries', (_req: Request, res: Response) => {
    res.json({ enquiries: memoryEnquiries });
  });

  app.post('/api/enquiries', (req: Request, res: Response) => {
    const body = req.body ?? {};
    const studentName = typeof body.studentName === 'string' ? body.studentName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const programLevelRaw = typeof body.programLevel === 'string' ? body.programLevel.trim() : '';
    const courseInterest = typeof body.courseInterest === 'string' ? body.courseInterest.trim() : '';
    const topic = typeof body.topic === 'string' ? body.topic.trim() : 'General Admission Enquiry';
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 600) : '';

    if (studentName.length < 2 || studentName.length > 100) {
      res.status(400).json({ error: 'Please enter the student full name (2–100 characters).' });
      return;
    }

    const phoneDigits = phone.replace(/[^\d]/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email) || email.length > 120) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const allowedLevels: ProgramLevel[] = ['UG', 'PG', 'Diploma'];
    const programLevel: ProgramLevel = allowedLevels.includes(programLevelRaw as ProgramLevel)
      ? (programLevelRaw as ProgramLevel)
      : 'UG';

    if (!courseInterest || courseInterest.length > 120) {
      res.status(400).json({ error: 'Please select a course of interest.' });
      return;
    }

    const year = new Date().getFullYear();
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const record: AdmissionEnquiry = {
      referenceId: `SPC-${year}-${suffix}`,
      studentName,
      phone,
      email,
      programLevel,
      courseInterest,
      topic: topic.slice(0, 100),
      notes,
      submittedAt: new Date().toISOString(),
    };

    saveEnquiries([record, ...memoryEnquiries]);
    res.status(201).json({ enquiry: record });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!message) {
      res.status(400).json({ error: 'Please enter a question for the enquiry desk.' });
      return;
    }
    if (message.length > 600) {
      res.status(400).json({ error: 'Please keep your enquiry under 600 characters.' });
      return;
    }

    // 1. Run genuine deterministic NLP basics pipeline over structured JSON KB
    const nlpTrace = analyzeQueryWithNlp(message);

    // 2. Sanitize optional conversation history (last 6 turns max)
    const rawHistory = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const safeHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const item of rawHistory) {
      if (
        item &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string' &&
        item.content.trim().length > 0
      ) {
        safeHistory.push({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: item.content.trim().slice(0, 1200) }],
        });
      }
    }

    // Build grounded prompt combining user enquiry + structured JSON KB reference
    const kbContextBlock = nlpTrace.matchedIntent
      ? `Matched Institutional JSON Knowledge Base Entry (${nlpTrace.matchedIntent.tag}, confidence ${nlpTrace.confidencePercent}%):\n- Title: ${nlpTrace.matchedIntent.title}\n- Summary: ${nlpTrace.matchedIntent.response}\n- Key Points: ${nlpTrace.matchedIntent.highlights.join(' | ')}\n- Official URL: ${nlpTrace.matchedIntent.officialUrl}`
      : 'No single structured JSON intent exceeded threshold; rely on verified St. Philomena College (Autonomous), Puttur facts and live Google Search grounding on site:spcputtur.ac.in.';

    const groundedUserPrompt = `Student enquiry about St. Philomena College (Autonomous), Puttur, Karnataka (official website: https://spcputtur.ac.in):
"${message}"

Structured College JSON Knowledge Base Context:
${kbContextBlock}

Please verify and enrich the answer using Google Search grounding prioritized on spcputtur.ac.in (Puttur, Dakshina Kannada, Karnataka — NOT Mysuru).`;

    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          ...safeHistory,
          { role: 'user', parts: [{ text: groundedUserPrompt }] },
        ],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          tools: [{ googleSearch: {} }],
        },
      });

      const replyText = (response.text ?? '').trim();
      if (!replyText) {
        res.status(502).json({
          error: 'The enquiry assistant returned an empty response. Please try asking again.',
          nlpTrace,
        });
        return;
      }

      // Extract & validate Google Search grounding citations
      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seenUrls = new Set<string>();
      const citations: GroundingCitation[] = [];

      for (const chunk of rawChunks) {
        const web = chunk?.web;
        if (web?.uri && isSafeHttpUrl(web.uri) && !seenUrls.has(web.uri)) {
          seenUrls.add(web.uri);
          citations.push({
            title: (web.title || extractDomain(web.uri)).trim(),
            url: web.uri,
            domain: extractDomain(web.uri),
          });
        }
      }

      // Always ensure official college portal link is readily accessible as a verified reference
      if (!citations.some((c) => c.domain.includes('spcputtur.ac.in'))) {
        citations.unshift({
          title: 'St. Philomena College (Autonomous), Puttur — Official Website',
          url: 'https://spcputtur.ac.in',
          domain: 'spcputtur.ac.in',
        });
      }

      res.json({
        reply: replyText,
        citations: citations.slice(0, 5),
        nlpTrace,
        followUps: buildFollowUpSuggestions(nlpTrace.matchedIntentId),
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const errMessage = err instanceof Error ? err.message : String(err);

      if (errMessage === 'MISSING_API_KEY') {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Please check Settings > Secrets to enable live website-grounded replies.',
          nlpTrace,
        });
        return;
      }

      if (errMessage.includes('403') || errMessage.includes('PERMISSION_DENIED') || errMessage.includes('API_KEY_INVALID')) {
        res.status(502).json({
          error:
            'Unable to authenticate with Gemini API. Please verify your API key in Settings > Secrets.',
          nlpTrace,
        });
        return;
      }

      if (errMessage.includes('429') || errMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'The enquiry service is temporarily at rate limit. Please wait a few seconds and try again.',
          nlpTrace,
        });
        return;
      }

      console.error('Gemini grounded chat error:', errMessage);
      res.status(502).json({
        error:
          'We could not reach the live grounded enquiry service right now. Please try again in a moment.',
        nlpTrace,
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`St. Philomena College Enquiry Portal server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
