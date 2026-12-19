import React, { useState } from 'react';
import { AlertTriangle, PhoneCall, X } from 'lucide-react';

const EmergencyBanner = () => {
  const [minimized, setMinimized] = useState(false);

  if (minimized) {
    return (
      <div className="bg-red-600 text-white px-4 py-1.5 text-xs flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-red-200 animate-pulse" />
          <span className="font-semibold">EMERGENCY PROTOCOL ACTIVE</span>
          <span className="hidden sm:inline text-red-100">| Dial 911 or visit ER for life-threatening conditions</span>
        </div>
        <button
          onClick={() => setMinimized(false)}
          className="text-xs underline hover:text-red-200 ml-3"
        >
          Expand Notice
        </button>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-red-700 via-red-600 to-rose-700 text-white py-2.5 px-4 shadow-md border-b border-red-500/30">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5 text-sm">
        <div className="flex items-center gap-3">
          <span className="p-1.5 bg-red-800/80 rounded-full emergency-pulse">
            <AlertTriangle className="w-4 h-4 text-amber-300" />
          </span>
          <div>
            <span className="font-bold tracking-wide uppercase text-xs bg-red-900/60 px-2 py-0.5 rounded mr-2">
              Clinical Emergency Warning
            </span>
            <span className="text-red-50 text-xs sm:text-sm">
              Severe chest pain, heavy bleeding, stroke signs, or breathing distress? <strong>Do not wait for standard queues.</strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <a
            href="tel:911"
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-white text-red-700 text-xs font-bold rounded-full hover:bg-red-50 transition shadow-sm"
          >
            <PhoneCall className="w-3 h-3 text-red-600" />
            <span>Call 911 / ER</span>
          </a>
          <button
            onClick={() => setMinimized(true)}
            className="text-red-200 hover:text-white p-1 rounded hover:bg-red-800/40"
            title="Minimize banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmergencyBanner;
