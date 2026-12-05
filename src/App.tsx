import { useState } from 'react';
import {
  ExternalLink,
  FileWarning,
  Phone,
  PhoneCall,
  Shield,
  Video,
} from 'lucide-react';
import { Header } from './components/Header';
import { LiveCallWizard } from './components/LiveCallWizard';
import { MessageAnalyzerView } from './components/MessageAnalyzerView';
import { StealthCover } from './components/StealthCover';
import type { LiveCallSubType, PrimaryMode } from './types';

export default function App() {
  const [primaryMode, setPrimaryMode] = useState<PrimaryMode>('live-call');
  const [callSubType, setCallSubType] = useState<LiveCallSubType>('video');
  const [stealthCoverOpen, setStealthCoverOpen] = useState(false);

  return (
    <div id="top" className="min-h-screen bg-[#080E1A] text-slate-100 flex flex-col">
      <StealthCover
        isOpen={stealthCoverOpen}
        onClose={() => setStealthCoverOpen(false)}
      />

      <Header
        stealthCoverOpen={stealthCoverOpen}
        onToggleStealthCover={() => setStealthCoverOpen((prev) => !prev)}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 pt-7 pb-14">
        {/* Hero & Quick Panic Check */}
        <section className="max-w-4xl">
          <p className="text-xs sm:text-sm font-medium text-amber-400">
            Kavach · Digital Arrest &amp; Coercion Shield
          </p>
          <h1
            className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight text-slate-50 leading-[1.18]"
            style={{ textWrap: 'balance' }}
          >
            Are you on a call with &lsquo;Police&rsquo;, &lsquo;CBI&rsquo;, or &lsquo;Customs&rsquo; right now?
          </h1>
          <p className="mt-2.5 text-base sm:text-lg font-semibold text-amber-300">
            Pause. Check before you pay or share anything.
          </p>
        </section>

        {/* Compact Helpline Bar */}
        <section
          aria-label="Official Indian Cybercrime Helplines"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0F182B] px-4 py-3 text-xs sm:text-sm"
        >
          <div className="flex items-center gap-2 text-slate-300">
            <Shield className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="font-medium text-slate-200">Official India Reporting:</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href="tel:1930"
              className="inline-flex items-center gap-1.5 font-semibold text-amber-300 hover:underline tabular-nums whitespace-nowrap"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              <span>1930 Helpline</span>
            </a>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-slate-200 hover:text-amber-300 hover:underline whitespace-nowrap"
            >
              <span>cybercrime.gov.in</span>
              <ExternalLink className="h-3 w-3 text-slate-400" aria-hidden="true" />
            </a>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <a
              href="https://sancharsaathi.gov.in/sfc"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-slate-200 hover:text-amber-300 hover:underline whitespace-nowrap"
            >
              <span>Sanchar Saathi Chakshu</span>
              <ExternalLink className="h-3 w-3 text-slate-400" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* ONLY Two Clean Primary Cards */}
        <section aria-label="Choose how they contacted you" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {/* Primary Card 1: Live On-Call (Video Call & Voice Call) */}
            <div
              className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                primaryMode === 'live-call'
                  ? 'border-amber-500/80 bg-[#131E36]'
                  : 'border-slate-800 bg-[#0F182B] hover:border-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => setPrimaryMode('live-call')}
                className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                    <PhoneCall className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-amber-300">
                    {primaryMode === 'live-call' ? 'Active Flow' : 'Select'}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-semibold text-slate-100">
                  Live On-Call
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Someone claiming Police, CBI, Customs, TRAI, or RBI is on a live call with you right now.
                </p>
              </button>

              <div
                role="group"
                aria-label="Live On-Call type"
                className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-800/80 pt-3.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setPrimaryMode('live-call');
                    setCallSubType('video');
                  }}
                  aria-pressed={primaryMode === 'live-call' && callSubType === 'video'}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    primaryMode === 'live-call' && callSubType === 'video'
                      ? 'border-amber-400 bg-amber-500 text-slate-950'
                      : 'border-slate-700 bg-[#0A1120] text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Video className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Video Call</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPrimaryMode('live-call');
                    setCallSubType('voice');
                  }}
                  aria-pressed={primaryMode === 'live-call' && callSubType === 'voice'}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    primaryMode === 'live-call' && callSubType === 'voice'
                      ? 'border-amber-400 bg-amber-500 text-slate-950'
                      : 'border-slate-700 bg-[#0A1120] text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Voice Call</span>
                </button>
              </div>
            </div>

            {/* Primary Card 2: Message, Notice or Email */}
            <button
              type="button"
              onClick={() => setPrimaryMode('message-notice')}
              aria-pressed={primaryMode === 'message-notice'}
              className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                primaryMode === 'message-notice'
                  ? 'border-amber-500/80 bg-[#131E36]'
                  : 'border-slate-800 bg-[#0F182B] hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/70 text-amber-400">
                    <FileWarning className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      primaryMode === 'message-notice' ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {primaryMode === 'message-notice' ? 'Active Flow' : 'Select'}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-semibold text-slate-100">
                  Message, Notice or Email
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Paste suspicious SMS, WhatsApp messages, emails, or upload fake FIR/RBI notices for AI Hook analysis and 1930 complaint drafting.
                </p>
              </div>
              <p className="mt-4 border-t border-slate-800/80 pt-3.5 text-xs font-medium text-slate-300">
                Dedicated AI scanner · Text &amp; screenshot analysis
              </p>
            </button>
          </div>
        </section>

        {/* Active Guided Flow (Zero Repetition) */}
        {primaryMode === 'live-call' ? (
          <LiveCallWizard key={callSubType} callSubType={callSubType} />
        ) : (
          <MessageAnalyzerView />
        )}
      </main>

      <footer className="border-t border-slate-800/80 bg-[#080E1A] py-5">
        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-4 sm:px-6 text-xs text-slate-400">
          <p>Kavach: Digital Arrest &amp; Coercion Shield · India Cyber Safety Guide.</p>
          <p>Emergency: Dial 1930 or 112.</p>
        </div>
      </footer>
    </div>
  );
}
