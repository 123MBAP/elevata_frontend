import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { LogOut, Mail } from 'lucide-react';
import logo from '../assets/images/elevata.png';
import { useNoIndex } from '../lib/seo';

export default function PilotRestrictedPage() {
  const { logout, user } = useAuth();
  useNoIndex();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  return (
    <div className="relative flex min-h-dvh w-screen items-center justify-center overflow-y-auto bg-[radial-gradient(circle_at_top,_#f7f9fc_0%,_#eef3f9_45%,_#e8eef7_100%)] p-3 font-sans sm:p-4">
      {/* Light Overlay */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.65),rgba(255,255,255,0.1))]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-[480px] rounded-3xl border border-line bg-white px-6 py-7 shadow-md sm:px-8 sm:py-8 my-4"
      >
        {/* Logo and Brand Name */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Elevata" className="h-10 w-10 object-contain" />
            <span className="text-[1.8rem] font-bold tracking-[-0.04em] text-ink">
              Elevata
            </span>
          </div>
        </div>

        {/* Message Content */}
        <div className="mt-6 text-center space-y-5">
          <h2 className="text-[1.25rem] font-bold tracking-[-0.02em] text-ink">
            12-Month Pilot Testing
          </h2>

          <div className="h-px bg-slate-200" />

          <p className="text-[0.95rem] leading-relaxed text-body">
            Thank you for registering. Elevata is currently being tested with selected SMEs and financial institutions as we refine the platform for wider deployment.
          </p>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-500" />
            Your registration was successful.
          </div>

          <p className="text-[0.9rem] leading-relaxed text-slate-500">
            You will be notified by email (<strong>{user?.email}</strong>) when access becomes available.
          </p>

          <p className="text-[0.92rem] font-medium text-brand">
            Thank you for your interest in Elevata.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-col gap-3 pt-5 border-t border-line">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.99 }}
            onClick={handleLogout}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[1rem] font-bold text-white shadow-modal transition-colors hover:bg-brand-hover"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </motion.button>
          
          <a
            href="mailto:voltale360@gmail.com"
            className="flex h-11 items-center justify-center gap-2 px-5 text-sm font-bold border border-line hover:bg-slate-100 bg-transparent text-body rounded-full transition-colors"
          >
            <Mail className="h-4 w-4 text-slate-500" />
            Contact Support (voltale360@gmail.com)
          </a>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-muted">
          Elevata Platform &copy; 2026. Refining credit readiness.
        </div>
      </motion.div>
    </div>
  );
}
