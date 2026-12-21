import React, { useState, useRef, useEffect } from 'react';
import { Send, X, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const AIAssistantModal = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello. I can help you find the right clinic department, explain how booking and check-in work, or answer questions about queue priority.\n\nI do not provide medical diagnoses or treatment advice. For urgent or life-threatening symptoms, alert clinic staff or call 911 / 112.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!isOpen) return null;

  const handleSend = async (queryText = null) => {
    const textToSend = queryText || input;
    if (!textToSend.trim() || loading) return;

    const userMessage = { role: 'user', content: textToSend };
    setMessages((prev) => [...prev, userMessage]);
    if (!queryText) setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', { prompt: textToSend });
      if (res.data.success) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: res.data.response },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'The guide is temporarily offline. You can book a visit from the navigation bar, track your live token on the queue page, or speak with the front desk.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const sampleQuestions = [
    'How do I book a visit?',
    'What does Urgent priority mean?',
    'Which departments are open today?',
    'How is my wait time estimated?',
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clinic-guide-title"
    >
      <div className="w-full max-w-md bg-surface h-full border-l border-line shadow-xl flex flex-col">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between">
          <div>
            <h2 id="clinic-guide-title" className="text-base font-semibold text-ink">
              Clinic guide
            </h2>
            <p className="text-xs text-ink-muted">
              Departments, booking steps, and queue policies
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-control text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
            aria-label="Close clinic guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-subtle border-b border-line px-5 py-2.5 flex items-start gap-2.5 text-xs text-ink-secondary">
          <AlertCircle className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            For navigation and clinic information only. Speak to a clinician for medical concerns.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-canvas">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] px-4 py-3 rounded-panel text-sm leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-wayfinding-600 text-white'
                    : 'bg-surface text-ink border border-line'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-surface border border-line px-4 py-2.5 rounded-panel text-sm text-ink-muted">
                Checking clinic information...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="px-4 py-2.5 bg-surface border-t border-line flex gap-2 overflow-x-auto">
          {sampleQuestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleSend(q)}
              className="px-3 py-1.5 bg-canvas hover:bg-wayfinding-50 hover:text-wayfinding-700 hover:border-wayfinding-200 text-ink-secondary text-xs font-medium rounded-control whitespace-nowrap border border-line shrink-0 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="p-4 bg-surface border-t border-line">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about departments, hours, or check-in"
              className="cf-input flex-1"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="cf-btn-primary px-4 py-2.5"
              aria-label="Send question"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AIAssistantModal;
