import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Briefcase, FileText, Compass, Sparkles, Target, 
  MessageSquare, User, Bell, Settings, Award, Bookmark,
  UploadCloud, BrainCircuit, Search, MapPin, DollarSign, 
  ArrowRight, ShieldCheck, HelpCircle, ChevronRight, CheckCircle2, AlertTriangle, X
} from "lucide-react";
import { Job, ExtractedResume, ResumeAnalysis, Application, Candidate } from "../types";

interface CandidatePortalProps {
  user: Candidate;
  onLogout: () => void;
  showToast: (msg: string, type: 'success' | 'info' | 'error') => void;
}

export default function CandidatePortal({ user, onLogout, showToast }: CandidatePortalProps) {
  const [activeTab, setActiveTab] = useState<string>("overview");
  const [candidateProfile, setCandidateProfile] = useState<Candidate>(user);
  
  // Data State
  const [allJobs, setAllJobs] = useState<Job[]>([]);
  const [myApplications, setMyApplications] = useState<Application[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  // Resume Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [uploadOption, setUploadOption] = useState<'file' | 'text'>('file');

  // Applying State
  const [isApplying, setIsApplying] = useState<string | null>(null);

  // Career Coach State
  const [coachMessage, setCoachMessage] = useState("");
  const [coachHistory, setCoachHistory] = useState<Array<{ role: 'user' | 'coach', text: string }>>([
    { role: 'coach', text: `Greetings, I am your elite HireIQ AI Career Coach. Upload your resume and I will construct customized career strategies, suggest mock questions, and highlight target skill pathways for you.` }
  ]);
  const [isCoachTyping, setIsCoachTyping] = useState(false);

  // Fetch candidate profile, jobs and applications on load
  const refetchAllData = async () => {
    try {
      const pRes = await fetch(`/api/candidate/profile/${user.id}`);
      if (pRes.ok) {
        const pData = await pRes.json();
        setCandidateProfile(pData);
      }

      const jRes = await fetch("/api/jobs");
      if (jRes.ok) {
        const jData = await jRes.json();
        setAllJobs(jData);
      }

      const aRes = await fetch(`/api/candidate/applications/${user.id}`);
      if (aRes.ok) {
        const aData = await aRes.json();
        setMyApplications(aData);
      }
    } catch (e) {
      console.error("Data refetched in vain:", e);
    }
  };

  useEffect(() => {
    refetchAllData();
    // Poll for changes every 5 seconds to ensure global job posts and company states synchronize automatically
    const interval = setInterval(refetchAllData, 5000);
    return () => clearInterval(interval);
  }, [user.id]);

  // Handle Drag & Drop events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processSelectedFile(e.target.files[0]);
    }
  };

  // Convert files cleanly to base64 and forward to Express AI Parser
  const processSelectedFile = async (file: File) => {
    try {
      setIsUploading(true);
      showToast("Starting secure file upload...", "info");
      
      const reader = new FileReader();
      
      // We read text files as text, or everything as base64 for Gemini multimodal input!
      if (file.type === "text/plain") {
        reader.onload = async (event) => {
          const rawText = event.target?.result as string;
          await requestParsing({ rawText, fileName: file.name });
        };
        reader.readAsText(file);
      } else {
        reader.onload = async (event) => {
          const base64String = event.target?.result as string;
          const base64Content = base64String.split(",")[1];
          await requestParsing({ 
            fileBase64: base64Content, 
            fileMimeType: file.type || "application/pdf", 
            fileName: file.name 
          });
        };
        reader.readAsDataURL(file);
      }
    } catch (error: any) {
      showToast(`Error reading file: ${error.message}`, "error");
      setIsUploading(false);
    }
  };

  // Triggers server-side AI Parser
  const requestParsing = async (payload: { rawText?: string; fileBase64?: string; fileMimeType?: string; fileName?: string }) => {
    try {
      const res = await fetch("/api/candidate/parse-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: user.id,
          ...payload
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to analyze resume.");
      }

      if (data.fallbackActive) {
        showToast("💡 API Quota Exceeded. Active local fallback parse.", "info");
      } else {
        showToast("Resume Uploaded Successfully", "success");
        showToast("Resume Parsed Successfully", "success");
        showToast("AI Analysis Completed", "success");
      }
      
      refetchAllData();
      setActiveTab("analysis"); // switch to analysis view
    } catch (err: any) {
      showToast(`AI Parsing Limit: ${err.message}`, "error");
    } finally {
      setIsUploading(false);
    }
  };

  // Parse typed text resume directly
  const handleTextResumeSubmit = async () => {
    if (!resumeText.trim()) {
      showToast("Please enter your resume details.", "info");
      return;
    }
    setIsUploading(true);
    await requestParsing({ rawText: resumeText });
  };

  // Candidate initiates application (AI score calculation + auto verdict)
  const handleApplyToJob = async (jobId: string) => {
    if (!candidateProfile.resumeParsed) {
      showToast("Please upload or parse your resume first in the dynamic tabs.", "error");
      setActiveTab("resume");
      return;
    }

    try {
      setIsApplying(jobId);
      const res = await fetch("/api/candidate/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: user.id,
          jobId
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Submission failed.");
      }

      if (data.application?.fallbackActive) {
        showToast("💡 API Quota Exceeded. Active local fallback ATS analysis.", "info");
      } else {
        showToast("Application Submitted", "success");
        showToast("Status Updated", "success");
      }
      
      refetchAllData();
      setActiveTab("applications"); // Switch to My Applications tracker
      setSelectedJob(null);
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setIsApplying(null);
    }
  };

  // AI Career Coach interaction loop
  const handleSendMessageToCoach = async () => {
    if (!coachMessage.trim()) return;

    const userMsg = coachMessage;
    setCoachMessage("");
    setCoachHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsCoachTyping(true);

    try {
      const res = await fetch("/api/candidate/career-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: user.id,
          message: userMsg,
          history: coachHistory.slice(1) // exclude initial greeting from context
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Coach not reachable.");
      }

      if (data.fallbackActive) {
        showToast("💡 API Quota Exceeded! Local career coach advice enabled.", "info");
      }

      setCoachHistory(prev => [...prev, { role: 'coach', text: data.text }]);
    } catch (e: any) {
      setCoachHistory(prev => [...prev, { role: 'coach', text: `Apologies, my synaptic connection is temporarily degraded: ${e.message}. Please verify your API keys.` }]);
    } finally {
      setIsCoachTyping(false);
    }
  };

  // Filter skills matching
  const checkSkillMatchStatus = (jobSkills: string[]) => {
    if (!candidateProfile.resumeData?.skills) return { matchPercent: 0, matching: [], missing: jobSkills };
    
    const candidateSkills = candidateProfile.resumeData.skills.map(s => s.toLowerCase());
    const matching = jobSkills.filter(s => candidateSkills.some(cs => cs.includes(s.toLowerCase()) || s.toLowerCase().includes(cs)));
    const missing = jobSkills.filter(s => !candidateSkills.some(cs => cs.includes(s.toLowerCase()) || s.toLowerCase().includes(cs)));
    
    const percent = Math.floor((matching.length / jobSkills.length) * 100);
    return {
      matchPercent: isNaN(percent) ? 0 : percent,
      matching,
      missing
    };
  };

  const toggleSaveJob = async (jobId: string) => {
    try {
      const res = await fetch("/api/candidate/toggle-saved-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId: candidateProfile.id, jobId })
      });
      if (res.ok) {
        const data = await res.json();
        setCandidateProfile(prev => ({
          ...prev,
          savedJobIds: data.savedJobIds
        }));
        const isSaved = data.savedJobIds.includes(jobId);
        showToast(isSaved ? "Job saved successfully!" : "Job removed from saved list.", "success");
      } else {
        throw new Error("Could not save job.");
      }
    } catch (err) {
      console.error(err);
      showToast("Underdeveloped pipeline. Could not bookmark job.", "error");
    }
  };

  // Filter jobs based on search queries
  const filteredJobs = allJobs.filter(j => 
    j.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    j.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    j.skillsRequired.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen text-slate-100 flex flex-col md:flex-row font-sans">
      
      {/* SIDE NAVIGATION COLUMN */}
      <aside className="w-full md:w-64 bg-slate-950/80 border-b md:border-b-0 md:border-r border-slate-900 backdrop-blur-xl flex flex-col justify-between py-6 shrink-0">
        <div>
          {/* Side Header Logo */}
          <div className="px-6 mb-8 flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-blue-600 via-indigo-600 to-yellow-500 rounded-xl shadow-lg shadow-blue-500/20">
              <BrainCircuit className="w-6 h-6 text-yellow-300" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white font-sans flex items-center">
                HIRE<span className="text-yellow-400 font-extrabold">IQ</span>
              </h2>
              <span className="text-[10px] text-gray-500 font-mono tracking-widest block font-bold">CANDIDATE v2.5</span>
            </div>
          </div>

          {/* User brief card */}
          <div className="px-4 mb-6">
            <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800/40 text-center relative overflow-hidden group">
              <div className="absolute top-1 right-2 flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" />
                <span className="text-[8px] text-green-400 font-mono">LIVE</span>
              </div>
              <div className="w-12 h-12 bg-blue-900/40 text-blue-300 ring-2 ring-blue-500/30 rounded-full flex items-center justify-center mx-auto mb-2 text-lg font-bold">
                {candidateProfile.name ? candidateProfile.name.charAt(0) : "U"}
              </div>
              <h3 className="text-xs font-semibold text-white whitespace-nowrap overflow-hidden text-ellipsis">{candidateProfile.name || "Candidate Profile"}</h3>
              <p className="text-[10px] text-gray-400 mb-2 truncate">{candidateProfile.email}</p>
              
              {/* Profile Score meter */}
              <div className="mt-1">
                <div className="flex justify-between text-[9px] text-gray-400 mb-1">
                  <span>ATS Score Readiness</span>
                  <span className="text-blue-400 font-bold">{candidateProfile.profileScore || 0}%</span>
                </div>
                <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-yellow-500 h-full transition-all duration-1000" 
                    style={{ width: `${candidateProfile.profileScore || 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Nav list */}
          <nav className="px-3 space-y-1">
            {[
              { id: "overview", label: "Overview", icon: Compass },
              { id: "resume", label: "Resume Upload", icon: FileText },
              { id: "browse", label: "Browse Jobs", icon: Briefcase },
              { id: "aimatches", label: "AI Job Matches", icon: Sparkles },
              { id: "applications", label: "My Applications", icon: Target, badge: myApplications.length },
              { id: "savedjobs", label: "Saved Jobs", icon: Bookmark, badge: candidateProfile.savedJobIds?.length || 0 },
              { id: "notifications", label: "Notifications", icon: Bell, badge: myApplications.filter(a => a.status === 'Selected').length },
              { id: "learningpaths", label: "Learning Paths", icon: Award },
              { id: "coach", label: "AI Career Coach", icon: MessageSquare },
              { id: "analysis", label: "Profile Score", icon: ShieldCheck },
              { id: "settings", label: "Settings", icon: Settings }
            ].map(tab => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSelectedJob(null);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-2 rounded-lg text-xs font-medium transition-all ${
                    isSelected 
                      ? "bg-slate-900 text-blue-400 border border-blue-500/20 shadow-md shadow-blue-500/5 font-semibold" 
                      : "text-gray-400 hover:text-white hover:bg-slate-900/30"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-3.5 h-3.5 ${isSelected ? "text-blue-400" : "text-gray-400"}`} />
                    <span>{tab.label}</span>
                  </div>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="px-1.5 py-0.5 bg-blue-600 text-[8px] text-white rounded-full font-bold">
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
            Secured via Server-Side AI SDK
          </p>
        </div>
      </aside>

      {/* PORTAL CORE WORKSPACE */}
      <main className="flex-1 bg-gradient-to-b from-slate-950 to-slate-900/80 p-6 md:p-8 overflow-y-auto max-h-screen">
        
        {/* TAB WORKSPACE */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            
            {/* OVERVIEW TAB */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div>
                  <div className="flex items-center gap-2 text-yellow-400 mb-1 text-xs tracking-wider uppercase font-mono font-bold">
                    <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                    <span>Next-Gen Intelligent Sourcing</span>
                  </div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">Candidate Launchpad</h1>
                  <p className="text-sm text-gray-400">Maximize your career opportunities by matching high compatibility roles immediately on HireIQ.</p>
                </div>

                {/* Main bento stats row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-900/60 border border-slate-800/80 p-5 rounded-2xl backdrop-blur-md relative overflow-hidden group hover:border-blue-500/20 transition-all">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] text-gray-400 font-mono tracking-wider block mb-1">ATS READINESS</span>
                        <h2 className="text-3xl font-extrabold text-blue-400 font-sans">{candidateProfile.profileScore || 0}%</h2>
                      </div>
                      <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
                        <Award className="w-5 h-5" />
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-3">Ready index matching high contrast vacancies globally.</p>
                  </div>

                  <div className="bg-slate-900/60 border border-slate-800/80 p-5 rounded-2xl backdrop-blur-md relative overflow-hidden group hover:border-blue-500/20 transition-all">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] text-gray-400 font-mono tracking-wider block mb-1">APPLICATIONS</span>
                        <h2 className="text-3xl font-extrabold text-yellow-400 font-sans">{myApplications.length}</h2>
                      </div>
                      <div className="p-3 bg-yellow-500/10 text-yellow-400 rounded-xl">
                        <Target className="w-5 h-5" />
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-3">Calculated applications automatically evaluated by AI.</p>
                  </div>

                  <div className="bg-slate-900/60 border border-slate-800/80 p-5 rounded-2xl backdrop-blur-md relative overflow-hidden group hover:border-blue-500/20 transition-all">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] text-gray-400 font-mono tracking-wider block mb-1">OFFER READY</span>
                        <h2 className="text-3xl font-extrabold text-green-400 font-sans">
                          {myApplications.filter(a => a.status === "Selected").length}
                        </h2>
                      </div>
                      <div className="p-3 bg-green-500/10 text-green-400 rounded-xl">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-3 font-medium">Automatic selected matches fitting high benchmarks.</p>
                  </div>

                  <div className="bg-slate-900/60 border border-slate-800/80 p-5 rounded-2xl backdrop-blur-md relative overflow-hidden group hover:border-blue-500/20 transition-all">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] text-gray-400 font-mono tracking-wider block mb-1">AVAILABLE JOBS</span>
                        <h2 className="text-3xl font-extrabold text-purple-400 font-sans">{allJobs.length}</h2>
                      </div>
                      <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl">
                        <Briefcase className="w-5 h-5" />
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-3">Preloaded and recruiter synchronization active.</p>
                  </div>
                </div>

                {/* Resume Status Panel */}
                <div className="border border-slate-800 rounded-2xl bg-slate-900/30 p-6 backdrop-blur-md">
                  <div className="flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center">
                    <div>
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <span>Parser Synchronization Status:</span>
                        {candidateProfile.resumeParsed ? (
                          <span className="px-2 py-0.5 text-[9px] bg-green-500/20 text-green-400 rounded border border-green-500/20">SYNCED</span>
                        ) : (
                          <span className="px-2 py-0.5 text-[9px] bg-yellow-500/20 text-yellow-500 rounded border border-yellow-500/20">NEEDS RESUME</span>
                        )}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1 max-w-2xl">
                        Upload your resume document to active matching vectors. Our AI will automatically calculate ATS matches against listings inside Accenture, Google, Microsoft, Infosys, and more instantly.
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab("resume")}
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/10 hover:shadow-blue-600/25 transition-all w-full lg:w-auto shrink-0"
                    >
                      {candidateProfile.resumeParsed ? "Upload/Update Resume File" : "Launch AI Resume Parser"}
                    </button>
                  </div>
                </div>

                {/* Matching Vacancies Highlights */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-300 font-mono uppercase tracking-wider">Top Compatible Opportunities</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {allJobs.slice(0, 4).map(job => {
                      const matchResult = checkSkillMatchStatus(job.skillsRequired);
                      return (
                        <div key={job.id} className="p-5 bg-slate-900/40 border border-slate-800/80 rounded-2xl hover:border-slate-700/80 transition-all flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <span className="text-[10px] bg-slate-800 text-gray-300 px-2 py-0.5 rounded font-mono font-bold uppercase">{job.companyName}</span>
                                <h4 className="text-base font-bold text-white mt-1.5">{job.title}</h4>
                                <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3.5 h-3.5 text-gray-500" />
                                  <span>{job.location}</span>
                                </p>
                              </div>
                              <span className={`px-2.5 py-1 text-xs font-black rounded-lg ${
                                matchResult.matchPercent >= 80 
                                  ? "bg-green-500/10 text-green-400 border border-green-500/20" 
                                  : matchResult.matchPercent >= 50 
                                  ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20" 
                                  : "bg-slate-800 text-gray-400"
                              }`}>
                                {candidateProfile.resumeParsed ? `${matchResult.matchPercent}% Match` : "— % Match"}
                              </span>
                            </div>

                            {/* Skills required briefly */}
                            <div className="flex flex-wrap gap-1.5 mt-3">
                              {job.skillsRequired.map((ps, i) => (
                                <span key={i} className="text-[10px] bg-slate-900 text-slate-300 px-2 py-0.5 rounded border border-slate-800">
                                  {ps}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-800/60 flex justify-between items-center">
                            <span className="text-xs text-blue-400 font-mono font-semibold">{job.salary}</span>
                            <button
                              onClick={() => {
                                setSelectedJob(job);
                                setActiveTab("browse");
                              }}
                              className="text-xs font-bold text-white hover:text-blue-400 flex items-center gap-1 group"
                            >
                              <span>Inspect Details</span>
                              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-all text-gray-500 group-hover:text-blue-400" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* RESUME UPLOAD TAB */}
            {activeTab === "resume" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">AI Resume Analyst Engine</h1>
                  <p className="text-sm text-gray-400">Upload documents or paste plain-text files. The model starts an independent isolated session to parse data cleanly.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Controls */}
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl space-y-6 lg:col-span-2">
                    <div className="flex justify-center border-b border-slate-800 pb-4">
                      <div className="flex bg-slate-950 p-1 rounded-xl">
                        <button
                          onClick={() => setUploadOption('file')}
                          className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${uploadOption === 'file' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
                        >
                          Upload File (PDF / Images / Docs)
                        </button>
                        <button
                          onClick={() => setUploadOption('text')}
                          className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${uploadOption === 'text' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
                        >
                          Paste Raw Resume Text
                        </button>
                      </div>
                    </div>

                    {uploadOption === 'file' ? (
                      <div
                        onDragEnter={handleDrag}
                        onDragOver={handleDrag}
                        onDragLeave={handleDrag}
                        onDrop={handleDrop}
                        className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${
                          dragActive 
                            ? "border-blue-500 bg-slate-900/80" 
                            : "border-slate-800 bg-slate-950/40 hover:border-slate-700"
                        }`}
                      >
                        <input
                          id="resume-file-input"
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,.txt,.doc,.docx"
                          className="hidden"
                          onChange={handleFileChange}
                        />
                        <UploadCloud className="w-12 h-12 text-blue-400 mx-auto mb-4 animate-bounce" />
                        <h3 className="text-sm font-bold text-white mb-1">Drag and drop your Resume file here</h3>
                        <p className="text-xs text-gray-400 mb-4">Accepts PDF, Txt documents, or PNG/JPG base64 captures</p>
                        
                        <label
                          htmlFor="resume-file-input"
                          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-lg cursor-pointer inline-block transition-all border border-slate-700"
                        >
                          Choose Local File...
                        </label>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <label className="text-xs font-bold text-gray-300">Type or Paste complete Work History Resume content:</label>
                        <textarea
                          rows={10}
                          value={resumeText}
                          onChange={(e) => setResumeText(e.target.value)}
                          placeholder="Candidate Name: Jane Doe&#10;Email: jane@domain.com&#10;Primary Skills: React, CSS, Node, GCP&#10;Work History..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-300 focus:outline-none focus:border-blue-500 transition-all focus:ring-1 focus:ring-blue-500"
                        />
                        <button
                          onClick={handleTextResumeSubmit}
                          disabled={isUploading}
                          className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-bold text-xs rounded-xl"
                        >
                          {isUploading ? "AI Parsing Resume Synapses..." : "Parse Text Resume Now"}
                        </button>
                      </div>
                    )}

                    {isUploading && (
                      <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center gap-4">
                        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-white">Gemini is Parsing Your Profile...</h4>
                          <p className="text-[10px] text-gray-400">Processing structured parsing, extracting JSON arrays, evaluating skills metrics...</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Guidelines */}
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl space-y-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-blue-400" />
                      <span>Security & Profile Integrity</span>
                    </h3>
                    
                    <p className="text-xs text-gray-400 leading-relaxed">
                      To preserve enterprise-level security, our resume parsing algorithms run in 
                      <strong className="text-blue-400"> strict context segregation</strong>. 
                    </p>

                    <div className="space-y-3 pt-2 text-[11px] text-gray-400">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                        <span>Each request opens a fresh API session cleanly. No caching or cross-user mixing.</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                        <span>Preloaded company matching vectors sync automatically. No manual refresh.</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                        <span>Personal applications and evaluation metrics remain compiled privately to your userid filter.</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* AI RESUME ANALYSIS TAB */}
            {activeTab === "analysis" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">AI Profile Diagnostics</h1>
                  <p className="text-sm text-gray-400">Detailed overview of parsed fields extracted directly from your current active session resume.</p>
                </div>

                {!candidateProfile.resumeParsed || !candidateProfile.resumeData ? (
                  <div className="p-8 text-center bg-slate-900/40 border border-slate-800 rounded-2xl">
                    <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
                    <h3 className="text-sm font-bold text-white mb-1">No Active Resume Session Found</h3>
                    <p className="text-xs text-gray-400 mb-4">Please upload a resume first to run diagnostic parses.</p>
                    <button
                      onClick={() => setActiveTab("resume")}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-all"
                    >
                      Upload Now
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Diagnostic Panel */}
                    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6 lg:col-span-2">
                      <div className="flex justify-between items-center border-b border-slate-800/80 pb-4">
                        <div>
                          <h2 className="text-xl font-bold text-white">{candidateProfile.resumeData.name || "Default candidate"}</h2>
                          <p className="text-xs text-blue-400 font-mono">{candidateProfile.resumeData.designation || "Engineering Candidate"}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-gray-400 block font-mono">SYNAPSE READINESS</span>
                          <span className="text-2xl font-extrabold text-yellow-400">{candidateProfile.profileScore}%</span>
                        </div>
                      </div>

                      {/* Extracted JSON attributes */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <span className="text-[10px] text-gray-500 uppercase font-mono font-bold block">Email Registry</span>
                          <p className="text-xs text-slate-200 bg-slate-950 px-3 py-1.5 rounded border border-slate-800/60 truncate">{candidateProfile.resumeData.email || candidateProfile.email}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-gray-500 uppercase font-mono font-bold block">Contact Phone</span>
                          <p className="text-xs text-slate-200 bg-slate-950 px-3 py-1.5 rounded border border-slate-800/60">{candidateProfile.resumeData.phone || "Not specified"}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-gray-500 uppercase font-mono font-bold block">LinkedIn URL</span>
                          <p className="text-xs text-blue-400 bg-slate-950 px-3 py-1.5 rounded border border-slate-800/60 truncate">
                            {candidateProfile.resumeData.linkedin ? (
                              <a href={candidateProfile.resumeData.linkedin} target="_blank" rel="noreferrer" className="hover:underline">{candidateProfile.resumeData.linkedin}</a>
                            ) : "Not found"}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-gray-500 uppercase font-mono font-bold block">GitHub URL</span>
                          <p className="text-xs text-purple-400 bg-slate-950 px-3 py-1.5 rounded border border-slate-800/60 truncate">
                            {candidateProfile.resumeData.github ? (
                              <a href={candidateProfile.resumeData.github} target="_blank" rel="noreferrer" className="hover:underline">{candidateProfile.resumeData.github}</a>
                            ) : "Not found"}
                          </p>
                        </div>
                      </div>

                      {/* Educational details array */}
                      <div className="space-y-2">
                        <span className="text-[10px] text-gray-500 uppercase font-mono font-bold block">Education & Diplomas</span>
                        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-1">
                          {candidateProfile.resumeData.education && candidateProfile.resumeData.education.length > 0 ? (
                            candidateProfile.resumeData.education.map((edu, i) => (
                              <div key={i} className="flex gap-2">
                                <span className="text-blue-500">•</span>
                                <span>{edu}</span>
                              </div>
                            ))
                          ) : (
                            <p className="text-gray-500 italic">No formal educational registry parsed.</p>
                          )}
                        </div>
                      </div>

                      {/* Experiential info */}
                      <div className="space-y-2">
                        <span className="text-[10px] text-gray-500 uppercase font-mono font-bold block">Professional Experience</span>
                        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
                          {candidateProfile.resumeData.experience && candidateProfile.resumeData.experience.length > 0 ? (
                            candidateProfile.resumeData.experience.map((exp, i) => (
                              <div key={i} className="flex gap-2 items-start">
                                <span className="text-blue-500 mt-0.5">•</span>
                                <span>{exp}</span>
                              </div>
                            ))
                          ) : (
                            <p className="text-gray-500 italic">No work experiences captured.</p>
                          )}
                        </div>
                      </div>

                      {/* Projects info */}
                      {candidateProfile.resumeData.projects && candidateProfile.resumeData.projects.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-[10px] text-gray-500 uppercase font-mono font-bold block">Parsed Projects</span>
                          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
                            {candidateProfile.resumeData.projects.map((proj, i) => (
                              <div key={i} className="flex gap-2">
                                <span className="text-yellow-500">•</span>
                                <span>{proj}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Extracted Skills Bubble list */}
                    <div className="space-y-6">
                      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
                        <h3 className="text-sm font-bold text-white mb-4 uppercase font-mono tracking-wider">AI Extracted Skills</h3>
                        <div className="flex flex-wrap gap-2">
                          {candidateProfile.resumeData.skills && candidateProfile.resumeData.skills.length > 0 ? (
                            candidateProfile.resumeData.skills.map((skill, i) => (
                              <span key={i} className="px-3 py-1 bg-blue-500/10 text-blue-300 border border-blue-500/20 rounded-lg text-xs font-semibold">
                                {skill}
                              </span>
                            ))
                          ) : (
                            <p className="text-xs text-gray-500 italic">No technical skills detected.</p>
                          )}
                        </div>
                      </div>

                      {candidateProfile.resumeData.certifications && candidateProfile.resumeData.certifications.length > 0 && (
                        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
                          <h3 className="text-sm font-bold text-white mb-4 uppercase font-mono tracking-wider">Parsed Certifications</h3>
                          <div className="space-y-2 text-xs text-gray-300">
                            {candidateProfile.resumeData.certifications.map((cert, i) => (
                              <div key={i} className="p-2 bg-slate-950/80 border border-slate-800/80 rounded flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4 text-yellow-500 shrink-0" />
                                <span className="truncate">{cert}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* BROWSE JOBS TAB */}
            {activeTab === "browse" && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <h1 className="text-2xl font-extrabold text-white">Explore Open Positions</h1>
                    <p className="text-sm text-gray-400">Discover and apply immediately. Status and letter calculated on instant benchmarks.</p>
                  </div>
                  {/* Search bar */}
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-3.5 top-2.5 w-4.5 h-4.5 text-gray-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search company, skills, or titles..."
                      className="w-full bg-slate-900/80 border border-slate-800 text-xs rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Inspect Selected Job Details overlay modal look directly inside page */}
                {selectedJob && (
                  <div className="bg-slate-900 border-2 border-blue-500/30 p-6 rounded-2xl relative space-y-6">
                    <button 
                      onClick={() => setSelectedJob(null)}
                      className="absolute top-4 right-4 text-gray-400 hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                    
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-4">
                      <div>
                        <span className="text-xs bg-blue-600/10 text-blue-400 border border-blue-500/20 px-2.5 py-1 rounded font-bold uppercase">{selectedJob.companyName}</span>
                        <h2 className="text-2xl font-extrabold text-white mt-2">{selectedJob.title}</h2>
                        <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-gray-400">
                          <span className="flex items-center gap-1"><MapPin className="w-4 h-4 text-gray-500" /> {selectedJob.location}</span>
                          <span className="flex items-center gap-1"><DollarSign className="w-4 h-4 text-gray-500" /> {selectedJob.salary}</span>
                          <span className="px-2 py-0.5 bg-slate-800 rounded text-slate-300 font-mono">{selectedJob.type}</span>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => handleApplyToJob(selectedJob.id)}
                        disabled={isApplying === selectedJob.id}
                        className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-slate-800 disabled:to-slate-900 text-white font-bold text-xs rounded-xl shadow-lg w-full md:w-auto text-center"
                      >
                        {isApplying === selectedJob.id ? "Analyzing with AI synapsis..." : "Apply Immediately with HireIQ"}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-sm">
                      <div className="lg:col-span-2 space-y-4">
                        <div>
                          <h4 className="text-xs uppercase text-gray-500 font-bold font-mono tracking-wider mb-2">Role Overview Description</h4>
                          <p className="text-slate-300 leading-relaxed text-xs bg-slate-950 p-4 rounded-xl border border-slate-800/60">{selectedJob.description}</p>
                        </div>
                        <div>
                          <h4 className="text-xs uppercase text-gray-500 font-bold font-mono tracking-wider mb-2">Technical Requirements</h4>
                          <ul className="list-disc list-inside space-y-1 text-xs text-slate-300 ml-2">
                            {selectedJob.requirements.map((req, i) => (
                              <li key={i}>{req}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Matching calculation analysis right sidebar */}
                      <div className="bg-slate-950/80 p-5 rounded-xl border border-slate-800/80 space-y-4">
                        <h4 className="text-xs uppercase text-gray-500 font-bold font-mono tracking-wider">AI Skill Compatibility Check</h4>
                        {candidateProfile.resumeParsed ? (
                          (() => {
                            const match = checkSkillMatchStatus(selectedJob.skillsRequired);
                            return (
                              <div className="space-y-4 text-xs">
                                <div className="text-center">
                                  <span className="text-4xl font-extrabold text-blue-400">{match.matchPercent}%</span>
                                  <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-widest font-mono">Compatibility Score</p>
                                </div>
                                <div className="w-full bg-slate-900 rounded-full h-2">
                                  <div className="bg-gradient-to-r from-blue-500 to-yellow-500 h-full rounded-full" style={{ width: `${match.matchPercent}%` }} />
                                </div>
                                
                                <div className="space-y-2 pt-2">
                                  <span className="text-[10px] text-green-400 font-bold uppercase tracking-wider block">Matching Skill Synapses</span>
                                  <div className="flex flex-wrap gap-1">
                                    {match.matching.map((s, i) => (
                                      <span key={i} className="px-2 py-0.5 bg-green-500/10 text-green-300 rounded border border-green-500/20 text-[10px]">
                                        {s}
                                      </span>
                                    ))}
                                    {match.matching.length === 0 && <span className="text-gray-500 italic block text-[10px]">None</span>}
                                  </div>
                                </div>

                                <div className="space-y-2">
                                  <span className="text-[10px] text-yellow-500 font-bold uppercase tracking-wider block">Missing Skills Gaps</span>
                                  <div className="flex flex-wrap gap-1">
                                    {match.missing.map((s, i) => (
                                      <span key={i} className="px-2 py-0.5 bg-yellow-500/10 text-yellow-300 rounded border border-yellow-500/20 text-[10px]">
                                        {s}
                                      </span>
                                    ))}
                                    {match.missing.length === 0 && <span className="text-gray-500 block text-[10px]">None! Perfect Match</span>}
                                  </div>
                                </div>
                              </div>
                            );
                          })()
                        ) : (
                          <div className="text-center py-4">
                            <p className="text-xs text-gray-500 italic">Upload your resume to check compatibility analysis dynamically.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Grid list of jobs */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredJobs.map(job => {
                    const matchResult = checkSkillMatchStatus(job.skillsRequired);
                    return (
                      <div 
                        key={job.id} 
                        className="bg-slate-900/60 border border-slate-800 hover:border-slate-700 p-5 rounded-2xl flex flex-col justify-between backdrop-blur-sm group hover:scale-[1.01] transition-all"
                      >
                        <div>
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <span className="text-[10px] bg-slate-950 text-blue-400 px-2 py-0.5 rounded font-bold uppercase border border-slate-800">
                                {job.companyName}
                              </span>
                              <h3 className="text-sm font-bold text-white mt-2 group-hover:text-blue-300 transition-colors">{job.title}</h3>
                              <p className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-gray-500" />
                                <span>{job.location}</span>
                              </p>
                            </div>
                            <span className={`px-2 py-0.5 text-[10px] font-black rounded-md ${
                              candidateProfile.resumeParsed && matchResult.matchPercent >= 80 
                                ? "bg-green-500/15 text-green-400 border border-green-500/20" 
                                : candidateProfile.resumeParsed && matchResult.matchPercent >= 60 
                                ? "bg-yellow-500/15 text-yellow-400 border border-yellow-500/20" 
                                : "bg-slate-950 text-gray-500"
                            }`}>
                              {candidateProfile.resumeParsed ? `${matchResult.matchPercent}% Match` : "Needs Parse"}
                            </span>
                          </div>

                          <p className="text-xs text-slate-300 mb-4 line-clamp-3">{job.description}</p>
                          
                          {/* Required skills bubbles */}
                          <div className="flex flex-wrap gap-1 mb-4">
                            {job.skillsRequired.map((s, i) => (
                              <span key={i} className="text-[9px] bg-slate-950 text-slate-400 px-1.5 py-0.5 rounded border border-slate-850">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-800/80 flex justify-between items-center mt-auto">
                          <span className="text-xs text-yellow-500 font-mono font-semibold">{job.salary}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => toggleSaveJob(job.id)}
                              className="p-1.5 bg-slate-800 hover:bg-slate-700 hover:text-white rounded text-slate-400 transition-all cursor-pointer"
                              title="Toggle Saved Job"
                            >
                              <Bookmark className={`w-3.5 h-3.5 ${candidateProfile.savedJobIds?.includes(job.id) ? "fill-blue-500 text-blue-500" : "text-gray-400"}`} />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedJob(job);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer"
                            >
                              Inspect / Match Use
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {filteredJobs.length === 0 && (
                    <div className="col-span-full p-8 text-center bg-slate-900/40 border border-slate-800 rounded-2xl">
                      <p className="text-xs text-gray-400">No vacancies match your search queries. Try checking spelling or keywords.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MY APPLICATIONS TAB (WITH AI AUTO VERDICT / VERBAL LETTER SUMMARY) */}
            {activeTab === "applications" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Application Pipeline & Status</h1>
                  <p className="text-sm text-gray-400">Review status logs, generated cover letters, and live feedback computed by the AI scoring system.</p>
                </div>

                <div className="space-y-6">
                  {myApplications.map(app => (
                    <div key={app.id} className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4 backdrop-blur-sm">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-800/80">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-slate-950 text-yellow-500 border border-slate-850 rounded text-[9px] font-bold tracking-wider uppercase font-mono">{app.companyName}</span>
                            <span className="text-xs text-gray-400 font-mono">{new Date(app.appliedAt).toLocaleDateString()}</span>
                          </div>
                          <h2 className="text-lg font-bold text-white mt-1">{app.jobTitle}</h2>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className="text-[10px] text-gray-400 block font-mono">COMPATIBILITY</span>
                            <span className="text-xs font-semibold text-blue-400">{app.matchPercentage || 0}% AI ATS Match</span>
                          </div>
                          <span className={`px-4 py-1.5 rounded-full text-xs font-bold ${
                            app.status === "Selected" 
                              ? "bg-green-500/10 text-green-400 border border-green-500/20" 
                              : app.status === "Under Review" 
                              ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20" 
                              : "bg-red-500/10 text-red-500 border border-red-500/20"
                          }`}>
                            {app.status}
                          </span>
                        </div>
                      </div>

                      {/* Verdict & feedback box */}
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
                        <div className="lg:col-span-1 bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-3">
                          <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider text-blue-400">AI Synapse Verdict Reasoning</h4>
                          <p className="text-slate-300 italic">"{app.aiReason}"</p>
                          
                          {app.analysis && (
                            <div className="space-y-2 pt-2 border-t border-slate-800">
                              <div>
                                <span className="text-[10px] text-green-400 font-mono uppercase tracking-wider block">Strengths Detected</span>
                                <ul className="list-disc list-inside text-gray-400 space-y-0.5">
                                  {app.analysis.strengths.slice(0, 3).map((st, i) => <li key={i} className="truncate">{st}</li>)}
                                </ul>
                              </div>
                              <div className="pt-1">
                                <span className="text-[10px] text-yellow-500 font-mono uppercase tracking-wider block">Development Gap</span>
                                <ul className="list-disc list-inside text-gray-400 space-y-0.5">
                                  {app.analysis.weaknesses.slice(0, 3).map((wk, i) => <li key={i} className="truncate">{wk}</li>)}
                                </ul>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Generated professional layout application Letter */}
                        <div className="lg:col-span-2 space-y-2">
                          <div className="flex justify-between items-center">
                            <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider text-yellow-500">Professional Application Letter</h4>
                            <span className="text-[9px] bg-yellow-500/15 text-yellow-400 px-1.5 py-0.5 rounded font-mono">GENERATED WITH AI</span>
                          </div>
                          <div className="bg-slate-950/80 p-5 rounded-xl border border-slate-850 text-xs font-mono text-slate-300 leading-relaxed max-h-60 overflow-y-auto whitespace-pre-wrap">
                            {app.applicationLetter}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {myApplications.length === 0 && (
                    <div className="p-12 text-center bg-slate-900/40 border border-slate-800 rounded-2xl">
                      <p className="text-xs text-gray-400">Your application log pipeline is currently empty. Explore browsing jobs to apply instantly.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* AI CAREER COACH TAB */}
            {activeTab === "coach" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Interactive AI Career Advisor</h1>
                  <p className="text-sm text-gray-400">Ask skill paths analysis, mock review questions, or how to bridge the missing credentials gaps.</p>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl backdrop-blur-md overflow-hidden flex flex-col h-[520px]">
                  
                  {/* Conversations container */}
                  <div className="flex-1 p-6 overflow-y-auto space-y-4">
                    {coachHistory.map((item, idx) => {
                      const isCoach = item.role === 'coach';
                      return (
                        <div 
                          key={idx} 
                          className={`flex gap-3 max-w-2xl ${isCoach ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
                        >
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isCoach 
                              ? 'bg-blue-600/10 border border-blue-500/20 text-blue-400' 
                              : 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400'
                          }`}>
                            {isCoach ? <Sparkles className="w-5 h-5" /> : <User className="w-5 h-5" />}
                          </div>
                          
                          <div className={`p-4 rounded-2xl text-xs space-y-2 ${
                            isCoach 
                              ? 'bg-slate-950 border border-slate-850 text-slate-300' 
                              : 'bg-blue-600/20 border border-blue-500/20 text-white font-medium'
                          }`}>
                            <span className="text-[10px] font-mono block uppercase text-gray-500">
                              {isCoach ? "HIREIQ AI COACH" : "CANDIDATE"}
                            </span>
                            <p className="leading-relaxed whitespace-pre-wrap">{item.text}</p>
                          </div>
                        </div>
                      );
                    })}

                    {isCoachTyping && (
                      <div className="flex gap-3 mr-auto max-w-sm">
                        <div className="w-9 h-9 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center anim-pulse">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div className="p-4 bg-slate-950 border border-slate-850 rounded-2xl text-xs text-gray-500">
                          <span>Synapses matching vectors...</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Input panel bottom */}
                  <div className="p-4 bg-slate-950 border-t border-slate-900 flex gap-2">
                    <input
                      type="text"
                      value={coachMessage}
                      onChange={(e) => setCoachMessage(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendMessageToCoach()}
                      placeholder="Ask me: 'How can I acquire AWS credentials?' or 'Draft 3 technical react mock interview questions'..."
                      className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                    <button
                      onClick={handleSendMessageToCoach}
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl"
                    >
                      Send Message
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* AI JOB MATCHES TAB */}
            {activeTab === "aimatches" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-yellow-400 animate-pulse" />
                    AI Job Matches
                  </h1>
                  <p className="text-sm text-gray-400">High-compatibility jobs matching your parsed skills and experience (&gt;50% ATS Match Score).</p>
                </div>

                {!candidateProfile.resumeParsed ? (
                  <div className="p-8 bg-slate-900/60 border border-slate-800 rounded-3xl text-center space-y-4">
                    <AlertTriangle className="w-10 h-10 text-yellow-500 mx-auto" />
                    <h3 className="font-bold text-white text-sm">Resume parsing required</h3>
                    <p className="text-xs text-gray-400 max-w-sm mx-auto">Please upload your resume in the 'Resume Upload' tab first so we can extract your skill set and match you against openings.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {allJobs.filter(job => checkSkillMatchStatus(job.skillsRequired).matchPercent >= 50).length === 0 ? (
                      <div className="p-8 bg-slate-900/60 border border-slate-800 rounded-3xl text-center text-gray-400 text-xs">
                        No jobs currently match more than 50% of your listed skills. Try updating your skills profile or learning missing skills in Learning Paths!
                      </div>
                    ) : (
                      allJobs.filter(job => checkSkillMatchStatus(job.skillsRequired).matchPercent >= 50).map(job => {
                        const score = checkSkillMatchStatus(job.skillsRequired).matchPercent;
                        return (
                          <div key={job.id} className="p-5 bg-slate-900/40 hover:bg-slate-900 border border-slate-800/80 hover:border-slate-700 rounded-2xl transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 bg-blue-950 text-blue-400 border border-blue-500/20 text-[9px] rounded font-bold uppercase tracking-wider">{job.companyName}</span>
                                <span className={`px-2 py-0.5 border text-[9px] rounded font-bold uppercase ${
                                  score >= 80 ? "bg-emerald-950 text-emerald-400 border-emerald-500/25" : "bg-yellow-950 text-yellow-400 border-yellow-500/25"
                                }`}>{score}% Match Score</span>
                              </div>
                              <h3 className="text-sm font-bold text-white mt-1.5">{job.title}</h3>
                              <p className="text-xs text-gray-450 mt-1 flex items-center gap-2">
                                <span>{job.location}</span>
                                <span>•</span>
                                <span>{job.type}</span>
                                <span>•</span>
                                <span className="text-slate-300 font-medium">{job.salary}</span>
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => toggleSaveJob(job.id)}
                                className="p-2.5 bg-slate-850 hover:bg-slate-800 text-gray-400 hover:text-white rounded-xl transition-all"
                                title="Toggle Bookmark"
                              >
                                <Bookmark className={`w-4 h-4 ${candidateProfile.savedJobIds?.includes(job.id) ? "fill-blue-500 text-blue-500" : ""}`} />
                              </button>
                              <button
                                onClick={() => {
                                  setActiveTab("browse");
                                  setSelectedJob(job);
                                }}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/10 transition-all cursor-pointer"
                              >
                                Inspect vacancy
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            )}

            {/* SAVED JOBS TAB */}
            {activeTab === "savedjobs" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
                    <Bookmark className="w-6 h-6 text-blue-400" />
                    Saved Jobs
                  </h1>
                  <p className="text-sm text-gray-400">Your bookmarked career postings. Revisit, inspect, and submit applications anytime.</p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {allJobs.filter(job => candidateProfile.savedJobIds?.includes(job.id)).length === 0 ? (
                    <div className="p-8 bg-slate-900/60 border border-slate-800 rounded-3xl text-center space-y-4 max-w-sm">
                      <Bookmark className="w-8 h-8 text-slate-600 mx-auto animate-pulse" />
                      <div className="text-xs text-gray-405 leading-normal">
                        No bookmarked jobs. Browse available career listings and tap the bookmark icon to save jobs here!
                      </div>
                      <button
                        onClick={() => setActiveTab("browse")}
                        className="px-4 py-2 bg-slate-850 border border-slate-800 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        Browse Openings
                      </button>
                    </div>
                  ) : (
                    allJobs.filter(job => candidateProfile.savedJobIds?.includes(job.id)).map(job => {
                      const score = checkSkillMatchStatus(job.skillsRequired).matchPercent;
                      return (
                        <div key={job.id} className="p-5 bg-slate-900/40 hover:bg-slate-900 border border-slate-800/80 hover:border-slate-700 rounded-2xl transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-slate-950 text-gray-300 border border-slate-800 text-[9px] rounded font-bold uppercase tracking-wider">{job.companyName}</span>
                              {candidateProfile.resumeParsed && (
                                <span className={`px-2 py-0.5 border text-[9px] rounded font-bold uppercase ${
                                  score >= 50 ? "bg-blue-950 text-blue-400 border-blue-500/25" : "bg-slate-950 text-gray-400 border-slate-800"
                                }`}>{score}% Match</span>
                              )}
                            </div>
                            <h3 className="text-sm font-bold text-white mt-1.5">{job.title}</h3>
                            <p className="text-xs text-gray-450 mt-1 flex items-center gap-2">
                              <span>{job.location}</span>
                              <span>•</span>
                              <span>{job.type}</span>
                              <span>•</span>
                              <span className="text-slate-300 font-medium">{job.salary}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => toggleSaveJob(job.id)}
                              className="p-2.5 bg-slate-850 hover:bg-red-950/20 hover:text-red-400 border border-slate-800 rounded-xl transition-all"
                              title="Remove Bookmark"
                            >
                              <X className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setActiveTab("browse");
                                setSelectedJob(job);
                              }}
                              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/10 transition-all cursor-pointer"
                            >
                              Details & Apply
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* NOTIFICATIONS TAB */}
            {activeTab === "notifications" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
                    <Bell className="w-6 h-6 text-yellow-500 animate-bounce" />
                    Application Notifications
                  </h1>
                  <p className="text-sm text-gray-400">Live system signals, matching updates, and status alerts regarding your applied dossiers.</p>
                </div>

                <div className="space-y-4">
                  {myApplications.length === 0 ? (
                    <div className="p-8 bg-slate-900/60 border border-slate-800 rounded-3xl text-center text-gray-450 text-xs">
                      No status notifications to report. Your submitted applications will report live status milestones here.
                    </div>
                  ) : (
                    myApplications.map(app => {
                      let statusText = "";
                      let statusBg = "";
                      let statusBorder = "";
                      let message = "";

                      if (app.status === 'Selected') {
                        statusText = "SHORTLISTED / SELECTED";
                        statusBg = "bg-emerald-950/60 text-emerald-300";
                        statusBorder = "border-emerald-500/30";
                        message = "Congratulations! Recruiters have finalized your profile and shortlisted you for upcoming scheduled stages.";
                      } else if (app.status === 'Rejected') {
                        statusText = "Dossier Closed";
                        statusBg = "bg-red-950/60 text-red-300";
                        statusBorder = "border-red-500/30";
                        message = "Thank you for applying. Recruiters have reviewed your details, and have decided to prioritize other applicants on this occasion.";
                      } else {
                        statusText = "Under Active Review";
                        statusBg = "bg-yellow-950/60 text-yellow-300";
                        statusBorder = "border-yellow-500/30";
                        message = "Our AI ATS engine has synced your profile. Employers are actively inspecting your experience against team standards.";
                      }

                      return (
                        <div key={app.id} className={`p-5 rounded-2xl border bg-slate-900/40 backdrop-blur-md ${statusBorder} flex flex-col gap-3 transition-all hover:translate-x-0.5`}>
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <span className="font-mono text-[9px] text-gray-500">Milestone Synapse #{app.id.substring(4, 9)}</span>
                              <h3 className="font-bold text-white text-sm mt-0.5">
                                Application updated for <strong className="text-blue-400">{app.jobTitle}</strong> at <strong className="text-white">{app.companyName}</strong>
                              </h3>
                            </div>
                            <span className={`px-2.5 py-1 rounded text-[9px] font-bold ${statusBg} border shrink-0`}>
                              {statusText}
                            </span>
                          </div>
                          
                          <p className="text-xs text-gray-300 leading-relaxed">{message}</p>
                          
                          <div className="pt-2 border-t border-slate-800/60 flex justify-between items-center text-[10px] text-gray-500">
                            <span>Status Match Index: {app.matchPercentage}%</span>
                            <span>Applied: {new Date(app.appliedAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* LEARNING PATHS TAB */}
            {activeTab === "learningpaths" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
                    <Award className="w-6 h-6 text-green-400" />
                    Learning Paths
                  </h1>
                  <p className="text-sm text-gray-400">Custom curricula compiled automatically block-by-block based on missing skills on your target applications.</p>
                </div>

                {!candidateProfile.resumeParsed ? (
                  <div className="p-8 bg-slate-900/60 border border-slate-800 rounded-3xl text-center space-y-4">
                    <AlertTriangle className="w-10 h-10 text-yellow-500 mx-auto" />
                    <h3 className="font-bold text-white text-sm">Resume parsing required</h3>
                    <p className="text-xs text-gray-400 max-w-sm mx-auto">Please upload your resume in the 'Resume Upload' tab first. We will extract your skills and build a live list of paths to learn.</p>
                  </div>
                ) : (
                  (() => {
                    const missingSkillsSet = new Set<string>();
                    
                    if (myApplications.length > 0) {
                      myApplications.forEach(app => {
                        app.analysis?.missingSkills?.forEach(s => missingSkillsSet.add(s));
                      });
                    } else {
                      allJobs.slice(0, 5).forEach(job => {
                        const match = checkSkillMatchStatus(job.skillsRequired);
                        match.missing.forEach(s => missingSkillsSet.add(s));
                      });
                    }

                    const missingSkillsList = Array.from(missingSkillsSet);

                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {missingSkillsList.length === 0 ? (
                          <div className="p-8 bg-slate-900/60 border border-slate-800 rounded-3xl text-center text-gray-400 text-xs col-span-2">
                            Congratulations! Your profile scores 100% on skills matches across your applications. No missing paths identified.
                          </div>
                        ) : (
                          missingSkillsList.map(skill => (
                            <div key={skill} className="p-5 bg-slate-900/40 border border-slate-800 rounded-2xl relative overflow-hidden group hover:border-blue-500/20 transition-all flex flex-col justify-between">
                              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-blue-500/10 to-transparent rounded-bl-full pointer-events-none" />
                              <div className="space-y-2">
                                <span className="text-[10px] font-mono text-blue-400 font-bold tracking-wider uppercase">Path Module</span>
                                <h3 className="text-base font-bold text-white">{skill} mastery</h3>
                                <p className="text-xs text-gray-450 leading-relaxed">
                                  Based on your submitted applications, mastering <strong className="text-blue-300">{skill}</strong> will boost your average ATS Score by approximately +15% immediately.
                                </p>
                              </div>

                              <div className="mt-4 pt-4 border-t border-slate-800 space-y-2.5">
                                <span className="text-[10px] text-gray-400 font-semibold block uppercase">Skills Syllabus Modules:</span>
                                <ul className="space-y-1 text-xs text-gray-300 font-medium">
                                  <li className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                                    <span>Core Concepts & Fundamentals of {skill}</span>
                                  </li>
                                  <li className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                                    <span>Deployment Pipelines & API Integrations</span>
                                  </li>
                                  <li className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                                    <span>Advanced Performance Optimization & Tuning</span>
                                  </li>
                                </ul>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    );
                  })()
                )}
              </div>
            )}

            {/* SETTINGS TAB */}
            {activeTab === "settings" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">Portal Settings</h1>
                  <p className="text-sm text-gray-400">Settings and information regarding candidate portal integration.</p>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6 max-w-xl">
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-white uppercase font-mono tracking-wider text-blue-400">Private Synapses Security</h3>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      All parsed metadata and compatibility algorithms are calculated via isolated server context. Your credentials remains isolated to your unique user record.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-800 space-y-3">
                    <div className="flex justify-between items-center text-xs text-gray-400">
                      <span>Candidate Identity Token</span>
                      <span className="font-mono text-[10px] text-gray-500">{user.id}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs text-gray-400">
                      <span>Server Security Protocol</span>
                      <span className="px-2 py-0.5 bg-slate-950 rounded text-[9px] text-green-400 border border-green-500/20 font-bold">ACTIVE / SECURE</span>
                    </div>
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
