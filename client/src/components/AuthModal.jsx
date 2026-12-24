import React from 'react';
import { X } from 'lucide-react';
import { AuthFormCard } from './AuthScreen';

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
        <AuthFormCard onSuccess={onSuccess} onClose={onClose} />
      </div>
    </div>
  );
}
