import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  BrainCircuit, Sparkles, Briefcase, Users, ShieldCheck, 
  ArrowRight, ShieldAlert, Cpu, Database, CheckCircle2, 
  MapPin, DollarSign, Building2, User, KeyRound, Info, X
} from "lucide-react";

import QuantumBackground from "./components/QuantumBackground";
import OpeningAnimation from "./components/OpeningAnimation";
import CandidatePortal from "./components/CandidatePortal";
import RecruiterPortal from "./components/RecruiterPortal";
import AdminPortal from "./components/AdminPortal";
import { Company, Job } from "./types";

interface Toast {
  id: string;
  msg: string;
  type: 'success' | 'info' | 'error';
}

export default function App() {
  const [isOpening, setIsOpening] = useState(true);
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [sessionUserType, setSessionUserType] = useState<'candidate' | 'recruiter' | 'admin' | null>(null);
  
  // Dynamic navigation choice subview
  const [portalChoice, setPortalChoice] = useState<'candidate' | 'recruiter' | 'admin' | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Forms Fields State
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [selectedCompId, setSelectedCompId] = useState(""); // for recruiter registration

  // Meta data from server
  const [companies, setCompanies] = useState<Company[]>([]);
  const [globalStats, setGlobalStats] = useState({ companiesCount: 0, jobsCount: 0 });
  const [isLoading, setIsLoading] = useState(true);

  // Floating notifications Toast states
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (msg: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = "toast_" + Date.now() + "_" + Math.floor(Math.random() * 100);
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  // Pre-load essential data
  const loadInitialData = async () => {
    try {
      const cRes = await fetch("/api/companies");
      if (cRes.ok) {
        const compsData = await cRes.json();
        setCompanies(compsData);
        if (compsData.length > 0) {
          setSelectedCompId(compsData[0].id);
        }
      }

      const jRes = await fetch("/api/jobs");
      if (jRes.ok) {
        const jobsData = await jRes.json();
        setGlobalStats({
          companiesCount: cRes.ok ? (await fetch("/api/companies").then(r => r.json())).length : 10,
          jobsCount: jobsData.length
        });
      }
    } catch (e) {
      console.error("Data load issue:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Recurse checker to see if we can read token from localStorage or sessionStorage
  const [rememberMe, setRememberMe] = useState(true);

  useEffect(() => {
    let savedUser = localStorage.getItem("hireiq_user");
    let savedType = localStorage.getItem("hireiq_user_type");
    
    // Consistently fall back to sessionStorage only if localStorage is empty
    if (!savedUser || !savedType) {
      savedUser = sessionStorage.getItem("hireiq_user");
      savedType = sessionStorage.getItem("hireiq_user_type");
    }

    if (savedUser && savedType) {
      try {
        setSessionUser(JSON.parse(savedUser));
        setSessionUserType(savedType as any);
      } catch (e) {
        console.error("Session restore error:", e);
      }
    }
  }, []);

  // Handle Logout Securely
  const handleLogout = () => {
    localStorage.removeItem("hireiq_user");
    localStorage.removeItem("hireiq_user_type");
    localStorage.removeItem("hireiq_recruiter_company");
    sessionStorage.removeItem("hireiq_user");
    sessionStorage.removeItem("hireiq_user_type");
    sessionStorage.removeItem("hireiq_recruiter_company");
    setSessionUser(null);
    setSessionUserType(null);
    setPortalChoice(null);
    setAuthMode('login');
    showToast("Logged out successfully.", "info");
  };

  const handleForgotPassword = async () => {
    if (!emailInput.trim()) {
      showToast("Please enter your email into the input field first.", "info");
      return;
    }
    const endpoint = portalChoice === 'candidate' ? "/api/candidate/forgot-password" : "/api/recruiter/forgot-password";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput.trim() })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Password reset failed");
      }
      showToast(data.message, "success");
    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  // One-click quick login for seamless demo evaluation and zero-typos
  const triggerQuickLogin = async (emailStr: string, passStr: string, portalStr: 'candidate' | 'recruiter' | 'admin') => {
    setEmailInput(emailStr);
    setPasswordInput(passStr);
    
    const emailTrimmed = emailStr.trim();
    const passwordTrimmed = passStr.trim();
    
    try {
      const store = rememberMe ? localStorage : sessionStorage;
      const otherStore = rememberMe ? sessionStorage : localStorage;

      if (portalStr === 'admin') {
        if (emailTrimmed.toLowerCase() === "admin@hireiq.com" && passwordTrimmed === "admin") {
          const mockAdmin = { name: "Root Administrator", email: "admin@hireiq.com", id: "root" };
          
          otherStore.removeItem("hireiq_user");
          otherStore.removeItem("hireiq_user_type");
          otherStore.removeItem("hireiq_recruiter_company");

          store.setItem("hireiq_user", JSON.stringify(mockAdmin));
          store.setItem("hireiq_user_type", "admin");
          setSessionUser(mockAdmin);
          setSessionUserType("admin");
          showToast("Admin logged in successfully via Quickfill!", "success");
        } else {
          showToast("Invalid admin credentials.", "error");
        }
        return;
      }

      const endpoint = portalStr === 'candidate' ? "/api/candidate/login" : "/api/recruiter/login";
      const payload = { email: emailTrimmed, password: passwordTrimmed };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failure");
      }

      otherStore.removeItem("hireiq_user");
      otherStore.removeItem("hireiq_user_type");
      otherStore.removeItem("hireiq_recruiter_company");

      store.setItem("hireiq_user", JSON.stringify(data.user));
      store.setItem("hireiq_user_type", portalStr);
      if (portalStr === 'recruiter') {
        store.setItem("hireiq_recruiter_company", JSON.stringify(data.company));
      }

      setSessionUser(data.user);
      setSessionUserType(portalStr);
      showToast(`${portalStr === 'candidate' ? 'Candidate' : 'Recruiter'} Login Successful!`, "success");
    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  // Submit flow handler (Candidate/Recruiter/Admin)
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || !passwordInput.trim()) {
      showToast("Email and password fields are required.", "error");
      return;
    }

    const emailTrimmed = emailInput.trim();
    const passwordTrimmed = passwordInput.trim();
    const nameTrimmed = nameInput.trim();

    try {
      const store = rememberMe ? localStorage : sessionStorage;
      const otherStore = rememberMe ? sessionStorage : localStorage;

      // 1. ADMIN FLOW
      if (portalChoice === 'admin') {
        if (emailTrimmed.toLowerCase() === "admin@hireiq.com" && passwordTrimmed === "admin") {
          const mockAdmin = { name: "Root Administrator", email: "admin@hireiq.com", id: "root" };
          
          otherStore.removeItem("hireiq_user");
          otherStore.removeItem("hireiq_user_type");
          otherStore.removeItem("hireiq_recruiter_company");

          store.setItem("hireiq_user", JSON.stringify(mockAdmin));
          store.setItem("hireiq_user_type", "admin");
          setSessionUser(mockAdmin);
          setSessionUserType("admin");
          showToast("Admin authenticated safely.", "success");
        } else {
          showToast("Invalid root console credentials.", "error");
        }
        return;
      }

      // 2. CANDIDATE AUTH FLOW
      if (portalChoice === 'candidate') {
        const endpoint = authMode === 'register' ? "/api/candidate/register" : "/api/candidate/login";
        const payload = authMode === 'register' 
          ? { name: nameTrimmed, email: emailTrimmed, password: passwordTrimmed }
          : { email: emailTrimmed, password: passwordTrimmed };

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Authentication failure");
        }

        otherStore.removeItem("hireiq_user");
        otherStore.removeItem("hireiq_user_type");
        otherStore.removeItem("hireiq_recruiter_company");

        store.setItem("hireiq_user", JSON.stringify(data.user));
        store.setItem("hireiq_user_type", "candidate");
        setSessionUser(data.user);
        setSessionUserType("candidate");
        showToast(authMode === 'register' ? "Registered Successfully" : "Candidate Login Successful", "success");
      }

      // 3. RECRUITER AUTH FLOW
      if (portalChoice === 'recruiter') {
        const endpoint = authMode === 'register' ? "/api/recruiter/register" : "/api/recruiter/login";
        const payload = authMode === 'register'
          ? { name: nameTrimmed, email: emailTrimmed, password: passwordTrimmed, companyId: selectedCompId }
          : { email: emailTrimmed, password: passwordTrimmed };

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Recruiter authentication failure");
        }

        otherStore.removeItem("hireiq_user");
        otherStore.removeItem("hireiq_user_type");
        otherStore.removeItem("hireiq_recruiter_company");

        store.setItem("hireiq_user", JSON.stringify(data.user));
        store.setItem("hireiq_user_type", "recruiter");
        store.setItem("hireiq_recruiter_company", JSON.stringify(data.company));
        
        setSessionUser(data.user);
        setSessionUserType("recruiter");
        showToast(authMode === 'register' ? "Recruiter Account Created" : "Recruiter Login Successful", "success");
      }

    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  return (
    <div className="relative min-h-screen text-slate-100 overflow-x-hidden font-sans">
      {/* Background canvas of floating neural particles */}
      <QuantumBackground />

      {/* RENDER TOAST NOTIFICATIONS ACCELERATOR */}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 80, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, x: 40 }}
              className={`p-4 rounded-xl border shadow-2xl backdrop-blur-md flex items-start gap-3 pointer-events-auto ${
                toast.type === "success" 
                  ? "bg-emerald-950/90 border-emerald-500/30 text-emerald-300"
                  : toast.type === "error"
                  ? "bg-red-950/90 border-red-500/30 text-red-300"
                  : "bg-blue-950/90 border-blue-500/30 text-blue-300"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className="text-xs font-semibold leading-relaxed">{toast.msg}</p>
              </div>
              <button 
                onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                className="text-gray-500 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait">
        {/* Stage 1: Pulsing Neuro Logo Opening Animation */}
        {isOpening ? (
          <div key="opening-animation-wrap">
            <OpeningAnimation onComplete={() => setIsOpening(false)} />
          </div>
        ) : (
          <motion.div 
            key="application-interface"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="w-full min-h-screen flex flex-col"
          >
            
            {/* PORTAL ROUTER DISPATCHER */}
            {sessionUserType === "candidate" && sessionUser && (
              <CandidatePortal user={sessionUser} onLogout={handleLogout} showToast={showToast} />
            )}

            {sessionUserType === "recruiter" && sessionUser && (
              (() => {
                const isLocal = !!localStorage.getItem("hireiq_user");
                const compData = isLocal 
                  ? localStorage.getItem("hireiq_recruiter_company") 
                  : sessionStorage.getItem("hireiq_recruiter_company");
                const company = compData ? JSON.parse(compData) : companies[0];
                return <RecruiterPortal user={sessionUser} company={company} onLogout={handleLogout} showToast={showToast} />;
              })()
            )}

            {sessionUserType === "admin" && (
              <AdminPortal onLogout={handleLogout} showToast={showToast} />
            )}

            {/* LANDING PAGE WRAPPER CONTAINER (Unauthenticated) */}
            {!sessionUserType && (
              <div className="min-h-screen flex flex-col">
                
                {/* Clean Responsive Navbar */}
                <header className="px-6 py-4 border-b border-white/5 bg-slate-950/60 backdrop-blur-xl relative z-10">
                  <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-gradient-to-tr from-blue-600 via-indigo-600 to-yellow-500 rounded-lg shadow-lg shadow-blue-500/20">
                        <BrainCircuit className="w-5 h-5 text-yellow-300" />
                      </div>
                      <div>
                        <h1 className="text-lg font-black tracking-tight text-white flex items-center">
                          HIRE<span className="text-yellow-400 font-extrabold pr-1">IQ</span>
                        </h1>
                        <span className="text-[9px] text-gray-500 font-mono tracking-widest block font-bold leading-none">INTELLIGENT RECRUITMENT</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {portalChoice && (
                        <button
                          onClick={() => setPortalChoice(null)}
                          className="px-4 py-1.5 text-xs font-semibold text-gray-400 hover:text-white"
                        >
                          ← Choose Other Portals
                        </button>
                      )}
                      
                      <div className="hidden sm:flex items-center gap-2 bg-slate-900/60 px-3 py-1 rounded-full border border-slate-800 text-[10px] font-mono font-medium text-gray-400">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" />
                        <span>{globalStats.jobsCount} global slots synchronous</span>
                      </div>
                    </div>
                  </div>
                </header>

                {/* MAIN SPLIT GATES WORKSPACE */}
                <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12 flex flex-col lg:flex-row items-center justify-center gap-12 relative z-10">
                  
                  {/* Left Column Information Cards */}
                  <div className="w-full lg:w-1/2 space-y-6">
                    <div className="space-y-4">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold font-mono uppercase tracking-wide">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Google Gemini Model v3.5-Flash Active</span>
                      </div>
                      
                      <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white font-sans leading-tight">
                        Platform matches <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-sky-300 to-yellow-200">intelligence</span> with real opportunities.
                      </h2>
                      
                      <p className="text-sm md:text-base text-gray-400 leading-relaxed font-normal">
                        Fusing next-gen vector parsing to auto verdict job seekers instantly. Discover vacancies globally, calculate exact skill gap alignments, draft professional letters, or let recruiters query dossiers inside Accenture, Google, and Infosys.
                      </p>
                    </div>

                    {/* Stats summary row */}
                    <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/5">
                      <div>
                        <span className="text-2xl font-black text-blue-400 font-mono block">10+</span>
                        <span className="text-[10px] text-gray-500 uppercase tracking-widest font-mono">SEEDED ENTERPRISES</span>
                      </div>
                      <div>
                        <span className="text-2xl font-black text-yellow-400 font-mono block">50+</span>
                        <span className="text-[10px] text-gray-500 uppercase tracking-widest font-mono">COMPATIBLE CODES</span>
                      </div>
                      <div>
                        <span className="text-2xl font-black text-rose-500 font-mono block">100%</span>
                        <span className="text-[10px] text-gray-500 uppercase tracking-widest font-mono">CONTEXT ISOLATION</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column Auth & Gate Selection forms block */}
                  <div className="w-full lg:w-[480px] shrink-0">
                    <AnimatePresence mode="wait">
                      
                      {/* Gate Selection: Picks portal dynamically */}
                      {!portalChoice ? (
                        <motion.div
                          key="gate-selector"
                          initial={{ opacity: 0, x: 25 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -25 }}
                          className="bg-slate-950/60 border border-white/5 p-6 md:p-8 rounded-3xl backdrop-blur-2xl space-y-6"
                        >
                          <div>
                            <h3 className="text-lg font-bold text-white">Select Access Portal Gateway</h3>
                            <p className="text-xs text-gray-400 mt-1">Pick a specific segment below to login, register, or trace analytics.</p>
                          </div>

                          <div className="space-y-3">
                            <button
                              onClick={() => {
                                setPortalChoice('candidate');
                                setAuthMode('login');
                              }}
                              className="w-full p-4 hover:bg-slate-900 border border-slate-850 hover:border-blue-500 rounded-2xl flex items-center justify-between text-left group transition-all"
                            >
                              <div className="flex items-center gap-4">
                                <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
                                  <User className="w-5 h-5" />
                                </div>
                                <div>
                                  <h4 className="font-bold text-sm text-white group-hover:text-blue-400 transition-colors">Candidate Gateway</h4>
                                  <p className="text-[11px] text-gray-400 mt-0.5">Upload CVs, check matching scores, use AI Advice.</p>
                                </div>
                              </div>
                              <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all" />
                            </button>

                            <button
                              onClick={() => {
                                setPortalChoice('recruiter');
                                setAuthMode('login');
                              }}
                              className="w-full p-4 hover:bg-slate-900 border border-slate-850 hover:border-yellow-500 rounded-2xl flex items-center justify-between text-left group transition-all"
                            >
                              <div className="flex items-center gap-4">
                                <div className="p-3 bg-yellow-500/10 text-yellow-500 rounded-xl">
                                  <Building2 className="w-5 h-5" />
                                </div>
                                <div>
                                  <h4 className="font-bold text-sm text-white group-hover:text-yellow-400 transition-colors">Company Recruiter</h4>
                                  <p className="text-[11px] text-gray-400 mt-0.5">Post jobs globally, filter applicant dossiers, audit AI verdicts.</p>
                                </div>
                              </div>
                              <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-yellow-400 group-hover:translate-x-0.5 transition-all" />
                            </button>

                            <button
                              onClick={() => {
                                setPortalChoice('admin');
                                setAuthMode('login');
                              }}
                              className="w-full p-4 hover:bg-slate-900 border border-slate-850 hover:border-red-500 rounded-2xl flex items-center justify-between text-left group transition-all"
                            >
                              <div className="flex items-center gap-4">
                                <div className="p-3 bg-red-500/10 text-red-500 rounded-xl">
                                  <ShieldCheck className="w-5 h-5" />
                                </div>
                                <div>
                                  <h4 className="font-bold text-sm text-white group-hover:text-red-400 transition-colors">Super Administrator</h4>
                                  <p className="text-[11px] text-gray-400 mt-0.5">Trace live systems logs, seed companies, clean indexes.</p>
                                </div>
                              </div>
                              <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-red-400 group-hover:translate-x-0.5 transition-all" />
                            </button>
                          </div>
                        </motion.div>
                      ) : (
                        
                        /* Portal Credentials forms */
                        <motion.div
                          key="credentials-form"
                          initial={{ opacity: 0, x: -25 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 25 }}
                          className="bg-slate-950/60 border border-white/5 p-6 md:p-8 rounded-3xl backdrop-blur-2xl space-y-6"
                        >
                          <div>
                            <h3 className="text-lg font-bold text-white capitalize">
                              {portalChoice} {portalChoice === "admin" ? "Console Login" : authMode}
                            </h3>
                            <p className="text-xs text-gray-450 mt-1">
                              {portalChoice === "admin" 
                                ? "Root administration overrides. Input default demo credentials." 
                                : `Enter your details below to proceed into the ${portalChoice} dashboard.`
                              }
                            </p>
                          </div>

                          <form onSubmit={handleAuthSubmit} className="space-y-4 text-xs font-semibold">
                            
                            {/* Candidate/Recruiter Register field */}
                            {portalChoice !== "admin" && authMode === 'register' && (
                              <div className="space-y-1.5 animate-fade-in">
                                <label className="text-gray-300">Full Name</label>
                                <input
                                  type="text"
                                  value={nameInput}
                                  onChange={(e) => setNameInput(e.target.value)}
                                  placeholder="Jane Doe"
                                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-xs font-medium"
                                  required
                                />
                              </div>
                            )}

                            <div className="space-y-1.5">
                              <label className="text-gray-300">Email Address</label>
                              <input
                                type="email"
                                value={emailInput}
                                onChange={(e) => setEmailInput(e.target.value)}
                                placeholder="jane@domain.com"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-xs font-medium"
                                required
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-gray-300">Security Password</label>
                              <input
                                type="password"
                                value={passwordInput}
                                onChange={(e) => setPasswordInput(e.target.value)}
                                placeholder="••••••••"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-xs font-medium"
                                required
                              />
                            </div>

                            {/* Recruiter specific company domain attachment */}
                            {portalChoice === "recruiter" && authMode === 'register' && (
                              <div className="space-y-1.5 animate-fade-in text-xs font-semibold">
                                <label className="text-gray-300">Select Registered Corporate Employer</label>
                                <select
                                  value={selectedCompId}
                                  onChange={(e) => setSelectedCompId(e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-850 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-xs font-medium"
                                >
                                  {companies.map(c => (
                                    <option key={c.id} value={c.id}>{c.name} (Requires @{c.domain} email)</option>
                                  ))}
                                </select>
                                <p className="text-[10px] text-gray-500 italic mt-1 leading-normal">
                                  Your email's domain must precisely match candidate-side records. Register the company in Admin Console if missing.
                                </p>
                              </div>
                            )}

                            {/* Remember me and Forgot password options */}
                            {portalChoice !== "admin" && (
                              <div className="flex justify-between items-center text-xs py-1.5 animate-fade-in select-none">
                                <label className="flex items-center gap-2 cursor-pointer text-gray-300">
                                  <input 
                                    type="checkbox" 
                                    checked={rememberMe} 
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="accent-blue-500 rounded text-blue-600 bg-slate-900 border-slate-850" 
                                  />
                                  <span>Remember Me</span>
                                </label>
                                <button 
                                  type="button" 
                                  onClick={handleForgotPassword} 
                                  className="text-blue-400 hover:underline font-semibold"
                                >
                                  Forgot Password?
                                </button>
                              </div>
                            )}

                            {/* Form submit button */}
                            <button
                              type="submit"
                              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/10 transition-all cursor-pointer"
                            >
                              {portalChoice === "admin" 
                                ? "Root Console Override Log-in" 
                                : authMode === "login" 
                                ? "Gain Verified Portal Access" 
                                : "Create Sync Entity Registrate"
                              }
                            </button>
                          </form>

                          {/* Login / Register choices buttons */}
                          {portalChoice !== "admin" && (
                            <div className="text-center pt-2 border-t border-slate-800 text-xs text-gray-400">
                              {authMode === 'login' ? (
                                <p>
                                  Need a verified dossier?{" "}
                                  <button 
                                    onClick={() => setAuthMode('register')}
                                    className="text-blue-400 hover:underline font-bold"
                                  >
                                    Create New Account
                                  </button>
                                </p>
                              ) : (
                                <p>
                                  Already registered?{" "}
                                  <button 
                                    onClick={() => setAuthMode('login')}
                                    className="text-blue-400 hover:underline font-bold"
                                  >
                                    Login with Credentials
                                  </button>
                                </p>
                              )}
                            </div>
                          )}

                          {/* Pre-fill default passwords for easy demo evaluation */}
                          <div className="p-4 bg-slate-900 border border-slate-850 rounded-xl space-y-2.5 text-[11px] text-gray-400 font-mono">
                            <span className="font-bold text-white uppercase text-[10px] block mb-1">Evaluation Portals Credentials Quickfill</span>
                            {portalChoice === 'candidate' && (
                              <div className="space-y-2">
                                <div className="p-2 bg-slate-950 rounded-lg border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                  <div>
                                    <p className="text-white font-semibold">Jane Candidate</p>
                                    <p className="text-[10px]">candidate@hireiq.com / password123</p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => triggerQuickLogin("candidate@hireiq.com", "password123", "candidate")}
                                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[10px] font-bold transition-all cursor-pointer shrink-0"
                                  >
                                    One-Click Login
                                  </button>
                                </div>
                                <div className="p-2 bg-slate-950 rounded-lg border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                  <div>
                                    <p className="text-white font-semibold flex items-center gap-1">
                                      Rahul Sharma 
                                      <span className="px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 rounded text-[8px] font-bold font-sans animate-pulse">You</span>
                                    </p>
                                    <p className="text-[10px]">hshini78@gmail.com / heroo9</p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => triggerQuickLogin("hshini78@gmail.com", "heroo9", "candidate")}
                                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[10px] font-bold transition-all cursor-pointer shrink-0"
                                  >
                                    One-Click Login
                                  </button>
                                </div>
                              </div>
                            )}
                            {portalChoice === 'recruiter' && (
                              <div className="space-y-2">
                                <div className="p-2 bg-slate-950 rounded-lg border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                  <div>
                                    <p className="text-white font-semibold flex items-center gap-1">
                                      Sarah Recruiter
                                    </p>
                                    <p className="text-[10px]">recruiter@google.com / password123</p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => triggerQuickLogin("recruiter@google.com", "password123", "recruiter")}
                                    className="px-2.5 py-1 bg-yellow-600 hover:bg-yellow-500 text-white rounded text-[10px] font-bold transition-all cursor-pointer shrink-0"
                                  >
                                    One-Click Login
                                  </button>
                                </div>
                              </div>
                            )}
                            {portalChoice === 'admin' && (
                              <div className="space-y-2">
                                <div className="p-2 bg-slate-950 rounded-lg border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                  <div>
                                    <p className="text-white font-semibold">Root Administrator</p>
                                    <p className="text-[10px]">admin@hireiq.com / admin</p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => triggerQuickLogin("admin@hireiq.com", "admin", "admin")}
                                    className="px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-[10px] font-bold transition-all cursor-pointer shrink-0"
                                  >
                                    One-Click Login
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>

                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </main>

                {/* Footer and credit line */}
                <footer className="py-8 bg-slate-950/40 relative z-10 text-center">
                  <p className="text-[10px] text-gray-600 font-mono tracking-widest uppercase">
                    HireIQ Recruitment Platform • Secure Isolated Sandbox Node
                  </p>
                </footer>
              </div>
            )}

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
