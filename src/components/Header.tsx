"use client";

import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { FaUserCircle } from "react-icons/fa";

export default function Header() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const logout = () => {
    const confirmed = window.confirm("Are you sure you want to logout?");
    if (confirmed) {
      setOpen(false); // 👈 close dropdown first
      localStorage.clear();
      router.push("/");
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="relative bg-gradient-to-r from-indigo-700 to-indigo-900 text-white px-6 py-4 shadow-md flex items-center justify-center">
      <h1 className="text-xl md:text-2xl font-extrabold tracking-wide text-center drop-shadow">
        THE TAMILNADU ARM WRESTLING ASSOCIATION
      </h1>

      {/* Profile Dropdown */}
      <div ref={dropdownRef} className="absolute right-6">
        <button
          onClick={() => setOpen(!open)}
          title="Profile"
          className="hover:scale-105 transition-transform"
        >
          <img
            src="/account-icon.png"
            alt="Profile"
            className="h-10 w-10 rounded-full border-2 border-white shadow-sm hover:shadow-lg transition"
          />
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg py-2 z-50">
            <div className="flex items-center gap-3 px-4 py-2 border-b border-gray-200">
              <FaUserCircle className="text-indigo-600 text-2xl" />
              <span className="text-gray-800 font-medium">
                Logged in as Referee
              </span>
            </div>
            <button
              onClick={logout}
              className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 hover:text-red-700 font-semibold transition"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
