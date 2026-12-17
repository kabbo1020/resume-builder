# resume-builder — Resume Builder & CV Generator CLI

A free, zero-dependency **resume builder** and **CV generator** written as a
**TypeScript CLI**: write your resume once as a simple JSON file, then generate
a clean, print-ready HTML resume for humans and an **ATS-friendly** plain-text
resume for job portals — plus a completeness check that scores your resume and
points out missing sections before you send that **job application**.

No accounts, no uploads, no tracking: your personal data never leaves your
computer. It works fully offline.

## Features

- **HTML resume** — a single self-contained `.html` file (no external fonts or
  scripts) with print CSS, so "Print → Save as PDF" gives a tidy A4 resume.
- **Two themes** — `modern` (clean sans-serif, accent color, skill chips) and
  `classic` (serif, centered header, traditional layout).
- **ATS-friendly plain text** — standard section headings, ASCII bullets, no
  tables or columns, wrapped at 80 characters: safe to paste into applicant
  tracking systems and job-board forms.
- **Validation with friendly errors** — missing name/email, malformed email,
  wrong shapes for experience/education/skills are reported in plain language
  with the exact field to fix. Bad input never crashes with a stack trace.
- **Completeness score (0–100)** with concrete tips: missing summary, thin
  skills list, highlights without numbers, missing contact details, and more.
- **Keyword coverage check** — pass the keywords from a job posting and see
  which ones your resume already contains and which are missing.
- **Safe by default** — all resume text is HTML-escaped, and only `http(s)://`
  and `mailto:` links become clickable.
- **Zero dependencies** — erasable-syntax-only TypeScript, runs directly with
  [Bun](https://bun.sh) or modern Node's built-in type stripping.

## Setup

You need [Bun](https://bun.sh) (recommended) — or Node.js 22.6+ for its
built-in TypeScript type stripping. There is nothing to install:

```bash
git clone https://github.com/kabbo1020/resume-builder.git
cd resume-builder
bun run src/cli.ts --help
```

## Usage

Start from the included example and edit it with your own details:

```bash
cp examples/sample-resume.json my-resume.json
# edit my-resume.json in any text editor
```

### 1. Check your resume (score, errors, tips)

```bash
bun run src/cli.ts check my-resume.json
bun run src/cli.ts check my-resume.json --keywords "typescript,react,sql,testing"
```

Example output:

```text
Completeness score: 92/100

Tips to improve:
  - Add basics.website (portfolio, LinkedIn, or GitHub) to strengthen your application.

Keyword coverage:
  found:   typescript, react, testing
  missing: sql
```

### 2. Build a print-ready HTML resume

```bash
bun run src/cli.ts build my-resume.json                      # modern theme -> resume.html
bun run src/cli.ts build my-resume.json --theme classic --out cv.html
bun run src/cli.ts build my-resume.json --out - > resume.html
```

Open the HTML file in a browser and print it (or "Save as PDF") for a clean,
one-file resume you can attach to an application.

### 3. Generate ATS-friendly plain text

```bash
bun run src/cli.ts text my-resume.json                # prints to stdout
bun run src/cli.ts text my-resume.json --out resume.txt
```

Example output (excerpt):

```text
SARAH MITCHELL
Frontend Developer
sarah.mitchell@example.com | +1 555 014 2280 | Austin, TX

EXPERIENCE
----------
Senior Frontend Developer, Brightcart
Austin, TX | 2022-03 - Present
- Led the checkout redesign that raised conversion by 18% ...
```

### Resume JSON format

Only `basics.name` and a valid `basics.email` are required; everything else is
optional but improves your completeness score.

```json
{
  "basics": {
    "name": "Sarah Mitchell",
    "title": "Frontend Developer",
    "email": "sarah.mitchell@example.com",
    "phone": "+1 555 014 2280",
    "location": "Austin, TX",
    "website": "https://example.com/sarah-mitchell",
    "summary": "2-3 sentences about your experience and goals."
  },
  "experience": [
    {
      "company": "Brightcart",
      "role": "Senior Frontend Developer",
      "location": "Austin, TX",
      "startDate": "2022-03",
      "endDate": "Present",
      "highlights": ["Achievement with numbers", "Another achievement"]
    }
  ],
  "education": [
    { "school": "University of Texas at Austin", "degree": "B.S.", "field": "Computer Science", "startDate": "2015", "endDate": "2019" }
  ],
  "skills": ["TypeScript", "React", "Testing"],
  "projects": [
    { "name": "Pantry Planner", "description": "What it does.", "link": "https://example.com/app" }
  ],
  "languages": ["English (native)"],
  "certifications": ["Meta Front-End Developer Professional Certificate (2023)"]
}
```

Notes:

- Dates use `YYYY`, `YYYY-MM`, or `YYYY-MM-DD`; use `"Present"` for a current job.
- `position` is accepted as an alias for `role`, and `institution` for `school`.
- See [`examples/sample-resume.json`](examples/sample-resume.json) for a full example.

## Themes

| Theme     | Look                                                                 |
| --------- | -------------------------------------------------------------------- |
| `modern`  | Sans-serif, blue accents, rounded skill chips, card layout on screen |
| `classic` | Serif (Georgia), centered header, ruled headings, traditional CV    |

Both themes include `@media print` and `@page` rules, avoid splitting a job
entry across pages, and print cleanly in black and white.

## How the score works

The completeness score (0–100) rewards the sections recruiters and ATS
software look for: contact details (40), summary (10), experience with
highlight bullets (20), education (10), skills (10), and extras like projects,
languages, and certifications (10). Run `check` to see exactly which points
you are missing and how to earn them.

## Development

```bash
bun test        # run the test suite
bun run demo    # check the sample resume
```

Project layout:

```text
src/resume.ts   types, validation, completeness score, keyword check
src/html.ts     HTML rendering (modern/classic themes, escaping, print CSS)
src/text.ts     ATS-friendly plain-text rendering
src/cli.ts      build / text / check commands
test/           bun:test suite
examples/       sample-resume.json
```

## Keywords

resume builder, CV generator, ATS resume, ATS-friendly resume, resume checker,
resume score, job application, cover letter companion, print-ready resume,
HTML resume, plain text resume, resume template, career tools, TypeScript CLI,
Bun, zero dependencies, offline resume maker, JSON resume.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Abdullah Tools.
