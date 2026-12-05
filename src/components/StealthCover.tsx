import { useEffect } from 'react';
import { EyeOff } from 'lucide-react';

interface StealthCoverProps {
  isOpen: boolean;
  onClose: () => void;
}

const HOUSEHOLD_EXPENSES = [
  { item: 'Electricity & Water Utility', category: 'Utilities', amount: '2,480.00', status: 'Paid' },
  { item: 'Broadband Fiber Plan', category: 'Internet', amount: '999.00', status: 'Paid' },
  { item: 'Monthly Groceries & Dairy', category: 'Household', amount: '6,840.00', status: 'Pending' },
  { item: 'Cooking Gas Refill', category: 'Utilities', amount: '903.00', status: 'Scheduled' },
  { item: 'Society Maintenance', category: 'Housing', amount: '3,200.00', status: 'Paid' },
];

export function StealthCover({ isOpen, onClose }: StealthCoverProps) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stealth cover screen"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-50 text-slate-900"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Household Budget Notes — December 2026
            </h1>
            <p className="text-xs text-slate-500">
              Personal monthly expense tracker · Offline view
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            <EyeOff className="h-4 w-4" aria-hidden="true" />
            <span>Exit Stealth Cover (Esc)</span>
          </button>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-100 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Amount (INR)</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {HOUSEHOLD_EXPENSES.map((row) => (
                <tr key={row.item}>
                  <td className="px-4 py-3 font-medium text-slate-800">{row.item}</td>
                  <td className="px-4 py-3 text-slate-500">{row.category}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                    {row.amount}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-800">Reminders</h2>
          <ul className="mt-2 list-disc pl-5 text-sm text-slate-600 space-y-1">
            <li>Review electricity meter reading before Friday evening.</li>
            <li>Order weekly vegetables and pharmacy essentials.</li>
            <li>Update society maintenance receipt in folder.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
