import React, { useState } from 'react';
import {
  ShieldCheck,
  Sparkles,
  Bell,
  SearchCheck,
  ArrowRight,
  Lock,
  UserCheck,
  ConciergeBell,
  KeyRound,
} from 'lucide-react';
import { useStayEase } from '../context/StayEaseContext';
import { ROOM_IMAGES } from '../data/demoData';
import { SafeImage } from './ui/Primitives';
import type { UserRole } from '../types/stayease';

export const AuthScreen: React.FC = () => {
  const {
    enterDemoRole,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    requestPasswordReset,
    firebaseConnected,
  } = useStayEase();

  const [tab, setTab] = useState<'login' | 'register' | 'reset'>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    setLoading(true);
    try {
      if (tab === 'login') {
        if (!password) {
          setError('Please enter your password.');
          setLoading(false);
          return;
        }
        await signInWithEmail(email.trim(), password);
      } else if (tab === 'register') {
        if (!name.trim() || password.length < 6) {
          setError('Please enter your full name and a password of at least 6 characters.');
          setLoading(false);
          return;
        }
        await registerWithEmail(name.trim(), email.trim(), password, phone.trim());
      } else {
        await requestPasswordReset(email.trim());
        setInfo('If an account exists for this email, reset instructions have been sent.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In could not be completed.');
    } finally {
      setLoading(false);
    }
  };

  const demoRoles: Array<{ role: UserRole; label: string; desc: string; icon: React.ReactNode }> = [
    {
      role: 'admin',
      label: 'Administrator',
      desc: 'Full hotel, analytics, Comfort Zone & Lost & Found control',
      icon: <ShieldCheck className="w-4 h-4 text-[#0B1F3A]" />,
    },
    {
      role: 'receptionist',
      label: 'Receptionist',
      desc: 'Bookings, check-ins, checkouts & guest profiles',
      icon: <ConciergeBell className="w-4 h-4 text-[#0F766E]" />,
    },
    {
      role: 'staff',
      label: 'Hotel Staff',
      desc: 'SilentService tasks, housekeeping & found items',
      icon: <UserCheck className="w-4 h-4 text-[#936D21]" />,
    },
    {
      role: 'customer',
      label: 'Customer / Guest',
      desc: 'Comfort Zone matching, bookings, requests & reviews',
      icon: <KeyRound className="w-4 h-4 text-[#0B1F3A]" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col lg:flex-row">
      {/* Left Architectural Showcase */}
      <div className="relative lg:w-[54%] bg-[#0B1F3A] text-white flex flex-col justify-between overflow-hidden min-h-[340px] lg:min-h-screen">
        <SafeImage
          src={ROOM_IMAGES.hero}
          alt="StayEase boutique hotel lobby"
          className="absolute inset-0 w-full h-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/95 via-[#0B1F3A]/55 to-[#0B1F3A]/30" />

        <div className="relative z-10 px-8 pt-8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-2xl font-bold tracking-tight text-white">StayEase</span>
          </div>
          <span className="text-xs text-white/80 tracking-wide">
            {firebaseConnected ? 'Cloud Firestore Connected' : 'Demo Mode Ready'}
          </span>
        </div>

        <div className="relative z-10 px-8 pb-10 pt-16 max-w-xl">
          <p className="text-xs font-medium tracking-widest uppercase text-[#ECDBA8]">
            Your Comfort, Our Priority
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.12] tracking-tight text-white">
            Thoughtful hotel operations built around guest comfort.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-200/90 leading-relaxed">
            One unified workspace connecting front desk, housekeeping, billing, and three signature guest innovations.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/15 pt-6">
            <div>
              <div className="flex items-center gap-1.5 text-[#ECDBA8] text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Comfort Zone
              </div>
              <p className="mt-1 text-xs text-slate-200/80 leading-relaxed">
                Verified guest-rating room recommendations tailored to your sleep preferences.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[#5EEAD4] text-xs font-semibold">
                <Bell className="w-3.5 h-3.5" />
                SilentService
              </div>
              <p className="mt-1 text-xs text-slate-200/80 leading-relaxed">
                Request towels, dining, or maintenance digitally with live timeline tracking.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-white text-xs font-semibold">
                <SearchCheck className="w-3.5 h-3.5" />
                Smart Lost &amp; Found
              </div>
              <p className="mt-1 text-xs text-slate-200/80 leading-relaxed">
                AI-assisted matching connects lost belongings with verified admin recovery.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication & Role Entry Panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-10 lg:px-14">
        <div className="w-full max-w-md">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0B1F3A]">
              {tab === 'login'
                ? 'Sign in to StayEase'
                : tab === 'register'
                ? 'Create guest account'
                : 'Reset password'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Use Google Authentication for live Firebase access, or launch the interactive demo.
            </p>
          </div>

          <div className="mt-6 flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['login', 'register', 'reset'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTab(t);
                  setError('');
                  setInfo('');
                }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  tab === t ? 'bg-white text-[#0B1F3A] shadow-sm' : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {t === 'login' ? 'Sign In' : t === 'register' ? 'Register' : 'Forgot Password'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {tab === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Priya Sharma"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
                  />
                </div>
                <div>
                  <label htmlFor="auth-phone" className="block text-xs font-medium text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 200 1100"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="guest@stayease.com"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
              />
            </div>

            {tab !== 'reset' && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
                />
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                {error}
              </div>
            )}
            {info && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : tab === 'login'
                ? 'Sign In'
                : tab === 'register'
                ? 'Create Account'
                : 'Send Reset Link'}
            </button>
          </form>

          <div className="mt-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogle}
              className="w-full py-2.5 px-4 text-sm font-medium text-[#0B1F3A] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#0F766E]" />
              Continue with Google (Firebase Auth)
            </button>
          </div>

          <div className="mt-7 pt-6 border-t border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-[#0B1F3A]">
                Interactive Demo Mode (Sample Data)
              </h3>
              <span className="text-[11px] text-slate-500">Persists locally</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {demoRoles.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => enterDemoRole(item.role)}
                  className="group text-left rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 hover:border-[#0D9488] hover:bg-[#EFFAF9]/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A]">
                      {item.icon}
                      {item.label}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0F766E] transition-colors" />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 leading-snug">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
