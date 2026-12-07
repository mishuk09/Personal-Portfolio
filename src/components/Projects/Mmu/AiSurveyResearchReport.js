import React, { useMemo, useState } from "react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    ErrorBar,
    LabelList,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { BookOpen, CheckCircle2, Download, FileSpreadsheet, Grid3X3, Info, Sigma, Table2, Users, XCircle } from "lucide-react";
import { LIKERT_LABELS } from "./AiSurvey";
import { LIKERT_SECTIONS } from "./aiSurveyAnalytics";
import {
    alphaLabel,
    correlationMatrix,
    cronbachAlpha,
    demographicProfile,
    divergingData,
    exportCodebook,
    exportResearchCsv,
    fmt,
    sectionSummary,
    statementStats,
} from "./aiSurveyResearch";

const LIKERT_FILLS = ["#f87171", "#fdba74", "#d1d5db", "#a3e635", "#16a34a"];

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

const Panel = ({ title, subtitle, icon: Icon, action, children }) => (
    <section className="min-w-0 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200/70 sm:p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                    {Icon && <Icon className="w-4 h-4 text-green-600" />} {title}
                </h2>
                {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
            </div>
            {action && <div className="min-w-0 max-w-full">{action}</div>}
        </div>
        {children}
    </section>
);

const Th = ({ children, right }) => (
    <th className={`whitespace-nowrap px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 ${right ? "text-right" : "text-left"}`}>
        {children}
    </th>
);

const Td = ({ children, right, className = "", ...rest }) => (
    <td {...rest} className={`px-3 py-2 ${right ? "text-right tabular-nums" : ""} ${className}`}>{children}</td>
);

const SectionTabs = ({ active, onChange }) => (
    <div className="flex gap-1.5 overflow-x-auto pb-1">
        {LIKERT_SECTIONS.map((s) => (
            <button
                key={s.id}
                type="button"
                onClick={() => onChange(s.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${s.id === active
                    ? "bg-green-600 text-white shadow-sm"
                    : "bg-gray-100 text-gray-600 hover:bg-green-50 hover:text-green-800"
                    }`}
            >
                {s.id}. {s.title}
            </button>
        ))}
    </div>
);

// ---------------------------------------------------------------------------
// Report blocks
// ---------------------------------------------------------------------------

const DemographicTable = ({ profile, total }) => (
    <Panel title="1. Demographic profile of respondents" subtitle={`N = ${total}. Percentages use respondents who answered each item.`} icon={Users}>
        <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
                <thead className="border-b border-gray-200">
                    <tr>
                        <Th>Variable</Th>
                        <Th>Category</Th>
                        <Th right>n</Th>
                        <Th right>%</Th>
                    </tr>
                </thead>
                <tbody>
                    {profile.map((group) =>
                        group.rows.map((row, i) => (
                            <tr key={`${group.id}-${row.option}`} className={i === 0 ? "border-t border-gray-100" : ""}>
                                {i === 0 && (
                                    <Td className="align-top font-medium text-gray-900" rowSpan={group.rows.length}>
                                        {group.title}
                                    </Td>
                                )}
                                <Td className="text-gray-700">{row.option}</Td>
                                <Td right>{row.n}</Td>
                                <Td right className="text-gray-600">{fmt(row.pct, 1)}</Td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    </Panel>
);

const ReliabilityTable = ({ reliability }) => (
    <Panel
        title="2. Reliability (Cronbach's alpha)"
        subtitle="Internal consistency of each section. α ≥ 0.70 is generally treated as acceptable."
        icon={Sigma}
    >
        <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
                <thead className="border-b border-gray-200">
                    <tr>
                        <Th>Section</Th>
                        <Th right>Items</Th>
                        <Th right>n</Th>
                        <Th right>α</Th>
                        <Th>Interpretation</Th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {reliability.map((r) => {
                        const ok = r.alpha !== null && r.alpha >= 0.7;
                        return (
                            <tr key={r.id}>
                                <Td className="font-medium text-gray-900">
                                    {r.id}. {r.title}
                                </Td>
                                <Td right>{r.k}</Td>
                                <Td right>{r.n}</Td>
                                <Td right className="font-semibold">{fmt(r.alpha, 3)}</Td>
                                <Td>
                                    <span
                                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${r.alpha === null
                                            ? "bg-gray-100 text-gray-500"
                                            : ok
                                                ? "bg-green-100 text-green-800"
                                                : "bg-orange-100 text-orange-800"
                                            }`}
                                    >
                                        {r.alpha !== null && (ok ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />)}
                                        {alphaLabel(r.alpha)}
                                    </span>
                                </Td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-[11px] text-gray-500">
            <Info className="mt-0.5 w-3 h-3 shrink-0" />
            Only respondents who answered every item in a section are included. Alpha is unstable with small samples.
        </p>
    </Panel>
);

const DescriptiveTable = ({ stats }) => (
    <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-gray-200">
                <tr>
                    <Th>Item</Th>
                    <Th>Statement</Th>
                    <Th right>n</Th>
                    <Th right>Mean</Th>
                    <Th right>SD</Th>
                    {LIKERT_LABELS.map((label, i) => (
                        <Th key={label} right>
                            <span title={label}>{i + 1} (%)</span>
                        </Th>
                    ))}
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {stats.map((s) => (
                    <tr key={s.id}>
                        <Td className="font-semibold text-gray-500">{s.id}</Td>
                        <Td className="text-gray-700">{s.text}</Td>
                        <Td right>{s.n}</Td>
                        <Td right className="font-semibold text-gray-900">{fmt(s.mean)}</Td>
                        <Td right>{fmt(s.sd)}</Td>
                        {s.pct.map((p, i) => (
                            <Td key={i} right className="text-gray-600">{fmt(p, 1)}</Td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

const LikertTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    const rows = [
        [LIKERT_LABELS[0], -d.stronglyDisagree, LIKERT_FILLS[0]],
        [LIKERT_LABELS[1], -d.disagree, LIKERT_FILLS[1]],
        [LIKERT_LABELS[2], d.neutral, LIKERT_FILLS[2]],
        [LIKERT_LABELS[3], d.agree, LIKERT_FILLS[3]],
        [LIKERT_LABELS[4], d.stronglyAgree, LIKERT_FILLS[4]],
    ];
    return (
        <div className="max-w-xs rounded-lg bg-white px-3 py-2 text-xs shadow-lg ring-1 ring-gray-200">
            <p className="mb-1 font-semibold text-gray-900">
                {d.name}. {d.statement}
            </p>
            {rows.map(([label, value, color]) => (
                <p key={label} className="flex items-center justify-between gap-4 text-gray-600">
                    <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                        {label}
                    </span>
                    <span className="tabular-nums">{value.toFixed(1)}%</span>
                </p>
            ))}
        </div>
    );
};

const DivergingChart = ({ stats }) => {
    const data = divergingData(stats);
    return (
        <div>
            <div style={{ height: Math.max(180, data.length * 44 + 40) }}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} layout="vertical" stackOffset="sign" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                        <XAxis
                            type="number"
                            domain={[-100, 100]}
                            ticks={[-100, -50, 0, 50, 100]}
                            tickFormatter={(v) => `${Math.abs(v)}%`}
                            tick={{ fontSize: 11 }}
                        />
                        <YAxis type="category" dataKey="name" width={36} tick={{ fontSize: 11, fontWeight: 600 }} />
                        <Tooltip content={<LikertTooltip />} cursor={{ fill: "#f9fafb" }} />
                        <ReferenceLine x={0} stroke="#9ca3af" />
                        <Bar dataKey="neutralNeg" stackId="s" fill={LIKERT_FILLS[2]} />
                        <Bar dataKey="disagree" stackId="s" fill={LIKERT_FILLS[1]} />
                        <Bar dataKey="stronglyDisagree" stackId="s" fill={LIKERT_FILLS[0]} />
                        <Bar dataKey="neutralPos" stackId="s" fill={LIKERT_FILLS[2]} />
                        <Bar dataKey="agree" stackId="s" fill={LIKERT_FILLS[3]} />
                        <Bar dataKey="stronglyAgree" stackId="s" fill={LIKERT_FILLS[4]} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-3 text-[11px] text-gray-500">
                {LIKERT_LABELS.map((label, i) => (
                    <span key={label} className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: LIKERT_FILLS[i] }} />
                        {label}
                    </span>
                ))}
            </div>
        </div>
    );
};

const SectionMeansChart = ({ summary }) => {
    const data = summary.map((s) => ({
        name: s.id,
        title: s.title,
        mean: s.mean === null ? 0 : Number(s.mean.toFixed(2)),
        sd: s.sd === null ? 0 : Number(s.sd.toFixed(2)),
        n: s.n,
    }));
    return (
        <Panel title="5. Section means (± 1 SD)" subtitle="Mean of each respondent's section score; error bars show one standard deviation" icon={Sigma}>
            <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 20, right: 8, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0fdf4" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 12, fontWeight: 600 }} />
                        <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fontSize: 11 }} />
                        <Tooltip
                            cursor={{ fill: "#f0fdf4" }}
                            content={({ active, payload }) =>
                                active && payload?.length ? (
                                    <div className="rounded-lg bg-white px-3 py-2 text-xs shadow-lg ring-1 ring-gray-200">
                                        <p className="font-semibold text-gray-900">
                                            {payload[0].payload.name}. {payload[0].payload.title}
                                        </p>
                                        <p className="text-gray-600">
                                            Mean {payload[0].payload.mean} · SD {payload[0].payload.sd} · n {payload[0].payload.n}
                                        </p>
                                    </div>
                                ) : null
                            }
                        />
                        <Bar dataKey="mean" fill="#22c55e" radius={[6, 6, 0, 0]} maxBarSize={48}>
                            <ErrorBar dataKey="sd" width={8} strokeWidth={1.5} stroke="#14532d" direction="y" />
                            <LabelList dataKey="mean" position="insideTop" style={{ fontSize: 11, fill: "#fff", fontWeight: 600 }} />
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
            <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                    <thead className="border-b border-gray-200">
                        <tr>
                            <Th>Section</Th>
                            <Th right>n</Th>
                            <Th right>Mean</Th>
                            <Th right>SD</Th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {summary.map((s) => (
                            <tr key={s.id}>
                                <Td className="text-gray-800">
                                    {s.id}. {s.title}
                                </Td>
                                <Td right>{s.n}</Td>
                                <Td right className="font-semibold">{fmt(s.mean)}</Td>
                                <Td right>{fmt(s.sd)}</Td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Panel>
    );
};

const heatColor = (r) => {
    if (r === null) return { background: "#f3f4f6", color: "#9ca3af" };
    const strength = Math.min(Math.abs(r), 1);
    const base = r >= 0 ? [22, 163, 74] : [234, 88, 12];
    return {
        background: `rgba(${base.join(",")}, ${0.08 + strength * 0.82})`,
        color: strength > 0.55 ? "#fff" : "#1f2937",
    };
};

const CorrelationHeatmap = ({ matrix }) => (
    <Panel
        title="6. Correlation between section scores"
        subtitle="Pearson r using respondents with complete scores for both sections"
        icon={Grid3X3}
    >
        <div className="overflow-x-auto">
            <div
                className="grid min-w-[360px] gap-1 text-xs"
                style={{ gridTemplateColumns: `40px repeat(${LIKERT_SECTIONS.length}, minmax(44px, 1fr))` }}
            >
                <div />
                {LIKERT_SECTIONS.map((s) => (
                    <div key={s.id} className="py-1 text-center font-semibold text-gray-600" title={s.title}>
                        {s.id}
                    </div>
                ))}
                {LIKERT_SECTIONS.map((row, a) => (
                    <React.Fragment key={row.id}>
                        <div className="flex items-center justify-center font-semibold text-gray-600" title={row.title}>
                            {row.id}
                        </div>
                        {matrix[a].map((cell, b) => (
                            <div
                                key={b}
                                className="flex aspect-square items-center justify-center rounded-md font-semibold tabular-nums"
                                style={heatColor(cell.r)}
                                title={`${row.title} × ${LIKERT_SECTIONS[b].title}: r = ${fmt(cell.r)} (n = ${cell.n})`}
                            >
                                {fmt(cell.r)}
                            </div>
                        ))}
                    </React.Fragment>
                ))}
            </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-gray-500">
            <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-6 rounded" style={{ background: "linear-gradient(to right, rgba(234,88,12,0.9), rgba(234,88,12,0.1))" }} /> Negative
            </span>
            <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-6 rounded" style={{ background: "linear-gradient(to right, rgba(22,163,74,0.1), rgba(22,163,74,0.9))" }} /> Positive
            </span>
            <span>|r| ≥ 0.5 strong · 0.3–0.5 moderate · &lt; 0.3 weak</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-500">
            {LIKERT_SECTIONS.map((s) => (
                <span key={s.id}>
                    <strong>{s.id}</strong> {s.title}
                </span>
            ))}
        </div>
    </Panel>
);

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const AiSurveyResearchReport = ({ responses }) => {
    const [activeSection, setActiveSection] = useState(LIKERT_SECTIONS[0].id);

    const report = useMemo(
        () => ({
            profile: demographicProfile(responses),
            reliability: LIKERT_SECTIONS.map((s) => ({ id: s.id, title: s.title, ...cronbachAlpha(responses, s) })),
            stats: Object.fromEntries(LIKERT_SECTIONS.map((s) => [s.id, statementStats(responses, s)])),
            summary: sectionSummary(responses),
            matrix: correlationMatrix(responses),
        }),
        [responses]
    );

    const section = LIKERT_SECTIONS.find((s) => s.id === activeSection);
    const stats = report.stats[activeSection];

    return (
        <div className="space-y-6">
            {/* Export */}
            <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200/70 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                        <FileSpreadsheet className="w-4 h-4 text-green-600" /> 7. Export for research
                    </h2>
                    <p className="mt-0.5 text-xs text-gray-500">
                        One row per respondent with numeric codes (B1, B2 … G3), section means and open-ended answers, ready for
                        SPSS, R or Excel. Names and emails are left out. Uses the current filters ({responses.length} rows).
                    </p>
                </div>
                <div className="flex shrink-0 gap-2">
                    <button
                        type="button"
                        onClick={exportCodebook}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                        <BookOpen className="w-4 h-4" /> Codebook
                    </button>
                    <button
                        type="button"
                        onClick={() => exportResearchCsv(responses)}
                        disabled={!responses.length}
                        className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-green-700 disabled:opacity-50"
                    >
                        <Download className="w-4 h-4" /> Research CSV
                    </button>
                </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
                <DemographicTable profile={report.profile} total={responses.length} />
                <div className="space-y-6">
                    <ReliabilityTable reliability={report.reliability} />
                    <CorrelationHeatmap matrix={report.matrix} />
                </div>
            </div>

            <Panel
                title="3–4. Item descriptives and response distribution"
                subtitle={`Section ${section.id}: ${section.title}`}
                icon={Table2}
                action={<SectionTabs active={activeSection} onChange={setActiveSection} />}
            >
                <DescriptiveTable stats={stats} />
                <div className="mt-6 border-t border-gray-100 pt-5">
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Diverging stacked bar (disagree ← neutral → agree)
                    </h3>
                    <DivergingChart stats={stats} />
                </div>
            </Panel>

            <SectionMeansChart summary={report.summary} />
        </div>
    );
};

export default AiSurveyResearchReport;
