import { Eye, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  stealthCoverOpen: boolean;
  onToggleStealthCover: () => void;
}

export function Header({ stealthCoverOpen, onToggleStealthCover }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#080E1A]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-8 px-4 sm:px-6">
        <a
          href="#top"
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md px-1"
        >
          <ShieldCheck className="h-5 w-5 text-amber-400 shrink-0" aria-hidden="true" />
          <span>Kavach</span>
        </a>

        <nav
          aria-label="Helpline shortcuts"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
        >
          <a
            href="tel:1930"
            className="hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            1930 Helpline
          </a>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            cybercrime.gov.in
          </a>
          <a
            href="https://sancharsaathi.gov.in/sfc"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Chakshu
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={stealthCoverOpen}
            onClick={onToggleStealthCover}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Eye className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>Stealth Cover</span>
          </button>
        </div>
      </div>
    </header>
  );
}
