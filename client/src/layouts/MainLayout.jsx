import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import EmergencyBanner from '../components/common/EmergencyBanner';
import AIAssistantModal from '../components/common/AIAssistantModal';
import { Sparkles } from 'lucide-react';

const MainLayout = () => {
  const [isAIOpen, setIsAIOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Emergency safety alert banner */}
      <EmergencyBanner />

      {/* Main navigation */}
      <Navbar onOpenAI={() => setIsAIOpen(true)} />

      {/* Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <Footer />

      {/* Floating AI Assistant Trigger */}
      <button
        onClick={() => setIsAIOpen(true)}
        className="fixed bottom-6 right-6 z-40 bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white p-3.5 rounded-full shadow-lg hover:shadow-teal-600/40 hover:scale-105 transition-all flex items-center gap-2 group"
        title="Ask CareFlow AI Assistant"
      >
        <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
        <span className="text-xs font-bold pr-1 hidden sm:inline">Ask AI Guide</span>
      </button>

      {/* AI Assistant Modal */}
      <AIAssistantModal isOpen={isAIOpen} onClose={() => setIsAIOpen(false)} />
    </div>
  );
};

export default MainLayout;
