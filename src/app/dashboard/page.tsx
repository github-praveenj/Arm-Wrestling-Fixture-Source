'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Trophy, ArrowRight } from 'lucide-react';

export default function Dashboard() {
  const [compName, setCompName] = useState('');
  const [level, setLevel] = useState<'District' | 'State'>('District');
  const [error, setError] = useState('');
  const router = useRouter();

  const goNext = (path: string) => {
    if (path === '/generate' && compName.trim() === '') {
      setError('Competition name is required to generate fixture.');
      return;
    }

    setError('');
    localStorage.setItem('competitionName', compName);
    localStorage.setItem('competitionLevel', level);
    router.push(path);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-white to-indigo-200 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-2xl bg-white/60 backdrop-blur-xl rounded-3xl shadow-2xl p-10"
      >
        {/* Header */}
        <div className="flex items-center justify-center mb-8">
          <Trophy className="w-10 h-10 text-indigo-600 drop-shadow-md mr-2" />
          <h2 className="text-3xl font-extrabold text-gray-800 tracking-tight">
            Let's Go!!!
          </h2>
        </div>

        {/* Competition Name Input */}
        <div className="mb-6">
          <input
            className={`w-full px-4 py-3 rounded-xl shadow-sm focus:outline-none focus:ring-2 transition text-gray-700 placeholder-gray-400 ${
              error
                ? 'border-red-500 focus:ring-red-400'
                : 'border-gray-300 focus:ring-indigo-500'
            }`}
            placeholder="Enter Competition Name"
            value={compName}
            onChange={(e) => setCompName(e.target.value)}
          />
          {error && (
            <p className="text-red-500 text-sm mt-2">{error}</p>
          )}
        </div>

        {/* Level Selector */}
        <div className="flex gap-6 mb-10">
          {['District', 'State'].map((opt) => (
            <motion.div
              whileTap={{ scale: 0.95 }}
              key={opt}
              onClick={() => setLevel(opt as 'District' | 'State')}
              className={`flex-1 py-4 rounded-xl text-lg font-semibold cursor-pointer text-center border-2 transition-all duration-200 ${
                level === opt
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-indigo-400'
              }`}
            >
              {opt}
            </motion.div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-col md:flex-row gap-6 justify-center">
          <motion.button
            whileHover={{ scale: compName.trim() === '' ? 1 : 1.05 }}
            whileTap={{ scale: compName.trim() === '' ? 1 : 0.95 }}
            onClick={() => goNext('/generate')}
            disabled={compName.trim() === ''}
            className={`flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold shadow-md transition w-full md:w-auto ${
              compName.trim() === ''
                ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            Generate Fixture
            <ArrowRight size={18} />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => goNext('/seed')}
            className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-semibold shadow-md transition w-full md:w-auto"
          >
            Seed Fixture
            <ArrowRight size={18} />
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
