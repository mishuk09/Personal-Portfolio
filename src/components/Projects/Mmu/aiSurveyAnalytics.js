// Helpers for the AI survey admin dashboard: analysis + CSV export.
import { SECTIONS } from "./AiSurvey";

export const DEMOGRAPHIC_SECTION = SECTIONS.find((s) => s.type === "choice");
export const LIKERT_SECTIONS = SECTIONS.filter((s) => s.type === "likert");
export const OPEN_SECTION = SECTIONS.find((s) => s.type === "text");

export const average = (nums) => (nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0);
export const formatAvg = (n) => (n ? n.toFixed(2) : "–");

export const getId = (r, index) => r._id || r.id || `row-${index}`;

export const getDate = (r) => {
    const raw = r.createdAt || r.submittedAt;
    // Accept plain dates and MongoDB extended JSON ({ $date: "..." }).
    const d = new Date(raw && typeof raw === "object" && raw.$date ? raw.$date : raw);
    return Number.isNaN(d.getTime()) ? null : d;
};

// Rating for a statement, matched by section letter and statement position.
export const getRating = (r, sectionId, index) => {
    const block = (r.ratings || []).find((b) => b.section === sectionId);
    const rating = Number(block?.answers?.[index]?.rating);
    return rating >= 1 && rating <= 5 ? rating : null;
};

export const getAllRatings = (r) =>
    LIKERT_SECTIONS.flatMap((s) => s.questions.map((_, i) => getRating(r, s.id, i))).filter(Boolean);

export const responseAverage = (r) => average(getAllRatings(r));

const isSameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const analyse = (responses) => {
    const demographics = DEMOGRAPHIC_SECTION.questions.filter((q) => q.options).map((q) => {
        const counts = Object.fromEntries(q.options.map((o) => [o, 0]));
        responses.forEach((r) => {
            const value = r.demographics?.[q.id];
            if (value !== undefined && value !== null) counts[value] = (counts[value] || 0) + 1;
        });
        return {
            id: q.id,
            title: q.text,
            data: Object.entries(counts).map(([name, count]) => ({ name, count })),
        };
    });

    const sections = LIKERT_SECTIONS.map((section) => {
        const statements = section.questions.map((q, index) => {
            const ratings = responses.map((r) => getRating(r, section.id, index)).filter(Boolean);
            const distribution = [1, 2, 3, 4, 5].map((n) => ratings.filter((x) => x === n).length);
            return { id: q.id, text: q.text, avg: average(ratings), count: ratings.length, distribution };
        });
        const ratings = responses.flatMap((r) =>
            section.questions.map((_, i) => getRating(r, section.id, i)).filter(Boolean)
        );
        return { id: section.id, title: section.title, avg: average(ratings), statements };
    });

    const ranked = sections.filter((s) => s.avg > 0).sort((a, b) => b.avg - a.avg);
    const today = new Date();

    return {
        total: responses.length,
        overallAvg: average(responses.flatMap(getAllRatings)),
        today: responses.filter((r) => {
            const d = getDate(r);
            return d && isSameDay(d, today);
        }).length,
        highest: ranked[0] || null,
        lowest: ranked.length > 1 ? ranked[ranked.length - 1] : null,
        demographics,
        sections,
    };
};

// ---------------------------------------------------------------------------
// CSV export
// ---------------------------------------------------------------------------

const csvCell = (value) => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const exportCsv = (responses, filename = "ai-survey-responses.csv") => {
    const headers = [
        "Submitted At",
        ...DEMOGRAPHIC_SECTION.questions.map((q) => q.text),
        ...LIKERT_SECTIONS.flatMap((s) => s.questions.map((q) => `${q.id}. ${q.text}`)),
        "Average Rating",
        ...OPEN_SECTION.questions.map((q, i) => `Q${i + 1}. ${q.text}`),
    ];

    const rows = responses.map((r) => [
        getDate(r)?.toISOString() || "",
        ...DEMOGRAPHIC_SECTION.questions.map((q) => r.demographics?.[q.id]),
        ...LIKERT_SECTIONS.flatMap((s) => s.questions.map((_, i) => getRating(r, s.id, i))),
        responseAverage(r).toFixed(2),
        ...OPEN_SECTION.questions.map((_, i) => r.openEnded?.[`q${i + 1}`]),
    ]);

    // BOM so Excel reads Malay text and symbols like NH₃ correctly.
    const csv = "﻿" + [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
};
