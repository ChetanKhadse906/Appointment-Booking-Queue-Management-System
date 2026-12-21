import React from 'react';

export const PriorityBadge = ({ priority }) => {
  switch (priority) {
    case 'emergency':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-control bg-triage-emergencyBg text-triage-emergency border border-triage-emergencyBorder">
          <span className="w-1.5 h-1.5 rounded-full bg-triage-emergency" aria-hidden="true" />
          Emergency
        </span>
      );
    case 'urgent':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-control bg-triage-urgentBg text-triage-urgent border border-triage-urgentBorder">
          <span className="w-1.5 h-1.5 rounded-full bg-triage-urgent" aria-hidden="true" />
          Urgent
        </span>
      );
    case 'standard':
    default:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-control bg-subtle text-ink-secondary border border-line">
          Standard
        </span>
      );
  }
};

export const StatusBadge = ({ status }) => {
  switch (status) {
    case 'waiting':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-control bg-wayfinding-50 text-wayfinding-700 border border-wayfinding-200">
          Waiting
        </span>
      );
    case 'called':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-control bg-triage-urgentBg text-triage-urgent border border-triage-urgentBorder">
          <span className="w-1.5 h-1.5 rounded-full bg-triage-urgent" aria-hidden="true" />
          Called to room
        </span>
      );
    case 'in_progress':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-control bg-clear-bg text-clear border border-clear-border">
          <span className="w-1.5 h-1.5 rounded-full bg-clear" aria-hidden="true" />
          In consultation
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-control bg-clear-bg text-clear border border-clear-border">
          Completed
        </span>
      );
    case 'checked_in':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-control bg-wayfinding-50 text-wayfinding-700 border border-wayfinding-200">
          Checked in
        </span>
      );
    case 'confirmed':
    case 'booked':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-control bg-surface text-ink-secondary border border-line-strong">
          Confirmed
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-control bg-subtle text-ink-muted border border-line">
          Cancelled
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-control bg-subtle text-ink-secondary border border-line capitalize">
          {status}
        </span>
      );
  }
};
