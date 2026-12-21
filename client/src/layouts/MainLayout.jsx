import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import EmergencyBanner from '../components/common/EmergencyBanner';
import AIAssistantModal from '../components/common/AIAssistantModal';
import { MessageSquareText } from 'lucide-react';

const MainLayout = () => {
  const [isAIOpen, setIsAIOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <EmergencyBanner />
      <Navbar onOpenAI={() => setIsAIOpen(true)} />

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />

      <button
        type="button"
        onClick={() => setIsAIOpen(true)}
        className="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 bg-ink hover:bg-wayfinding-700 text-ink-inverse text-sm font-medium rounded-full border border-ink/10 shadow-sm transition-colors"
        aria-label="Open clinic guide"
      >
        <MessageSquareText className="w-4 h-4" />
        <span className="hidden sm:inline">Clinic guide</span>
      </button>

      <AIAssistantModal isOpen={isAIOpen} onClose={() => setIsAIOpen(false)} />
    </div>
  );
};

export default MainLayout;
