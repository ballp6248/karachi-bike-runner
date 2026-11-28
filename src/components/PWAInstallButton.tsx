import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { canInstall, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (!canInstall) return null;

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={isIOS ? () => setShowIOSGuide((prev) => !prev) : () => void promptInstall()}
        className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-105 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer transition active:scale-[0.98]"
      >
        <Download className="w-4 h-4 stroke-[2.6]" />
        <span>Install Karachi Bike Runner App</span>
      </button>
      {showIOSGuide && (
        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-950 leading-snug text-center">
          In Safari, tap the <strong>Share</strong> button and select{' '}
          <strong>Add to Home Screen</strong>.
        </div>
      )}
    </div>
  );
};
