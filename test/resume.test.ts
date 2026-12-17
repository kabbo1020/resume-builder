import { describe, expect, test } from "bun:test";
import { validateResume, checkKeywords, dateRange } from "../src/resume.ts";
import { renderHtml, escapeHtml } from "../src/html.ts";
import { renderText, wrapText } from "../src/text.ts";

function fullResume(): Record<string, unknown> {
  return {
    basics: {
      name: "Jane Doe",
      title: "Data Analyst",
      email: "jane.doe@example.com",
      phone: "+1 555 010 0000",
      location: "Denver, CO",
      website: "https://example.com/jane",
      summary:
        "Data analyst with 4 years of experience turning raw sales data into dashboards " +
        "that help teams decide faster and waste less money every single quarter.",
    },
    experience: [
      {
        company: "Acme Retail",
        role: "Data Analyst",
        startDate: "2021-06",
        endDate: "Present",
        highlights: ["Built dashboards used by 60 managers", "Cut weekly reporting time by 5 hours"],
      },
    ],
    education: [
      { school: "State University", degree: "B.S.", field: "Statistics", startDate: "2016", endDate: "2020" },
    ],
    skills: ["SQL", "Python", "Excel", "Tableau", "Statistics", "Reporting", "A/B Testing", "Communication"],
    projects: [{ name: "Sales Forecaster", description: "Forecasts weekly store sales." }],
    languages: ["English"],
    certifications: ["Google Data Analytics Certificate"],
  };
}

describe("validation", () => {
  test("accepts a complete resume with a perfect score", () => {
    const result = validateResume(fullResume());
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.score).toBe(100);
    expect(result.resume?.basics.name).toBe("Jane Doe");
  });

  test("rejects non-object input without throwing", () => {
    for (const bad of [null, 42, "hello", [1, 2], undefined]) {
      const result = validateResume(bad);
      expect(result.valid).toBe(false);
      expect(result.resume).toBeNull();
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });

  test("reports missing basics, name, and email clearly", () => {
    const noBasics = validateResume({ experience: [] });
    expect(noBasics.valid).toBe(false);
    expect(noBasics.errors.join(" ")).toContain("basics");

    const empty = validateResume({ basics: { name: "  ", email: "" } });
    expect(empty.errors.join(" ")).toContain("basics.name is required");
    expect(empty.errors.join(" ")).toContain("basics.email is required");
  });

  test("rejects a malformed email address", () => {
    const data = fullResume();
    (data["basics"] as Record<string, unknown>)["email"] = "not-an-email";
    const result = validateResume(data);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("valid email");
  });

  test("checks experience and education entry shapes", () => {
    const result = validateResume({
      basics: { name: "Jane Doe", email: "jane@example.com" },
      experience: ["just a string", { company: "Acme" }],
      education: [{ degree: "B.S." }],
    });
    expect(result.valid).toBe(false);
    const joined = result.errors.join("\n");
    expect(joined).toContain("experience[0] must be an object");
    expect(joined).toContain("experience[1].role is required");
    expect(joined).toContain("education[0].school is required");
  });

  test("checks that skills and highlights are string arrays", () => {
    const result = validateResume({
      basics: { name: "Jane Doe", email: "jane@example.com" },
      skills: "SQL, Python",
      experience: [{ company: "Acme", role: "Analyst", highlights: [42] }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors.join("\n")).toContain("skills must be an array");
    expect(result.errors.join("\n")).toContain("highlights[0] must be a string");
  });

  test("accepts position/institution aliases and trims whitespace", () => {
    const result = validateResume({
      basics: { name: "  Jane Doe  ", email: "jane@example.com" },
      experience: [{ company: "Acme", position: "Analyst" }],
      education: [{ institution: "State University" }],
    });
    expect(result.valid).toBe(true);
    expect(result.resume?.basics.name).toBe("Jane Doe");
    expect(result.resume?.experience[0]?.role).toBe("Analyst");
    expect(result.resume?.education[0]?.school).toBe("State University");
  });

  test("warns about odd date formats but stays valid", () => {
    const data = fullResume();
    const job = (data["experience"] as Record<string, unknown>[])[0]!;
    job["startDate"] = "June 2021";
    const result = validateResume(data);
    expect(result.valid).toBe(true);
    expect(result.warnings.join(" ")).toContain("startDate");
  });
});

describe("completeness score and tips", () => {
  test("a bare-bones resume scores low and gets helpful tips", () => {
    const result = validateResume({ basics: { name: "Jane Doe", email: "jane@example.com" } });
    expect(result.valid).toBe(true);
    expect(result.score).toBeLessThan(40);
    const tips = result.tips.join("\n");
    expect(tips).toContain("summary");
    expect(tips).toContain("skills");
    expect(tips).toContain("education");
    expect(result.warnings.join(" ")).toContain("No experience");
  });

  test("suggests quantified highlights when no numbers are present", () => {
    const data = fullResume();
    const job = (data["experience"] as Record<string, unknown>[])[0]!;
    job["highlights"] = ["Built dashboards for managers", "Wrote weekly reports"];
    const result = validateResume(data);
    expect(result.tips.join("\n")).toContain("numbers");
  });

  test("keyword check splits found and missing case-insensitively", () => {
    const result = validateResume(fullResume());
    const { found, missing } = checkKeywords(result.resume!, ["sql", "Python", "Kubernetes"]);
    expect(found).toEqual(["sql", "Python"]);
    expect(missing).toEqual(["Kubernetes"]);
  });

  test("dateRange formats open-ended and closed ranges", () => {
    expect(dateRange("2021-06", "Present")).toBe("2021-06 – Present");
    expect(dateRange("2021-06", "")).toBe("2021-06 – Present");
    expect(dateRange("", "2020")).toBe("2020");
    expect(dateRange("", "")).toBe("");
  });
});

describe("HTML rendering", () => {
  test("escapes user HTML everywhere, including attributes", () => {
    const data = fullResume();
    const basics = data["basics"] as Record<string, unknown>;
    basics["name"] = '<script>alert("x")</script>';
    basics["summary"] = "I <b>love</b> data & dashboards";
    const result = validateResume(data);
    const html = renderHtml(result.resume!);
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("I &lt;b&gt;love&lt;/b&gt; data &amp; dashboards");
    expect(escapeHtml(`a"b'c`)).toBe("a&quot;b&#39;c");
  });

  test("does not turn javascript: links into anchors", () => {
    const data = fullResume();
    (data["projects"] as Record<string, unknown>[])[0]!["link"] = "javascript:alert(1)";
    const html = renderHtml(validateResume(data).resume!);
    expect(html).not.toContain('href="javascript:');
  });

  test("modern and classic themes produce different, print-ready documents", () => {
    const resume = validateResume(fullResume()).resume!;
    const modern = renderHtml(resume, "modern");
    const classic = renderHtml(resume, "classic");
    expect(modern).toContain("<!DOCTYPE html>");
    expect(modern).toContain("Jane Doe");
    expect(modern).toContain("@media print");
    expect(classic).toContain("@media print");
    expect(classic).toContain("Georgia");
    expect(modern).not.toBe(classic);
  });

  test("omits empty sections instead of printing blank headings", () => {
    const result = validateResume({ basics: { name: "Jane Doe", email: "jane@example.com" } });
    const html = renderHtml(result.resume!);
    expect(html).not.toContain("<h2>Experience</h2>");
    expect(html).not.toContain("<h2>Skills</h2>");
    expect(html).toContain("Jane Doe");
  });
});

describe("plain-text rendering", () => {
  test("produces ATS-friendly text with standard headings and bullets", () => {
    const text = renderText(validateResume(fullResume()).resume!);
    expect(text).toContain("JANE DOE");
    expect(text).toContain("EXPERIENCE");
    expect(text).toContain("Data Analyst, Acme Retail");
    expect(text).toContain("- Built dashboards used by 60 managers");
    expect(text).toContain("SKILLS");
    expect(text).toContain("SQL, Python");
    expect(text).not.toContain("<");
    expect(text.endsWith("\n")).toBe(true);
  });

  test("wraps long paragraphs at 80 columns", () => {
    const wrapped = wrapText("word ".repeat(40).trim());
    for (const line of wrapped.split("\n")) {
      expect(line.length).toBeLessThanOrEqual(80);
    }
    const text = renderText(validateResume(fullResume()).resume!);
    for (const line of text.split("\n")) {
      expect(line.length).toBeLessThanOrEqual(80);
    }
  });
});
