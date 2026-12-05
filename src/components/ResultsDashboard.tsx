import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  MessageSquareQuote,
  PhoneCall,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { AnalysisResult, ThreatLevel } from '../types';

interface ResultsDashboardProps {
  result: AnalysisResult;
}

const THREAT_STYLES: Record<
  ThreatLevel,
  {
    badgeLabel: string;
    containerClass: string;
    badgeTextClass: string;
    iconBgClass: string;
    Icon: typeof ShieldAlert;
  }
> = {
  HIGH_RISK: {
    badgeLabel: 'HIGH RISK — Stop Immediately',
    containerClass: 'border-red-500/60 bg-red-950/35',
    badgeTextClass: 'text-red-300',
    iconBgClass: 'bg-red-500/15 text-red-400 border-red-500/30',
    Icon: ShieldAlert,
  },
  CAUTION: {
    badgeLabel: 'CAUTION — Verify Independently',
    containerClass: 'border-amber-500/60 bg-amber-950/30',
    badgeTextClass: 'text-amber-300',
    iconBgClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    Icon: AlertTriangle,
  },
  LIKELY_SAFE: {
    badgeLabel: 'LIKELY SAFE — No Coercion Hooks Found',
    containerClass: 'border-emerald-500/50 bg-emerald-950/25',
    badgeTextClass: 'text-emerald-300',
    iconBgClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    Icon: ShieldCheck,
  },
};

export function ResultsDashboard({ result }: ResultsDashboardProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const style = THREAT_STYLES[result.threatLevel] ?? THREAT_STYLES.CAUTION;
  const ThreatIcon = style.Icon;

  async function handleCopyScript(text: string, index: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      window.setTimeout(() => {
        setCopiedIndex((prev) => (prev === index ? null : prev));
      }, 2000);
    } catch {
      // Clipboard API fallback not needed in modern HTTPS contexts; fail silently
    }
  }

  return (
    <section
      aria-labelledby="results-heading"
      className="mt-10 space-y-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-3">
        <h2
          id="results-heading"
          className="text-xl sm:text-2xl font-bold text-slate-100"
        >
          Hook Breakdown Report
        </h2>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>{result.scamType}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {result.psychologicalHooks.length}{' '}
            {result.psychologicalHooks.length === 1 ? 'hook' : 'hooks'} detected
          </span>
        </div>
      </div>

      {/* 1. Threat Level Verdict Card */}
      <div
        role="status"
        className={`rounded-2xl border p-5 sm:p-6 ${style.containerClass}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div
            className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${style.iconBgClass}`}
          >
            <ThreatIcon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className={`text-sm font-bold tracking-wide ${style.badgeTextClass}`}>
              {style.badgeLabel}
            </p>
            <p className="mt-1.5 text-base sm:text-lg font-medium leading-relaxed text-slate-100">
              {result.verdict}
            </p>
          </div>
        </div>
      </div>

      {/* 2. Detected Psychological Hooks */}
      <div className="rounded-2xl border border-slate-800 bg-[#0F182B] p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <MessageSquareQuote
            className="h-5 w-5 text-amber-400 shrink-0"
            aria-hidden="true"
          />
          <h3 className="text-lg font-semibold text-slate-100">
            Detected Psychological Hooks
          </h3>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          Specific manipulation tactics and exact phrases used to trigger panic or compliance.
        </p>

        {result.psychologicalHooks.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {result.psychologicalHooks.map((hook, idx) => (
              <article
                key={`${hook.tactic}-${idx}`}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0A1120] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-amber-300">
                      {hook.tactic}
                    </h4>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      0{idx + 1}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {hook.explanation}
                  </p>
                </div>
                {hook.exactQuote && (
                  <blockquote className="mt-3 rounded-lg border border-slate-800/90 bg-[#070C17] px-3 py-2.5 font-mono text-xs leading-relaxed text-slate-200">
                    “{hook.exactQuote}”
                  </blockquote>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-sm text-emerald-200">
            No psychological coercion tactics (artificial urgency, secrecy demands, or arrest threats) were found in this message. Still verify independently via official apps before clicking links.
          </div>
        )}
      </div>

      {/* 3. Reality Check (Indian Law & Procedure) */}
      <div className="rounded-2xl border border-slate-800 bg-[#0F182B] p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <Scale className="h-5 w-5 text-amber-400 shrink-0" aria-hidden="true" />
          <h3 className="text-lg font-semibold text-slate-100">
            Reality Check: Indian Law &amp; Procedure
          </h3>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          How genuine Indian police, CBI, Customs, and RBI procedures compare to these claims.
        </p>

        <div className="mt-5 divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#0A1120]">
          {result.realityCheck.map((item, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4"
            >
              <div className="md:col-span-5">
                <p className="text-xs font-medium text-slate-400">
                  Claim / Pattern
                </p>
                <p className="mt-1 text-sm font-medium text-slate-200">
                  {item.claim}
                </p>
              </div>
              <div className="md:col-span-7">
                <p className="text-xs font-medium text-amber-400">
                  Legal &amp; Official Reality
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">
                  {item.legalReality}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Action Script & Emergency Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0F182B] p-5 sm:p-6">
          <h3 className="text-lg font-semibold text-slate-100">
            What To Say Right Now
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Read one of these calm lines aloud or paste it into chat before hanging up.
          </p>

          <div className="mt-4 space-y-3">
            {result.actionScript.map((script, idx) => {
              const isCopied = copiedIndex === idx;
              return (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0A1120] p-4"
                >
                  <p className="text-sm leading-relaxed text-slate-100">
                    “{script}”
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyScript(script, idx)}
                    className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span className="text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0F182B] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-100">
              Immediate Safety Checklist
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Follow these steps in order to protect your money and peace of mind.
            </p>

            <ol className="mt-4 space-y-3">
              {result.emergencyChecklist.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-amber-500/40 bg-amber-500/10 font-mono text-xs font-semibold text-amber-300 tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-slate-200">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-6 border-t border-slate-800 pt-4 flex flex-wrap gap-3">
            <a
              href="tel:1930"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>Dial 1930 Helpline</span>
            </a>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0A1120] px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>cybercrime.gov.in</span>
            </a>
            <a
              href="https://sancharsaathi.gov.in/sfc"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0A1120] px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>Chakshu</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
