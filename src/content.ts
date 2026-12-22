// Every fact on the site lives here. Sources: the previous portfolio, the resume and each project's README.
export const person = {
  name: 'Hariharasudhan P',
  tamil: 'ஹரிஹரசுதன்',
  role: 'Aspiring software developer. I build full-stack and AI-powered applications.',
  email: 'pvhari41@gmail.com',
  linkedin: 'https://www.linkedin.com/in/hariharasudhan-p-b788b5372/',
  github: 'https://github.com/Hari-maker-del',
  resume: '/assets/Hariharasudhan_P_Resume.pdf',
};

export type SceneId = 'top' | 'puthumai' | 'noticeboard' | 'campusos' | 'runbook' | 'breed' | 'about' | 'contact';

export interface Project {
  id: SceneId;
  name: string;
  purpose: string;
  stack: string;
  live?: string;
  code?: string;
  shot?: { src: string; alt: string };
}

export const projects: Project[] = [
  {
    id: 'puthumai',
    name: 'Puthumai Ulavan',
    purpose: 'One workspace for farmers to plan crops, track expenses and check local weather, in Tamil and English.',
    stack: 'React, Vite, Supabase',
    live: 'https://puthumai-ulavan.vercel.app',
    code: 'https://github.com/Hari-maker-del/puthumai_ulavan',
    shot: { src: 'puthumai', alt: 'Puthumai Ulavan home page listing tools for crop choice, weather, crop health and expenses' },
  },
  {
    id: 'noticeboard',
    name: 'VSB Noticeboard',
    purpose: 'A college department portal that puts notices, timetables, assignments and exams in one place.',
    stack: 'Node.js, Express, PostgreSQL, SQLite, Tailwind',
    code: 'https://github.com/Hari-maker-del/vsb-noticeboard',
    shot: { src: 'noticeboard', alt: 'VSB Noticeboard home page with the headline Everything important, nothing missed' },
  },
  {
    id: 'campusos',
    name: 'CampusOS',
    purpose: 'An AI college enquiry assistant where students find services, send requests and track them.',
    stack: 'React, TypeScript, Tailwind, Supabase',
    code: 'https://github.com/Hari-maker-del/AI-chatbox-college-enquiry',
    shot: { src: 'campusos', alt: 'CampusOS home page with the headline Your digital campus' },
  },
  {
    id: 'runbook',
    name: 'Runbook Following Agent',
    purpose: 'Reads a Markdown runbook, runs the safe commands and stops to ask before the risky ones.',
    stack: 'Python, FastAPI, React, Tailwind',
    code: 'https://github.com/Hari-maker-del/runbook-following-agent',
    shot: { src: 'runbook', alt: 'Runbook Following Agent paused at rm old.log, asking the user to continue or skip' },
  },
  {
    id: 'breed',
    name: 'Cattle & Buffalo Breed Analyzer',
    purpose: 'A computer vision project that identifies cattle and buffalo types from a photo.',
    stack: 'Python, OpenCV, machine learning',
  },
];

export const about = {
  intro: 'I like taking an idea from a rough problem statement to a working interface, backend and deployed product. I learn fastest by building things people can use.',
  skills: [
    ['Languages', 'Java, Python, C, C++, TypeScript'],
    ['Frontend', 'React, Vite, Tailwind CSS, HTML, CSS'],
    ['Backend and data', 'FastAPI, Supabase, MySQL, REST APIs'],
    ['AI', 'Computer vision, NLP, AI APIs'],
    ['Tools', 'Git, GitHub, VS Code'],
  ],
  internships: [
    ['Full Stack Web Development', 'Accent Techno Soft, 1 month'],
    ['Software / Web Development', 'InitZ Technologies, 1 month'],
  ],
  education: ['B.Tech Information Technology', 'V.S.B. Engineering College. Expected graduation May 2028.'],
  spoken: 'Tamil, English, Telugu, Malayalam',
};

/** Order along the line, and each world's colours. */
export const scenes: { id: SceneId; label: string; bg: string; fg: string; soft: string; accent: string; onAccent: string; line: string }[] = [
  { id: 'top', label: 'Start', bg: '#000000', fg: '#ffffff', soft: '#c9bfe6', accent: '#6a2cff', onAccent: '#ffffff', line: '#a583ff' },
  { id: 'puthumai', label: 'Puthumai Ulavan', bg: '#0f3d24', fg: '#ffffff', soft: '#cfe8d3', accent: '#ffb454', onAccent: '#2b1600', line: '#ffd9a0' },
  { id: 'noticeboard', label: 'VSB Noticeboard', bg: '#ffc91f', fg: '#1a1400', soft: '#3f3200', accent: '#1a1400', onAccent: '#ffffff', line: '#6a2cff' },
  { id: 'campusos', label: 'CampusOS', bg: '#04474a', fg: '#ffffff', soft: '#c4ecea', accent: '#5ff0dc', onAccent: '#012c2e', line: '#5ff0dc' },
  { id: 'runbook', label: 'Runbook Agent', bg: '#0a1738', fg: '#ffffff', soft: '#c3d2f5', accent: '#6fa8ff', onAccent: '#04102e', line: '#6fa8ff' },
  { id: 'breed', label: 'Breed Analyzer', bg: '#2a1712', fg: '#ffffff', soft: '#ecd3c2', accent: '#ffd9b0', onAccent: '#2a1712', line: '#ffb98a' },
  { id: 'about', label: 'About', bg: '#000000', fg: '#ffffff', soft: '#cdc6df', accent: '#6a2cff', onAccent: '#ffffff', line: '#a583ff' },
  { id: 'contact', label: 'Contact', bg: '#6a2cff', fg: '#ffffff', soft: '#f1ebff', accent: '#ffffff', onAccent: '#3a0fb0', line: '#ffffff' },
];
