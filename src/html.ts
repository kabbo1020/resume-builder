// Print-ready HTML rendering with two themes. All user text is escaped.
import type { Resume } from "./resume.ts";
import { dateRange } from "./resume.ts";

export type ThemeName = "modern" | "classic";

export const THEMES: ThemeName[] = ["modern", "classic"];

export function isThemeName(value: string): value is ThemeName {
  return value === "modern" || value === "classic";
}

/** Escape text for safe inclusion in HTML content and attributes. */
export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Only http(s) and mailto links become anchors; anything else stays text. */
function safeLink(url: string, label: string): string {
  if (/^(https?:\/\/|mailto:)/i.test(url)) {
    return `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
  }
  return escapeHtml(label);
}

function section(title: string, body: string): string {
  if (body.trim() === "") return "";
  return `<section>\n<h2>${escapeHtml(title)}</h2>\n${body}\n</section>`;
}

function bulletList(items: string[]): string {
  if (items.length === 0) return "";
  const lis = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("\n");
  return `<ul>\n${lis}\n</ul>`;
}

function renderBody(resume: Resume): string {
  const b = resume.basics;
  const contact: string[] = [];
  if (b.email !== "") contact.push(safeLink(`mailto:${b.email}`, b.email));
  if (b.phone !== "") contact.push(escapeHtml(b.phone));
  if (b.location !== "") contact.push(escapeHtml(b.location));
  if (b.website !== "") contact.push(safeLink(b.website, b.website));

  const parts: string[] = [];
  parts.push(
    `<header>\n<h1>${escapeHtml(b.name)}</h1>` +
      (b.title !== "" ? `\n<p class="title">${escapeHtml(b.title)}</p>` : "") +
      (contact.length > 0 ? `\n<p class="contact">${contact.join(" &middot; ")}</p>` : "") +
      `\n</header>`,
  );

  if (b.summary !== "") {
    parts.push(section("Summary", `<p>${escapeHtml(b.summary)}</p>`));
  }

  if (resume.experience.length > 0) {
    const jobs = resume.experience
      .map((job) => {
        const meta = [job.location, dateRange(job.startDate, job.endDate)]
          .filter((s) => s !== "")
          .map(escapeHtml)
          .join(" &middot; ");
        return (
          `<article class="entry">\n<h3>${escapeHtml(job.role)} — ${escapeHtml(job.company)}</h3>` +
          (meta !== "" ? `\n<p class="meta">${meta}</p>` : "") +
          (job.highlights.length > 0 ? `\n${bulletList(job.highlights)}` : "") +
          `\n</article>`
        );
      })
      .join("\n");
    parts.push(section("Experience", jobs));
  }

  if (resume.education.length > 0) {
    const schools = resume.education
      .map((edu) => {
        const degreeLine = [edu.degree, edu.field].filter((s) => s !== "").join(", ");
        const dates = dateRange(edu.startDate, edu.endDate);
        return (
          `<article class="entry">\n<h3>${escapeHtml(edu.school)}</h3>` +
          (degreeLine !== "" ? `\n<p class="meta">${escapeHtml(degreeLine)}</p>` : "") +
          (dates !== "" ? `\n<p class="meta">${escapeHtml(dates)}</p>` : "") +
          (edu.highlights.length > 0 ? `\n${bulletList(edu.highlights)}` : "") +
          `\n</article>`
        );
      })
      .join("\n");
    parts.push(section("Education", schools));
  }

  if (resume.skills.length > 0) {
    const chips = resume.skills
      .map((skill) => `<li>${escapeHtml(skill)}</li>`)
      .join("\n");
    parts.push(section("Skills", `<ul class="skills">\n${chips}\n</ul>`));
  }

  if (resume.projects.length > 0) {
    const projects = resume.projects
      .map((project) => {
        const heading =
          project.link !== ""
            ? safeLink(project.link, project.name)
            : escapeHtml(project.name);
        return (
          `<article class="entry">\n<h3>${heading}</h3>` +
          (project.description !== "" ? `\n<p>${escapeHtml(project.description)}</p>` : "") +
          (project.highlights.length > 0 ? `\n${bulletList(project.highlights)}` : "") +
          `\n</article>`
        );
      })
      .join("\n");
    parts.push(section("Projects", projects));
  }

  if (resume.certifications.length > 0) {
    parts.push(section("Certifications", bulletList(resume.certifications)));
  }
  if (resume.languages.length > 0) {
    parts.push(section("Languages", `<p>${escapeHtml(resume.languages.join(", "))}</p>`));
  }

  return parts.join("\n");
}

const SHARED_CSS = `
  * { box-sizing: border-box; }
  body { margin: 0; color: #1a1a1a; line-height: 1.5; }
  main { max-width: 820px; margin: 0 auto; padding: 40px 44px; }
  h1 { margin: 0 0 4px; font-size: 30px; line-height: 1.2; }
  h2 { font-size: 15px; text-transform: uppercase; letter-spacing: 0.08em; margin: 26px 0 10px; }
  h3 { font-size: 16px; margin: 14px 0 2px; }
  p { margin: 4px 0; }
  ul { margin: 6px 0 10px; padding-left: 20px; }
  li { margin: 3px 0; }
  a { color: inherit; text-decoration: none; }
  a:hover { text-decoration: underline; }
  .title { font-size: 17px; margin: 0 0 6px; }
  .contact { font-size: 14px; color: #444; }
  .meta { font-size: 14px; color: #555; }
  .entry { break-inside: avoid; }
  @page { size: A4; margin: 14mm; }
  @media print {
    body { background: #fff; }
    main { max-width: none; padding: 0; }
    a { text-decoration: none; }
    section { break-inside: auto; }
  }
`;

const THEME_CSS: Record<ThemeName, string> = {
  modern: `
  body { font-family: "Segoe UI", Helvetica, Arial, sans-serif; background: #f3f5f9; }
  main { background: #fff; margin-top: 28px; margin-bottom: 28px; border-radius: 10px;
         box-shadow: 0 2px 14px rgba(20, 30, 60, 0.12); }
  h1 { color: #14467c; }
  .title { color: #2f6db3; font-weight: 600; }
  h2 { color: #14467c; border-bottom: 2px solid #d7e5f5; padding-bottom: 4px; }
  ul.skills { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  ul.skills li { background: #eaf1fa; color: #14467c; border-radius: 999px;
                 padding: 3px 12px; font-size: 14px; margin: 0; }
  @media print { main { box-shadow: none; border-radius: 0; margin: 0; } }
`,
  classic: `
  body { font-family: Georgia, "Times New Roman", serif; background: #fff; }
  header { text-align: center; border-bottom: 1px solid #333; padding-bottom: 14px; }
  h1 { letter-spacing: 0.02em; }
  .title { font-style: italic; color: #333; }
  h2 { border-bottom: 1px solid #999; padding-bottom: 3px; }
  ul.skills { columns: 3; }
`,
};

/** Render a complete, self-contained HTML document for the resume. */
export function renderHtml(resume: Resume, theme: ThemeName = "modern"): string {
  const title = resume.basics.title
    ? `${resume.basics.name} — ${resume.basics.title}`
    : resume.basics.name;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${SHARED_CSS}${THEME_CSS[theme]}</style>
</head>
<body>
<main>
${renderBody(resume)}
</main>
</body>
</html>
`;
}
