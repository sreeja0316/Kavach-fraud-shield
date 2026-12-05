import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  Lock,
  PhoneCall,
  Plus,
  SearchCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AnalysisResult,
  LiveCallSubType,
  LoggedCallerEntry,
  UploadedImage,
  WizardStep,
} from '../types';
import {
  createDemoVideoFrame,
  formatBytes,
  formatIndianTimestamp,
} from '../utils/demoFrame';

interface LiveCallWizardProps {
  callSubType: LiveCallSubType;
}

interface VerificationQuestion {
  id: string;
  prompt: string;
}

const VIDEO_QUESTIONS: VerificationQuestion[] = [
  {
    id: 'uniform',
    prompt:
      'Is the caller wearing a Police/CBI/Customs uniform or sitting in a fake station backdrop?',
  },
  {
    id: 'warrant',
    prompt: "Are they threatening 'Digital Arrest' or a non-bailable warrant?",
  },
  {
    id: 'isolation',
    prompt: 'Are they forcing you to stay on camera and not tell family?',
  },
  {
    id: 'transfer',
    prompt: "Are they asking for a 'verification deposit' or UPI/bank transfer?",
  },
  {
    id: 'lipsync',
    prompt: 'Does their voice or lip-sync look slightly unnatural?',
  },
];

const VOICE_QUESTIONS: VerificationQuestion[] = [
  {
    id: 'authority',
    prompt:
      'Are they claiming to be Police, CBI, TRAI, RBI, Customs, or Courier officials?',
  },
  {
    id: 'crime-link',
    prompt:
      'Are they claiming your Aadhaar, SIM, or parcel is linked to a crime/money laundering?',
  },
  {
    id: 'isolation-otp',
    prompt:
      'Are they pressuring you to stay on the line, isolate yourself, or share OTP/screen access?',
  },
  {
    id: 'clear-name',
    prompt: "Are they demanding urgent money transfer to 'clear' your name?",
  },
];

const MAX_IMAGE_BYTES = 7 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

function isValidCallerInput(raw: string): boolean {
  return raw.trim().length >= 4;
}

async function analyzeImageWithGemini(
  image: UploadedImage,
  contextPrompt: string
): Promise<AnalysisResult> {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: contextPrompt,
      image: { mimeType: image.mimeType, data: image.data },
    }),
  });

  const payload = (await response.json()) as AnalysisResult & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error || 'Gemini Vision check failed. Please try again.');
  }
  return payload;
}

export function LiveCallWizard({ callSubType }: LiveCallWizardProps) {
  const questions = callSubType === 'video' ? VIDEO_QUESTIONS : VOICE_QUESTIONS;

  const [step, setStep] = useState<WizardStep>(1);
  const [step1Unlocked, setStep1Unlocked] = useState(false);

  // Step 1 state
  const [answers, setAnswers] = useState<Record<string, 'yes' | 'no'>>({});
  const [statusConfirmed, setStatusConfirmed] = useState(false);
  const [step1Error, setStep1Error] = useState<string | null>(null);

  // Step 2 state
  const [callerInput, setCallerInput] = useState('');
  const [callerError, setCallerError] = useState<string | null>(null);
  const [loggedCallers, setLoggedCallers] = useState<LoggedCallerEntry[]>([]);

  // Video snapshot state (Video Call)
  const [videoSnapshot, setVideoSnapshot] = useState<UploadedImage | null>(null);
  const [videoCaptureError, setVideoCaptureError] = useState<string | null>(null);
  const [isCapturingWindow, setIsCapturingWindow] = useState(false);
  const [isAnalyzingVideo, setIsAnalyzingVideo] = useState(false);
  const [videoAnalysis, setVideoAnalysis] = useState<AnalysisResult | null>(null);
  const [videoAnalysisError, setVideoAnalysisError] = useState<string | null>(null);

  // Optional Before/After Message Screenshot state (Both Video & Voice)
  const [messageScreenshot, setMessageScreenshot] = useState<UploadedImage | null>(null);
  const [messageImageError, setMessageImageError] = useState<string | null>(null);
  const [isAnalyzingMessageImg, setIsAnalyzingMessageImg] = useState(false);
  const [messageImgAnalysis, setMessageImgAnalysis] = useState<AnalysisResult | null>(null);
  const [messageImgAnalysisError, setMessageImgAnalysisError] = useState<string | null>(null);

  // Step 3 state
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [complaintDraft, setComplaintDraft] = useState<string | null>(null);
  const [draftCopied, setDraftCopied] = useState(false);

  const videoFileInputRef = useRef<HTMLInputElement | null>(null);
  const msgFileInputRef = useRef<HTMLInputElement | null>(null);

  const yesCount = Object.values(answers).filter((v) => v === 'yes').length;
  const answeredCount = Object.keys(answers).length;

  function handleAnswer(questionId: string, value: 'yes' | 'no') {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setStep1Error(null);
  }

  function handleConfirmCallStatus() {
    if (answeredCount === 0) {
      setStep1Error('Tap Yes or No on at least one question to check the call.');
      return;
    }
    setStatusConfirmed(true);
    setStep1Unlocked(true);
    setStep1Error(null);
  }

  function handleLogCaller(event?: React.FormEvent) {
    event?.preventDefault();
    const trimmed = callerInput.trim();
    if (!isValidCallerInput(trimmed)) {
      setCallerError('Enter a caller phone number or WhatsApp/Skype ID (at least 4 characters).');
      return;
    }
    const now = new Date();
    const entry: LoggedCallerEntry = {
      id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
      phoneNumber: trimmed,
      loggedAtIso: now.toISOString(),
      loggedAtDisplay: formatIndianTimestamp(now),
      callKind: callSubType,
    };
    setLoggedCallers((prev) => [entry, ...prev]);
    setCallerInput('');
    setCallerError(null);
  }

  function handleRemoveCaller(id: string) {
    setLoggedCallers((prev) => prev.filter((c) => c.id !== id));
  }

  async function handleCaptureLiveWindow() {
    setVideoCaptureError(null);
    setVideoAnalysisError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getDisplayMedia !== 'function'
    ) {
      setVideoCaptureError(
        'Live window capture is not supported on this browser/device. Use "Upload Video Screenshot" or "Use Demo Frame".'
      );
      return;
    }

    setIsCapturingWindow(true);
    let stream: MediaStream | null = null;

    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 15, max: 30 } },
        audio: false,
      });

      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;

      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('Could not read video stream metadata'));
      });

      await video.play();
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

      const rawWidth = video.videoWidth || 1280;
      const rawHeight = video.videoHeight || 720;
      const scale = Math.min(1, 1600 / Math.max(rawWidth, rawHeight));
      const width = Math.max(1, Math.round(rawWidth * scale));
      const height = Math.max(1, Math.round(rawHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.drawImage(video, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) throw new Error('Encoding failed');

      const base64Data = dataUrl.slice(commaIdx + 1);
      const now = new Date();

      setVideoSnapshot({
        name: `live-call-frame-${now.toISOString().slice(11, 19).replace(/:/g, '')}.jpg`,
        mimeType: 'image/jpeg',
        data: base64Data,
        previewUrl: dataUrl,
        sizeBytes: Math.round((base64Data.length * 3) / 4),
        source: 'live-capture',
        capturedAtDisplay: formatIndianTimestamp(now),
      });
      setVideoAnalysis(null);
    } catch (err: unknown) {
      const errorName = (err as { name?: string })?.name;
      if (errorName === 'NotAllowedError' || errorName === 'AbortError') {
        setVideoCaptureError('Screen capture cancelled. You can retry or upload a screenshot.');
      } else {
        setVideoCaptureError(
          'Window capture failed on this browser. Please upload a screenshot or use the Demo Frame.'
        );
      }
    } finally {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      setIsCapturingWindow(false);
    }
  }

  function handleReadUploadedFile(
    event: React.ChangeEvent<HTMLInputElement>,
    target: 'video' | 'message'
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    const setErr = target === 'video' ? setVideoCaptureError : setMessageImageError;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErr('Please choose a PNG, JPG, or WebP screenshot.');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErr('Screenshot must be under 7 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        setErr('Could not read the selected image.');
        return;
      }
      const imgObj: UploadedImage = {
        name: file.name,
        mimeType: file.type,
        data: dataUrl.slice(commaIdx + 1),
        previewUrl: dataUrl,
        sizeBytes: file.size,
        source: 'upload',
        capturedAtDisplay: formatIndianTimestamp(new Date()),
      };
      if (target === 'video') {
        setVideoSnapshot(imgObj);
        setVideoAnalysis(null);
        setVideoCaptureError(null);
        setVideoAnalysisError(null);
      } else {
        setMessageScreenshot(imgObj);
        setMessageImgAnalysis(null);
        setMessageImageError(null);
        setMessageImgAnalysisError(null);
      }
    };
    reader.onerror = () => {
      setErr('Failed to read image file.');
    };
    reader.readAsDataURL(file);
  }

  function handleUseDemoFrame() {
    const demo = createDemoVideoFrame();
    if (!demo) {
      setVideoCaptureError('Could not generate demo frame in this browser.');
      return;
    }
    setVideoSnapshot(demo);
    setVideoAnalysis(null);
    setVideoCaptureError(null);
    setVideoAnalysisError(null);
  }

  async function handleRunVideoVision() {
    if (!videoSnapshot) return;
    setIsAnalyzingVideo(true);
    setVideoAnalysisError(null);
    try {
      const res = await analyzeImageWithGemini(
        videoSnapshot,
        'Analyze this live video call frame for impersonation red flags: fake police/CBI/customs uniforms, fake station banners, coercive Digital Arrest text overlays, or demand for money/secrecy.'
      );
      setVideoAnalysis(res);
    } catch (err: unknown) {
      setVideoAnalysisError(
        err instanceof Error ? err.message : 'Unable to analyze video snapshot.'
      );
    } finally {
      setIsAnalyzingVideo(false);
    }
  }

  async function handleRunMessageVision() {
    if (!messageScreenshot) return;
    setIsAnalyzingMessageImg(true);
    setMessageImgAnalysisError(null);
    try {
      const res = await analyzeImageWithGemini(
        messageScreenshot,
        'Analyze this before/after SMS, WhatsApp message, or fake legal/RBI notice screenshot received alongside a suspicious call. Extract coercion hooks, fake badges/case numbers, and verify against Indian law.'
      );
      setMessageImgAnalysis(res);
    } catch (err: unknown) {
      setMessageImgAnalysisError(
        err instanceof Error ? err.message : 'Unable to analyze message screenshot.'
      );
    } finally {
      setIsAnalyzingMessageImg(false);
    }
  }

  function handleProceedToStep3() {
    // Auto-log any typed caller input if the user didn't click "Log Number" yet
    if (callerInput.trim() && isValidCallerInput(callerInput)) {
      handleLogCaller();
    }
    setStep(3);
  }

  function handleGenerateDraft() {
    if (!permissionGranted) return;

    const generatedAt = formatIndianTimestamp(new Date());
    const flaggedIndicators = questions
      .filter((q) => answers[q.id] === 'yes')
      .map((q, idx) => `  ${idx + 1}. [YES] ${q.prompt}`);

    const callerLines =
      loggedCallers.length > 0
        ? loggedCallers
            .map(
              (c, idx) =>
                `  ${idx + 1}. ${c.phoneNumber} | Logged: ${c.loggedAtDisplay} (${c.loggedAtIso})`
            )
            .join('\n')
        : callerInput.trim()
        ? `  1. ${callerInput.trim()} | Recorded at draft time: ${generatedAt}`
        : '  Not provided.';

    const videoEvidenceLines =
      callSubType === 'video'
        ? videoSnapshot
          ? [
              `  Snapshot File: ${videoSnapshot.name} (${videoSnapshot.mimeType}, ${formatBytes(
                videoSnapshot.sizeBytes
              )})`,
              `  Source: ${
                videoSnapshot.source === 'live-capture'
                  ? 'Desktop Live Window Capture'
                  : videoSnapshot.source === 'demo-frame'
                  ? 'Demo Video Call Frame'
                  : 'Uploaded Video Screenshot'
              }`,
              videoSnapshot.capturedAtDisplay
                ? `  Captured At: ${videoSnapshot.capturedAtDisplay}`
                : '',
              videoAnalysis
                ? `  Gemini Vision Verdict: ${videoAnalysis.threatLevel} — ${videoAnalysis.scamType}: ${videoAnalysis.verdict}`
                : '  Gemini Vision Verdict: Snapshot attached (vision check optional).',
              ...(videoAnalysis?.psychologicalHooks.map(
                (h, idx) =>
                  `    Red Flag ${idx + 1}: ${h.tactic} — ${h.explanation}${
                    h.exactQuote ? ` [Observed: "${h.exactQuote}"]` : ''
                  }`
              ) ?? []),
            ]
              .filter(Boolean)
              .join('\n')
          : '  No video snapshot attached.'
        : '  Not applicable (Voice Call).';

    const msgEvidenceLines = messageScreenshot
      ? [
          `  Screenshot File: ${messageScreenshot.name} (${messageScreenshot.mimeType}, ${formatBytes(
            messageScreenshot.sizeBytes
          )})`,
          messageScreenshot.capturedAtDisplay
            ? `  Attached At: ${messageScreenshot.capturedAtDisplay}`
            : '',
          messageImgAnalysis
            ? `  Gemini Vision Verdict: ${messageImgAnalysis.threatLevel} — ${messageImgAnalysis.scamType}: ${messageImgAnalysis.verdict}`
            : '  Gemini Vision Verdict: Screenshot attached.',
          ...(messageImgAnalysis?.psychologicalHooks.map(
            (h, idx) =>
              `    Red Flag ${idx + 1}: ${h.tactic} — ${h.explanation}${
                h.exactQuote ? ` [Quote: "${h.exactQuote}"]` : ''
              }`
          ) ?? []),
        ]
          .filter(Boolean)
          .join('\n')
      : '  No before/after message screenshot attached.';

    const draft = [
      '====================================================================',
      'CYBERCRIME COMPLAINT DRAFT — INDIA (1930 / CYBERCRIME.GOV.IN)',
      'Compiled locally via Kavach with explicit user permission',
      `Draft Generated: ${generatedAt}`,
      '====================================================================',
      '',
      '1. INCIDENT TYPE',
      `   Live On-Call (${callSubType === 'video' ? 'Video Call' : 'Voice Call'}) — Suspected Digital Arrest / Impersonation Scam`,
      '',
      '2. STEP 1 — CONFIRMED FRAUD INDICATORS',
      flaggedIndicators.length > 0
        ? flaggedIndicators.join('\n')
        : '  User initiated precautionary fraud evidence log.',
      '',
      '3. SUSPECT CALLER NUMBER / ID & TIMESTAMP',
      callerLines,
      '',
      '4. VIDEO CALL SNAPSHOT & GEMINI VISION RED FLAGS',
      videoEvidenceLines,
      '',
      '5. BEFORE / AFTER MESSAGE SCREENSHOT & RED FLAGS',
      msgEvidenceLines,
      '',
      '6. SUBMISSION NOTE',
      '   - National Cyber Crime Helpline: Call 1930 (24x7)',
      '   - Portal: https://cybercrime.gov.in (Complete filing via your own OTP login)',
      '   - Fraud Call/SMS Reporting: https://sancharsaathi.gov.in/sfc (Chakshu)',
      '====================================================================',
    ].join('\n');

    setComplaintDraft(draft);
    setDraftCopied(false);
  }

  async function handleCopyDraft() {
    if (!complaintDraft) return;
    try {
      await navigator.clipboard.writeText(complaintDraft);
      setDraftCopied(true);
      window.setTimeout(() => setDraftCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleDownloadDraft() {
    if (!complaintDraft) return;
    const blob = new Blob([complaintDraft], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kavach-complaint-${callSubType}-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleSaveImageFile(img: UploadedImage) {
    const link = document.createElement('a');
    link.href = img.previewUrl;
    link.download = img.name || 'kavach-evidence.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const stepsMeta = [
    { num: 1 as WizardStep, label: 'Step 1 · Fraud Check' },
    { num: 2 as WizardStep, label: 'Step 2 · Capture Evidence' },
    { num: 3 as WizardStep, label: 'Step 3 · Complaint Draft' },
  ];

  return (
    <section
      aria-labelledby="wizard-heading"
      className="mt-6 rounded-2xl border border-slate-800 bg-[#0F182B] p-5 sm:p-6 space-y-6"
    >
      {/* Wizard Header & Stepper */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <p className="text-xs font-medium text-amber-400">
            Live On-Call · {callSubType === 'video' ? 'Video Call' : 'Voice Call'} Shield
          </p>
          <h2 id="wizard-heading" className="mt-0.5 text-lg font-semibold text-slate-100">
            3-Step Guided Protection Flow
          </h2>
        </div>

        <nav aria-label="Wizard steps" className="flex flex-wrap items-center gap-2">
          {stepsMeta.map((item) => {
            const isCurrent = step === item.num;
            const isLocked = item.num > 1 && !step1Unlocked;
            return (
              <button
                key={item.num}
                type="button"
                disabled={isLocked}
                onClick={() => !isLocked && setStep(item.num)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isCurrent
                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                    : isLocked
                    ? 'border-slate-800 bg-[#0A1120] text-slate-500 cursor-not-allowed'
                    : 'border-slate-700 bg-[#0A1120] text-slate-200 hover:bg-slate-800'
                }`}
              >
                {isLocked && <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* STEP 1 — QUICK FRAUD VERIFICATION QUESTIONS */}
      {step === 1 && (
        <div className="space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Step 1 — Quick Fraud Verification Questions
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Tap Yes or No for what is happening on your{' '}
              {callSubType === 'video' ? 'video call' : 'voice call'} right now.
            </p>
          </div>

          <div className="space-y-3">
            {questions.map((q, idx) => {
              const current = answers[q.id];
              return (
                <div
                  key={q.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0A1120] p-4"
                >
                  <p className="text-sm font-medium leading-snug text-slate-100">
                    <span className="mr-2 font-mono text-xs text-amber-400 tabular-nums">
                      0{idx + 1}.
                    </span>
                    {q.prompt}
                  </p>

                  <div
                    role="group"
                    aria-label={q.prompt}
                    className="flex items-center gap-2 shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => handleAnswer(q.id, 'yes')}
                      aria-pressed={current === 'yes'}
                      className={`min-h-[44px] min-w-[72px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                        current === 'yes'
                          ? 'border-red-400 bg-red-600 text-white'
                          : 'border-slate-700 bg-[#080E1A] text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAnswer(q.id, 'no')}
                      aria-pressed={current === 'no'}
                      className={`min-h-[44px] min-w-[72px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                        current === 'no'
                          ? 'border-emerald-500 bg-emerald-600 text-white'
                          : 'border-slate-700 bg-[#080E1A] text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {step1Error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-500/50 bg-red-950/40 p-3 text-sm text-red-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
              <span>{step1Error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleConfirmCallStatus}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <span>Confirm Call Status</span>
            </button>
          </div>

          {/* High-visibility Red Alert Banner after Confirm Call Status */}
          {statusConfirmed && (
            <div className="space-y-4">
              {yesCount > 0 ? (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="rounded-xl border border-red-500 bg-red-950/60 p-5"
                >
                  <div className="flex items-start gap-3">
                    <AlertOctagon
                      className="mt-0.5 h-6 w-6 shrink-0 text-red-400"
                      aria-hidden="true"
                    />
                    <div className="space-y-2">
                      <p className="text-base font-bold text-red-100">
                        CONFIRMED FRAUD / DIGITAL ARREST SCAM — Hang up immediately. Indian law has no &lsquo;Digital Arrest&rsquo; and no agency demands money over calls.
                      </p>
                      <p className="text-sm text-red-200/90">
                        Step 2 is now unlocked. Disconnect the call, take a breath, and record the caller’s number or screenshot below if safe to do so.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  role="status"
                  className="rounded-xl border border-amber-500/50 bg-amber-950/30 p-4 text-sm text-amber-100"
                >
                  You marked “No” on those indicators, yet unsolicited authority calls still carry risk—never share OTPs, Aadhaar, or transfer money on a call. Step 2 is unlocked if you still wish to log the number or check a screenshot.
                </div>
              )}

              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
              >
                <span>Proceed to Step 2: Evidence Capture</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* STEP 2 — EVIDENCE CAPTURE */}
      {step === 2 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Step 2 — Evidence Capture (
              {callSubType === 'video'
                ? 'Number, Call Photo & Before/After Message'
                : 'Caller Number & Before/After Message'}
              )
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Log the caller’s details and run Gemini Vision checks on any call snapshot or message screenshot.
            </p>
          </div>

          {/* 2A. Caller Phone Number / ID */}
          <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 space-y-3">
            <form
              onSubmit={handleLogCaller}
              className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
            >
              <div className="flex-1">
                <label
                  htmlFor="step2-caller-input"
                  className="block text-xs font-medium text-slate-300"
                >
                  {callSubType === 'video'
                    ? 'Caller Phone Number / WhatsApp ID'
                    : 'Caller Phone Number / ID (logged with timestamp)'}
                </label>
                <input
                  id="step2-caller-input"
                  type="text"
                  value={callerInput}
                  onChange={(e) => {
                    setCallerInput(e.target.value);
                    if (callerError) setCallerError(null);
                  }}
                  placeholder={
                    callSubType === 'video'
                      ? 'e.g., +91 98765 43210 or live:cbi_desk_mumbai'
                      : 'e.g., +91 98765 43210 or +92 300 1234567'
                  }
                  maxLength={48}
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-700/80 bg-[#080E1A] px-3.5 py-2.5 font-mono text-sm text-slate-100 placeholder:font-sans placeholder:text-slate-500 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-amber-500/60 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Log Number</span>
              </button>
            </form>

            {callerError && (
              <p role="alert" className="text-xs text-red-300">
                {callerError}
              </p>
            )}

            {loggedCallers.length > 0 && (
              <ul className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#080E1A]">
                {loggedCallers.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
                        {entry.phoneNumber}
                      </p>
                      <p className="text-xs text-slate-400 tabular-nums">
                        Logged: {entry.loggedAtDisplay}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCaller(entry.id)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 2B. Fraudster Video Snapshot (Video Call only) */}
          {callSubType === 'video' && (
            <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-100">
                  Fraudster Video Snapshot (Gemini Vision Red-Flag Check)
                </h4>
                <p className="mt-1 text-xs text-slate-400">
                  Grab 1 frame from your live video call window, upload a screenshot from your phone, or test with a realistic Demo Frame.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={isCapturingWindow}
                  onClick={handleCaptureLiveWindow}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-amber-500/60 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-60 transition-colors"
                >
                  {isCapturingWindow ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Capturing...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Capture Live Call Window</span>
                    </>
                  )}
                </button>

                <div>
                  <input
                    ref={videoFileInputRef}
                    id="step2-video-upload"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={(e) => handleReadUploadedFile(e, 'video')}
                    className="sr-only"
                  />
                  <label
                    htmlFor="step2-video-upload"
                    className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#080E1A] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
                  >
                    <ImagePlus className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    <span>Upload Video Screenshot</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleUseDemoFrame}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#080E1A] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <span>Use Demo Frame</span>
                </button>
              </div>

              {videoCaptureError && (
                <p role="alert" className="text-xs text-red-300">
                  {videoCaptureError}
                </p>
              )}

              {videoSnapshot && (
                <div className="space-y-3 rounded-xl border border-slate-700 bg-[#080E1A] p-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={videoSnapshot.previewUrl}
                        alt="Video call snapshot preview"
                        referrerPolicy="no-referrer"
                        className="h-16 w-24 shrink-0 rounded-lg border border-slate-700 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-100">
                          {videoSnapshot.name}
                        </p>
                        <p className="text-xs text-slate-400 tabular-nums">
                          {formatBytes(videoSnapshot.sizeBytes)} · {videoSnapshot.capturedAtDisplay}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isAnalyzingVideo}
                        onClick={handleRunVideoVision}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60 transition-colors whitespace-nowrap"
                      >
                        {isAnalyzingVideo ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            <span>Checking...</span>
                          </>
                        ) : (
                          <>
                            <SearchCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Run Gemini Vision Check</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoSnapshot(null);
                          setVideoAnalysis(null);
                          if (videoFileInputRef.current) videoFileInputRef.current.value = '';
                        }}
                        aria-label="Remove video snapshot"
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {videoAnalysisError && (
                    <p role="alert" className="text-xs text-red-300">
                      {videoAnalysisError}
                    </p>
                  )}

                  {videoAnalysis && (
                    <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 space-y-2">
                      <p className="text-xs font-bold text-red-300">
                        {videoAnalysis.threatLevel} · {videoAnalysis.scamType}
                      </p>
                      <p className="text-sm text-slate-100">{videoAnalysis.verdict}</p>
                      {videoAnalysis.psychologicalHooks.length > 0 && (
                        <ul className="space-y-1 text-xs text-slate-300">
                          {videoAnalysis.psychologicalHooks.slice(0, 3).map((hook, i) => (
                            <li key={i}>
                              <strong className="text-amber-300">{hook.tactic}:</strong>{' '}
                              {hook.explanation}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 2C. Optional Before/After Message Screenshot (Both Video & Voice) */}
          <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-100">
                Upload Before/After Message Screenshot (Optional)
              </h4>
              <p className="mt-1 text-xs text-slate-400">
                Did the fraudster send a WhatsApp/SMS threat, fake warrant, or RBI notice before or after the call? Upload it for Gemini Vision inspection.
              </p>
            </div>

            <input
              ref={msgFileInputRef}
              id="step2-msg-upload"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => handleReadUploadedFile(e, 'message')}
              className="sr-only"
            />

            {!messageScreenshot ? (
              <label
                htmlFor="step2-msg-upload"
                className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-700 bg-[#080E1A] px-4 py-3 text-xs sm:text-sm text-slate-300 hover:border-amber-500/60 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <ImagePlus className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>Choose Before/After WhatsApp, SMS, or Notice Screenshot</span>
                </span>
                <span className="text-xs font-semibold text-amber-400 shrink-0">Upload</span>
              </label>
            ) : (
              <div className="space-y-3 rounded-xl border border-slate-700 bg-[#080E1A] p-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={messageScreenshot.previewUrl}
                      alt="Before/after message screenshot preview"
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 shrink-0 rounded-lg border border-slate-700 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-100">
                        {messageScreenshot.name}
                      </p>
                      <p className="text-xs text-slate-400 tabular-nums">
                        {formatBytes(messageScreenshot.sizeBytes)} · {messageScreenshot.capturedAtDisplay}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isAnalyzingMessageImg}
                      onClick={handleRunMessageVision}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {isAnalyzingMessageImg ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>Analyzing...</span>
                        </>
                      ) : (
                        <>
                          <SearchCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Analyze with Gemini Vision</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMessageScreenshot(null);
                        setMessageImgAnalysis(null);
                        if (msgFileInputRef.current) msgFileInputRef.current.value = '';
                      }}
                      aria-label="Remove message screenshot"
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {messageImgAnalysisError && (
                  <p role="alert" className="text-xs text-red-300">
                    {messageImgAnalysisError}
                  </p>
                )}

                {messageImgAnalysis && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-950/25 p-3 space-y-1.5">
                    <p className="text-xs font-bold text-amber-300">
                      {messageImgAnalysis.threatLevel} · {messageImgAnalysis.scamType}
                    </p>
                    <p className="text-sm text-slate-100">{messageImgAnalysis.verdict}</p>
                  </div>
                )}
              </div>
            )}

            {messageImageError && (
              <p role="alert" className="text-xs text-red-300">
                {messageImageError}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-[#0A1120] px-4 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Step 1</span>
            </button>

            <button
              type="button"
              onClick={handleProceedToStep3}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
            >
              <span>Continue to Step 3: Complaint Draft</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 — PERMISSION & CYBERCRIME COMPLAINT DRAFT */}
      {step === 3 && (
        <div className="space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Step 3 — Permission &amp; Cybercrime Complaint Draft (1930 / cybercrime.gov.in)
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Review your evidence summary and grant explicit permission to compile your local complaint packet.
            </p>
          </div>

          {/* Evidence Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-800 bg-[#0A1120] p-4 text-xs">
            <div>
              <p className="text-slate-400">Caller Number / ID</p>
              <p className="mt-1 font-mono font-semibold text-slate-100 tabular-nums">
                {loggedCallers.length > 0
                  ? `${loggedCallers.length} logged (${loggedCallers[0].phoneNumber})`
                  : 'None entered'}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Photo / Screenshots</p>
              <p className="mt-1 font-semibold text-slate-100">
                {[
                  videoSnapshot ? 'Video snapshot' : null,
                  messageScreenshot ? 'Message screenshot' : null,
                ]
                  .filter(Boolean)
                  .join(' + ') || 'None attached'}
              </p>
            </div>
            <div>
              <p className="text-slate-400">AI &amp; Step 1 Red Flags</p>
              <p className="mt-1 font-semibold text-amber-300 tabular-nums">
                {yesCount} Step-1 flags ·{' '}
                {(videoAnalysis?.psychologicalHooks.length ?? 0) +
                  (messageImgAnalysis?.psychologicalHooks.length ?? 0)}{' '}
                Vision hooks
              </p>
            </div>
          </div>

          {/* Explicit User Permission Consent */}
          <div className="rounded-xl border border-amber-500/40 bg-[#0A1120] p-4 space-y-4">
            <label className="flex min-h-[44px] cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={permissionGranted}
                onChange={(e) => setPermissionGranted(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 rounded border-slate-600 bg-slate-900 text-amber-500 focus:ring-amber-500"
              />
              <span className="text-sm leading-relaxed text-slate-100">
                Do you give permission to compile your entered caller number, uploaded photo/screenshots, and AI red-flag findings into a Cybercrime complaint packet for 1930 / cybercrime.gov.in?
              </span>
            </label>

            <button
              type="button"
              disabled={!permissionGranted}
              onClick={handleGenerateDraft}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45 transition-colors"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Generate Cybercrime Complaint Draft</span>
            </button>
          </div>

          {complaintDraft && (
            <div className="rounded-xl border border-slate-700 bg-[#080E1A] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Cybercrime Complaint Packet Ready</span>
                </p>

                <div className="flex flex-wrap gap-2">
                  {videoSnapshot && (
                    <button
                      type="button"
                      onClick={() => handleSaveImageFile(videoSnapshot)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
                    >
                      <ImageIcon className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      <span>Save Call Photo</span>
                    </button>
                  )}
                  {messageScreenshot && (
                    <button
                      type="button"
                      onClick={() => handleSaveImageFile(messageScreenshot)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
                    >
                      <ImageIcon className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      <span>Save Message Image</span>
                    </button>
                  )}
                </div>
              </div>

              <pre className="max-h-72 overflow-auto rounded-lg border border-slate-800 bg-[#050912] p-3.5 font-mono text-xs leading-relaxed text-slate-200 whitespace-pre-wrap">
                {complaintDraft}
              </pre>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyDraft}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors"
                >
                  {draftCopied ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-300">Copied Draft</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Copy Draft</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadDraft}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors"
                >
                  <Download className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <span>Download .txt</span>
                </button>

                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
                >
                  <span>Open cybercrime.gov.in</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href="tel:1930"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-red-500 transition-colors"
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  <span>Call 1930</span>
                </a>
              </div>

              <p className="text-xs text-slate-400">
                Note: For your security, you complete the final official submission directly on cybercrime.gov.in using your own OTP login.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-[#0A1120] px-4 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Step 2</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
