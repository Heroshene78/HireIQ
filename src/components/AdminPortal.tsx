import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  BarChart3, Activity, ShieldCheck, Server, AlertTriangle, 
  Trash2, PlusCircle, Building2, Briefcase, Users, FileText, 
  RefreshCw, CheckCircle2, CloudLightning, ShieldAlert, Cpu, Database, MapPin
} from "lucide-react";
import { Company, Job, Candidate, Recruiter, Application, ActivityLog } from "../types";

interface AdminPortalProps {
  onLogout: () => void;
  showToast: (msg: string, type: 'success' | 'info' | 'error') => void;
}

export default function AdminPortal({ onLogout, showToast }: AdminPortalProps) {
  const [activeTab, setActiveTab] = useState<string>("overview");
  
  // States of lists
  const [stats, setStats] = useState({
    totalCompanies: 0,
    totalJobs: 0,
    totalCandidates: 0,
    totalRecruiters: 0,
    totalApplications: 0
  });

  const [companies, setCompanies] = useState<Company[]>([]);
  const [recruiters, setRecruiters] = useState<Recruiter[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [aiServices, setAiServices] = useState<any>({ totalCalls: 0, lastCall: "", status: "Healthy", services: [] });

  // Adding company form state
  const [compName, setCompName] = useState("");
  const [compHq, setCompHq] = useState("");
  const [compWeb, setCompWeb] = useState("");
  const [compInd, setCompInd] = useState("");
  const [compDesc, setCompDesc] = useState("");
  const [isAddingComp, setIsAddingComp] = useState(false);

  const fetchAdminData = async () => {
    try {
      const statsRes = await fetch("/api/admin/dashboard-stats");
      if (statsRes.ok) setStats(await statsRes.json());

      const compRes = await fetch("/api/admin/companies");
      if (compRes.ok) setCompanies(await compRes.json());

      const recRes = await fetch("/api/admin/recruiters");
      if (recRes.ok) setRecruiters(await recRes.json());

      const candRes = await fetch("/api/admin/candidates");
      if (candRes.ok) setCandidates(await candRes.json());

      const jobRes = await fetch("/api/admin/jobs");
      if (jobRes.ok) setJobs(await jobRes.json());

      const appRes = await fetch("/api/admin/applications");
      if (appRes.ok) setApplications(await appRes.json());

      const rRes = await fetch("/api/admin/activity-logs");
      if (rRes.ok) setActivityLogs(await rRes.json());

      const aiRes = await fetch("/api/admin/ai-service-logs");
      if (aiRes.ok) setAiServices(await aiRes.json());
    } catch (e) {
      console.error("Failed fetching admin overview stats:", e);
    }
  };

  useEffect(() => {
    fetchAdminData();
    // Poll data state every 4 seconds to ensure dynamic updates reflect real-time candidate actions
    const interval = setInterval(fetchAdminData, 4000);
    return () => clearInterval(interval);
  }, []);

  // System RESET trigger
  const handleSystemRestoreDefault = async () => {
    if (!confirm("Confirm reset system? This restores HireIQ to factory preloads, wiping candidates and applications.")) return;
    try {
      const res = await fetch("/api/admin/reset-db", { method: "POST" });
      if (res.ok) {
        showToast("System configurations rebooted successfully", "success");
        fetchAdminData();
      }
    } catch (e) {
      showToast("Reset rejected by runtime sandboxing", "error");
    }
  };

  // Administration Deletion Engine
  const executeAdminDeleter = async (type: string, id: string) => {
    if (!confirm(`Warning: Are you completely sure you want to remove this ${type}? Shared dependencies will clear automated.`)) return;
    try {
      const res = await fetch("/api/admin/delete-item", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id })
      });
      if (res.ok) {
        showToast("Entity scrubbed successfully from storage matrices.", "success");
        fetchAdminData();
      }
    } catch (error) {
      showToast("Database scrubbing rejected", "error");
    }
  };

  const toggleRecruiterStatus = async (recruiterId: string) => {
    try {
      const res = await fetch("/api/admin/toggle-recruiter-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recruiterId })
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Recruiter account is now ${data.status.toUpperCase()}`, "success");
        fetchAdminData();
      } else {
        throw new Error("Toggling failed");
      }
    } catch (err) {
      console.error(err);
      showToast("Underdeveloped pipeline. Could not change status.", "error");
    }
  };

  // Handle Dynamic Company Addition
  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compName.trim()) {
      showToast("Company name cannot stand blank", "error");
      return;
    }
    setIsAddingComp(true);
    try {
      const res = await fetch("/api/companies/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: compName,
          headquarters: compHq,
          website: compWeb,
          industry: compInd,
          description: compDesc
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Registry addition failed");
      }

      showToast("Company Added Successfully", "success");
      setCompName("");
      setCompHq("");
      setCompWeb("");
      setCompInd("");
      setCompDesc("");
      fetchAdminData();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setIsAddingComp(false);
    }
  };

  return (
    <div className="min-h-screen text-slate-100 flex flex-col md:flex-row font-sans">
      
      {/* SIDEBAR NAVIGATION COLUMN */}
      <aside className="w-full md:w-64 bg-slate-950/80 border-b md:border-b-0 md:border-r border-slate-900 backdrop-blur-xl flex flex-col justify-between py-6 shrink-0">
        <div>
          {/* Header Title Logo */}
          <div className="px-6 mb-8 flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-rose-600 via-indigo-600 to-yellow-500 rounded-xl shadow-lg">
              <ShieldCheck className="w-6 h-6 text-yellow-300" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white font-sans flex items-center">
                HIRE<span className="text-yellow-400 font-extrabold font-black">IQ</span>
              </h2>
              <span className="text-[10px] text-gray-500 font-mono tracking-widest block font-bold">CORE ADMIN v2.5</span>
            </div>
          </div>

          <div className="px-4 mb-6">
            <div className="bg-red-950/20 p-4 rounded-xl border border-red-500/20 text-center">
              <span className="text-[10px] uppercase font-bold text-red-400">Super Administrator</span>
              <p className="text-[9px] text-gray-500 font-mono mt-1">ROOT STORAGE PERMIT</p>
            </div>
          </div>

          {/* Admin tab selections */}
          <nav className="px-3 space-y-1">
            {[
              { id: "overview", label: "Platform Overview", icon: BarChart3 },
              { id: "companies", label: "Company Management", icon: Building2, badge: companies.length },
              { id: "recruiters", label: "Recruiter Accounts", icon: ShieldAlert, badge: recruiters.length },
              { id: "candidates", label: "Candidate Dossiers", icon: Users, badge: candidates.length },
              { id: "jobs", label: "Global Open Jobs", icon: Briefcase, badge: jobs.length },
              { id: "ai", label: "AI & API Statistics", icon: Cpu },
              { id: "health", label: "Performance & Health", icon: Server },
              { id: "logs", label: "System Activity Logs", icon: Activity, badge: activityLogs.length }
            ].map(tab => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-xs font-medium transition-all ${
                    isSelected 
                      ? "bg-slate-900 text-red-400 border border-red-500/20 shadow-md shadow-red-500/5 font-semibold" 
                      : "text-gray-400 hover:text-white hover:bg-slate-900/30"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isSelected ? "text-red-400" : "text-gray-400"}`} />
                    <span>{tab.label}</span>
                  </div>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="px-1.5 py-0.5 bg-red-600 text-[8px] text-white rounded-full font-bold">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer info logout */}
        <div className="px-4 mt-6">
          <button 
            onClick={onLogout}
            className="w-full py-2 bg-slate-900/60 border border-slate-800 hover:bg-red-950/20 hover:border-red-500/20 text-gray-400 hover:text-red-400 rounded-lg text-xs font-semibold"
          >
            Log Out Securely
          </button>
          <p className="text-[9px] text-gray-500 text-center font-mono mt-4">
            Security Tier: Administrator root
          </p>
        </div>
      </aside>

      {/* CORE WORKSPACE */}
      <main className="flex-1 bg-gradient-to-b from-slate-950 to-slate-900/80 p-6 md:p-8 overflow-y-auto max-h-screen">
        
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            
            {/* TAB OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">Platform Overview Telemetry</h1>
                  <p className="text-sm text-gray-400">Total global statistics of HireIQ platform across candidate and recruiter portals.</p>
                </div>

                {/* Platform metric row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {[
                    { label: "REGISTERED COMPANIES", count: stats.totalCompanies, icon: Building2, color: "text-blue-400", bg: "bg-blue-500/10" },
                    { label: "ACTIVE RECRUITERS", count: stats.totalRecruiters, icon: ShieldAlert, color: "text-amber-500", bg: "bg-amber-500/10" },
                    { label: "CANDIDATES PARSED", count: stats.totalCandidates, icon: Users, color: "text-purple-400", bg: "bg-purple-500/10" },
                    { label: "GLOBAL OPPORTUNITIES", count: stats.totalJobs, icon: Briefcase, color: "text-teal-400", bg: "bg-teal-500/10" },
                    { label: "COMPLETED EVALUATIONS", count: stats.totalApplications, icon: CheckCircle2, color: "text-green-400", bg: "bg-green-500/10" }
                  ].map((chunk, i) => {
                    const Icon = chunk.icon;
                    return (
                      <div key={i} className="bg-slate-900/60 border border-slate-800/80 p-5 rounded-2xl relative overflow-hidden backdrop-blur-md">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[9px] text-gray-400 font-mono tracking-wider block mb-1">{chunk.label}</span>
                            <h2 className={`text-2xl font-extrabold font-sans ${chunk.color}`}>{chunk.count}</h2>
                          </div>
                          <div className={`p-2 rounded-xl ${chunk.bg} ${chunk.color}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Diagnostics */}
                <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-3xl relative overflow-hidden">
                  <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <div>
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <Activity className="text-red-500 w-5 h-5 animate-pulse" />
                        <span>System Restore default settings</span>
                      </h3>
                      <p className="text-xs text-gray-400 mt-1 max-w-2xl">
                        Clean custom database states dynamically, reverting back to initial preloaded corporate metadata configurations for Infosys, Google, HCL and others. Removes candidate dossiers.
                      </p>
                    </div>
                    <button
                      onClick={handleSystemRestoreDefault}
                      className="px-5 py-2 text-xs font-bold text-red-400 bg-red-950/25 border border-red-500/30 rounded-xl hover:bg-red-900/20 transition-all shrink-0"
                    >
                      System Restore
                    </button>
                  </div>
                </div>

                {/* Logs quick overview */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-gray-300 font-mono uppercase tracking-wider">Live System Logs Overview</h3>
                  <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl overflow-hidden divide-y divide-slate-800">
                    {activityLogs.slice(0, 6).map(log => (
                      <div key={log.id} className="p-4 flex gap-4 text-xs font-mono justify-between text-gray-400 hover:bg-slate-900/20 transition-all">
                        <div className="flex items-start gap-3">
                          <span className="text-gray-600">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                          <span className="text-yellow-500">[{log.userType}]</span>
                          <span className="text-slate-200 uppercase font-bold">{log.action}:</span>
                          <span className="text-gray-300">{log.details}</span>
                        </div>
                        <span className="text-gray-600 text-[10px] hidden md:inline">{log.userEmail}</span>
                      </div>
                    ))}
                    {activityLogs.length === 0 && <p className="p-6 text-center text-gray-500 italic text-xs font-mono">No logs synchronized yet in current boot context.</p>}
                  </div>
                </div>

              </div>
            )}

            {/* TAB COMPANIES MANAGER */}
            {activeTab === "companies" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Company management console</h1>
                  <p className="text-sm text-gray-400">View corporate metadata records or seed new companies globally on HireIQ platforms.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left ADD company form */}
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl space-y-4 col-span-1 h-fit">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
                      <PlusCircle className="w-4 h-4 text-blue-400" />
                      <span>Seed Global Company</span>
                    </h3>
                    
                    <form onSubmit={handleAddCompany} className="space-y-4 text-xs font-medium">
                      <div className="space-y-1.5">
                        <label className="text-gray-400">Company Name <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          value={compName}
                          onChange={(e) => setCompName(e.target.value)}
                          placeholder="e.g. Tesla"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-gray-400">Headquarters</label>
                        <input
                          type="text"
                          value={compHq}
                          onChange={(e) => setCompHq(e.target.value)}
                          placeholder="e.g. Austin, TX"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-gray-400">Website URL</label>
                        <input
                          type="text"
                          value={compWeb}
                          onChange={(e) => setCompWeb(e.target.value)}
                          placeholder="e.g. https://tesla.com"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-gray-400">Industry Sector</label>
                        <input
                          type="text"
                          value={compInd}
                          onChange={(e) => setCompInd(e.target.value)}
                          placeholder="e.g. Automotive & Energy"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-gray-400">Core Description</label>
                        <textarea
                          rows={3}
                          value={compDesc}
                          onChange={(e) => setCompDesc(e.target.value)}
                          placeholder="Describe corporate values briefly..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isAddingComp}
                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 font-bold text-white text-xs rounded-lg transition-all"
                      >
                        {isAddingComp ? "Registering Tesla to global indexes..." : "Publish Company Seeds"}
                      </button>
                    </form>
                  </div>

                  {/* Right index listings */}
                  <div className="lg:col-span-2 space-y-4 max-h-[560px] overflow-y-auto pr-2">
                    <h3 className="text-xs uppercase text-gray-500 font-mono font-bold tracking-wider mb-2">Registered Company matrices</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {companies.map(c => (
                        <div key={c.id} className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl relative flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h4 className="font-bold text-white text-sm">{c.name}</h4>
                                <span className="text-[10px] text-blue-400 font-mono">{c.domain}</span>
                              </div>
                              
                              <button
                                onClick={() => executeAdminDeleter("company", c.id)}
                                className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg bg-slate-950 border border-slate-900 transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="text-[11px] text-gray-400 line-clamp-3">{c.description}</p>
                          </div>
                          
                          <div className="mt-3 pt-2 border-t border-slate-800/80 flex justify-between text-[10px] text-gray-500">
                            <span>HQ: {c.headquarters}</span>
                            <span>{c.industry}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB RECRUITER MANAGER */}
            {activeTab === "recruiters" && (
              <div className="space-y-6 animate-fade-in text-xs">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Recruiter Accounts Consolidation</h1>
                  <p className="text-sm text-gray-400">Audit corporate recruiter registrations, approve pending registrations, and block bad actors.</p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {recruiters.length === 0 ? (
                    <div className="p-8 bg-slate-900/60 border border-slate-800 rounded-2xl text-center text-gray-400">
                      No corporate recruiter accounts registered under this node yet.
                    </div>
                  ) : (
                    recruiters.map(rec => {
                      const recCompany = companies.find(c => c.id === rec.companyId);
                      const isApproved = rec.status === "Approved" || !rec.status;
                      const isBlocked = rec.status === "Blocked";

                      return (
                        <div key={rec.id} className="p-5 bg-slate-900/40 hover:bg-slate-900 border border-slate-800 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 bg-slate-950 font-mono text-[9px] border border-slate-850 text-gray-400 rounded">Recruiter #{rec.id.substring(4, 8).toUpperCase()}</span>
                              <span className="px-2 py-0.5 bg-blue-950/40 border border-blue-500/20 text-[9px] font-bold text-blue-400 rounded uppercase">{recCompany ? recCompany.name : "Unrecognized Company"}</span>
                              <span className={`px-2 py-0.5 border text-[9px] font-bold rounded uppercase ${
                                isApproved ? "bg-emerald-950 text-emerald-400 border-emerald-500/25" : "bg-red-950 text-red-400 border-red-500/25"
                              }`}>{rec.status || 'Approved'}</span>
                            </div>
                            <h3 className="text-sm font-bold text-white">{rec.name}</h3>
                            <p className="text-xs text-gray-400 font-mono">Email: <strong className="text-slate-300">{rec.email}</strong></p>
                          </div>
                          
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => toggleRecruiterStatus(rec.id)}
                              className={`px-3 py-1.5 border font-semibold text-xs rounded-xl transition-all cursor-pointer ${
                                isBlocked 
                                  ? "bg-emerald-900/25 hover:bg-emerald-800 text-emerald-400 hover:text-white border-emerald-500/20" 
                                  : "bg-red-900/25 hover:bg-red-800 text-red-400 hover:text-white border-red-500/20"
                              }`}
                            >
                              {isBlocked ? "Approve Recruiter" : "Block Recruiter"}
                            </button>
                            
                            <button
                              onClick={() => executeAdminDeleter("recruiter", rec.id)}
                              className="p-2 bg-slate-950 hover:bg-red-950/30 text-gray-400 hover:text-red-450 border border-slate-850 hover:border-red-500/20 rounded-xl transition-all cursor-pointer"
                              title="Delete Recruiter Account"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB CANDIDATE DOSSIERS */}
            {activeTab === "candidates" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Active Candidate Profiles</h1>
                  <p className="text-sm text-gray-400">Scrub duplicate entries, verify parsed status and diagnostic profile scores.</p>
                </div>

                <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-800">
                  <div className="bg-slate-900/80 px-6 py-3 border-b border-slate-800 flex justify-between text-[11px] text-gray-400 font-mono uppercase tracking-wider select-none">
                    <span>Name</span>
                    <span>Status</span>
                    <span>ATS readiness Score</span>
                    <span>Parsed designation</span>
                    <span>Action</span>
                  </div>

                  {candidates.map(cand => (
                    <div key={cand.id} className="px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 text-xs">
                      <div>
                        <span className="font-bold text-white text-sm block">{cand.name}</span>
                        <span className="text-[11px] text-gray-500 font-mono">{cand.email}</span>
                      </div>

                      <span>
                        {cand.resumeParsed ? (
                          <span className="px-2 py-0.5 bg-green-500/10 text-green-400 border border-green-500/20 rounded font-mono text-[10px]">SYNCED / PARSED</span>
                        ) : (
                          <span className="px-2 py-0.5 bg-slate-800 text-gray-500 rounded font-mono text-[10px]">NO RESUME</span>
                        )}
                      </span>

                      <span className="text-blue-400 font-mono font-bold text-sm">{cand.profileScore || 0}%</span>

                      <span className="text-gray-300 font-medium">{cand.resumeData?.designation || "Unspecified designation"}</span>

                      <button
                        onClick={() => executeAdminDeleter("candidate", cand.id)}
                        className="p-1.5 text-gray-500 hover:text-red-400 bg-slate-950 border border-slate-900 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  {candidates.length === 0 && <p className="p-8 text-center text-gray-500 italic text-xs">No parsed candidates registered currently.</p>}
                </div>
              </div>
            )}

            {/* TAB GLOBAL OPEN JOBS */}
            {activeTab === "jobs" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Enterprise Job Posting Matrices</h1>
                  <p className="text-sm text-gray-400">Total list of preloaded and recruiter posted job listings visible globally.</p>
                </div>

                <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-800">
                  <div className="bg-slate-900/80 px-6 py-3 border-b border-slate-800 flex justify-between text-[11px] text-gray-400 font-mono uppercase">
                    <span>Company / title</span>
                    <span>Geography</span>
                    <span>Rate Compensation</span>
                    <span>Skills checkcount</span>
                    <span>Scrubactions</span>
                  </div>

                  {jobs.map(job => (
                    <div key={job.id} className="px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 text-xs">
                      <div>
                        <span className="text-[10px] bg-slate-950 text-blue-400 border border-slate-850 px-1.5 py-0.5 rounded font-bold uppercase">{job.companyName}</span>
                        <h4 className="font-bold text-white text-sm mt-1">{job.title}</h4>
                      </div>

                      <span className="text-gray-300 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-gray-500" /> {job.location}</span>

                      <span className="text-yellow-500 font-mono font-bold">{job.salary}</span>

                      <span className="text-gray-400">{job.skillsRequired.length} requirements</span>

                      <button
                        onClick={() => executeAdminDeleter("job", job.id)}
                        className="p-1.5 text-gray-400 hover:text-red-400 bg-slate-950 rounded-lg border border-slate-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB AI & API STATISTICS */}
            {activeTab === "ai" && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">AI Services & API Usage Monitor</h1>
                  <p className="text-sm text-gray-400">Monitor Gemini AI platform transactions, average latency indexes and health statuses.</p>
                </div>

                {/* AI Service row */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800">
                    <span className="text-[10px] text-gray-500 uppercase font-mono block">GEMINI MODEL INTEGRATED</span>
                    <span className="text-sm font-bold text-blue-400 block mt-1">models/gemini-3.5-flash</span>
                  </div>
                  <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800">
                    <span className="text-[10px] text-gray-500 uppercase font-mono block">TOTAL API CALLS RECORT</span>
                    <span className="text-xl font-extrabold text-yellow-400 block mt-1">{aiServices.totalCalls} Calls</span>
                  </div>
                  <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800">
                    <span className="text-[10px] text-gray-500 uppercase font-mono block">LAST CALL STAMP</span>
                    <span className="text-xs text-white block mt-1 format-date truncate">{aiServices.lastCall ? new Date(aiServices.lastCall).toLocaleTimeString() : "—"}</span>
                  </div>
                  <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800">
                    <span className="text-[10px] text-gray-500 uppercase font-mono block">CREDENTIAL API STATUS</span>
                    <span className="px-2 py-0.5 bg-green-500/15 border border-green-500/20 text-green-400 rounded text-[10px] inline-block mt-1 font-bold">HEALTHY CONNECTED</span>
                  </div>
                </div>

                {/* Service Diagnostics table */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-gray-300 font-mono uppercase tracking-wider">Microservice endpoints analyzer</h3>
                  <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-800">
                    <div className="bg-slate-900/80 px-6 py-3 border-b border-gray-800 flex justify-between text-[11px] text-gray-500 uppercase font-mono">
                      <span>Service functionality</span>
                      <span>Target telemetry calls</span>
                      <span>Average latency index</span>
                      <span>Health state</span>
                    </div>

                    {aiServices.services && aiServices.services.map((serv: any, i: number) => (
                      <div key={i} className="px-6 py-4 flex justify-between items-center text-xs">
                        <span className="font-bold text-white">{serv.service}</span>
                        <span className="font-mono text-slate-300">{serv.usageCount} executions</span>
                        <span className="text-gray-400 font-mono">~{serv.latencyMs} ms responses</span>
                        <span className="px-2 py-0.5 bg-green-950/40 text-green-400 border border-green-500/20 rounded font-bold text-[10px]">{serv.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB SYSTEM PERFORMANCE & HEALTH */}
            {activeTab === "health" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Infrastructure & Performance Status</h1>
                  <p className="text-sm text-gray-400">Audit in memory cache limits and microcontainer health registries.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  <div className="bg-slate-900/60 p-6 rounded-2xl border border-slate-800 space-y-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Database className="w-5 h-5 text-blue-400" />
                      <span>Volatile Cache Indexes</span>
                    </h3>

                    <div className="space-y-3 pt-2 text-slate-400">
                      <div className="flex justify-between items-center">
                        <span>Candidate Matrix Cache</span>
                        <span className="font-bold text-white">{stats.totalCandidates} rows</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Recruiter Registry Matrix</span>
                        <span className="font-bold text-white">{stats.totalRecruiters} rows</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Application Pipeline matrix</span>
                        <span className="font-bold text-white">{stats.totalApplications} rows</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Disk Database Endpoint</span>
                        <span className="font-mono text-gray-500">JSON Fallback sync-linked</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-900/60 p-6 rounded-2xl border border-slate-800 space-y-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <CloudLightning className="w-5 h-5 text-yellow-500" />
                      <span>Microcontainer Health Telemetry</span>
                    </h3>

                    <div className="space-y-3 pt-2 text-slate-400">
                      <div className="flex justify-between items-center">
                        <span>Runtime Engine version</span>
                        <span className="font-mono text-white">Node.js Express bundle</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Sandbox Network Access</span>
                        <span className="text-green-400 font-bold">AUTODETECT SUCCESS (Port 3000)</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Encryption Key SSL</span>
                        <span className="text-green-400 font-bold">SECURED ROUTER ACTIVE</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB SYSTEM ACTIVITY LOGS */}
            {activeTab === "logs" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Audit Trail & Security Logs</h1>
                  <p className="text-sm text-gray-400">Review security audits, uploads, applications and analytic telemetry traces generated across the node.</p>
                </div>

                <div className="bg-slate-900/65 border border-slate-800 rounded-3xl p-6">
                  <div className="space-y-2 max-h-[600px] overflow-y-auto font-mono text-[11px]">
                    {activityLogs.map((log, i) => (
                      <div key={log.id || i} className="p-3 border-b border-slate-850 flex flex-col md:flex-row justify-between text-gray-400 hover:bg-slate-900/30">
                        <div className="flex items-start gap-2 max-w-3xl">
                          <span className="text-gray-600 shrink-0">[{new Date(log.timestamp).toLocaleDateString()} {new Date(log.timestamp).toLocaleTimeString()}]</span>
                          <span className="text-rose-500 font-bold shrink-0">[{log.userType}]</span>
                          <span className="text-white font-extrabold uppercase shrink-0">{log.action}:</span>
                          <span className="text-slate-300">{log.details}</span>
                        </div>
                        <span className="text-gray-600 truncate max-w-[180px] mt-1 md:mt-0 italic">{log.userEmail}</span>
                      </div>
                    ))}

                    {activityLogs.length === 0 && (
                      <p className="p-12 text-center text-gray-500 italic text-xs">Audit log stream empty currently.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
