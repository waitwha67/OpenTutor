/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { SubjectSelector, Subject, subjects } from './components/SubjectSelector';
import { ChatInterface } from './components/ChatInterface';
import { ChatMessage } from './services/gemini';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Plus, Trash2, Menu, X } from 'lucide-react';

export interface ChatSession {
  id: string;
  subjectId: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = localStorage.getItem('opentutor_sessions');
    return saved ? JSON.parse(saved) : [];
  });
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('opentutor_sessions', JSON.stringify(sessions));
  }, [sessions]);

  const activeSession = sessions.find(s => s.id === activeSessionId);
  const activeSubject = activeSession ? subjects.find(s => s.id === activeSession.subjectId) || subjects[7] : null;

  const handleSelectSubject = (subject: Subject) => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      subjectId: subject.id,
      title: `New ${subject.name} Chat`,
      messages: [{ role: 'model', content: `Hello! I'm your ${subject.name} tutor. How can I help you learn today?` }],
      updatedAt: Date.now(),
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setIsSidebarOpen(false);
  };

  const handleUpdateMessages = (updater: React.SetStateAction<ChatMessage[]>) => {
    setSessions(prev => prev.map(session => {
      if (session.id === activeSessionId) {
        const newMessages = typeof updater === 'function' ? updater(session.messages) : updater;
        
        let newTitle = session.title;
        if (session.messages.length === 1 && newMessages.length > 1) {
          const firstUserMsg = newMessages.find(m => m.role === 'user')?.content;
          if (firstUserMsg) {
            newTitle = firstUserMsg.slice(0, 30) + (firstUserMsg.length > 30 ? '...' : '');
          }
        }

        return { ...session, messages: newMessages, title: newTitle, updatedAt: Date.now() };
      }
      return session;
    }));
  };

  const handleDeleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSessions(prev => prev.filter(s => s.id !== id));
    if (activeSessionId === id) {
      setActiveSessionId(null);
    }
  };

  return (
    <div className="flex h-screen bg-[#f5f5f7] overflow-hidden font-sans text-slate-900">
      {/* Sidebar Overlay (Mobile) */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed md:static inset-y-0 left-0 z-50 w-72 glass-panel-strong border-r border-white/50 flex flex-col transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-4 border-b border-white/30 flex items-center justify-between">
          <h1 className="font-display font-bold text-xl tracking-tight text-slate-800">OpenTutor</h1>
          <button onClick={() => setIsSidebarOpen(false)} className="p-2 md:hidden text-slate-500 hover:bg-black/5 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4">
          <button 
            onClick={() => { setActiveSessionId(null); setIsSidebarOpen(false); }} 
            className="w-full py-2.5 px-4 bg-blue-500 text-white rounded-xl font-medium shadow-sm hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-2">Recent Chats</div>
          {sessions.map(session => (
            <div 
              key={session.id}
              onClick={() => { setActiveSessionId(session.id); setIsSidebarOpen(false); }}
              className={`w-full text-left p-3 rounded-xl transition-all cursor-pointer group flex items-start gap-3 ${activeSessionId === session.id ? 'bg-white shadow-sm border border-white/60' : 'hover:bg-white/50 border border-transparent'}`}
            >
              <MessageSquare className={`w-5 h-5 shrink-0 mt-0.5 ${activeSessionId === session.id ? 'text-blue-500' : 'text-slate-400'}`} />
              <div className="flex-1 min-w-0">
                <div className={`font-medium text-sm truncate ${activeSessionId === session.id ? 'text-slate-900' : 'text-slate-700'}`}>
                  {session.title}
                </div>
                <div className="text-xs text-slate-500 mt-1">{new Date(session.updatedAt).toLocaleDateString()}</div>
              </div>
              <button 
                onClick={(e) => handleDeleteSession(e, session.id)}
                className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-all shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {sessions.length === 0 && (
            <div className="text-center text-sm text-slate-500 py-8 px-4">
              No recent chats. Select a subject to start learning!
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 relative flex flex-col min-w-0">
        <AnimatePresence mode="wait">
          {!activeSession ? (
            <motion.div
              key="selector"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 overflow-y-auto"
            >
              <div className="md:hidden p-4 flex items-center">
                <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-black/5 rounded-full text-slate-600">
                  <Menu className="w-6 h-6" />
                </button>
              </div>
              <SubjectSelector onSelectSubject={handleSelectSubject} />
            </motion.div>
          ) : activeSubject ? (
            <motion.div
              key="chat"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col"
            >
              <ChatInterface 
                subject={activeSubject} 
                messages={activeSession.messages}
                setMessages={handleUpdateMessages}
                onBack={() => setActiveSessionId(null)} 
                onMenuClick={() => setIsSidebarOpen(true)}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
