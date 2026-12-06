import { COLLEGE_KNOWLEDGE_BASE } from './knowledgeBaseExport';
import type { PythonPackFile } from './types';

export function buildPythonFlaskPack(): PythonPackFile[] {
  const kbJson = JSON.stringify(COLLEGE_KNOWLEDGE_BASE, null, 2);

  const appPy = `"""
St. Philomena College (Autonomous), Puttur — College Enquiry Chatbot
Flask REST API + Structured JSON Knowledge Base + NLP Pipeline
Official Website: https://spcputtur.ac.in
"""

from datetime import datetime, timezone
import json
from pathlib import Path
import secrets
from flask import Flask, jsonify, render_template_string, request
from nlp_engine import CollegeNLPEngine

BASE_DIR = Path(__file__).resolve().parent
KB_PATH = BASE_DIR / "knowledge_base.json"
ENQUIRIES_PATH = BASE_DIR / "submitted_enquiries.json"

app = Flask(__name__)
engine = CollegeNLPEngine(KB_PATH)


HOME_HTML = """
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>St. Philomena College, Puttur — Enquiry Chatbot (Flask)</title>
    <style>
      body { font-family: Georgia, serif; background: #FAF7F2; color: #1F1918; margin: 0; padding: 2rem; }
      .shell { max-width: 760px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2D9C8; padding: 2rem; }
      h1 { color: #6B1D2A; margin-top: 0; }
      .meta { font-family: system-ui, sans-serif; font-size: 0.85rem; color: #665B54; margin-bottom: 1.5rem; }
      #log { border-top: 1px solid #E2D9C8; border-bottom: 1px solid #E2D9C8; padding: 1rem 0; min-height: 240px; font-family: system-ui, sans-serif; }
      .msg { margin-bottom: 1rem; line-height: 1.5; }
      .user { color: #6B1D2A; font-weight: 600; }
      .bot { color: #1F1918; }
      .trace { font-family: monospace; font-size: 0.8rem; color: #665B54; margin-top: 0.25rem; }
      form { display: flex; gap: 0.75rem; margin-top: 1rem; }
      input { flex: 1; padding: 0.75rem; border: 1px solid #D5C8B3; font-size: 0.95rem; }
      button { background: #6B1D2A; color: #FFFFFF; border: none; padding: 0.75rem 1.5rem; cursor: pointer; font-weight: 600; }
    </style>
  </head>
  <body>
    <div class="shell">
      <h1>St. Philomena College (Autonomous), Puttur</h1>
      <div class="meta">Est. 1958 &middot; NAAC 'A' Grade &middot; Darbe, Puttur &middot; <a href="https://spcputtur.ac.in" target="_blank">spcputtur.ac.in</a></div>
      <div id="log"></div>
      <form id="chat-form">
        <input id="query" type="text" placeholder="Ask about UG/PG courses, fees, admissions, schedules, or hostel..." required />
        <button type="submit">Ask</button>
      </form>
    </div>
    <script>
      const form = document.getElementById('chat-form');
      const input = document.getElementById('query');
      const log = document.getElementById('log');
      function appendMessage(roleLabel, bodyText, cls, traceText) {
        const wrapper = document.createElement('div');
        wrapper.className = 'msg ' + cls;
        const strong = document.createElement('strong');
        strong.textContent = roleLabel + ': ';
        wrapper.appendChild(strong);
        wrapper.appendChild(document.createTextNode(bodyText));
        if (traceText) {
          const traceEl = document.createElement('div');
          traceEl.className = 'trace';
          traceEl.textContent = traceText;
          wrapper.appendChild(traceEl);
        }
        log.appendChild(wrapper);
      }
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const message = input.value.trim();
        if (!message) return;
        appendMessage('You', message, 'user');
        input.value = '';
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message })
        });
        const data = await res.json();
        const trace = 'Intent: ' + data.nlp.matched_intent + ' (' + data.nlp.confidence_percent + '%) | Stems: ' + data.nlp.stems.join(', ');
        appendMessage('Enquiry Desk', data.reply || data.error || 'No response', 'bot', trace);
      });
    </script>
  </body>
</html>
"""


@app.route("/", methods=["GET"])
def home():
    return render_template_string(HOME_HTML)


@app.route("/api/intents", methods=["GET"])
def list_intents():
    return jsonify(engine.knowledge_base)


@app.route("/api/chat", methods=["POST"])
def chat():
    payload = request.get_json(silent=True) or {}
    message = str(payload.get("message", "")).strip()

    if not message:
        return jsonify({"error": "Please enter a non-empty student enquiry."}), 400
    if len(message) > 600:
        return jsonify({"error": "Query must be 600 characters or fewer."}), 400

    result = engine.query(message)
    return jsonify(result), 200


@app.route("/api/enquiries", methods=["POST"])
def submit_enquiry():
    payload = request.get_json(silent=True) or {}
    student_name = str(payload.get("studentName", "")).strip()
    phone = str(payload.get("phone", "")).strip()
    email = str(payload.get("email", "")).strip()
    course = str(payload.get("courseInterest", "")).strip()

    if not student_name or not phone or not email or not course:
        return jsonify({"error": "Name, phone, email, and course interest are required."}), 400

    record = {
        "referenceId": f"SPC-{datetime.now(timezone.utc).year}-{secrets.token_hex(2).upper()}",
        "studentName": student_name,
        "phone": phone,
        "email": email,
        "courseInterest": course,
        "notes": str(payload.get("notes", "")).strip()[:500],
        "submittedAt": datetime.now(timezone.utc).isoformat(),
    }

    existing = []
    if ENQUIRIES_PATH.exists():
        existing = json.loads(ENQUIRIES_PATH.read_text(encoding="utf-8"))
    existing.append(record)
    ENQUIRIES_PATH.write_text(json.dumps(existing, indent=2), encoding="utf-8")

    return jsonify(record), 201


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
`;

  const nlpEnginePy = `"""
Deterministic NLP Basics Pipeline for St. Philomena College Enquiry Chatbot.
Covers normalization, tokenization, stopword filtering, suffix stemming,
and TF-IDF cosine similarity intent matching over knowledge_base.json.
"""

from collections import Counter
import json
import math
from pathlib import Path
import re
from typing import Any, Dict, List, Set

STOPWORDS: Set[str] = {
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
    "am", "i", "me", "my", "we", "our", "you", "your", "they", "their",
    "it", "its", "this", "that", "these", "those", "do", "does", "did",
    "have", "has", "had", "can", "could", "will", "would", "shall", "should",
    "of", "in", "on", "at", "to", "for", "from", "by", "with", "about",
    "and", "or", "but", "if", "so", "what", "which", "who", "when", "where",
    "why", "how", "please", "tell", "give", "know", "want", "need", "get",
}

STEM_MAP: Dict[str, str] = {
    "admissions": "admiss",
    "admission": "admiss",
    "courses": "cours",
    "course": "cours",
    "fees": "fee",
    "schedules": "schedul",
    "schedule": "schedul",
    "semesters": "semest",
    "semester": "semest",
    "examinations": "exam",
    "examination": "exam",
    "exams": "exam",
    "hostels": "hostel",
    "scholarships": "scholarship",
    "placements": "placement",
    "facilities": "facilit",
    "facility": "facilit",
    "undergraduate": "ug",
    "postgraduate": "pg",
    "eligibility": "eligib",
    "eligible": "eligib",
    "applications": "appli",
    "application": "appli",
    "apply": "appli",
}


def normalize_and_tokenize(text: str) -> List[str]:
    lowered = text.lower()
    lowered = re.sub(r"b\\.?com\\.?", "bcom", lowered)
    lowered = re.sub(r"b\\.?sc\\.?", "bsc", lowered)
    lowered = re.sub(r"b\\.?c\\.?a\\.?", "bca", lowered)
    lowered = re.sub(r"b\\.?b\\.?a\\.?", "bba", lowered)
    lowered = re.sub(r"m\\.?sc\\.?", "msc", lowered)
    lowered = re.sub(r"m\\.?com\\.?", "mcom", lowered)
    lowered = re.sub(r"m\\.?c\\.?a\\.?", "mca", lowered)
    cleaned = re.sub(r"[^a-z0-9\\s]", " ", lowered)
    return [tok for tok in cleaned.split() if tok]


def stem_word(token: str) -> str:
    if token in STEM_MAP:
        return STEM_MAP[token]
    if len(token) <= 3:
        return token
    for suffix, repl in (("ies", "y"), ("ation", ""), ("tion", ""), ("ment", ""), ("ing", ""), ("ed", ""), ("es", "")):
        if token.endswith(suffix) and len(token) > len(suffix) + 2:
            return token[: -len(suffix)] + repl
    if token.endswith("s") and not token.endswith("ss"):
        return token[:-1]
    return token


class CollegeNLPEngine:
    def __init__(self, kb_path: Path) -> None:
        self.knowledge_base: Dict[str, Any] = json.loads(kb_path.read_text(encoding="utf-8"))
        self.intents: List[Dict[str, Any]] = self.knowledge_base.get("intents", [])
        self.idf: Dict[str, float] = {}
        self.intent_vectors: List[Dict[str, Any]] = []
        self._build_index()

    def _build_index(self) -> None:
        doc_freq: Counter[str] = Counter()
        raw_docs = []

        for intent in self.intents:
            tf: Dict[str, float] = {}
            keyword_stems: Set[str] = set()

            for kw in intent.get("keywords", []):
                for tok in normalize_and_tokenize(kw):
                    if tok not in STOPWORDS:
                        stem = stem_word(tok)
                        keyword_stems.add(stem)
                        tf[stem] = tf.get(stem, 0.0) + 2.4

            prose = f"{intent.get('title', '')} {' '.join(intent.get('patterns', []))}"
            for tok in normalize_and_tokenize(prose):
                if tok not in STOPWORDS:
                    stem = stem_word(tok)
                    tf[stem] = tf.get(stem, 0.0) + 1.0

            for stem in tf:
                doc_freq[stem] += 1

            raw_docs.append((intent, tf, keyword_stems))

        total_docs = max(len(self.intents), 1)
        for stem, df in doc_freq.items():
            self.idf[stem] = math.log((total_docs + 1) / (df + 1)) + 1.0

        for intent, tf, keyword_stems in raw_docs:
            weights = {stem: val * self.idf.get(stem, 1.0) for stem, val in tf.items()}
            self.intent_vectors.append({
                "intent": intent,
                "weights": weights,
                "keyword_stems": keyword_stems,
            })

    def query(self, raw_query: str) -> Dict[str, Any]:
        tokens = normalize_and_tokenize(raw_query)
        removed = [t for t in tokens if t in STOPWORDS]
        filtered = [t for t in tokens if t not in STOPWORDS]
        stems = [stem_word(t) for t in filtered]

        q_vec: Dict[str, float] = {}
        for stem in stems:
            q_vec[stem] = q_vec.get(stem, 0.0) + self.idf.get(stem, 1.2)
        q_norm = math.sqrt(sum(v * v for v in q_vec.values()))

        ranked = []
        for entry in self.intent_vectors:
            intent = entry["intent"]
            weights = entry["weights"]
            kw_stems = entry["keyword_stems"]
            if q_norm == 0:
                score = 0.0
                matched = []
            else:
                d_norm = math.sqrt(sum(v * v for v in weights.values()))
                dot = sum(q_vec[s] * weights[s] for s in q_vec if s in weights)
                matched = [s for s in q_vec if s in weights]
                kw_hits = sum(1 for s in matched if s in kw_stems)
                cosine = dot / (q_norm * d_norm) if d_norm > 0 else 0.0
                boost = (kw_hits / min(max(len(stems), 1), 4)) * 0.35
                score = min(0.99, cosine * 1.45 + boost)
            ranked.append({
                "id": intent["id"],
                "title": intent["title"],
                "confidence_percent": round(score * 100),
                "matched_terms": matched,
                "intent": intent,
            })

        ranked.sort(key=lambda item: item["confidence_percent"], reverse=True)
        top = ranked[0] if ranked else None

        if top and top["confidence_percent"] >= 18:
            matched_intent = top["intent"]
            reply = matched_intent["response"]
            official_url = matched_intent["officialUrl"]
            matched_title = matched_intent["title"]
            confidence = top["confidence_percent"]
        else:
            reply = (
                "Thank you for contacting St. Philomena College (Autonomous), Puttur. "
                "Please visit https://spcputtur.ac.in or call the UG Office (08251-230340) "
                "or PG Office (08251-231640) for detailed assistance."
            )
            official_url = "https://spcputtur.ac.in"
            matched_title = "General Institutional Enquiry"
            confidence = 0

        return {
            "reply": reply,
            "official_url": official_url,
            "nlp": {
                "tokens": tokens,
                "removed_stopwords": removed,
                "filtered_tokens": filtered,
                "stems": stems,
                "matched_intent": matched_title,
                "confidence_percent": confidence,
                "top_scores": [
                    {
                        "id": r["id"],
                        "title": r["title"],
                        "confidence_percent": r["confidence_percent"],
                    }
                    for r in ranked[:4]
                ],
            },
        }
`;

  const requirementsTxt = `Flask>=3.0.0
Werkzeug>=3.0.0
`;

  const readmeMd = `# St. Philomena College (Autonomous), Puttur — College Enquiry Chatbot

A ready-to-run Python + Flask + JSON + NLP chatbot built for **St. Philomena College (Autonomous), Puttur, Karnataka** (\`https://spcputtur.ac.in\`).

## Project Structure

- \`app.py\` — Flask web application exposing \`/\`, \`POST /api/chat\`, \`GET /api/intents\`, and \`POST /api/enquiries\`.
- \`nlp_engine.py\` — Classical NLP basics pipeline: regex normalization, tokenization, stopword filtering, suffix stemming, and TF-IDF cosine similarity intent matching.
- \`knowledge_base.json\` — Structured JSON knowledge base covering UG & PG courses, admissions, fees, academic schedules, hostel facilities, scholarships, campus amenities, and official Darbe campus contacts.
- \`requirements.txt\` — Minimal Python dependencies.

## Quick Start

\`\`\`bash
python -m venv .venv
source .venv/bin/activate   # On Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
python app.py
\`\`\`

Open \`http://localhost:5000\` in your browser or test the REST endpoint directly:

\`\`\`bash
curl -X POST http://localhost:5000/api/chat \\
  -H "Content-Type: application/json" \\
  -d '{"message": "What UG and PG courses are offered at St. Philomena College Puttur?"}'
\`\`\`

## Official Institution Details

- **Institution**: St. Philomena College (Autonomous), Puttur (Est. 1958, NAAC 'A' Grade)
- **Address**: Philonagar, Post Box No. 203, Darbe, Puttur - 574202, Dakshina Kannada, Karnataka
- **Website**: https://spcputtur.ac.in
- **UG Office**: 08251-230340 / +91 9901380340
- **PG Office**: 08251-231640 / +91 8050601640
`;

  return [
    {
      filename: 'app.py',
      language: 'python',
      description: 'Flask REST API & lightweight chat frontend serving /api/chat, /api/intents, and /api/enquiries.',
      content: appPy,
    },
    {
      filename: 'nlp_engine.py',
      language: 'python',
      description: 'Tokenization, stopword filtering, suffix stemming, and TF-IDF cosine similarity intent classifier.',
      content: nlpEnginePy,
    },
    {
      filename: 'knowledge_base.json',
      language: 'json',
      description: 'Structured JSON knowledge base for St. Philomena College (Autonomous), Puttur synced with the live portal.',
      content: kbJson,
    },
    {
      filename: 'requirements.txt',
      language: 'text',
      description: 'Python package requirements to run the Flask backend locally.',
      content: requirementsTxt,
    },
    {
      filename: 'README.md',
      language: 'markdown',
      description: 'Setup, curl examples, and official St. Philomena College institutional documentation.',
      content: readmeMd,
    },
  ];
}
