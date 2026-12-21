import React, { useState } from 'react';
import { AlertCircle, Phone, X } from 'lucide-react';

const EmergencyBanner = () => {
  const [minimized, setMinimized] = useState(false);

  if (minimized) {
    return (
      <div className="no-print bg-triage-emergencyBg border-b border-triage-emergencyBorder text-triage-emergency px-4 py-1.5 text-xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <span className="font-medium">
            Emergency symptoms? Call 911 or 112 instead of joining the clinic queue.
          </span>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="underline hover:no-underline shrink-0 font-medium"
          >
            Show details
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="no-print bg-triage-emergencyBg border-b border-triage-emergencyBorder text-ink px-4 py-2.5">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
        <div className="flex items-start sm:items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-triage-emergency shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-[13px] leading-snug text-ink-secondary">
            <span className="font-semibold text-triage-emergency">Medical emergency: </span>
            For severe chest pain, heavy bleeding, trouble breathing, or stroke symptoms, skip the queue and go straight to emergency care.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 pl-6 sm:pl-0">
          <a
            href="tel:911"
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-triage-emergency hover:bg-red-800 text-white text-xs font-medium rounded-control transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call 911 / 112</span>
          </a>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            className="p-1 text-ink-muted hover:text-ink rounded-control transition-colors"
            aria-label="Minimize emergency notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmergencyBanner;
