export interface WorkExperience {
  id: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  description: string;
  outcomes: string;
}

export interface Project {
  id: string;
  name: string;
  technologies: string;
  description: string;
  outcomes: string;
  url: string;
}

export type Step = "upload" | "experience" | "projects" | "job" | "generating" | "results";
