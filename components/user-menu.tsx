"use client";

import React, { useState, useRef, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { LogOut, ChevronDown, BookOpen } from "lucide-react";
import AuthModal from "./auth-modal";

export default function UserMenu() {
  const { data: session, status } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (status === "loading") {
    return <div className="nav-badge">Loading...</div>;
  }

  if (!session) {
    return (
      <>
        <button
          className="nav-sign-in"
          onClick={() => setShowAuthModal(true)}
          id="sign-in-button"
        >
          Sign In
        </button>
        <AuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
        />
      </>
    );
  }

  const initials = session.user?.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U";

  return (
    <div className="user-menu" ref={menuRef}>
      <button
        className="user-menu-trigger"
        onClick={() => setIsOpen(!isOpen)}
        id="user-menu-button"
      >
        <div className="user-avatar">{initials}</div>
        <span className="user-name">{session.user?.name}</span>
        <ChevronDown
          size={14}
          className={`user-chevron ${isOpen ? "open" : ""}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="user-dropdown"
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
          >
            <div className="user-dropdown-header">
              <div className="user-avatar-lg">{initials}</div>
              <div>
                <div className="user-dropdown-name">{session.user?.name}</div>
                <div className="user-dropdown-email">{session.user?.email}</div>
              </div>
            </div>

            <div className="user-dropdown-divider" />

            <div className="user-dropdown-item">
              <BookOpen size={15} />
              <span>My Courses</span>
            </div>

            <div className="user-dropdown-divider" />

            <button
              className="user-dropdown-item danger"
              onClick={() => {
                signOut({ redirect: false }).then(() => window.location.reload());
                setIsOpen(false);
              }}
              id="logout-button"
            >
              <LogOut size={15} />
              <span>Sign Out</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
