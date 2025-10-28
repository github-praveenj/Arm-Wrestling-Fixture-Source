'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function SeedHome() {
  const [tableCount, setTableCount] = useState<number | null>(null);
  const router = useRouter();

  const handleNext = () => {
    if (tableCount) {
      window.open(`/seed-viewer/${tableCount}`, '_blank'); // Open viewer in new tab
      router.push(`/seed/${tableCount}`);             // Go to control panel
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-100 to-indigo-200 flex items-center justify-center px-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-xl w-full animate-fade-in">
        <h1 className="text-3xl font-bold text-indigo-700 text-center mb-6">
          Select Number of Tables
        </h1>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
            <div
              key={num}
              onClick={() => setTableCount(num)}
              className={`cursor-pointer rounded-xl py-5 text-center font-bold text-lg transition duration-300 
                ${tableCount === num 
                  ? 'bg-indigo-600 text-white shadow-lg scale-105' 
                  : 'bg-gray-100 text-gray-600 hover:bg-indigo-100 hover:scale-105'}`}
            >
              {num} {num === 1 ? 'Table' : 'Tables'}
            </div>
          ))}
        </div>

        <button
          onClick={handleNext}
          disabled={!tableCount}
          className={`w-full py-3 rounded-xl font-semibold text-lg transition 
            ${tableCount 
              ? 'bg-green-600 hover:bg-green-700 text-white shadow-md' 
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
        >
          Next
        </button>
      </div>
    </div>
  );
}
