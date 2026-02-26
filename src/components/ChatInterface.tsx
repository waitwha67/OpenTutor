import React, { useState, useRef, useEffect } from 'react';
import { Send, ArrowLeft, Loader2, User, Bot, Trash2, Sparkles, Copy, Check, X, Menu } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion, AnimatePresence } from 'motion/react';
import { ChatMessage, getTutorResponseStream } from '../services/gemini';
import { Subject } from './SubjectSelector';

interface ChatInterfaceProps {
  subject: Subject;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onBack: () => void;
  onMenuClick?: () => void;
}

const SUGGESTIONS: Record<string, string[]> = {
  math: ["Explain the Pythagorean theorem", "How do I solve quadratic equations?", "What is a derivative?", "Help me with geometry"],
  science: ["Explain photosynthesis", "What are Newton's laws?", "How do atoms work?", "The water cycle"],
  history: ["Causes of WWI", "Who was Julius Caesar?", "The Industrial Revolution", "Ancient Egypt"],
  literature: ["Analyze Hamlet", "What is a metaphor?", "Themes in 1984", "How to write an essay"],
  coding: ["Explain loops in Python", "What is React?", "How does the internet work?", "Debug my code"],
  arts: ["Impressionism vs Realism", "Color theory basics", "Famous Renaissance artists", "Modern art history"],
  music: ["Circle of fifths", "How to read sheet music", "History of Jazz", "Music theory basics"],
  general: ["How to study effectively", "Time management tips", "Critical thinking skills", "Research methods"],
};

export function ChatInterface({ subject, messages, setMessages, onBack, onMenuClick }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (event) => {
            if (event.target?.result) {
              setAttachedImages(prev => [...prev, event.target!.result as string]);
            }
          };
          reader.readAsDataURL(blob);
        }
      }
    }
  };

  const handleSend = async (text: string = input) => {
    if ((!text.trim() && attachedImages.length === 0) || isStreaming || isThinking) return;

    const userMessage = text.trim();
    const currentImages = [...attachedImages];
    setInput('');
    setAttachedImages([]);
    setMessages(prev => [...prev, { role: 'user', content: userMessage, images: currentImages }]);
    setIsThinking(true);
    setIsStreaming(true);

    try {
      const stream = getTutorResponseStream(messages, subject.name, userMessage, currentImages);
      let fullResponse = '';
      let isFirstChunk = true;
      
      for await (const chunk of stream) {
        if (isFirstChunk) {
          setIsThinking(false);
          setMessages(prev => [...prev, { role: 'model', content: '' }]);
          isFirstChunk = false;
        }
        fullResponse += chunk;
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].content = fullResponse;
          return newMessages;
        });
      }
      
      if (isFirstChunk) {
         setIsThinking(false);
         setMessages(prev => [...prev, { role: 'model', content: "I'm sorry, I didn't quite catch that. Could you rephrase?" }]);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      setIsThinking(false);
      setMessages(prev => [...prev, { role: 'model', content: "I'm having trouble connecting right now. Please try again." }]);
    } finally {
      setIsStreaming(false);
      setIsThinking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const clearHistory = () => {
    setMessages([
      { role: 'model', content: `Hello! I'm your ${subject.name} tutor. How can I help you learn today?` }
    ]);
  };

  const suggestions = SUGGESTIONS[subject.id] || SUGGESTIONS.general;

  return (
    <div className="flex flex-col h-screen max-h-screen bg-transparent">
      {/* Header */}
      <header className="glass-panel-strong border-b border-white/30 px-4 py-3 flex items-center justify-between z-10 sticky top-0">
        <div className="flex items-center gap-3">
          {onMenuClick && (
            <button 
              onClick={onMenuClick}
              className="p-2 hover:bg-black/5 rounded-full text-slate-600 transition-colors md:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <button 
            onClick={onBack}
            className="p-2 hover:bg-black/5 rounded-full text-slate-600 transition-colors hidden md:block"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className={`p-2 rounded-xl ${subject.color} text-white shadow-sm`}>
            {subject.icon}
          </div>
          <div>
            <h2 className="font-display font-semibold tracking-tight text-lg text-slate-900">{subject.name} Tutor</h2>
            <p className="text-xs font-medium text-slate-500">OpenTutor AI</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              const text = messages.map(m => `${m.role === 'user' ? 'You' : 'Tutor'}:\n${m.content}`).join('\n\n');
              navigator.clipboard.writeText(text);
            }}
            className="p-2 hover:bg-black/5 text-slate-400 hover:text-slate-600 rounded-full transition-colors"
            title="Copy Chat History"
          >
            <Copy className="w-5 h-5" />
          </button>
          <button
            onClick={clearHistory}
            className="p-2 hover:bg-red-500/10 text-slate-400 hover:text-red-500 rounded-full transition-colors"
            title="Clear History"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {messages.map((msg, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`
                w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
                ${msg.role === 'user' ? 'bg-slate-200 text-slate-600' : `${subject.color} text-white`}
              `}>
                {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
              </div>
              
              <div className={`
                max-w-[85%] md:max-w-[75%] px-5 py-3.5 shadow-sm
                ${msg.role === 'user' 
                  ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-3xl rounded-tr-sm' 
                  : 'glass-panel-strong text-slate-800 rounded-3xl rounded-tl-sm'}
              `}>
                <div className={`prose ${msg.role === 'user' ? 'prose-invert' : 'prose-slate'} max-w-none prose-p:leading-relaxed prose-pre:bg-slate-800/80 prose-pre:backdrop-blur-md prose-pre:text-slate-100`}>
                  {msg.images && msg.images.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {msg.images.map((img, i) => (
                        <img key={i} src={img} alt="Attached" className="max-w-xs rounded-xl border border-white/20 shadow-sm" />
                      ))}
                    </div>
                  )}
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {msg.content}
                  </ReactMarkdown>
                </div>
                {msg.role === 'model' && msg.content && !isStreaming && (
                  <div className="mt-2 flex justify-end">
                    <button 
                      onClick={() => navigator.clipboard.writeText(msg.content)}
                      className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-black/5 flex items-center gap-1.5 text-xs font-medium"
                      title="Copy message"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
          
          {isThinking && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-4"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${subject.color} text-white`}>
                <Bot className="w-5 h-5" />
              </div>
              <div className="glass-panel-strong rounded-3xl rounded-tl-sm px-5 py-4 shadow-sm flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                <span className="text-sm font-medium text-slate-600">Thinking...</span>
              </div>
            </motion.div>
          )}

          {/* Suggestions */}
          {messages.length === 1 && !isThinking && !isStreaming && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8"
            >
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSend(suggestion)}
                  className="p-4 text-left glass-panel hover:glass-panel-strong rounded-2xl transition-all group"
                >
                  <div className="flex items-center gap-2 mb-1 text-slate-900 font-medium group-hover:text-blue-600 transition-colors">
                    <Sparkles className="w-4 h-4" />
                    <span>Suggestion</span>
                  </div>
                  <p className="text-sm text-slate-600 font-medium">{suggestion}</p>
                </button>
              ))}
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="glass-panel-strong border-t border-white/30 p-4 pb-safe">
        <div className="max-w-3xl mx-auto relative">
          <div className="w-full bg-white/50 backdrop-blur-md border border-white/60 rounded-3xl focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:bg-white/80 shadow-inner transition-all flex flex-col">
            {attachedImages.length > 0 && (
              <div className="flex flex-wrap gap-2 p-3 pb-0">
                {attachedImages.map((img, i) => (
                  <div key={i} className="relative group">
                    <img src={img} alt="Attached preview" className="h-16 w-16 object-cover rounded-xl border border-slate-200 shadow-sm" />
                    <button 
                      onClick={() => setAttachedImages(prev => prev.filter((_, idx) => idx !== i))}
                      className="absolute -top-2 -right-2 bg-slate-800 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="relative flex items-end">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder={`Ask your ${subject.name} question... (Paste images too!)`}
                className="w-full bg-transparent pl-5 pr-14 py-3.5 focus:outline-none resize-none min-h-[56px] max-h-32 text-slate-900 placeholder:text-slate-500"
                rows={1}
                style={{ minHeight: '56px' }}
              />
              <button
                onClick={() => handleSend()}
                disabled={(!input.trim() && attachedImages.length === 0) || isStreaming || isThinking}
                className="absolute right-2 bottom-2 p-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
        <p className="text-center text-xs font-medium text-slate-500 mt-3">
          OpenTutor AI can make mistakes. Please verify important information.
        </p>
      </div>
    </div>
  );
}
