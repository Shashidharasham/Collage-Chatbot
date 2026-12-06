import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { COLLEGE_KNOWLEDGE_BASE } from '../shared/knowledgeBaseData';
import type { AdmissionEnquiry, ProgramLevel } from '../shared/types';

const COURSES_BY_LEVEL: Record<ProgramLevel, string[]> = {
  UG: [
    'B.A. (Humanities & Languages)',
    'B.Sc. (Science Stream)',
    'B.Com. (Bachelor of Commerce)',
    'B.B.A. (Business Administration)',
    'B.C.A. (Computer Applications)',
    'B.S.W. (Bachelor of Social Work)',
  ],
  PG: [
    'M.Sc. Physics',
    'M.Sc. Mathematics',
    'M.Com. (Master of Commerce)',
    'M.S.W. (Master of Social Work)',
    'M.C.A. (Master of Computer Applications)',
  ],
  Diploma: [
    'Value-Added Computer & Digital Skills Certificate',
    'Communication & Business Skills Diploma',
    'Institutional Add-on Certificate Program',
  ],
};

const ENQUIRY_TOPICS = [
  'Course Selection & Subject Combinations',
  'Admission Eligibility & Documents',
  'Fee Structure & Scholarships',
  'Academic Calendar & Autonomous Exams',
  'Hostel Accommodation & Campus Life',
];

export default function AdmissionsSection() {
  const { institution } = COLLEGE_KNOWLEDGE_BASE;

  const [studentName, setStudentName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [programLevel, setProgramLevel] = useState<ProgramLevel>('UG');
  const [courseInterest, setCourseInterest] = useState(COURSES_BY_LEVEL.UG[4]);
  const [topic, setTopic] = useState(ENQUIRY_TOPICS[0]);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedEnquiry, setConfirmedEnquiry] = useState<AdmissionEnquiry | null>(null);
  const [recentEnquiries, setRecentEnquiries] = useState<AdmissionEnquiry[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/enquiries')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.enquiries)) {
          setRecentEnquiries(data.enquiries as AdmissionEnquiry[]);
        }
      })
      .catch(() => {
        // Ignore initial load error cleanly
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLevelChange = (level: ProgramLevel) => {
    setProgramLevel(level);
    setCourseInterest(COURSES_BY_LEVEL[level][0]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (studentName.trim().length < 2) {
      setFormError('Please enter the student full name.');
      return;
    }
    if (phone.replace(/[^\d]/g, '').length < 10) {
      setFormError('Please enter a valid 10-digit mobile or phone number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: studentName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          programLevel,
          courseInterest,
          topic,
          notes: notes.trim(),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setFormError(data.error || 'Could not submit your callback request. Please check your entries.');
        return;
      }

      const saved = data.enquiry as AdmissionEnquiry;
      setConfirmedEnquiry(saved);
      setRecentEnquiries((prev) => [saved, ...prev].slice(0, 6));
      setStudentName('');
      setPhone('');
      setEmail('');
      setNotes('');
    } catch {
      setFormError('Network error while submitting your enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="admissions-form" className="py-16 lg:py-20 bg-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Official Campus Directory & Recent Enquiries */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <p className="text-xs font-medium tracking-wider text-[#665B54]">
                Admissions Desk · Darbe, Puttur
              </p>
              <h2 className="mt-2.5 font-serif text-3xl sm:text-4xl font-semibold text-[#1F1918] leading-tight [text-wrap:balance]">
                Request an Admission Callback
              </h2>
              <p className="mt-3.5 text-[15px] leading-relaxed text-[#4C433E]">
                Need personalized guidance on seat availability, aided vs. self-financed fee
                schedules, or document verification? Submit your details and the relevant UG or PG
                admission counsellor will reach out.
              </p>
            </div>

            <dl className="divide-y divide-[#E2D9C8] border-y border-[#E2D9C8] text-sm">
              <div className="py-4 flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#A67C2E] mt-1 shrink-0" />
                <div>
                  <dt className="text-xs font-medium text-[#665B54]">Campus Address</dt>
                  <dd className="mt-1 text-[#1F1918] leading-relaxed">{institution.address}</dd>
                </div>
              </div>

              <div className="py-4 flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#A67C2E] mt-1 shrink-0" />
                <div className="space-y-1">
                  <dt className="text-xs font-medium text-[#665B54]">Direct Office Helplines</dt>
                  <dd className="font-mono text-xs text-[#1F1918] tabular-nums">
                    UG Office: {institution.phones.ugOffice}
                  </dd>
                  <dd className="font-mono text-xs text-[#1F1918] tabular-nums">
                    PG Centre: {institution.phones.pgOffice}
                  </dd>
                  <dd className="font-mono text-xs text-[#1F1918] tabular-nums">
                    Men&rsquo;s Hostel: {institution.phones.mensHostel}
                  </dd>
                </div>
              </div>

              <div className="py-4 flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#A67C2E] mt-1 shrink-0" />
                <div className="space-y-1">
                  <dt className="text-xs font-medium text-[#665B54]">Official Email &amp; Website</dt>
                  <dd className="text-xs text-[#1F1918]">
                    {institution.emails.general} · {institution.emails.pg}
                  </dd>
                  <dd className="pt-1">
                    <a
                      href={institution.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B1D2A] hover:underline"
                    >
                      <span>Visit spcputtur.ac.in</span>
                      <ExternalLink className="w-3 h-3 text-[#A67C2E]" />
                    </a>
                  </dd>
                </div>
              </div>
            </dl>

            {recentEnquiries.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#665B54]">
                  <span className="font-semibold text-[#1F1918]">Recent Submitted Enquiries</span>
                  <span className="font-mono tabular-nums">{recentEnquiries.length} recorded</span>
                </div>
                <div className="divide-y divide-[#E9E1D2] border border-[#E2D9C8] rounded-lg bg-white">
                  {recentEnquiries.slice(0, 4).map((item) => (
                    <div key={item.referenceId} className="px-4 py-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1F1918] truncate">
                          {item.studentName}
                        </span>
                        <span className="font-mono font-medium text-[#6B1D2A] tabular-nums shrink-0">
                          {item.referenceId}
                        </span>
                      </div>
                      <p className="text-[#665B54] mt-0.5 truncate">
                        {item.programLevel} · {item.courseInterest}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Interactive Callback Request Form */}
          <div className="lg:col-span-7 bg-white border border-[#E2D9C8] rounded-lg p-6 sm:p-8">
            {confirmedEnquiry && (
              <div
                role="status"
                className="mb-6 bg-[#F6F9F5] border border-[#BFD4BC] rounded-md p-4 flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-[#2E5E2A] mt-0.5 shrink-0" />
                <div className="text-sm text-[#1F3A1D] space-y-1">
                  <p className="font-semibold">
                    Callback request registered — Reference{' '}
                    <span className="font-mono tabular-nums">{confirmedEnquiry.referenceId}</span>
                  </p>
                  <p className="text-xs text-[#345431] leading-relaxed">
                    Thank you, {confirmedEnquiry.studentName}. Your enquiry for{' '}
                    <strong>{confirmedEnquiry.courseInterest}</strong> ({confirmedEnquiry.programLevel}
                    ) has been logged for St. Philomena College, Puttur admission follow-up.
                  </p>
                </div>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="mb-6 bg-[#FDF4F4] border border-[#E6B8BC] rounded-md p-4 flex items-start gap-2.5 text-sm text-[#6B1D2A]"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="enquiry-student-name"
                    className="block text-xs font-semibold text-[#2C2522] mb-1.5"
                  >
                    Student Full Name
                  </label>
                  <input
                    id="enquiry-student-name"
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g., Ananya Bhat"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#1F1918] bg-[#FAF7F2] border border-[#D7CBB8] rounded-md focus:outline-none focus:border-[#6B1D2A] focus:ring-2 focus:ring-[#A67C2E]/30"
                  />
                </div>

                <div>
                  <label
                    htmlFor="enquiry-phone"
                    className="block text-xs font-semibold text-[#2C2522] mb-1.5"
                  >
                    Mobile / Phone Number
                  </label>
                  <input
                    id="enquiry-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full min-h-[44px] px-3.5 py-2.5 font-mono text-sm text-[#1F1918] bg-[#FAF7F2] border border-[#D7CBB8] rounded-md focus:outline-none focus:border-[#6B1D2A] focus:ring-2 focus:ring-[#A67C2E]/30"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="enquiry-email"
                  className="block text-xs font-semibold text-[#2C2522] mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="enquiry-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#1F1918] bg-[#FAF7F2] border border-[#D7CBB8] rounded-md focus:outline-none focus:border-[#6B1D2A] focus:ring-2 focus:ring-[#A67C2E]/30"
                />
              </div>

              {/* Program Level Segmented Selector */}
              <div>
                <span className="block text-xs font-semibold text-[#2C2522] mb-1.5">
                  Program Level
                </span>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#EFE9DD] rounded-md">
                  {(['UG', 'PG', 'Diploma'] as ProgramLevel[]).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => handleLevelChange(level)}
                      className={`py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                        programLevel === level
                          ? 'bg-white text-[#6B1D2A] shadow-xs'
                          : 'text-[#524843] hover:text-[#1F1918]'
                      }`}
                    >
                      {level === 'UG'
                        ? 'Undergraduate (UG)'
                        : level === 'PG'
                          ? 'Postgraduate (PG)'
                          : 'Diploma / Cert.'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="enquiry-course"
                    className="block text-xs font-semibold text-[#2C2522] mb-1.5"
                  >
                    Preferred Course
                  </label>
                  <select
                    id="enquiry-course"
                    value={courseInterest}
                    onChange={(e) => setCourseInterest(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#1F1918] bg-[#FAF7F2] border border-[#D7CBB8] rounded-md focus:outline-none focus:border-[#6B1D2A] focus:ring-2 focus:ring-[#A67C2E]/30"
                  >
                    {COURSES_BY_LEVEL[programLevel].map((course) => (
                      <option key={course} value={course}>
                        {course}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="enquiry-topic"
                    className="block text-xs font-semibold text-[#2C2522] mb-1.5"
                  >
                    Enquiry Topic
                  </label>
                  <select
                    id="enquiry-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#1F1918] bg-[#FAF7F2] border border-[#D7CBB8] rounded-md focus:outline-none focus:border-[#6B1D2A] focus:ring-2 focus:ring-[#A67C2E]/30"
                  >
                    {ENQUIRY_TOPICS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="enquiry-notes"
                  className="block text-xs font-semibold text-[#2C2522] mb-1.5"
                >
                  Additional Questions (Optional)
                </label>
                <textarea
                  id="enquiry-notes"
                  rows={3}
                  maxLength={600}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Mention your 2nd PUC / degree stream, hostel requirement, or preferred callback time..."
                  className="w-full px-3.5 py-2.5 text-sm text-[#1F1918] bg-[#FAF7F2] border border-[#D7CBB8] rounded-md focus:outline-none focus:border-[#6B1D2A] focus:ring-2 focus:ring-[#A67C2E]/30"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-[#665B54]">
                  Used solely for St. Philomena College, Puttur admission guidance.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 text-sm font-semibold text-white bg-[#6B1D2A] hover:bg-[#4F131E] disabled:opacity-50 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#A67C2E]"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? 'Submitting...' : 'Submit Callback Request'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
