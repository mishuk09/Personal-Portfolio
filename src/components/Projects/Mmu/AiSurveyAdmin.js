import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    LabelList,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    AlertCircle,
    BarChart3,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Download,
    Eye,
    Filter,
    LayoutDashboard,
    Leaf,
    FlaskConical,
    ListChecks,
    MessageSquareText,
    RefreshCw,
    Search,
    Star,
    TrendingDown,
    TrendingUp,
    Users,
    X,
} from "lucide-react";
import { API_URL, LIKERT_LABELS } from "./AiSurvey";
import AiSurveyResearchReport from "./AiSurveyResearchReport";
import {
    DEMOGRAPHIC_SECTION,
    LIKERT_SECTIONS,
    OPEN_SECTION,
    analyse,
    exportCsv,
    formatAvg,
    getDate,
    getId,
    getRating,
    responseAverage,
} from "./aiSurveyAnalytics";

const PAGE_SIZE = 10;
const GREEN = "#16a34a";
const LIGHT_GREEN = "#86efac";
const DISTRIBUTION_COLORS = ["bg-red-400", "bg-orange-300", "bg-gray-300", "bg-lime-400", "bg-green-600"];

const formatDate = (d, withTime = false) =>
    d
        ? d.toLocaleString(undefined, {
            day: "2-digit",
            month: "short",
            year: "numeric",
            ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
        })
        : "–";

const scoreColor = (avg) => {
    if (!avg) return "bg-gray-100 text-gray-500";
    if (avg >= 4) return "bg-green-100 text-green-800";
    if (avg >= 3) return "bg-lime-100 text-lime-800";
    return "bg-orange-100 text-orange-800";
};

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

const Card = ({ title, subtitle, icon: Icon, action, children, className = "" }) => (
    <section className={`min-w-0 rounded-2xl bg-white p-4 sm:p-5 shadow-sm ring-1 ring-gray-200/70 ${className}`}>
        {(title || action) && (
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                        {Icon && <Icon className="w-4 h-4 text-green-600" />} {title}
                    </h2>
                    {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
                </div>
                {action}
            </div>
        )}
        {children}
    </section>
);

const KpiCard = ({ icon: Icon, label, value, hint, tone = "green" }) => {
    const tones = {
        green: "bg-green-50 text-green-700",
        lime: "bg-lime-50 text-lime-700",
        orange: "bg-orange-50 text-orange-700",
    };
    return (
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200/70">
            <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-gray-500">{label}</p>
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tones[tone]}`}>
                    <Icon className="w-4 h-4" />
                </span>
            </div>
            <p className="mt-2 truncate text-2xl font-bold text-gray-900">{value}</p>
            {hint && <p className="mt-0.5 truncate text-xs text-gray-500">{hint}</p>}
        </div>
    );
};

const Skeleton = ({ className = "" }) => <div className={`animate-pulse rounded-lg bg-gray-200/70 ${className}`} />;

const DashboardSkeleton = () => (
    <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-24" />
            ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-80" />
            <Skeleton className="h-80" />
        </div>
        <Skeleton className="h-96" />
    </div>
);

const EmptyState = ({ icon: Icon, title, text, action }) => (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm ring-1 ring-gray-200/70">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-600">
            <Icon className="w-6 h-6" />
        </span>
        <h3 className="mt-4 text-base font-semibold text-gray-900">{title}</h3>
        <p className="mt-1 max-w-sm text-sm text-gray-500">{text}</p>
        {action && <div className="mt-5">{action}</div>}
    </div>
);

const Select = ({ label, value, onChange, options }) => (
    <label className="flex items-center gap-2 text-xs text-gray-600">
        <span className="font-medium">{label}</span>
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800 focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-100"
        >
            <option value="">All</option>
            {options.map((o) => (
                <option key={o} value={o}>
                    {o}
                </option>
            ))}
        </select>
    </label>
);

const DistributionBar = ({ distribution }) => {
    const total = distribution.reduce((a, b) => a + b, 0);
    if (!total) return <div className="h-2.5 rounded-full bg-gray-100" />;
    return (
        <div className="flex h-2.5 overflow-hidden rounded-full bg-gray-100">
            {distribution.map((count, i) =>
                count ? (
                    <div
                        key={i}
                        className={DISTRIBUTION_COLORS[i]}
                        style={{ width: `${(count / total) * 100}%` }}
                        title={`${LIKERT_LABELS[i]}: ${count} (${Math.round((count / total) * 100)}%)`}
                    />
                ) : null
            )}
        </div>
    );
};

const ChartTooltip = ({ active, payload, label, suffix = "" }) => {
    if (!active || !payload?.length) return null;
    const item = payload[0].payload;
    return (
        <div className="rounded-lg bg-white px-3 py-2 text-xs shadow-lg ring-1 ring-gray-200">
            <p className="font-semibold text-gray-900">{item.title || label}</p>
            <p className="text-gray-600">
                {payload[0].value}
                {suffix}
            </p>
        </div>
    );
};

// ---------------------------------------------------------------------------
// Sections of the dashboard
// ---------------------------------------------------------------------------

const DemographicsChart = ({ demographics, total }) => {
    const [active, setActive] = useState(demographics[0]?.id);
    const current = demographics.find((d) => d.id === active) || demographics[0];
    const longLabels = current.data.some((d) => d.name.length > 12);

    return (
        <Card title="Demographics" subtitle="Number of respondents per option" icon={Users}>
            <div className="mb-4 flex flex-wrap gap-1.5">
                {demographics.map((d) => (
                    <button
                        key={d.id}
                        type="button"
                        onClick={() => setActive(d.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${d.id === current.id
                            ? "bg-green-600 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-green-50 hover:text-green-800"
                            }`}
                    >
                        {d.id === "aiUnderstanding" ? "AI Understanding" : d.title}
                    </button>
                ))}
            </div>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                        data={current.data}
                        layout={longLabels ? "vertical" : "horizontal"}
                        margin={{ top: 16, right: 24, left: longLabels ? 8 : -16, bottom: 0 }}
                    >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0fdf4" vertical={longLabels} horizontal={!longLabels} />
                        {longLabels ? (
                            <>
                                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                                <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} />
                            </>
                        ) : (
                            <>
                                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                            </>
                        )}
                        <Tooltip content={<ChartTooltip suffix=" respondents" />} cursor={{ fill: "#f0fdf4" }} />
                        <Bar dataKey="count" fill={GREEN} radius={longLabels ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={44}>
                            <LabelList
                                dataKey="count"
                                position={longLabels ? "right" : "top"}
                                formatter={(v) => (total && v ? `${Math.round((v / total) * 100)}%` : "")}
                                style={{ fontSize: 11, fill: "#4b5563" }}
                            />
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </Card>
    );
};

const SectionAverages = ({ sections, highestId, lowestId }) => {
    const data = sections.map((s) => ({ name: s.id, title: s.title, average: Number(s.avg.toFixed(2)) }));
    return (
        <Card title="Average rating by section" subtitle="Scale 1 (Strongly Disagree) to 5 (Strongly Agree)" icon={BarChart3}>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, left: 8, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0fdf4" horizontal={false} />
                        <XAxis type="number" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fontSize: 11 }} />
                        <YAxis
                            type="category"
                            dataKey="title"
                            width={170}
                            tick={{ fontSize: 11 }}
                            tickFormatter={(v, i) => `${data[i]?.name}. ${v}`}
                        />
                        <Tooltip content={<ChartTooltip suffix=" / 5" />} cursor={{ fill: "#f0fdf4" }} />
                        <Bar dataKey="average" radius={[0, 6, 6, 0]} maxBarSize={26}>
                            {data.map((d) => (
                                <Cell
                                    key={d.name}
                                    fill={d.name === highestId ? GREEN : d.name === lowestId ? "#fb923c" : LIGHT_GREEN}
                                />
                            ))}
                            <LabelList dataKey="average" position="right" style={{ fontSize: 11, fill: "#374151" }} />
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </Card>
    );
};

const StatementRatings = ({ sections }) => {
    const [active, setActive] = useState(sections[0]?.id);
    const section = sections.find((s) => s.id === active) || sections[0];

    return (
        <Card
            title="Statement ratings"
            subtitle="Average score and how answers are spread across the 1–5 scale"
            icon={ListChecks}
            action={
                <div className="flex flex-wrap gap-3 text-[11px] text-gray-500">
                    {LIKERT_LABELS.map((label, i) => (
                        <span key={label} className="inline-flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${DISTRIBUTION_COLORS[i]}`} />
                            {label}
                        </span>
                    ))}
                </div>
            }
        >
            {/* Section tabs */}
            <div className="mb-4 flex gap-1.5 overflow-x-auto border-b border-gray-100 pb-3">
                {sections.map((s) => (
                    <button
                        key={s.id}
                        type="button"
                        onClick={() => setActive(s.id)}
                        className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition ${s.id === section.id
                            ? "bg-green-600 text-white shadow-sm"
                            : "bg-gray-100 text-gray-600 hover:bg-green-50 hover:text-green-800"
                            }`}
                    >
                        <span>
                            {s.id}. {s.title}
                        </span>
                        <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${s.id === section.id ? "bg-white/20 text-white" : scoreColor(s.avg)}`}
                        >
                            {formatAvg(s.avg)}
                        </span>
                    </button>
                ))}
            </div>

            <div className="divide-y divide-gray-100 rounded-xl ring-1 ring-gray-100">
                {section.statements.map((st) => (
                    <div key={st.id} className="grid gap-2 px-4 py-3 md:grid-cols-[1fr_200px_90px] md:items-center">
                        <p className="text-sm text-gray-700">
                            <span className="mr-1.5 text-xs font-semibold text-gray-400">{st.id}</span>
                            {st.text}
                        </p>
                        <DistributionBar distribution={st.distribution} />
                        <p className="text-sm font-semibold text-gray-900 md:text-right">
                            {formatAvg(st.avg)}
                            <span className="ml-1 text-xs font-normal text-gray-400">n={st.count}</span>
                        </p>
                    </div>
                ))}
            </div>
        </Card>
    );
};

const OpenEndedAnswers = ({ responses }) => {
    const [tab, setTab] = useState(0);
    const answers = responses
        .map((r) => ({
            text: (r.openEnded?.[`q${tab + 1}`] || "").trim(),
            designation: r.demographics?.designation,
            date: getDate(r),
        }))
        .filter((a) => a.text);

    return (
        <Card title="Open-ended answers" subtitle={OPEN_SECTION.questions[tab].text} icon={MessageSquareText}>
            <div className="mb-4 flex flex-wrap gap-1.5">
                {OPEN_SECTION.questions.map((q, i) => (
                    <button
                        key={q.id}
                        type="button"
                        onClick={() => setTab(i)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${tab === i
                            ? "bg-green-600 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-green-50 hover:text-green-800"
                            }`}
                    >
                        Question {i + 1}
                    </button>
                ))}
            </div>
            {answers.length ? (
                <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
                    {answers.map((a, i) => (
                        <li key={i} className="rounded-xl bg-gray-50 p-3">
                            <p className="whitespace-pre-line text-sm text-gray-800">{a.text}</p>
                            <p className="mt-1.5 text-[11px] text-gray-500">
                                {a.designation || "Unknown"} · {formatDate(a.date)}
                            </p>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="py-8 text-center text-sm text-gray-500">No answers for this question.</p>
            )}
        </Card>
    );
};

const ResponsesTable = ({ responses, onView }) => {
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return responses;
        return responses.filter((r) =>
            [...Object.values(r.demographics || {}), ...Object.values(r.openEnded || {})]
                .join(" ")
                .toLowerCase()
                .includes(q)
        );
    }, [responses, query]);

    const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const current = Math.min(page, pages);
    const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

    return (
        <Card
            title="Responses"
            subtitle={`${filtered.length} of ${responses.length} responses`}
            icon={Users}
            action={
                <div className="relative w-full sm:w-auto">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 w-4 h-4 -translate-y-1/2 text-gray-400" />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search name, email, answers..."
                        className="w-full sm:w-56 rounded-lg border border-gray-200 py-2 sm:py-1.5 pl-8 pr-3 text-xs focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-100"
                    />
                </div>
            }
        >
            {/* Mobile: stacked cards */}
            <ul className="space-y-3 md:hidden">
                {rows.map((r, i) => {
                    const avg = responseAverage(r);
                    return (
                        <li key={getId(r, i)} className="rounded-xl border border-gray-100 p-3">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-gray-900">{r.demographics?.name || "–"}</p>
                                    <p className="truncate text-xs text-gray-500">{r.demographics?.email || ""}</p>
                                    <p className="mt-0.5 text-[11px] text-gray-400">
                                        {formatDate(getDate(r))} · {r.demographics?.designation || "–"}
                                    </p>
                                </div>
                                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${scoreColor(avg)}`}>
                                    {formatAvg(avg)}
                                </span>
                            </div>
                            <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
                                {[
                                    ["Age", r.demographics?.age],
                                    ["Gender", r.demographics?.gender],
                                    ["Farming", r.demographics?.farmingType],
                                ].map(([label, value]) => (
                                    <div key={label} className="min-w-0">
                                        <dt className="text-gray-400">{label}</dt>
                                        <dd className="truncate font-medium text-gray-700">{value || "–"}</dd>
                                    </div>
                                ))}
                            </dl>
                            <button
                                type="button"
                                onClick={() => onView(r)}
                                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-green-200 py-2 text-xs font-medium text-green-700 hover:bg-green-50"
                            >
                                <Eye className="w-3.5 h-3.5" /> View details
                            </button>
                        </li>
                    );
                })}
            </ul>

            {/* Tablet and desktop: table */}
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[860px] text-left text-sm">
                    <thead>
                        <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                            <th className="py-2.5 pr-3 font-medium">Name</th>
                            <th className="py-2.5 pr-3 font-medium">Email</th>
                            <th className="py-2.5 pr-3 font-medium">Date</th>
                            <th className="py-2.5 pr-3 font-medium">Designation</th>
                            <th className="py-2.5 pr-3 font-medium">Age</th>
                            <th className="py-2.5 pr-3 font-medium">Gender</th>
                            <th className="py-2.5 pr-3 font-medium">Farming</th>
                            <th className="py-2.5 pr-3 font-medium">Avg rating</th>
                            <th className="py-2.5 text-right font-medium">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {rows.map((r, i) => {
                            const avg = responseAverage(r);
                            return (
                                <tr key={getId(r, i)} className="hover:bg-green-50/40">
                                    <td className="max-w-[180px] truncate py-2.5 pr-3 font-medium text-gray-900">{r.demographics?.name || "–"}</td>
                                    <td className="max-w-[220px] truncate py-2.5 pr-3 text-gray-600">{r.demographics?.email || "–"}</td>
                                    <td className="whitespace-nowrap py-2.5 pr-3 text-gray-600">{formatDate(getDate(r))}</td>
                                    <td className="py-2.5 pr-3 text-gray-600">{r.demographics?.designation || "–"}</td>
                                    <td className="py-2.5 pr-3 text-gray-600">{r.demographics?.age || "–"}</td>
                                    <td className="py-2.5 pr-3 text-gray-600">{r.demographics?.gender || "–"}</td>
                                    <td className="py-2.5 pr-3 text-gray-600">{r.demographics?.farmingType || "–"}</td>
                                    <td className="py-2.5 pr-3">
                                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${scoreColor(avg)}`}>
                                            {formatAvg(avg)}
                                        </span>
                                    </td>
                                    <td className="py-2.5 text-right">
                                        <button
                                            type="button"
                                            onClick={() => onView(r)}
                                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-50"
                                        >
                                            <Eye className="w-3.5 h-3.5" /> View
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            {!rows.length && <p className="py-10 text-center text-sm text-gray-500">No responses match your search.</p>}

            {pages > 1 && (
                <div className="mt-4 flex flex-col gap-2 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between">
                    <span>
                        Page {current} of {pages}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5 sm:flex">
                        <button
                            type="button"
                            onClick={() => setPage(current - 1)}
                            disabled={current === 1}
                            className="inline-flex items-center justify-center gap-1 rounded-md border border-gray-200 px-2.5 py-1.5 hover:bg-gray-50 disabled:opacity-40"
                        >
                            <ChevronLeft className="w-3.5 h-3.5" /> Prev
                        </button>
                        <button
                            type="button"
                            onClick={() => setPage(current + 1)}
                            disabled={current === pages}
                            className="inline-flex items-center justify-center gap-1 rounded-md border border-gray-200 px-2.5 py-1.5 hover:bg-gray-50 disabled:opacity-40"
                        >
                            Next <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            )}
        </Card>
    );
};

const ResponseDetail = ({ response, onClose }) => {
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
            <aside
                className="h-full w-full sm:max-w-xl overflow-y-auto bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white px-4 py-4 sm:px-6">
                    <div>
                        <h2 className="text-base font-semibold text-gray-900">Response details</h2>
                        <p className="text-xs text-gray-500">{formatDate(getDate(response), true)}</p>
                    </div>
                    <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="space-y-6 px-4 py-5 sm:px-6">
                    <div>
                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                            A. {DEMOGRAPHIC_SECTION.title}
                        </h3>
                        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {DEMOGRAPHIC_SECTION.questions.map((q) => (
                                <div key={q.id} className="rounded-lg bg-gray-50 px-3 py-2">
                                    <dt className="text-[11px] text-gray-500">{q.text}</dt>
                                    <dd className="break-words text-sm font-medium text-gray-900">{response.demographics?.[q.id] || "–"}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                    {LIKERT_SECTIONS.map((s) => (
                        <div key={s.id}>
                            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                {s.id}. {s.title}
                            </h3>
                            <ul className="divide-y divide-gray-100 rounded-lg ring-1 ring-gray-100">
                                {s.questions.map((q, i) => {
                                    const rating = getRating(response, s.id, i);
                                    return (
                                        <li key={q.id} className="flex items-start justify-between gap-4 px-3 py-2">
                                            <span className="text-sm text-gray-700">{q.text}</span>
                                            <span
                                                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${scoreColor(rating)}`}
                                                title={rating ? LIKERT_LABELS[rating - 1] : ""}
                                            >
                                                {rating || "–"}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}

                    <div>
                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                            H. {OPEN_SECTION.title}
                        </h3>
                        <div className="space-y-3">
                            {OPEN_SECTION.questions.map((q, i) => (
                                <div key={q.id}>
                                    <p className="text-xs font-medium text-gray-500">{q.text}</p>
                                    <p className="mt-1 whitespace-pre-line rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-800">
                                        {response.openEnded?.[`q${i + 1}`] || "–"}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </aside>
        </div>
    );
};

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const FILTERS = ["designation", "gender", "farmingType"];

const AiSurveyAdmin = () => {
    const [responses, setResponses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatedAt, setUpdatedAt] = useState(null);
    const [filters, setFilters] = useState({});
    const [selected, setSelected] = useState(null);
    const [view, setView] = useState("dashboard");

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await fetch(`${API_URL}/get/ai-survey`);
            if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
            const data = await res.json();
            const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
            list.sort((a, b) => (getDate(b)?.getTime() || 0) - (getDate(a)?.getTime() || 0));
            setResponses(list);
            setUpdatedAt(new Date());
        } catch (err) {
            setError(err.message || "Could not load survey data.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const filtered = useMemo(
        () =>
            responses.filter((r) =>
                Object.entries(filters).every(([key, value]) => !value || r.demographics?.[key] === value)
            ),
        [responses, filters]
    );

    const stats = useMemo(() => analyse(filtered), [filtered]);
    const hasFilters = Object.values(filters).some(Boolean);
    const filterQuestions = DEMOGRAPHIC_SECTION.questions.filter((q) => FILTERS.includes(q.id));

    return (
        <div className="min-h-screen bg-gray-50 px-4 pb-16 pt-24 sm:px-6">
            <div className="mx-auto max-w-7xl space-y-6">
                {/* Header */}
                <header className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-green-50 via-white to-lime-50 p-5 shadow-sm ring-1 ring-green-100 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-green-700">
                            <Leaf className="w-3.5 h-3.5" /> AI Survey · Admin Dashboard
                        </p>
                        <h1 className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
                            AI for Sustainable Fertilizer Processing
                        </h1>
                        <p className="mt-0.5 text-xs text-gray-500">
                            Fakulti Agrosains, UCAM · Last updated {updatedAt ? formatDate(updatedAt, true) : "–"}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={fetchData}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-60"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
                        </button>
                        <button
                            type="button"
                            onClick={() => exportCsv(filtered)}
                            disabled={!filtered.length}
                            className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-green-700 disabled:opacity-50"
                        >
                            <Download className="w-4 h-4" /> Export CSV
                        </button>
                    </div>
                </header>

                {/* Filters */}
                {!loading && !error && responses.length > 0 && (
                    <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white px-5 py-3 shadow-sm ring-1 ring-gray-200/70">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                            <Filter className="w-4 h-4 text-green-600" /> Filters
                        </span>
                        {filterQuestions.map((q) => (
                            <Select
                                key={q.id}
                                label={q.text.replace("Type of ", "")}
                                value={filters[q.id] || ""}
                                options={q.options}
                                onChange={(value) => setFilters((f) => ({ ...f, [q.id]: value }))}
                            />
                        ))}
                        {hasFilters && (
                            <button
                                type="button"
                                onClick={() => setFilters({})}
                                className="text-xs font-medium text-green-700 hover:underline"
                            >
                                Clear filters
                            </button>
                        )}
                        <span className="ml-auto text-xs text-gray-500">
                            Showing {filtered.length} of {responses.length}
                        </span>
                    </div>
                )}

                {loading ? (
                    <DashboardSkeleton />
                ) : error ? (
                    <EmptyState
                        icon={AlertCircle}
                        title="Couldn't load responses"
                        text={`${error}. Check that the backend is running at ${API_URL}.`}
                        action={
                            <button
                                type="button"
                                onClick={fetchData}
                                className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700"
                            >
                                <RefreshCw className="w-4 h-4" /> Try again
                            </button>
                        }
                    />
                ) : responses.length === 0 ? (
                    <EmptyState
                        icon={Users}
                        title="No responses yet"
                        text="Responses will appear here as soon as people submit the survey at /ai-survey."
                    />
                ) : filtered.length === 0 ? (
                    <EmptyState
                        icon={Filter}
                        title="No responses match these filters"
                        text="Try changing or clearing the filters."
                        action={
                            <button
                                type="button"
                                onClick={() => setFilters({})}
                                className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Clear filters
                            </button>
                        }
                    />
                ) : (
                    <>
                        {/* View tabs */}
                        <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-gray-200/70 sm:inline-flex">
                            {[
                                { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
                                { id: "research", label: "Research report", icon: FlaskConical },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setView(tab.id)}
                                    className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition sm:flex-none ${view === tab.id
                                        ? "bg-green-600 text-white shadow-sm"
                                        : "text-gray-600 hover:bg-green-50 hover:text-green-800"
                                        }`}
                                >
                                    <tab.icon className="w-4 h-4" /> {tab.label}
                                </button>
                            ))}
                        </div>

                        {view === "research" ? (
                            <AiSurveyResearchReport responses={filtered} />
                        ) : (
                        <>
                        {/* KPIs */}
                        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                            <KpiCard icon={Users} label="Total responses" value={stats.total} hint={hasFilters ? "With current filters" : "All time"} />
                            <KpiCard icon={Star} label="Overall average" value={`${formatAvg(stats.overallAvg)} / 5`} hint="Across sections B–G" tone="lime" />
                            <KpiCard
                                icon={TrendingUp}
                                label="Highest section"
                                value={stats.highest ? formatAvg(stats.highest.avg) : "–"}
                                hint={stats.highest ? `${stats.highest.id}. ${stats.highest.title}` : ""}
                            />
                            <KpiCard
                                icon={TrendingDown}
                                label="Lowest section"
                                value={stats.lowest ? formatAvg(stats.lowest.avg) : "–"}
                                hint={stats.lowest ? `${stats.lowest.id}. ${stats.lowest.title}` : ""}
                                tone="orange"
                            />
                            <KpiCard icon={CalendarDays} label="Responses today" value={stats.today} hint={formatDate(new Date())} tone="lime" />
                        </div>

                        {/* Charts */}
                        <div className="grid gap-6 lg:grid-cols-2">
                            <DemographicsChart demographics={stats.demographics} total={stats.total} />
                            <SectionAverages sections={stats.sections} highestId={stats.highest?.id} lowestId={stats.lowest?.id} />
                        </div>

                        <StatementRatings sections={stats.sections} />

                        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
                            <ResponsesTable responses={filtered} onView={setSelected} />
                            <OpenEndedAnswers responses={filtered} />
                        </div>
                        </>
                        )}
                    </>
                )}
            </div>

            {selected && <ResponseDetail response={selected} onClose={() => setSelected(null)} />}
        </div>
    );
};

export default AiSurveyAdmin;
