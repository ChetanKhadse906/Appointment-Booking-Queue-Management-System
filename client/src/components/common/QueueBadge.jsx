import React from 'react';
import { AlertCircle, AlertTriangle, Clock, CheckCircle2, UserCheck, Flame } from 'lucide-react';

export const PriorityBadge = ({ priority }) => {
  switch (priority) {
    case 'emergency':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-full bg-red-100 text-red-800 border border-red-300 emergency-pulse">
          <Flame className="w-3.5 h-3.5 text-red-600 animate-pulse" />
          EMERGENCY
        </span>
      );
    case 'urgent':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-900 border border-amber-300">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          Urgent (Clinical)
        </span>
      );
    case 'standard':
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-700 border border-slate-200">
          Standard
        </span>
      );
  }
};

export const StatusBadge = ({ status }) => {
  switch (status) {
    case 'waiting':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full bg-blue-50 text-blue-700 border border-blue-200">
          <Clock className="w-3 h-3 text-blue-500" />
          Waiting
        </span>
      );
    case 'called':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
          <UserCheck className="w-3.5 h-3.5 text-amber-600" />
          Called to Room
        </span>
      );
    case 'in_progress':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-teal-100 text-teal-800 border border-teal-300">
          <span className="w-2 h-2 rounded-full bg-teal-500 animate-ping mr-0.5"></span>
          In Consultation
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          Completed
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-500 border border-slate-200">
          Cancelled
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
          {status}
        </span>
      );
  }
};
