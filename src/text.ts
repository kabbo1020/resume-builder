// ATS-friendly plain-text rendering: simple headings, ASCII bullets,
// no tables or columns that applicant tracking systems struggle to parse.
import type { Resume } from "./resume.ts";
import { dateRange } from "./resume.ts";

const WIDTH = 80;

/** Word-wrap a paragraph to the given width. */
export function wrapText(text: string, width: number = WIDTH): string {
  const words = text.split(/\s+/).filter((w) => w !== "");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line === "") line = word;
    else if (line.length + 1 + word.length <= width) line += ` ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== "") lines.push(line);
  return lines.join("\n");
}

function heading(title: string): string {
  return `\n${title.toUpperCase()}\n${"-".repeat(title.length)}`;
}

function bullets(items: string[]): string {
  return items.map((item) => wrapText(`- ${item}`).replace(/\n/g, "\n  ")).join("\n");
}

/** Render the resume as plain text suitable for pasting into job portals. */
export function renderText(resume: Resume): string {
  const b = resume.basics;
  const out: string[] = [];

  out.push(b.name.toUpperCase());
  if (b.title !== "") out.push(b.title);
  const contact = [b.email, b.phone, b.location, b.website].filter((s) => s !== "");
  if (contact.length > 0) out.push(contact.join(" | "));

  if (b.summary !== "") {
    out.push(heading("Summary"));
    out.push(wrapText(b.summary));
  }

  if (resume.experience.length > 0) {
    out.push(heading("Experience"));
    for (const job of resume.experience) {
      out.push(`\n${job.role}, ${job.company}`);
      const meta = [job.location, dateRange(job.startDate, job.endDate).replaceAll(" – ", " - ")]
        .filter((s) => s !== "")
        .join(" | ");
      if (meta !== "") out.push(meta);
      if (job.highlights.length > 0) out.push(bullets(job.highlights));
    }
  }

  if (resume.education.length > 0) {
    out.push(heading("Education"));
    for (const edu of resume.education) {
      out.push(`\n${edu.school}`);
      const degreeLine = [edu.degree, edu.field].filter((s) => s !== "").join(", ");
      if (degreeLine !== "") out.push(degreeLine);
      const dates = dateRange(edu.startDate, edu.endDate).replaceAll(" – ", " - ");
      if (dates !== "") out.push(dates);
      if (edu.highlights.length > 0) out.push(bullets(edu.highlights));
    }
  }

  if (resume.skills.length > 0) {
    out.push(heading("Skills"));
    out.push(wrapText(resume.skills.join(", ")));
  }

  if (resume.projects.length > 0) {
    out.push(heading("Projects"));
    for (const project of resume.projects) {
      out.push(`\n${project.name}${project.link !== "" ? ` (${project.link})` : ""}`);
      if (project.description !== "") out.push(wrapText(project.description));
      if (project.highlights.length > 0) out.push(bullets(project.highlights));
    }
  }

  if (resume.certifications.length > 0) {
    out.push(heading("Certifications"));
    out.push(bullets(resume.certifications));
  }

  if (resume.languages.length > 0) {
    out.push(heading("Languages"));
    out.push(wrapText(resume.languages.join(", ")));
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
}
