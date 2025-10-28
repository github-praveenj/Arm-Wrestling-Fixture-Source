//C:\AW_Fixture_Application\aw-fixture-app\src\app\seed\[count]\components\FixtureEditor.tsx
'use client';
import React, { useRef } from 'react';
import { Fixture } from '../utils/fixtureUtils';
import FixtureBracket from './FixtureBracket';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface FixtureEditorProps {
  open: boolean;
  onClose: () => void;
  fixture: Fixture | null;
  canDownload: boolean;
}

export default function FixtureEditor({
  open,
  onClose,
  fixture,
  canDownload,
}: FixtureEditorProps) {
  const pdfRef = useRef<HTMLDivElement>(null);

  if (!open || !fixture) return null;

  const handleDownloadPdf = async () => {
    if (!pdfRef.current) return;

    const canvas = await html2canvas(pdfRef.current, {
      scale: 2,
      useCORS: true,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4'); // A4 portrait

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const margin = 10; // 1cm margins
    const contentWidth = pdfWidth - margin * 2;
    const contentHeight = (canvas.height * contentWidth) / canvas.width;

    let heightLeft = contentHeight;
    let position = margin;

    // Add first page
    pdf.addImage(imgData, 'PNG', margin, position, contentWidth, contentHeight);
    heightLeft -= pdfHeight - margin * 2;

    // Add extra pages if needed
    while (heightLeft > 0) {
      pdf.addPage();
      position = margin - (contentHeight - heightLeft);
      pdf.addImage(imgData, 'PNG', margin, position, contentWidth, contentHeight);
      heightLeft -= pdfHeight - margin * 2;
    }

    pdf.save(`fixture_${fixture.category}.pdf`);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[85vh] border border-gray-200 flex flex-col">
        {/* Close "X" button fixed on top-right corner */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 text-2xl font-bold z-10"
          aria-label="Close"
        >
          &times;
        </button>

        {/* Scrollable content */}
        <div className="p-6 overflow-y-auto">
          <div ref={pdfRef} className="p-8">
            <h2 className="text-2xl font-bold text-indigo-700 mb-6 text-center">
              Fixture Bracket
            </h2>
            <FixtureBracket fixture={fixture} />
          </div>

          <div className="mt-6 flex justify-end gap-3">
            {canDownload && (
              <button
                onClick={handleDownloadPdf}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg shadow transition transform hover:scale-105"
              >
                Download Fixture
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
