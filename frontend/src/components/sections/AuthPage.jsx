import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sprout, User, Bookmark, Trash2, LogOut, ArrowRight } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../../i18n/languages';

const USERS_KEY = 'agrisense_users_v1';

function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveUsers(obj) {
  localStorage.setItem(USERS_KEY, JSON.stringify(obj));
}

/**
 * Page 9 — SIGN IN / LOG IN (Editorial Split-Screen Auth & Saved Farm Plots)
 * Matches the #F4F7F5 / #111412 frosted-glass palette with mint-lime primary CTA
 * and a clear "Continue as Guest" option.
 */
export default function AuthPage({
  user,
  onAuthChange,
  savedPlots,
  onSaveCurrentPlot,
  onDeletePlot,
  hasResult,
  onContinueGuest,
}) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [prefLang, setPrefLang] = useState('en');
  const [defaultRegion, setDefaultRegion] = useState('');
  const [err, setErr] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    setErr('');
    const key = contact.trim().toLowerCase();
    if (!key || !password.trim()) {
      setErr('Please enter your phone/email and password.');
      return;
    }

    const users = loadUsers();
    if (mode === 'signup') {
      users[key] = {
        id: key,
        name: name.trim() || key.split('@')[0],
        contact: contact.trim(),
        password,
        preferredLang: prefLang,
        defaultRegion: defaultRegion.trim(),
      };
      saveUsers(users);
      onAuthChange(users[key]);
    } else {
      const existing = users[key];
      if (!existing) {
        // Friendly demo login creation if user logs in directly during hackathon pitch
        const demoUser = {
          id: key,
          name: key.split('@')[0],
          contact: contact.trim(),
          preferredLang: 'en',
          defaultRegion: '',
        };
        users[key] = { ...demoUser, password };
        saveUsers(users);
        onAuthChange(demoUser);
        return;
      }
      if (existing.password !== password) {
        setErr('Incorrect password. Try again or create a new account.');
        return;
      }
      onAuthChange(existing);
    }
  }

  return (
    <section
      id="section-auth"
      className="relative min-h-screen w-full flex items-center justify-center px-4 sm:px-8 py-24"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65 }}
        className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 rounded-[34px] overflow-hidden border border-white/15 shadow-2xl"
      >
        {/* Left Editorial Brand Panel (#F4F7F5 light aesthetic echoing Page 1) */}
        <div className="relative bg-[#F4F7F5] text-[#111412] p-8 sm:p-10 flex flex-col justify-between overflow-hidden min-h-[300px]">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 70% 60% at 30% 20%, #D8F2E2 0%, transparent 70%), radial-gradient(ellipse 60% 50% at 80% 80%, #E6F7EC 0%, transparent 65%)',
            }}
          />
          <div className="relative z-10 flex items-center gap-2">
            <Sprout className="h-5 w-5 text-[#288f61]" />
            <span className="font-serif-display text-lg font-bold tracking-wide text-[#111412]">
              AGRISENSE
            </span>
          </div>

          <div className="relative z-10 space-y-3 my-8">
            <span className="inline-block rounded-full bg-[#47CF92]/20 border border-[#288f61]/25 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#1e6a48]">
              Your Farm Workspace
            </span>
            <h2 className="text-3xl font-bold tracking-tight leading-tight text-[#111412]">
              Save plots, soil reports &amp; crop care schedules.
            </h2>
            <p className="text-xs sm:text-sm text-[#444A46] leading-relaxed">
              Revisit your field history anytime across seasons in your preferred Indian language—stored privately on this device for instant hackathon demos.
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-3 text-[11px] text-[#444A46]">
            <span>✓ Saved Soil Health Cards</span>
            <span>·</span>
            <span>✓ Fertilizer Timelines</span>
          </div>
        </div>

        {/* Right Frosted Dark Auth / Signed-In Plots Panel (#111412) */}
        <div className="bg-[#0e1411]/95 backdrop-blur-xl p-8 sm:p-10 flex flex-col justify-center space-y-6">
          {user ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#98E68C] to-[#47CF92] text-[#0c1b12]">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{user.name}</p>
                    <p className="text-[11px] text-mist-300">{user.contact}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAuthChange(null)}
                  className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] text-mist-200 hover:text-white transition"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>

              {hasResult && (
                <button
                  type="button"
                  onClick={onSaveCurrentPlot}
                  className="mint-cta flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>Save Current Farm Analysis to My Plots</span>
                </button>
              )}

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-mist-300">
                  Saved Farm Plots ({savedPlots.length})
                </h3>
                {savedPlots.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-black/40 p-4 text-xs text-mist-400">
                    No saved plots yet. Run an analysis and click &ldquo;Save Current Farm Analysis&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {savedPlots.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-white/10 bg-black/45 p-3 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {p.crop} · {p.location}
                          </p>
                          <p className="text-[10px] text-mist-400">
                            {p.season} · {p.soil} · {p.yieldRange}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeletePlot(p.id)}
                          className="p-1.5 text-mist-400 hover:text-white transition"
                          aria-label="Delete saved plot"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Toggle Log In / Create Account */}
              <div className="flex rounded-full bg-black/55 p-1 border border-white/10">
                {[
                  { id: 'login', label: 'Log In' },
                  { id: 'signup', label: 'Create Account' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setMode(tab.id);
                      setErr('');
                    }}
                    className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
                      mode === tab.id
                        ? 'bg-white text-[#111412]'
                        : 'text-mist-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'signup' && (
                  <div>
                    <label className="mb-1 block text-[10px] uppercase tracking-wider text-mist-300">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ramesh Kumar"
                      className="glass-input w-full rounded-xl px-3.5 py-2.5 text-xs"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[10px] uppercase tracking-wider text-mist-300">
                    Phone or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="e.g. farmer@example.com or +91 98765…"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] uppercase tracking-wider text-mist-300">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-xs"
                  />
                </div>

                {mode === 'signup' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[10px] uppercase tracking-wider text-mist-300">
                        Preferred Language
                      </label>
                      <select
                        value={prefLang}
                        onChange={(e) => setPrefLang(e.target.value)}
                        className="glass-input w-full rounded-xl px-2.5 py-2.5 text-xs"
                      >
                        {SUPPORTED_LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code} className="bg-[#0e1512]">
                            {l.native}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] uppercase tracking-wider text-mist-300">
                        Default District
                      </label>
                      <input
                        type="text"
                        value={defaultRegion}
                        onChange={(e) => setDefaultRegion(e.target.value)}
                        placeholder="e.g. Pune"
                        className="glass-input w-full rounded-xl px-3 py-2.5 text-xs"
                      />
                    </div>
                  </div>
                )}

                {err && <p className="text-[11px] text-amber-200">{err}</p>}

                <button
                  type="submit"
                  className="mint-cta flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold"
                >
                  <span>{mode === 'login' ? 'Log In' : 'Create Account'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>

              <button
                type="button"
                onClick={onContinueGuest}
                className="w-full rounded-xl border border-white/15 py-2.5 text-xs font-medium text-mist-200 hover:bg-white/5 transition"
              >
                Continue as Guest
              </button>
            </>
          )}
        </div>
      </motion.div>
    </section>
  );
}
