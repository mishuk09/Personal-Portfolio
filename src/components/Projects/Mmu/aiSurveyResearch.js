// Research statistics for the AI survey (computed in the browser).
import { LIKERT_LABELS } from "./AiSurvey";
import { DEMOGRAPHIC_SECTION, LIKERT_SECTIONS, OPEN_SECTION, getDate, getRating } from "./aiSurveyAnalytics";

// Demographic questions with fixed options (name/email are excluded).
export const CODED_QUESTIONS = DEMOGRAPHIC_SECTION.questions.filter((q) => q.options);

// ---------------------------------------------------------------------------
// Basic statistics
// ---------------------------------------------------------------------------

export const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

// Sample variance (n - 1), as used by SPSS.
export const variance = (xs) => {
    if (xs.length < 2) return null;
    const m = mean(xs);
    return xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1);
};

export const sd = (xs) => {
    const v = variance(xs);
    return v === null ? null : Math.sqrt(v);
};

export const pearson = (xs, ys) => {
    if (xs.length < 3) return null;
    const mx = mean(xs);
    const my = mean(ys);
    let num = 0;
    let dx = 0;
    let dy = 0;
    xs.forEach((x, i) => {
        num += (x - mx) * (ys[i] - my);
        dx += (x - mx) ** 2;
        dy += (ys[i] - my) ** 2;
    });
    return dx && dy ? num / Math.sqrt(dx * dy) : null;
};

export const fmt = (n, digits = 2) => (n === null || n === undefined || Number.isNaN(n) ? "–" : n.toFixed(digits));

// ---------------------------------------------------------------------------
// Survey-specific analysis
// ---------------------------------------------------------------------------

// Ratings of one section for one respondent, or null if any item is missing.
const sectionItems = (r, section) => {
    const items = section.questions.map((_, i) => getRating(r, section.id, i));
    return items.every((x) => x !== null) ? items : null;
};

// Cronbach's alpha using respondents who answered every item in the section.
export const cronbachAlpha = (responses, section) => {
    const rows = responses.map((r) => sectionItems(r, section)).filter(Boolean);
    const k = section.questions.length;
    if (k < 2 || rows.length < 2) return { alpha: null, n: rows.length, k };
    const itemVariances = section.questions.map((_, i) => variance(rows.map((row) => row[i])));
    const totalVariance = variance(rows.map((row) => row.reduce((a, b) => a + b, 0)));
    if (!totalVariance) return { alpha: null, n: rows.length, k };
    const alpha = (k / (k - 1)) * (1 - itemVariances.reduce((a, b) => a + b, 0) / totalVariance);
    return { alpha, n: rows.length, k };
};

export const alphaLabel = (alpha) => {
    if (alpha === null) return "Not enough data";
    if (alpha >= 0.9) return "Excellent";
    if (alpha >= 0.8) return "Good";
    if (alpha >= 0.7) return "Acceptable";
    if (alpha >= 0.6) return "Questionable";
    if (alpha >= 0.5) return "Poor";
    return "Unacceptable";
};

export const demographicProfile = (responses) =>
    CODED_QUESTIONS.map((q) => {
        const answered = responses.filter((r) => q.options.includes(r.demographics?.[q.id]));
        return {
            id: q.id,
            title: q.text,
            answered: answered.length,
            rows: q.options.map((option) => {
                const n = answered.filter((r) => r.demographics[q.id] === option).length;
                return { option, n, pct: answered.length ? (n / answered.length) * 100 : 0 };
            }),
        };
    });

export const statementStats = (responses, section) =>
    section.questions.map((q, i) => {
        const ratings = responses.map((r) => getRating(r, section.id, i)).filter((x) => x !== null);
        const pct = [1, 2, 3, 4, 5].map((level) =>
            ratings.length ? (ratings.filter((x) => x === level).length / ratings.length) * 100 : 0
        );
        return { id: q.id, text: q.text, n: ratings.length, mean: mean(ratings), sd: sd(ratings), pct };
    });

// Each respondent's mean score for a section (only when every item is answered).
export const sectionScore = (r, section) => {
    const items = sectionItems(r, section);
    return items ? mean(items) : null;
};

export const sectionSummary = (responses) =>
    LIKERT_SECTIONS.map((section) => {
        const scores = responses.map((r) => sectionScore(r, section)).filter((x) => x !== null);
        return { id: section.id, title: section.title, n: scores.length, mean: mean(scores), sd: sd(scores) };
    });

// Pearson correlations between section scores (pairwise complete cases).
export const correlationMatrix = (responses) => {
    const scores = responses.map((r) => LIKERT_SECTIONS.map((s) => sectionScore(r, s)));
    return LIKERT_SECTIONS.map((_, a) =>
        LIKERT_SECTIONS.map((__, b) => {
            if (a === b) return { r: 1, n: scores.filter((row) => row[a] !== null).length };
            const pairs = scores.filter((row) => row[a] !== null && row[b] !== null);
            return { r: pearson(pairs.map((p) => p[a]), pairs.map((p) => p[b])), n: pairs.length };
        })
    );
};

// Data for a diverging stacked bar: disagree to the left, agree to the right,
// neutral split evenly across the centre line.
export const divergingData = (stats) =>
    stats.map((s) => ({
        name: s.id,
        statement: s.text,
        neutralNeg: -s.pct[2] / 2,
        disagree: -s.pct[1],
        stronglyDisagree: -s.pct[0],
        neutralPos: s.pct[2] / 2,
        agree: s.pct[3],
        stronglyAgree: s.pct[4],
        neutral: s.pct[2],
    }));

// ---------------------------------------------------------------------------
// Research CSV export (numeric coding + codebook)
// ---------------------------------------------------------------------------

const csvCell = (value) => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const download = (rows, filename) => {
    const csv = "﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
};

const code = (q, value) => {
    const index = q.options.indexOf(value);
    return index === -1 ? "" : index + 1;
};

// One row per respondent. Names and emails are left out so the file is anonymised.
export const exportResearchCsv = (responses) => {
    const headers = [
        "respondent_id",
        "submitted_at",
        ...CODED_QUESTIONS.map((q) => q.id),
        ...LIKERT_SECTIONS.flatMap((s) => s.questions.map((q) => q.id)),
        ...LIKERT_SECTIONS.map((s) => `${s.id}_mean`),
        ...OPEN_SECTION.questions.map((q) => q.id),
    ];
    const rows = responses.map((r, index) => [
        index + 1,
        getDate(r)?.toISOString() || "",
        ...CODED_QUESTIONS.map((q) => code(q, r.demographics?.[q.id])),
        ...LIKERT_SECTIONS.flatMap((s) => s.questions.map((_, i) => getRating(r, s.id, i) ?? "")),
        ...LIKERT_SECTIONS.map((s) => {
            const score = sectionScore(r, s);
            return score === null ? "" : score.toFixed(2);
        }),
        ...OPEN_SECTION.questions.map((_, i) => (r.openEnded?.[`q${i + 1}`] || "").trim()),
    ]);
    download([headers, ...rows], "ai-survey-research-data.csv");
};

export const exportCodebook = () => {
    const rows = [["variable", "label", "code", "value"]];
    rows.push(["respondent_id", "Row number in this export", "", ""]);
    rows.push(["submitted_at", "Submission time (ISO 8601, UTC)", "", ""]);
    CODED_QUESTIONS.forEach((q) => q.options.forEach((option, i) => rows.push([q.id, q.text, i + 1, option])));
    LIKERT_SECTIONS.forEach((s) =>
        s.questions.forEach((q) =>
            LIKERT_LABELS.forEach((label, i) => rows.push([q.id, `${s.id}. ${s.title}: ${q.text}`, i + 1, label]))
        )
    );
    LIKERT_SECTIONS.forEach((s) =>
        rows.push([`${s.id}_mean`, `Mean of ${s.id} items (${s.title}); blank if any item missing`, "", "1.00–5.00"])
    );
    OPEN_SECTION.questions.forEach((q) => rows.push([q.id, q.text, "", "Free text"]));
    rows.push(["(blank)", "Missing / not answered", "", ""]);
    download(rows, "ai-survey-codebook.csv");
};
