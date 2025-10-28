'use client';

import React, { useEffect } from 'react';
import TableViewer from './components/TableViewer';

interface SeedViewerProps {
  count: number;
}

const SeedViewer: React.FC<SeedViewerProps> = ({ count }) => {
  useEffect(() => {
    // Try to make this viewer harder to navigate away from:
    //  - push a history state and prevent popstate
    //  - intercept common reload keys (best-effort; can't fully prevent)
    history.pushState(null, '', location.href);
    const onPop = () => {
      history.pushState(null, '', location.href);
    };
    window.addEventListener('popstate', onPop);

    const onKey = (e: KeyboardEvent) => {
      // block F5, Ctrl+R, Ctrl+W (best-effort UX)
      if (e.key === 'F5' || (e.ctrlKey && e.key.toLowerCase() === 'r') || (e.ctrlKey && e.key.toLowerCase() === 'w')) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKey);

    // beforeunload to warn user (some browsers ignore custom message)
    const onBefore = (ev: BeforeUnloadEvent) => {
      ev.preventDefault();
      ev.returnValue = '';
      return '';
    };
    window.addEventListener('beforeunload', onBefore);

    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeunload', onBefore);
    };
  }, []);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold mb-4 text-center">Players Match Preview</h1>
      <p className="text-center text-sm text-secondary mb-6">Read-only view </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Array.from({ length: count }).map((_, idx) => (
          <TableViewer key={idx} tableIndex={idx} />
        ))}
      </div>
    </div>
  );
};

export default SeedViewer;
