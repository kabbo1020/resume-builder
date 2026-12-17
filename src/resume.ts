// Resume types, validation, and completeness scoring.
// Erasable-syntax-only TypeScript: no enums/namespaces, so this file runs
// directly with `bun run` and with modern Node's type stripping.

export interface Basics {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  summary: string;
}

export interface ExperienceItem {
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  highlights: string[];
}

export interface EducationItem {
  school: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  highlights: string[];
}

export interface ProjectItem {
  name: string;
  description: string;
  link: string;
  highlights: string[];
}

export interface Resume {
  basics: Basics;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: string[];
  projects: ProjectItem[];
  languages: string[];
  certifications: string[];
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  tips: string[];
  /** Completeness score from 0 to 100. */
  score: number;
  /** Normalized resume, present only when there are no errors. */
  resume: Resume | null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^(\d{4})(-\d{2})?(-\d{2})?$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Read a trimmed string field; records an error if present but not a string. */
function stringField(
  obj: Record<string, unknown>,
  key: string,
  path: string,
  errors: string[],
): string {
  const value = obj[key];
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") {
    errors.push(`${path}.${key} must be a string, got ${typeof value}.`);
    return "";
  }
  return value.trim();
}

/** Read an array of trimmed, non-empty strings. */
function stringList(
  value: unknown,
  path: string,
  errors: string[],
): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    errors.push(`${path} must be an array of strings.`);
    return [];
  }
  const out: string[] = [];
  value.forEach((item, i) => {
    if (typeof item !== "string") {
      errors.push(`${path}[${i}] must be a string, got ${typeof item}.`);
    } else if (item.trim() !== "") {
      out.push(item.trim());
    }
  });
  return out;
}

function checkDate(value: string, path: string, warnings: string[]): void {
  if (value !== "" && !DATE_RE.test(value) && value.toLowerCase() !== "present") {
    warnings.push(
      `${path} "${value}" is not in YYYY, YYYY-MM, or YYYY-MM-DD format (or "Present").`,
    );
  }
}

function parseExperience(value: unknown, errors: string[], warnings: string[]): ExperienceItem[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    errors.push("experience must be an array of job objects.");
    return [];
  }
  const items: ExperienceItem[] = [];
  value.forEach((entry, i) => {
    const path = `experience[${i}]`;
    if (!isRecord(entry)) {
      errors.push(`${path} must be an object with company and role.`);
      return;
    }
    const item: ExperienceItem = {
      company: stringField(entry, "company", path, errors),
      // Accept "position" as an alias for "role".
      role: stringField(entry, "role", path, errors) || stringField(entry, "position", path, errors),
      location: stringField(entry, "location", path, errors),
      startDate: stringField(entry, "startDate", path, errors),
      endDate: stringField(entry, "endDate", path, errors),
      highlights: stringList(entry["highlights"], `${path}.highlights`, errors),
    };
    if (item.company === "") errors.push(`${path}.company is required.`);
    if (item.role === "") errors.push(`${path}.role is required.`);
    checkDate(item.startDate, `${path}.startDate`, warnings);
    checkDate(item.endDate, `${path}.endDate`, warnings);
    items.push(item);
  });
  return items;
}

function parseEducation(value: unknown, errors: string[], warnings: string[]): EducationItem[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    errors.push("education must be an array of school objects.");
    return [];
  }
  const items: EducationItem[] = [];
  value.forEach((entry, i) => {
    const path = `education[${i}]`;
    if (!isRecord(entry)) {
      errors.push(`${path} must be an object with a school.`);
      return;
    }
    const item: EducationItem = {
      // Accept "institution" as an alias for "school".
      school: stringField(entry, "school", path, errors) || stringField(entry, "institution", path, errors),
      degree: stringField(entry, "degree", path, errors),
      field: stringField(entry, "field", path, errors),
      startDate: stringField(entry, "startDate", path, errors),
      endDate: stringField(entry, "endDate", path, errors),
      highlights: stringList(entry["highlights"], `${path}.highlights`, errors),
    };
    if (item.school === "") errors.push(`${path}.school is required.`);
    checkDate(item.startDate, `${path}.startDate`, warnings);
    checkDate(item.endDate, `${path}.endDate`, warnings);
    items.push(item);
  });
  return items;
}

function parseProjects(value: unknown, errors: string[]): ProjectItem[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    errors.push("projects must be an array of project objects.");
    return [];
  }
  const items: ProjectItem[] = [];
  value.forEach((entry, i) => {
    const path = `projects[${i}]`;
    if (!isRecord(entry)) {
      errors.push(`${path} must be an object with a name.`);
      return;
    }
    const item: ProjectItem = {
      name: stringField(entry, "name", path, errors),
      description: stringField(entry, "description", path, errors),
      link: stringField(entry, "link", path, errors),
      highlights: stringList(entry["highlights"], `${path}.highlights`, errors),
    };
    if (item.name === "") errors.push(`${path}.name is required.`);
    items.push(item);
  });
  return items;
}

/** All human-readable text in the resume, lowercased, for keyword checks. */
export function resumeText(resume: Resume): string {
  const parts: string[] = [
    resume.basics.name,
    resume.basics.title,
    resume.basics.summary,
    ...resume.skills,
    ...resume.languages,
    ...resume.certifications,
  ];
  for (const job of resume.experience) {
    parts.push(job.company, job.role, ...job.highlights);
  }
  for (const edu of resume.education) {
    parts.push(edu.school, edu.degree, edu.field, ...edu.highlights);
  }
  for (const project of resume.projects) {
    parts.push(project.name, project.description, ...project.highlights);
  }
  return parts.join("\n").toLowerCase();
}

/** Split keywords into those present in the resume and those missing. */
export function checkKeywords(
  resume: Resume,
  keywords: string[],
): { found: string[]; missing: string[] } {
  const text = resumeText(resume);
  const found: string[] = [];
  const missing: string[] = [];
  for (const keyword of keywords) {
    const needle = keyword.trim().toLowerCase();
    if (needle === "") continue;
    if (text.includes(needle)) found.push(keyword.trim());
    else missing.push(keyword.trim());
  }
  return { found, missing };
}

function scoreResume(resume: Resume, warnings: string[], tips: string[]): number {
  const b = resume.basics;
  let score = 0;

  // Basics: 40 points.
  if (b.name !== "") score += 10;
  if (EMAIL_RE.test(b.email)) score += 10;
  if (b.title !== "") score += 5;
  else tips.push("Add basics.title (your target job title) so recruiters see your role at a glance.");
  if (b.phone !== "") score += 5;
  else tips.push("Add basics.phone so employers can reach you quickly.");
  if (b.location !== "") score += 5;
  else tips.push("Add basics.location (city, country) — many job boards filter by location.");
  if (b.website !== "") score += 5;
  else tips.push("Add basics.website (portfolio, LinkedIn, or GitHub) to strengthen your application.");

  // Summary: 10 points.
  if (b.summary.length >= 80) score += 10;
  else if (b.summary !== "") {
    score += 5;
    tips.push("Your summary is short — aim for 2-3 sentences covering experience, strengths, and goals.");
  } else {
    tips.push("Add a basics.summary: 2-3 sentences about your experience and what you are looking for.");
  }

  // Experience: 20 points.
  if (resume.experience.length > 0) {
    score += 10;
    const withHighlights = resume.experience.filter((j) => j.highlights.length >= 2).length;
    score += Math.round((withHighlights / resume.experience.length) * 10);
    if (withHighlights < resume.experience.length) {
      tips.push("Give every job at least 2 highlight bullets describing what you did and achieved.");
    }
    const allHighlights = resume.experience.flatMap((j) => j.highlights);
    if (allHighlights.length > 0 && !allHighlights.some((h) => /\d/.test(h))) {
      tips.push(
        "Add numbers to your highlights (e.g. \"cut load time by 40%\", \"served 200+ customers\") — quantified results stand out.",
      );
    }
  } else {
    warnings.push("No experience entries — add at least one job, internship, or volunteer role.");
  }

  // Education: 10 points.
  if (resume.education.length > 0) score += 10;
  else tips.push("Add an education section with your school and degree.");

  // Skills: 10 points.
  if (resume.skills.length >= 8) score += 10;
  else if (resume.skills.length >= 4) {
    score += 7;
    tips.push("List a few more skills (8+ is a good target) using the exact words from job postings.");
  } else if (resume.skills.length > 0) {
    score += 4;
    tips.push("Your skills list is thin — add the tools and abilities employers search for (aim for 8+).");
  } else {
    tips.push("Add a skills list — applicant tracking systems (ATS) match resumes by skill keywords.");
  }

  // Extras: 10 points.
  if (resume.projects.length > 0) score += 4;
  else tips.push("Consider adding a projects section to show hands-on work.");
  if (resume.languages.length > 0) score += 3;
  if (resume.certifications.length > 0) score += 3;

  return Math.min(100, score);
}

/**
 * Validate unknown parsed JSON as a resume. Never throws: problems are
 * reported as friendly error/warning strings with a completeness score.
 */
export function validateResume(data: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const tips: string[] = [];

  if (!isRecord(data)) {
    return {
      valid: false,
      errors: ["Resume file must contain a JSON object with basics, experience, and education."],
      warnings,
      tips,
      score: 0,
      resume: null,
    };
  }

  const basicsRaw = data["basics"];
  let basics: Basics = {
    name: "", title: "", email: "", phone: "", location: "", website: "", summary: "",
  };
  if (!isRecord(basicsRaw)) {
    errors.push('Missing "basics" object — it must contain at least name and email.');
  } else {
    basics = {
      name: stringField(basicsRaw, "name", "basics", errors),
      title: stringField(basicsRaw, "title", "basics", errors),
      email: stringField(basicsRaw, "email", "basics", errors),
      phone: stringField(basicsRaw, "phone", "basics", errors),
      location: stringField(basicsRaw, "location", "basics", errors),
      website: stringField(basicsRaw, "website", "basics", errors),
      summary: stringField(basicsRaw, "summary", "basics", errors),
    };
    if (basics.name === "") errors.push("basics.name is required — put your full name there.");
    if (basics.email === "") {
      errors.push("basics.email is required — employers need a way to contact you.");
    } else if (!EMAIL_RE.test(basics.email)) {
      errors.push(`basics.email "${basics.email}" does not look like a valid email address.`);
    }
    if (basics.website !== "" && !/^https?:\/\/\S+$/.test(basics.website)) {
      warnings.push(`basics.website "${basics.website}" should start with http:// or https://.`);
    }
  }

  const resume: Resume = {
    basics,
    experience: parseExperience(data["experience"], errors, warnings),
    education: parseEducation(data["education"], errors, warnings),
    skills: stringList(data["skills"], "skills", errors),
    projects: parseProjects(data["projects"], errors),
    languages: stringList(data["languages"], "languages", errors),
    certifications: stringList(data["certifications"], "certifications", errors),
  };

  const score = scoreResume(resume, warnings, tips);
  const valid = errors.length === 0;
  return { valid, errors, warnings, tips, score, resume: valid ? resume : null };
}

/** Format a start/end date pair like "2021-03 – Present". */
export function dateRange(startDate: string, endDate: string): string {
  if (startDate !== "" && endDate !== "") return `${startDate} – ${endDate}`;
  if (startDate !== "") return `${startDate} – Present`;
  return endDate;
}
