"use client";

import React, { useEffect, useRef, useState } from "react";
import TableSplit from "./components/TableSplit";
import { useRouter } from "next/navigation";
import { FiExternalLink } from "react-icons/fi";

interface SeedPageProps {
  count: number;
}

const SeedPage: React.FC<SeedPageProps> = ({ count }) => {
  const viewerRef = useRef<Window | null>(null);
  const [restoreAsked, setRestoreAsked] = useState(false);
  const router = useRouter();

  // 🔒 Restore previous fixtures if available
  useEffect(() => {
    if (restoreAsked) return;
    try {
      const backup = localStorage.getItem("fixtures_backup");
      if (backup) {
        const parsed = JSON.parse(backup);
        if (Object.keys(parsed).length > 0) {
          const shouldRestore = window.confirm(
            "A previous fixture session was found. Do you want to restore it?"
          );
          if (!shouldRestore) {
            localStorage.removeItem("fixtures_backup");
          }
        }
      }
    } catch (err) {
      console.warn("Restore check failed:", err);
    }
    setRestoreAsked(true);
  }, [restoreAsked]);

  // 🔒 Warn user before reload/closing tab
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue =
        "Your current fixtures may be lost. Are you sure you want to leave?";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // 🔒 Warn user on browser back/forward navigation
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      event.preventDefault();
      const confirmLeave = window.confirm(
        "If you go back, your current fixtures may be lost. Do you still want to leave this page?"
      );
      if (!confirmLeave) {
        router.push(window.location.pathname);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [router]);

  // 🪟 Open/reopen player viewer window (same as SeedHome)
  const openViewer = () => {
    try {
      const viewerUrl = `/seed-viewer/${count}`;
      viewerRef.current = window.open(
        viewerUrl,
        `player_viewer_${count}`,
        "width=1000,height=800,menubar=no,toolbar=no,location=no"
      );
      if (viewerRef.current) viewerRef.current.focus();
    } catch (err) {
      console.warn("Could not open player viewer:", err);
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <h1 className="text-2xl font-bold">
          Match Fixtures Across {count} Tables
        </h1>

        {/* Small Floating Circular Viewer Icon */}
        <button
          onClick={openViewer}
          title="Open Player Viewer"
          className="flex items-center justify-center w-8 h-8 rounded-full 
                     bg-indigo-600 text-white hover:bg-indigo-700 
                     shadow-md transition transform hover:scale-110"
        >
          <FiExternalLink size={16} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Array.from({ length: count || 0 }).map((_, index) => (
          <TableSplit key={index} tableIndex={index} />
        ))}
      </div>
    </div>
  );
};

export default SeedPage;
