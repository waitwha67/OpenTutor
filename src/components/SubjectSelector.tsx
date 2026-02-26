import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Code, Globe, Calculator, FlaskConical, PenTool, Music, Brain } from 'lucide-react';

export interface Subject {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  description: string;
}

export const subjects: Subject[] = [
  { id: 'math', name: 'Mathematics', icon: <Calculator className="w-6 h-6" />, color: 'bg-gradient-to-br from-blue-400 to-blue-600', description: 'Algebra, Calculus, Geometry' },
  { id: 'science', name: 'Science', icon: <FlaskConical className="w-6 h-6" />, color: 'bg-gradient-to-br from-emerald-400 to-emerald-600', description: 'Physics, Chemistry, Biology' },
  { id: 'history', name: 'History', icon: <Globe className="w-6 h-6" />, color: 'bg-gradient-to-br from-amber-400 to-amber-600', description: 'World History, Civics, Geography' },
  { id: 'literature', name: 'Literature', icon: <BookOpen className="w-6 h-6" />, color: 'bg-gradient-to-br from-rose-400 to-rose-600', description: 'Reading, Writing, Analysis' },
  { id: 'coding', name: 'Coding', icon: <Code className="w-6 h-6" />, color: 'bg-gradient-to-br from-violet-400 to-violet-600', description: 'Python, JavaScript, Web Dev' },
  { id: 'arts', name: 'Arts', icon: <PenTool className="w-6 h-6" />, color: 'bg-gradient-to-br from-pink-400 to-pink-600', description: 'Art History, Theory, Design' },
  { id: 'music', name: 'Music', icon: <Music className="w-6 h-6" />, color: 'bg-gradient-to-br from-cyan-400 to-cyan-600', description: 'Theory, Composition, History' },
  { id: 'general', name: 'General', icon: <Brain className="w-6 h-6" />, color: 'bg-gradient-to-br from-slate-400 to-slate-600', description: 'Anything else you want to learn' },
];

interface SubjectSelectorProps {
  onSelectSubject: (subject: Subject) => void;
}

export function SubjectSelector({ onSelectSubject }: SubjectSelectorProps) {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <h1 className="font-display text-4xl md:text-5xl font-bold text-slate-900 mb-4">
          What do you want to learn today?
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          Select a subject to start your personalized learning session with OpenTutor AI.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {subjects.map((subject, index) => (
          <motion.button
            key={subject.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            whileHover={{ scale: 1.02, y: -4 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelectSubject(subject)}
            className="flex flex-col items-start p-6 glass-panel hover:glass-panel-strong transition-all duration-300 rounded-3xl text-left group w-full"
          >
            <div className={`p-3 rounded-2xl ${subject.color} text-white mb-4 shadow-sm group-hover:shadow-md transition-all`}>
              {subject.icon}
            </div>
            <h3 className="font-display font-semibold text-xl text-slate-900 mb-1 tracking-tight">
              {subject.name}
            </h3>
            <p className="text-sm text-slate-500 font-medium">
              {subject.description}
            </p>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
