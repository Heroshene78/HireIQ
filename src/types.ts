export interface Job {
  id: string;
  companyId: string;
  companyName: string;
  title: string;
  location: string;
  type: string; // 'Full-time' | 'Part-time' | 'Remote' | 'Contract'
  salary: string;
  description: string;
  requirements: string[];
  skillsRequired: string[];
  postedAt: string;
}

export interface Company {
  id: string;
  name: string;
  domain: string;
  logoUrl?: string;
  headquarters: string;
  website: string;
  description: string;
  industry: string;
}

export interface ExtractedResume {
  name: string;
  email: string;
  phone: string;
  education: string[];
  skills: string[];
  experience: string[];
  projects: string[];
  certifications: string[];
  designation: string;
  linkedin?: string;
  github?: string;
}

export interface ResumeAnalysis {
  atsScore: number;
  matchPercentage: number;
  matchingSkills: string[];
  missingSkills: string[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}

export interface Application {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  companyId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  matchPercentage: number;
  status: 'Selected' | 'Under Review' | 'Rejected';
  aiReason: string;
  applicationLetter: string;
  appliedAt: string;
  resumeData?: ExtractedResume;
  analysis?: ResumeAnalysis;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  resumeParsed?: boolean;
  resumeData?: ExtractedResume;
  resumeAnalysis?: ResumeAnalysis;
  profileScore?: number;
  savedJobIds?: string[];
}

export interface Recruiter {
  id: string;
  name: string;
  email: string;
  companyId: string;
  createdAt: string;
  status?: 'Approved' | 'Blocked' | 'Pending';
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userType: 'Candidate' | 'Recruiter' | 'Admin' | 'System';
  userEmail: string;
  action: string;
  details: string;
}

export interface PerformanceMetric {
  service: string;
  status: 'Healthy' | 'Degraded' | 'Down';
  latencyMs: number;
  usageCount: number;
  lastUsed: string;
}
