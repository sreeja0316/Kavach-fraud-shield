import { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  FileText,
  ImagePlus,
  Loader2,
  PhoneCall,
  SearchCheck,
  X,
} from 'lucide-react';
import { DEMO_SCENARIOS } from '../data/scenarios';
import type { AnalysisResult, UploadedImage } from '../types';
import { formatBytes, formatIndianTimestamp } from '../utils/demoFrame';
import { ResultsDashboard } from './ResultsDashboard';

const MAX_IMAGE_BYTES = 7 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export function MessageAnalyzerView() {
  const [inputText, setInputText] = useState('');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  // Integrated 1930 Complaint Drafting
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [complaintDraft, setComplaintDraft] = useState<string | null>(null);
  const [draftCopied, setDraftCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);

  function handleSelectScenario(scenarioId: string) {
    const scenario = DEMO_SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) return;
    setSelectedScenarioId(scenario.id);
    setInputText(scenario.transcript);
    setErrorMsg(null);
  }

  function handleClearAll() {
    setInputText('');
    setSelectedScenarioId(null);
    setUploadedImage(null);
    setErrorMsg(null);
    setResult(null);
    setComplaintDraft(null);
    setPermissionGranted(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleImageSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrorMsg('Please upload a PNG, JPG, or WebP screenshot.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMsg('Screenshot must be smaller than 7 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        setErrorMsg('Could not read the selected image file.');
        return;
      }
      setUploadedImage({
        name: file.name,
        mimeType: file.type,
        data: dataUrl.slice(commaIdx + 1),
        previewUrl: dataUrl,
        sizeBytes: file.size,
        source: 'upload',
        capturedAtDisplay: formatIndianTimestamp(new Date()),
      });
      setErrorMsg(null);
    };
    reader.onerror = () => {
      setErrorMsg('Failed to read image file. Please try another screenshot.');
    };
    reader.readAsDataURL(file);
  }

  async function handleAnalyze(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed && !uploadedImage) {
      setErrorMsg(
        'Paste a suspicious SMS, WhatsApp message, email, or fake notice, or upload a screenshot.'
      );
      return;
    }

    setIsAnalyzing(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          image: uploadedImage
            ? { mimeType: uploadedImage.mimeType, data: uploadedImage.data }
            : undefined,
        }),
      });

      const payload = (await response.json()) as AnalysisResult & { error?: string };
      if (!response.ok) {
        setErrorMsg(payload.error || 'Could not complete analysis. Please try again.');
        return;
      }

      setResult(payload);
      window.setTimeout(() => {
        resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch {
      setErrorMsg(
        'Network error while contacting the analyzer. If you are being threatened right now, do not pay and dial 1930.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleGenerateComplaintDraft() {
    if (!permissionGranted) return;

    const generatedAt = formatIndianTimestamp(new Date());
    const hooksLines =
      result && result.psychologicalHooks.length > 0
        ? result.psychologicalHooks
            .map(
              (h, i) =>
                `  ${i + 1}. ${h.tactic}: ${h.explanation}${
                  h.exactQuote ? ` [Quote: "${h.exactQuote}"]` : ''
                }`
            )
            .join('\n')
        : '  Not analyzed or no coercion hooks flagged.';

    const draft = [
      '====================================================================',
      'CYBERCRIME COMPLAINT DRAFT — MESSAGE / NOTICE / EMAIL',
      'Compiled locally via Kavach with explicit user permission',
      `Draft Generated: ${generatedAt}`,
      '====================================================================',
      '',
      '1. INCIDENT CHANNEL',
      '   Suspicious SMS, WhatsApp Message, Email, or Fake Legal/RBI Notice',
      '',
      '2. PASTED MESSAGE / NOTICE TEXT',
      `   ${inputText.trim() || 'Screenshot provided (see section 3).'}`,
      '',
      '3. ATTACHED SCREENSHOT EVIDENCE',
      uploadedImage
        ? `   File: ${uploadedImage.name} (${uploadedImage.mimeType}, ${formatBytes(
            uploadedImage.sizeBytes
          )})`
        : '   No screenshot attached.',
      '',
      '4. KAVACH AI HOOK ANALYSIS FINDINGS',
      result
        ? `   Verdict: ${result.threatLevel} — ${result.scamType}: ${result.verdict}`
        : '   Pending AI Hook analysis.',
      '   Detected Hooks:',
      hooksLines,
      '',
      '5. SUBMISSION INSTRUCTIONS',
      '   - National Cyber Crime Helpline: Call 1930 (24x7)',
      '   - Portal: https://cybercrime.gov.in (Complete filing via your own OTP login)',
      '   - Fraud SMS/Call Reporting: https://sancharsaathi.gov.in/sfc (Chakshu)',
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
    link.download = `kavach-message-complaint-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const hasContent = Boolean(inputText.trim() || uploadedImage || result);

  return (
    <div className="mt-6 space-y-8">
      <section
        aria-labelledby="message-analyzer-heading"
        className="rounded-2xl border border-slate-800 bg-[#0F182B] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-amber-400">
              Dedicated AI Hook &amp; Notice Scanner
            </p>
            <h2
              id="message-analyzer-heading"
              className="mt-0.5 text-lg font-semibold text-slate-100"
            >
              Message, Notice or Email Analyzer
            </h2>
          </div>

          {hasContent && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* 1-Click Realistic Demo Scenarios */}
        <div className="mt-4">
          <p className="text-xs font-medium text-slate-400">
            Test with a realistic Indian scam or safe baseline (1-click auto-fill):
          </p>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DEMO_SCENARIOS.map((scenario) => {
              const isSelected = selectedScenarioId === scenario.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => handleSelectScenario(scenario.id)}
                  className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    isSelected
                      ? 'border-amber-500/80 bg-amber-500/15 text-amber-200'
                      : 'border-slate-800 bg-[#0A1120] text-slate-200 hover:border-slate-700 hover:bg-[#131F38]'
                  }`}
                >
                  <span className="truncate">{scenario.shortLabel}</span>
                  <span
                    className={`shrink-0 text-[11px] ${
                      isSelected ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {scenario.category}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleAnalyze} className="mt-4 space-y-4">
          <div>
            <label htmlFor="message-notice-input" className="sr-only">
              Paste suspicious SMS, WhatsApp message, email, or fake notice
            </label>
            <textarea
              id="message-notice-input"
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                if (selectedScenarioId) setSelectedScenarioId(null);
              }}
              placeholder="Paste the suspicious SMS, WhatsApp message, email, or fake FIR/RBI notice text here..."
              rows={6}
              maxLength={15000}
              className="w-full rounded-xl border border-slate-700/80 bg-[#080E1A] p-4 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            />
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
              <span>Supports English, Hinglish, or regional language text</span>
              <span className="tabular-nums">{inputText.length} / 15,000</span>
            </div>
          </div>

          <div>
            <input
              ref={fileInputRef}
              id="message-screenshot-upload"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleImageSelect}
              className="sr-only"
            />

            {!uploadedImage ? (
              <label
                htmlFor="message-screenshot-upload"
                className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-700 bg-[#0A1120] px-4 py-3 text-sm text-slate-300 hover:border-amber-500/60 hover:bg-[#101B30] transition-colors"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ImagePlus className="h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
                  <span className="truncate">
                    Upload screenshot of fake FIR, warrant, email, or WhatsApp notice (optional)
                  </span>
                </span>
                <span className="shrink-0 text-xs font-medium text-amber-400">
                  Choose Image
                </span>
              </label>
            ) : (
              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-700 bg-[#0A1120] p-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={uploadedImage.previewUrl}
                    alt="Uploaded suspicious notice preview"
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 shrink-0 rounded-lg border border-slate-700 object-cover bg-slate-900"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-100">
                      {uploadedImage.name}
                    </p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {formatBytes(uploadedImage.sizeBytes)} · Ready to analyze
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUploadedImage(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  aria-label="Remove uploaded screenshot"
                  className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-500/50 bg-red-950/40 p-3.5 text-sm text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isAnalyzing}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-6 py-3 text-base font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-65 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Checking coercion hooks &amp; Indian legal rules...</span>
              </>
            ) : (
              <>
                <SearchCheck className="h-5 w-5" aria-hidden="true" />
                <span>Analyze Scam Hooks</span>
              </>
            )}
          </button>
        </form>
      </section>

      <div ref={resultsAnchorRef} className="scroll-mt-20">
        {isAnalyzing && (
          <section
            aria-label="Analyzing content"
            className="rounded-2xl border border-slate-800 bg-[#0F182B] p-6 space-y-4 animate-pulse"
          >
            <div className="h-6 w-56 rounded bg-slate-800" />
            <div className="h-20 w-full rounded-xl bg-slate-800/80" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-32 rounded-xl bg-slate-800/70" />
              <div className="h-32 rounded-xl bg-slate-800/70" />
            </div>
          </section>
        )}

        {!isAnalyzing && result && (
          <div className="space-y-6">
            <ResultsDashboard result={result} />

            {/* Integrated 1930 Complaint Drafting for Message, Notice or Email */}
            <section className="rounded-2xl border border-slate-800 bg-[#0F182B] p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-100">
                  1930 / cybercrime.gov.in Complaint Draft
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Compile this analyzed message/notice and detected AI hooks into a ready-to-file Cybercrime complaint draft.
                </p>
              </div>

              <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-[#0A1120] p-3.5">
                <input
                  type="checkbox"
                  checked={permissionGranted}
                  onChange={(e) => setPermissionGranted(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-slate-600 bg-slate-900 text-amber-500 focus:ring-amber-500"
                />
                <span className="text-sm leading-relaxed text-slate-200">
                  Do you give permission to compile your pasted message, uploaded screenshot, and AI red-flag findings into a Cybercrime complaint packet for 1930 / cybercrime.gov.in?
                </span>
              </label>

              <button
                type="button"
                disabled={!permissionGranted}
                onClick={handleGenerateComplaintDraft}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45 transition-colors"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Prepare 1930 Complaint Draft</span>
              </button>

              {complaintDraft && (
                <div className="rounded-xl border border-slate-700 bg-[#080E1A] p-4 space-y-3">
                  <pre className="max-h-72 overflow-auto rounded-lg border border-slate-800 bg-[#050912] p-3.5 font-mono text-xs leading-relaxed text-slate-200 whitespace-pre-wrap">
                    {complaintDraft}
                  </pre>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleCopyDraft}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-100 hover:bg-slate-700"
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
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-100 hover:bg-slate-700"
                    >
                      <Download className="h-4 w-4 text-amber-400" aria-hidden="true" />
                      <span>Download .txt</span>
                    </button>

                    <a
                      href="https://cybercrime.gov.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-amber-400"
                    >
                      <span>Open cybercrime.gov.in</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>

                    <a
                      href="tel:1930"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-red-500"
                    >
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                      <span>Call 1930</span>
                    </a>
                  </div>

                  <p className="text-xs text-slate-400">
                    Note: Complete final submission directly on cybercrime.gov.in using your own OTP login.
                  </p>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
