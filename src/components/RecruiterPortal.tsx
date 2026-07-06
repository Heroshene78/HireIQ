import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Building2, Briefcase, Users, FileText, PlusCircle, 
  Settings, Bell, TrendingUp, Filter, Eye, CheckCircle2, 
  XCircle, Clock, MapPin, DollarSign, Brain, Calendar, 
  Check, ArrowUpRight, HelpCircle, AlertCircle, Trash2, X, Pencil
} from "lucide-react";
import { Company, Job, Application, Recruiter } from "../types";

interface RecruiterPortalProps {
  user: Recruiter;
  company: Company;
  onLogout: () => void;
  showToast: (msg: string, type: 'success' | 'info' | 'error') => void;
}

export default function RecruiterPortal({ user, company, onLogout, showToast }: RecruiterPortalProps) {
  const [activeTab, setActiveTab] = useState<string>("overview");
  
  // State from server
  const [applications, setApplications] = useState<Application[]>([]);
  const [existingJobs, setExistingJobs] = useState<Job[]>([]);
  const [analytics, setAnalytics] = useState<any>({
    totalJobs: 0,
    totalApps: 0,
    selected: 0,
    underReview: 0,
    rejected: 0,
    recentActivity: []
  });

  // New Job Post Form State
  const [jobTitle, setJobTitle] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [jobType, setJobType] = useState("Full-time");
  const [jobSalary, setJobSalary] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [jobReqsText, setJobReqsText] = useState("");
  const [jobSkillsText, setJobSkillsText] = useState("");
  const [isPosting, setIsPosting] = useState(false);

  // Focus View State
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  // Edit Job Posting State
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editType, setEditType] = useState("Full-time");
  const [editSalary, setEditSalary] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editReqsText, setEditReqsText] = useState("");
  const [editSkillsText, setEditSkillsText] = useState("");

  const startEditJob = (job: Job) => {
    setEditingJob(job);
    setEditTitle(job.title);
    setEditLocation(job.location);
    setEditType(job.type);
    setEditSalary(job.salary);
    setEditDesc(job.description);
    setEditReqsText(job.requirements ? job.requirements.join("\n") : "");
    setEditSkillsText(job.skillsRequired ? job.skillsRequired.join(", ") : "");
  };

  const handleEditJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJob) return;
    try {
      const res = await fetch("/api/recruiter/edit-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: editingJob.id,
          title: editTitle,
          location: editLocation,
          type: editType,
          salary: editSalary,
          description: editDesc,
          skillsRequired: editSkillsText.split(",").map(s => s.trim()).filter(Boolean),
          requirements: editReqsText.split("\n").map(s => s.trim()).filter(Boolean)
        })
      });
      if (res.ok) {
        showToast("Job posting updated successfully!", "success");
        setEditingJob(null);
        fetchRecruiterData();
      } else {
        throw new Error("Failed to edit job listing.");
      }
    } catch (err) {
      console.error(err);
      showToast("Underdeveloped pipeline. Could not modify vacancy.", "error");
    }
  };

  const fetchRecruiterData = async () => {
    try {
      // Applications inbox for THIS company only
      const appRes = await fetch(`/api/recruiter/applications/${company.id}`);
      if (appRes.ok) {
        const apps = await appRes.json();
        setApplications(apps);
      }

      // Jobs posted by THIS company only
      const jRes = await fetch("/api/jobs");
      if (jRes.ok) {
        const allJobs = await jRes.json();
        const companyJobs = allJobs.filter((j: Job) => j.companyId === company.id);
        setExistingJobs(companyJobs);
      }

      // Analytics
      const aRes = await fetch(`/api/recruiter/analytics/${company.id}`);
      if (aRes.ok) {
        const analyticData = await aRes.json();
        setAnalytics(analyticData);
      }
    } catch (e) {
      console.error("Failed to load recruiter data:", e);
    }
  };

  useEffect(() => {
    fetchRecruiterData();
    // Poll to keep jobs/applications in sync automatically without manual hot-refresh
    const interval = setInterval(fetchRecruiterData, 5000);
    return () => clearInterval(interval);
  }, [company.id]);

  // Handle Post New Job
  const handlePostJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !jobDesc.trim()) {
      showToast("Job title and description are required.", "error");
      return;
    }

    setIsPosting(true);
    try {
      const requirements = jobReqsText.split("\n").map(r => r.trim()).filter(Boolean);
      const skillsRequired = jobSkillsText.split(",").map(s => s.trim()).filter(Boolean);

      const res = await fetch("/api/recruiter/post-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: company.id,
          title: jobTitle,
          location: jobLocation || "Remote",
          type: jobType,
          salary: jobSalary || "Competitive",
          description: jobDesc,
          requirements,
          skillsRequired
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to post job");
      }

      showToast("Job Posted Successfully", "success");
      
      // Reset Form fields
      setJobTitle("");
      setJobLocation("");
      setJobType("Full-time");
      setJobSalary("");
      setJobDesc("");
      setJobReqsText("");
      setJobSkillsText("");
      
      fetchRecruiterData();
      setActiveTab("jobs"); // Switch to jobs tab list
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setIsPosting(false);
    }
  };

  // Delete Job Posting Action
  const handleDeleteJob = async (jobId: string) => {
    if (!confirm("Are you sure you want to remove this job posting? This action is irreversible and deletes matching applications.")) return;
    try {
      const res = await fetch("/api/admin/delete-item", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "job", id: jobId })
      });
      if (res.ok) {
        showToast("Job removed successfully", "success");
        fetchRecruiterData();
      }
    } catch (e) {
      showToast("Removal failed", "error");
    }
  };

  return (
    <div className="min-h-screen text-slate-100 flex flex-col md:flex-row font-sans">
      
      {/* SIDEBAR BLOCK */}
      <aside className="w-full md:w-64 bg-slate-950/80 border-b md:border-b-0 md:border-r border-slate-900 backdrop-blur-xl flex flex-col justify-between py-6 shrink-0">
        <div>
          {/* Header Title Logo */}
          <div className="px-6 mb-8 flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-blue-600 via-indigo-600 to-yellow-500 rounded-xl shadow-lg shadow-blue-500/20">
              <Building2 className="w-6 h-6 text-yellow-300" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white font-sans flex items-center">
                HIRE<span className="text-yellow-400 font-extrabold font-black">IQ</span>
              </h2>
              <span className="text-[10px] text-gray-500 font-mono tracking-widest block font-bold">RECRUITER v2.5</span>
            </div>
          </div>

          {/* Affiliated company info badge */}
          <div className="px-4 mb-6">
            <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800/40 text-center relative">
              <span className="text-[9px] uppercase font-bold text-blue-400 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 inline-block mb-2">
                {company.name} Recruiter
              </span>
              <h3 className="text-xs font-bold text-white truncate">{user.name}</h3>
              <p className="text-[10px] text-gray-400 mt-0.5 truncate">{user.email}</p>
            </div>
          </div>

          {/* Tab lists */}
          <nav className="px-3 space-y-1">
            {[
              { id: "overview", label: "Dashboard Overview", icon: TrendingUp },
              { id: "inbox", label: "Applications Inbox", icon: Users, badge: applications.length },
              { id: "post-job", label: "Post New Job", icon: PlusCircle },
              { id: "jobs", label: "Manage Posted Jobs", icon: Briefcase, badge: existingJobs.length },
              { id: "settings", label: "Company Profile", icon: Settings }
            ].map(tab => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSelectedApp(null);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-xs font-medium transition-all ${
                    isSelected 
                      ? "bg-slate-900 text-blue-400 border border-blue-500/20 shadow-md shadow-blue-500/5 font-semibold" 
                      : "text-gray-400 hover:text-white hover:bg-slate-900/30"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isSelected ? "text-blue-400" : "text-gray-400"}`} />
                    <span>{tab.label}</span>
                  </div>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="px-2 py-0.5 bg-yellow-600 text-[9px] text-white rounded-full font-bold">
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
            className="w-full py-2 bg-slate-900/60 border border-slate-800 hover:bg-red-950/20 hover:border-red-500/20 text-gray-400 hover:text-red-400 rounded-lg text-xs font-semibold transition-all"
          >
            Log Out Securely
          </button>
          <p className="text-[9px] text-gray-500 text-center font-mono mt-4">
            Segmented: {company.id} workspace
          </p>
        </div>
      </aside>

      {/* WORKSPACE CONTENT */}
      <main className="flex-1 bg-gradient-to-b from-slate-950 to-slate-900/85 p-6 md:p-8 overflow-y-auto max-h-screen">
        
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
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">Recruitment Dashboard</h1>
                  <p className="text-sm text-gray-400">Telemetry logs and diagnostic analytics for {company.name}.</p>
                </div>

                {/* Main bento stats row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {[
                    { label: "TOTAL VACANCIES", count: analytics.totalJobs, icon: Briefcase, color: "text-purple-400", bg: "bg-purple-500/10" },
                    { label: "APPLICATIONS GATHERED", count: analytics.totalApps, icon: Users, color: "text-blue-400", bg: "bg-blue-500/10" },
                    { label: "SELECTED BY AI SCORE", count: analytics.selected, icon: CheckCircle2, color: "text-green-400", bg: "bg-green-500/10" },
                    { label: "UNDER RECRUITER REVIEW", count: analytics.underReview, icon: Clock, color: "text-yellow-400", bg: "bg-yellow-500/10" },
                    { label: "REJECTED BY AUTO VERDICT", count: analytics.rejected, icon: XCircle, color: "text-red-500", bg: "bg-red-500/10" }
                  ].map((stat, i) => {
                    const Icon = stat.icon;
                    return (
                      <div key={i} className="bg-slate-900/60 border border-slate-800/80 p-5 rounded-2xl backdrop-blur-md relative overflow-hidden">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[9px] text-gray-400 font-mono tracking-wider block mb-1">{stat.label}</span>
                            <h2 className={`text-2xl font-extrabold font-sans ${stat.color}`}>{stat.count}</h2>
                          </div>
                          <div className={`p-2 rounded-xl ${stat.bg} ${stat.color}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Visual Chart Block (SVG driven) */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Pipeline Visual Chart */}
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl lg:col-span-2">
                    <h2 className="text-sm font-bold text-white mb-4 uppercase font-mono tracking-wider">Application Funnel Ratios</h2>
                    
                    {analytics.totalApps > 0 ? (
                      <div className="space-y-4 pt-2">
                        {[
                          { label: "Selected (>=80% Match)", count: analytics.selected, color: "bg-green-500", rawColor: "text-green-400" },
                          { label: "Under Review (60% - 79%)", count: analytics.underReview, color: "bg-yellow-500", rawColor: "text-yellow-400" },
                          { label: "Rejected (<60%)", count: analytics.rejected, color: "bg-red-500", rawColor: "text-red-500" }
                        ].map((chunk, i) => {
                          const percentage = Math.round((chunk.count / analytics.totalApps) * 100);
                          return (
                            <div key={i} className="space-y-1.5">
                              <div className="flex justify-between text-xs font-semibold">
                                <span className="text-gray-300">{chunk.label}</span>
                                <span className={chunk.rawColor}>{chunk.count} ({percentage}%)</span>
                              </div>
                              <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden">
                                <div 
                                  className={`${chunk.color} h-full transition-all duration-1000`} 
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-8 text-center text-gray-500 italic text-xs">
                        No pipelines processed yet. Post solutions to launch applications!
                      </div>
                    )}
                  </div>

                  {/* Company Registry Telemetry */}
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
                    <h2 className="text-sm font-bold text-white mb-4 uppercase font-mono tracking-wider">Workspace Analytics</h2>
                    <div className="space-y-3.5 text-xs text-slate-300">
                      <div>
                        <span className="text-gray-500 block mb-0.5">Industry Sector</span>
                        <span className="font-semibold text-white">{company.industry}</span>
                      </div>
                      <div>
                        <span className="text-gray-500 block mb-0.5">Affiliated Domain</span>
                        <span className="font-mono text-blue-400">{company.domain}</span>
                      </div>
                      <div>
                        <span className="text-gray-500 block mb-0.5">Headquarters Base</span>
                        <span>{company.headquarters}</span>
                      </div>
                      <div>
                        <span className="text-gray-500 block mb-0.5">System Token</span>
                        <span className="font-mono text-[10px] text-gray-400">{company.id}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Activities */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-gray-300 font-mono uppercase tracking-wider">Recent Local Submissions</h3>
                  <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl overflow-hidden">
                    <div className="px-6 py-3 border-b border-slate-800/80 bg-slate-900/80 flex items-center justify-between text-[11px] text-gray-400 font-mono uppercase">
                      <span>Candidate</span>
                      <span>Job Applied</span>
                      <span>Compatibility Match</span>
                      <span>Verdict</span>
                    </div>

                    <div className="divide-y divide-slate-800">
                      {applications.slice(0, 5).map(app => (
                        <div key={app.id} className="px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 text-xs">
                          <div>
                            <span className="font-bold text-white block">{app.candidateName}</span>
                            <span className="text-[10px] text-gray-500 font-mono block">{app.candidateEmail}</span>
                          </div>
                          <span className="text-slate-300 font-medium">{app.jobTitle}</span>
                          <span className="text-blue-400 font-mono font-bold">{app.matchPercentage}% Score</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            app.status === "Selected" 
                              ? "bg-green-500/10 text-green-400 border border-green-500/20" 
                              : app.status === "Under Review" 
                              ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20" 
                              : "bg-red-500/10 text-red-500 border border-red-500/20"
                          }`}>
                            {app.status}
                          </span>
                        </div>
                      ))}

                      {applications.length === 0 && (
                        <p className="p-8 text-center text-gray-500 italic text-xs">No submitted candidate dossiers found yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB APPLICATIONS INBOX */}
            {activeTab === "inbox" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Applications Inbox Pipeline</h1>
                  <p className="text-sm text-gray-400">Diagnose dossier files, auto generated summaries, strengths and development gaps calculated server-side.</p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  {/* Left Mail Inbox */}
                  <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-2xl xl:col-span-1 space-y-3 max-h-[600px] overflow-y-auto">
                    <h3 className="text-xs uppercase text-gray-500 font-mono tracking-wider font-bold mb-1 px-2 flex justify-between items-center">
                      <span>Dossier Stream ({applications.length})</span>
                      <Filter className="w-3.5 h-3.5" />
                    </h3>

                    {applications.map(app => {
                      const isSelected = selectedApp?.id === app.id;
                      return (
                        <button
                          key={app.id}
                          onClick={() => setSelectedApp(app)}
                          className={`w-full text-left p-4 rounded-xl border transition-all relative block ${
                            isSelected 
                              ? "bg-slate-950 border-blue-500 shadow-md shadow-blue-500/10" 
                              : "bg-slate-900/50 border-slate-800/60 hover:border-slate-700 hover:bg-slate-900"
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-extrabold text-xs text-white leading-tight truncate max-w-[150px]">{app.candidateName}</h4>
                              <p className="text-[10px] text-gray-400 mt-1 leading-none font-mono truncate max-w-[160px]">{app.candidateEmail}</p>
                            </div>
                            <span className="text-[10px] font-black text-blue-400 font-mono">{app.matchPercentage}%</span>
                          </div>

                          <div className="mt-3 flex justify-between items-center text-[10px]">
                            <span className="text-gray-300 font-medium leading-none truncate max-w-[140px]">{app.jobTitle}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              app.status === "Selected" 
                                ? "bg-green-500/10 text-green-400" 
                                : app.status === "Under Review" 
                                ? "bg-yellow-500/10 text-yellow-400" 
                                : "bg-red-500/10 text-red-500"
                            }`}>
                              {app.status}
                            </span>
                          </div>
                        </button>
                      );
                    })}

                    {applications.length === 0 && (
                      <p className="p-8 text-center text-gray-500 italic text-xs">Inbox container empty.</p>
                    )}
                  </div>

                  {/* Right focused analytical dashboard */}
                  <div className="xl:col-span-2 space-y-6">
                    {selectedApp ? (
                      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6">
                        
                        {/* Profile Header card info */}
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-5">
                          <div>
                            <div className="flex items-center gap-2">
                              <h2 className="text-xl font-extrabold text-white">{selectedApp.candidateName}</h2>
                              <span className="px-2 py-0.5 text-[10px] bg-blue-600/15 text-blue-400 border border-blue-500/20 rounded font-black font-mono">
                                ATS Score Compatibility: {selectedApp.matchPercentage}%
                              </span>
                            </div>
                            <p className="text-xs text-gray-400 mt-1">Applying for role: <strong className="text-slate-200">{selectedApp.jobTitle}</strong></p>
                          </div>
                          
                          <span className={`px-4 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                            selectedApp.status === "Selected" 
                              ? "bg-green-500/15 text-green-400 border border-green-500/25" 
                              : selectedApp.status === "Under Review" 
                              ? "bg-yellow-500/15 text-yellow-400 border border-yellow-500/25"
                              : "bg-red-500/15 text-red-400 border border-red-500/25"
                          }`}>
                            AI Auto Verdict Status: {selectedApp.status}
                          </span>
                        </div>

                        {/* Bento analysis blocks */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                          
                          {/* Dossier Details */}
                          <div className="space-y-4 bg-slate-950 p-4 rounded-xl border border-slate-850">
                            <h4 className="text-xs font-bold text-yellow-400 font-mono uppercase tracking-wider flex items-center gap-2">
                              <Users className="w-4 h-4 text-yellow-400" />
                              <span>Candidate Raw Dossier</span>
                            </h4>

                            {selectedApp.resumeData ? (
                              <div className="space-y-3 text-xs text-slate-300">
                                <div>
                                  <span className="text-gray-500 uppercase font-mono text-[9px] block">Extracted Contact</span>
                                  <span>{selectedApp.resumeData.phone || "Not captured"}</span>
                                </div>
                                <div className="space-y-1">
                                  <span className="text-gray-500 uppercase font-mono text-[9px] block">Parsed Skills</span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {selectedApp.resumeData.skills.map((s, i) => (
                                      <span key={i} className="px-2 py-0.5 bg-slate-900 rounded border border-slate-800 text-[10px]">
                                        {s}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <span className="text-gray-500 uppercase font-mono text-[9px] block">Education Registry</span>
                                  <ul className="list-disc list-inside space-y-0.5 text-[11px] text-gray-400">
                                    {selectedApp.resumeData.education.map((edu, i) => <li key={i}>{edu}</li>)}
                                  </ul>
                                </div>
                                <div>
                                  <span className="text-gray-500 uppercase font-mono text-[9px] block">Work History Experience</span>
                                  <ul className="list-disc list-inside space-y-0.5 text-[11px] text-gray-400">
                                    {selectedApp.resumeData.experience.map((edu, i) => <li key={i}>{edu}</li>)}
                                  </ul>
                                </div>
                              </div>
                            ) : (
                              <p className="text-gray-500 italic font-medium">No resume structure in file.</p>
                            )}
                          </div>

                          {/* AI Candidate Analysis */}
                          <div className="space-y-4 bg-slate-950 p-4 rounded-xl border border-slate-850">
                            <h4 className="text-xs font-bold text-blue-400 font-mono uppercase tracking-wider flex items-center gap-2">
                              <Brain className="w-4 h-4 text-blue-400" />
                              <span>AI Diagnostics & Recommendation</span>
                            </h4>

                            <div className="space-y-3.5">
                              <div>
                                <span className="text-gray-500 uppercase font-mono text-[9px] block">ATS Synapse Reason</span>
                                <p className="italic text-gray-300">"{selectedApp.aiReason}"</p>
                              </div>
                              
                              {selectedApp.analysis && (
                                <div className="space-y-3 pt-2.5 border-t border-slate-800/80 text-[11px]">
                                  <div>
                                    <span className="text-green-400 font-bold font-mono tracking-wide block uppercase text-[10px] mb-1">Target Strengths</span>
                                    <ul className="space-y-0.5 text-gray-400 list-disc list-inside">
                                      {selectedApp.analysis.strengths.slice(0, 3).map((st, i) => <li key={i}>{st}</li>)}
                                    </ul>
                                  </div>
                                  <div>
                                    <span className="text-yellow-500 font-bold font-mono tracking-wide block uppercase text-[10px] mb-1">Missing Tool Gap</span>
                                    <ul className="space-y-0.5 text-gray-400 list-disc list-inside">
                                      {selectedApp.analysis.missingSkills.slice(0, 3).map((st, i) => <li key={i}>{st}</li>)}
                                    </ul>
                                  </div>
                                  <div>
                                    <span className="text-blue-400 font-bold font-mono tracking-wide block uppercase text-[10px] mb-1">Recruiter recommendation</span>
                                    <ul className="space-y-0.5 text-gray-400 list-disc list-inside">
                                      {selectedApp.analysis.recommendations.slice(0, 3).map((st, i) => <li key={i}>{st}</li>)}
                                    </ul>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Professional application letter view block */}
                        <div className="space-y-2">
                          <h4 className="text-xs uppercase text-gray-500 font-bold font-mono tracking-wider">Candidate Professional Application Letter</h4>
                          <p className="text-xs font-mono bg-slate-950 p-5 rounded-xl border border-slate-900 leading-relaxed text-slate-300 whitespace-pre-line max-h-60 overflow-y-auto">
                            {selectedApp.applicationLetter}
                          </p>
                        </div>

                      </div>
                    ) : (
                      <div className="h-full bg-slate-900/40 border border-slate-800 rounded-3xl p-12 text-center flex flex-col justify-center items-center">
                        <Users className="w-16 h-16 text-gray-600 mb-3" />
                        <h3 className="text-sm font-bold text-white mb-1">No Active Detail Selected</h3>
                        <p className="text-xs text-gray-400 max-w-sm">Select any applicant card in the dossier column on the left to review parsed parameters and ATS matching diagnostics.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB POST NEW JOB */}
            {activeTab === "post-job" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Post New Job Vacancy</h1>
                  <p className="text-sm text-gray-400">Immediately published. Candidates browse logs are updated dynamically without system restarts.</p>
                </div>

                <form onSubmit={handlePostJob} className="bg-slate-900/60 border border-slate-800/80 p-6 rounded-2xl max-w-3xl space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium">
                    <div className="space-y-1.5 col-span-2">
                      <label className="text-gray-300">Job Role Title <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        placeholder="e.g. Lead Machine Learning Architect"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-gray-300">Location Base</label>
                      <input
                        type="text"
                        value={jobLocation}
                        onChange={(e) => setJobLocation(e.target.value)}
                        placeholder="e.g. New York, NY / Remote"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-gray-300">Salary Range Compensation</label>
                      <input
                        type="text"
                        value={jobSalary}
                        onChange={(e) => setJobSalary(e.target.value)}
                        placeholder="e.g. $140k - $185k"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-gray-300">Employment Type</label>
                      <select
                        value={jobType}
                        onChange={(e) => setJobType(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
                      >
                        <option value="Full-time">Full-time</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Remote">Remote</option>
                        <option value="Contract">Contract</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-gray-300">Primary Core Skills Required <span className="text-gray-500">(comma separated)</span></label>
                      <input
                        type="text"
                        value={jobSkillsText}
                        onChange={(e) => setJobSkillsText(e.target.value)}
                        placeholder="e.g. React, TypeScript, Node.js, Docker"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs font-medium">
                    <label className="text-gray-300">Detailed Role Description <span className="text-red-500">*</span></label>
                    <textarea
                      rows={4}
                      value={jobDesc}
                      onChange={(e) => setJobDesc(e.target.value)}
                      placeholder="Identify core operations, development goals, team parameters..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-white focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>

                  <div className="space-y-1.5 text-xs font-medium">
                    <label className="text-gray-300">Requirements & Qualifications <span className="text-gray-500">(Enter each requirement on a new line)</span></label>
                    <textarea
                      rows={3}
                      value={jobReqsText}
                      onChange={(e) => setJobReqsText(e.target.value)}
                      placeholder="e.g. BS in Computer Science or Equivalent&#10;3+ years production system design"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isPosting}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-bold text-xs rounded-xl"
                  >
                    {isPosting ? "Synchronizing system registries..." : "Publish Job Globally"}
                  </button>
                </form>
              </div>
            )}

            {/* TAB MANAGE POSTED JOBS */}
            {activeTab === "jobs" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Active Postings Registry</h1>
                  <p className="text-sm text-gray-400">Total active job listings posted globally under your company workspace.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {existingJobs.map(job => (
                    <div key={job.id} className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[9px] bg-slate-950 text-yellow-500 border border-slate-850 px-2 py-0.5 rounded font-bold uppercase">{job.type}</span>
                            <h3 className="text-sm font-bold text-white mt-2">{job.title}</h3>
                          </div>
                          
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => startEditJob(job)}
                              className="p-1.5 bg-slate-950 text-gray-400 hover:text-blue-400 border border-slate-800 rounded transition-all cursor-pointer"
                              title="Edit Vacancy"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteJob(job.id)}
                              className="p-1.5 bg-slate-950 text-gray-400 hover:text-red-400 border border-slate-800 rounded transition-all cursor-pointer"
                              title="Delete Vacancy"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-slate-300 my-3 line-clamp-3 leading-relaxed">{job.description}</p>
                        
                        <div className="flex flex-wrap gap-1.5 mb-4">
                          {job.skillsRequired.map((s, i) => (
                            <span key={i} className="text-[9px] bg-slate-950 text-slate-400 px-1.5 py-0.5 rounded border border-slate-900">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 flex justify-between items-center text-xs mt-3">
                        <span className="text-blue-400 font-bold font-mono">{job.salary}</span>
                        <span className="text-gray-500 font-mono text-[10px]">{job.location}</span>
                      </div>
                    </div>
                  ))}

                  {existingJobs.length === 0 && (
                    <div className="col-span-full p-8 text-center bg-slate-900/40 border border-slate-800 rounded-2xl">
                      <p className="text-xs text-gray-400">You haven't posted any job listings under {company.name} yet.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB COMPANY PROFILE/SETTINGS */}
            {activeTab === "settings" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Company Information Page</h1>
                  <p className="text-sm text-gray-400">Core company and branding configurations utilized in candidates browse dashboard.</p>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 max-w-xl space-y-4">
                  <div className="space-y-1">
                    <span className="text-xs text-gray-550 block font-mono font-bold">About the Brand</span>
                    <h2 className="text-lg font-bold text-white">{company.name}</h2>
                    <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-850 mt-1">{company.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-800 grid grid-cols-2 gap-4 text-xs font-semibold">
                    <div>
                      <span className="text-[10px] text-gray-500 font-mono block">CORPORATE DOMAIN</span>
                      <span className="text-slate-300 truncate font-mono">{company.domain}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 font-mono block">WEBSITE LINK</span>
                      <span className="text-blue-400 truncate font-mono">{company.website}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* EDIT JOB MODAL */}
            {editingJob && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in" onClick={() => setEditingJob(null)}>
                <div 
                  className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
                    <div>
                      <h3 className="text-sm font-bold text-white uppercase font-mono tracking-wider text-blue-400">Edit Corporate Postings</h3>
                      <p className="text-[11px] text-gray-400 mt-0.5">Modify vacancies parameters down to precise compatibility keys.</p>
                    </div>
                    <button 
                      onClick={() => setEditingJob(null)}
                      className="p-1.5 bg-slate-850 hover:bg-slate-800 rounded-lg text-gray-400 hover:text-white transition-all cursor-pointer mr-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form onSubmit={handleEditJobSubmit} className="p-6 overflow-y-auto space-y-4 text-xs font-semibold">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-gray-300">Job Role Title <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500 text-xs font-medium"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-gray-300">Vacancies Location <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          value={editLocation}
                          onChange={(e) => setEditLocation(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500 text-xs font-medium"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-gray-300">Financial Salary <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          value={editSalary}
                          onChange={(e) => setEditSalary(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500 text-xs font-medium"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-gray-300">Employment Segment Type</label>
                        <select
                          value={editType}
                          onChange={(e) => setEditType(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500 text-xs font-medium"
                        >
                          <option value="Full-time">Full-time Engagement</option>
                          <option value="Part-time">Part-time Engagement</option>
                          <option value="Contract">Contract Assignment</option>
                          <option value="Remote">Remote Workspace</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-gray-300">Core Vacancy Skills Required <span className="text-gray-500">(comma-separated)</span></label>
                      <input
                        type="text"
                        value={editSkillsText}
                        onChange={(e) => setEditSkillsText(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500 text-xs font-medium"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-gray-300">Detailed Role Description <span className="text-red-500">*</span></label>
                      <textarea
                        rows={4}
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-white focus:outline-none focus:border-blue-500 text-xs font-medium"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-gray-300">Requirements & Qualifications <span className="text-gray-500">(Each requirement on a new line)</span></label>
                      <textarea
                        rows={3}
                        value={editReqsText}
                        onChange={(e) => setEditReqsText(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-white focus:outline-none focus:border-blue-500 text-xs font-medium"
                      />
                    </div>

                    <div className="pt-4 border-t border-slate-800 flex justify-end gap-3 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setEditingJob(null)}
                        className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-white rounded-xl transition-all cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all shadow-lg shadow-blue-500/10 cursor-pointer"
                      >
                        Publish Edits
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
