import React, { useEffect, useState } from "react";
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Circle,
    ClipboardList,
    Globe,
    GraduationCap,
    Loader2,
    Languages,
    Leaf,
    MapPin,
    PlayCircle,
    RotateCcw,
    Send,
    User,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Survey content
// ---------------------------------------------------------------------------

export const LIKERT_LABELS = [
    "Strongly Disagree",
    "Disagree",
    "Neutral",
    "Agree",
    "Strongly Agree",
];

export const SECTIONS = [
    {
        id: "A",
        title: "Demographic Information",
        type: "choice",
        questions: [
            { id: "name", text: "Name", input: "text", placeholder: "Your full name" },
            { id: "email", text: "Email", input: "email", placeholder: "you@example.com" },
            { id: "designation", text: "Designation", options: ["Student", "Teacher", "Others"] },
            { id: "age", text: "Age", options: ["Below 25", "25–34", "35–44", "45–50", "51 & above"] },
            { id: "gender", text: "Gender", options: ["Male", "Female", "Prefer not to say"] },
            {
                id: "education",
                text: "Highest Education Level",
                options: ["No Education", "Primary", "Secondary", "Tertiary (College/University)", "Vocational"],
            },
            {
                id: "farmingType",
                text: "Type of Farming",
                options: ["Paddy", "Palm oil", "Rubber", "Fruits", "Vegetables", "Mixed crops", "Livestock"],
            },
            {
                id: "farmSize",
                text: "Size of Farm",
                options: ["Less than 2 hectares", "2–5 hectares", "6–10 hectares", "More than 10 hectares"],
            },
            {
                id: "experience",
                text: "Years of Farming Experience",
                options: ["Less than 5 years", "5–10 years", "11–20 years", "More than 20 years"],
            },
            {
                id: "aiUnderstanding",
                text: "How would you rate your level of understanding of artificial intelligence (AI)?",
                options: ["Nil", "Basic", "Moderate", "Good", "Expert"],
            },
        ],
    },
    {
        id: "B",
        title: "Knowledge & Understanding",
        type: "likert",
        questions: [
            { id: "B1", text: "I understand the environmental impacts of ammonia (NH₃) emissions from fertilizer production." },
            { id: "B2", text: "I understand how Artificial Intelligence can be applied in fertilizer processing." },
            { id: "B3", text: "I understand the role of Machine Learning in predicting ammonia emissions." },
            { id: "B4", text: "The presentation improved my knowledge of sustainable fertilizer processing." },
        ],
    },
    {
        id: "C",
        title: "Perceived Usefulness",
        type: "likert",
        questions: [
            { id: "C1", text: "AI can improve the efficiency of fertilizer production." },
            { id: "C2", text: "AI can help reduce harmful ammonia emissions." },
            { id: "C3", text: "AI-based prediction systems can support better decision-making in fertilizer industries." },
            { id: "C4", text: "AI technologies can contribute to sustainable agricultural development." },
            { id: "C5", text: "The proposed AI framework has practical value for agricultural and industrial applications." },
        ],
    },
    {
        id: "D",
        title: "Trust in AI",
        type: "likert",
        questions: [
            { id: "D1", text: "I believe AI can accurately predict ammonia emissions." },
            { id: "D2", text: "I trust the results produced by AI when supported by quality data." },
            { id: "D3", text: "AI can be a reliable decision-support tool for fertilizer manufacturing." },
            { id: "D4", text: "I would feel confident using AI-assisted recommendations in agricultural practice." },
        ],
    },
    {
        id: "E",
        title: "Adoption Intention",
        type: "likert",
        questions: [
            { id: "E1", text: "I would use AI-produced fertilizers that reduce ammonia pollution." },
            { id: "E2", text: "The use of AI in fertilizer production positively influences my decision to use the fertilizer." },
            { id: "E3", text: "I would prefer AI-produced fertilizers if quality and price are similar." },
        ],
    },
    {
        id: "F",
        title: "Future of AI in Agriculture",
        type: "likert",
        questions: [
            { id: "F1", text: "Agricultural sector should adopt more AI-based decision support systems." },
            { id: "F2", text: "More awareness programs on AI in agriculture should be conducted." },
            { id: "F3", text: "AI will play an important role in the future of sustainable agriculture." },
        ],
    },
    {
        id: "G",
        title: "Overall Evaluation",
        type: "likert",
        questions: [
            { id: "G1", text: "The presentation was easy to understand." },
            { id: "G2", text: "The presentation was informative and engaging." },
            { id: "G3", text: "Overall, I am satisfied with this awareness workshop." },
        ],
    },
    {
        id: "H",
        title: "Open-ended Questions",
        type: "text",
        questions: [
            { id: "H1", text: "What was the most valuable thing you learned from today's workshop?" },
            { id: "H2", text: "In your opinion, what challenges might be faced in adopting AI for sustainable agriculture?" },
            { id: "H3", text: "Do you have any suggestions for improving AI awareness among agricultural students?" },
        ],
    },
];

// ---------------------------------------------------------------------------
// Draft saving (localStorage)
// ---------------------------------------------------------------------------

const DRAFT_KEY = "aiSurveyDraft";

// TODO: switch back to "https://survey-backend-3ppk.onrender.com" before deploying.
// export const API_URL = process.env.REACT_APP_SURVEY_API || "https://survey-backend-3ppk.onrender.com";
export const API_URL = process.env.REACT_APP_SURVEY_API || "http://localhost:5000";

const loadDraft = () => {
    try {
        const draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
        if (!draft) return null;
        return {
            started: Boolean(draft.started),
            step: Math.min(Math.max(Number(draft.step) || 0, 0), SECTIONS.length - 1),
            answers: draft.answers && typeof draft.answers === "object" ? draft.answers : {},
        };
    } catch {
        return null;
    }
};

const clearDraft = () => localStorage.removeItem(DRAFT_KEY);

// ---------------------------------------------------------------------------
// Small UI pieces
// ---------------------------------------------------------------------------

const Header = ({ started, onStart }) => (
    <header className="relative overflow-hidden bg-white border-b border-green-100">
        {/* Diagonal accent shapes */}
        <div className="absolute inset-y-0 left-0 w-16 sm:w-28 bg-green-700 [clip-path:polygon(0_0,100%_0,30%_100%,0_100%)]" />
        <div className="absolute inset-y-0 left-6 sm:left-10 w-10 sm:w-16 bg-lime-500 [clip-path:polygon(0_0,40%_0,100%_100%,60%_100%)]" />
        <div className="absolute bottom-0 right-0 h-10 sm:h-16 w-2/3 bg-green-100 [clip-path:polygon(100%_0,100%_100%,0_100%)]" />

        <div className="relative max-w-4xl mx-auto pl-20 pr-4 sm:pl-32 sm:pr-8 py-8 sm:py-12 text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 ring-1 ring-green-200">
                <Leaf className="w-3.5 h-3.5" /> Awareness Workshop Survey
            </p>
            <h1 className="mt-4 text-2xl sm:text-4xl font-extrabold uppercase leading-tight text-green-900">
                Artificial Intelligence for Sustainable{" "}
                <span className="text-lime-600">Fertilizer Processing</span>
            </h1>

            <div className="mt-6 space-y-1 text-sm sm:text-base text-gray-700">
                <p className="flex items-center justify-center gap-2 font-semibold text-gray-900">
                    <User className="w-4 h-4 text-green-700" /> Presented by Mahadi Hasan Mishuk
                </p>
                <p>
                    Supervisor: <span className="font-semibold">Dr. Norhidayah Mohamad</span>
                    <span className="hidden sm:inline"> · </span>
                    <br className="sm:hidden" />
                    Co-Supervisor: <span className="font-semibold">Assoc. Prof. Dr. Nor Azlina Ab. Aziz</span>
                </p>
                <p className="flex items-center justify-center gap-2 text-gray-600">
                    <GraduationCap className="w-4 h-4 text-green-700 shrink-0" />
                    Faculty of Engineering & Technology (FET) - Melaka, Multimedia University
                </p>
            </div>

            {/* Survey venue */}
            <div className="mt-5 inline-flex flex-col sm:flex-row items-center gap-2 sm:gap-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-900 ring-1 ring-green-200">
                <span className="flex items-center gap-2 font-semibold">
                    <MapPin className="w-4 h-4 shrink-0" />
                    Faculty of Agroscience (Fakulti Agrosains), UCAM
                </span>
                <a
                    href="https://ucam.edu.my/fakulti-agrosains/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-green-700 underline-offset-2 hover:underline"
                >
                    <Globe className="w-4 h-4 shrink-0" />
                    ucam.edu.my/fakulti-agrosains
                </a>
            </div>

            {!started && (
                <div className="mt-8">
                    <button
                        type="button"
                        onClick={onStart}
                        className="inline-flex items-center gap-2 rounded-full bg-green-600 px-8 py-3 text-base font-semibold text-white shadow-md transition hover:bg-green-700 hover:shadow-lg"
                    >
                        <PlayCircle className="w-5 h-5" /> Start Survey
                    </button>
                    <p className="mt-3 text-xs text-gray-500">
                        8 short sections · about 5–7 minutes
                    </p>
                </div>
            )}
        </div>
    </header>
);

const ProgressBar = ({ step, total }) => {
    const percent = Math.round(((step + 1) / total) * 100);
    return (
        <div>
            <div className="flex justify-between text-xs font-medium text-green-800 mb-1.5">
                <span>Section {step + 1} of {total}</span>
                <span>{percent}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-green-100">
                <div
                    className="h-2 rounded-full bg-green-600 transition-all duration-300"
                    style={{ width: `${percent}%` }}
                />
            </div>
        </div>
    );
};

const ChoiceQuestion = ({ question, value, onChange, showError }) => (
    <div>
        <p className="font-bold text-gray-900">
            {question.text} <span className="text-red-500">*</span>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
            {question.options.map((option) => {
                const selected = value === option;
                return (
                    <button
                        key={option}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onChange(option)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-green-300 ${selected
                            ? "border-green-600 bg-green-50 text-green-800 ring-1 ring-green-600"
                            : showError
                                ? "border-red-200 bg-white text-gray-700 hover:border-green-400 hover:bg-green-50"
                                : "border-gray-200 bg-white text-gray-700 hover:border-green-400 hover:bg-green-50"
                            }`}
                    >
                        {selected ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                        ) : (
                            <Circle className="w-3.5 h-3.5 text-gray-300" />
                        )}
                        {option}
                    </button>
                );
            })}
        </div>
        {showError && <p className="mt-2 text-xs text-red-600">Please select an option.</p>}
    </div>
);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const InputQuestion = ({ question, value, onChange, showError }) => {
    const isEmail = question.input === "email";
    const message = !value?.trim()
        ? `Please enter your ${question.text.toLowerCase()}.`
        : "Please enter a valid email address.";
    return (
        <div>
            <label htmlFor={question.id} className="font-bold text-gray-900">
                {question.text} <span className="text-red-500">*</span>
            </label>
            <input
                id={question.id}
                type={isEmail ? "email" : "text"}
                autoComplete={isEmail ? "email" : "name"}
                value={value || ""}
                onChange={(e) => onChange(e.target.value)}
                placeholder={question.placeholder}
                className={`mt-2 w-full rounded-lg border bg-white px-3 py-2.5 text-sm focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-200 ${showError ? "border-red-300 bg-red-50/40" : "border-gray-200"}`}
            />
            {showError && <p className="mt-1 text-xs text-red-600">{message}</p>}
        </div>
    );
};

const LikertQuestion = ({ question, index, value, onChange, showError }) => (
    <div
        className={`rounded-xl border p-4 ${showError ? "border-red-300 bg-red-50/40" : "border-green-100 bg-white"}`}
    >
        <p className="font-medium text-gray-900">
            {index + 1}. {question.text} <span className="text-red-500">*</span>
        </p>
        <div className="mt-3 grid grid-cols-5 gap-2">
            {LIKERT_LABELS.map((label, i) => {
                const score = i + 1;
                const selected = value === score;
                return (
                    <button
                        key={score}
                        type="button"
                        title={label}
                        onClick={() => onChange(score)}
                        className={`flex flex-col items-center rounded-lg border py-2 transition ${selected
                            ? "border-green-600 bg-green-600 text-white"
                            : "border-green-200 bg-white text-gray-700 hover:bg-green-50"
                            }`}
                    >
                        <span className="text-base font-semibold">{score}</span>
                        <span className="hidden sm:block text-[11px] leading-tight px-1 text-center">{label}</span>
                    </button>
                );
            })}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-gray-500 sm:hidden">
            <span>Strongly Disagree</span>
            <span>Strongly Agree</span>
        </div>
        {showError && <p className="mt-2 text-sm text-red-600">Please choose a rating.</p>}
    </div>
);

const TextQuestion = ({ question, index, value, onChange, showError }) => (
    <div>
        <label htmlFor={question.id} className="font-medium text-gray-900">
            {index + 1}. {question.text} <span className="text-red-500">*</span>
        </label>
        <textarea
            id={question.id}
            rows={3}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Write your answer here... / Tulis jawapan anda di sini..."
            className={`mt-2 w-full rounded-xl border bg-white p-3 text-sm focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-200 ${showError ? "border-red-300 bg-red-50/40" : "border-green-200"}`}
        />
        {showError && <p className="mt-1 text-xs text-red-600">Please write your answer.</p>}
    </div>
);

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

const AiSurvey = () => {
    const [draft] = useState(loadDraft);
    const [started, setStarted] = useState(draft?.started ?? false);
    const [step, setStep] = useState(draft?.step ?? 0);
    const [answers, setAnswers] = useState(draft?.answers ?? {});
    const [showErrors, setShowErrors] = useState(false);
    const [submitted, setSubmitted] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");

    // Autosave progress so a reload doesn't lose answers.
    useEffect(() => {
        if (submitted || !started) return;
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ started, step, answers }));
    }, [started, step, answers, submitted]);

    const section = SECTIONS[step];
    const isLast = step === SECTIONS.length - 1;

    const setAnswer = (id, value) => setAnswers((prev) => ({ ...prev, [id]: value }));

    const isMissing = (id) => {
        const value = answers[id];
        if (value === undefined || (typeof value === "string" && value.trim() === "")) return true;
        if (id === "email") return !EMAIL_PATTERN.test(value.trim());
        return false;
    };

    const missingInSection = section.questions.filter((q) => isMissing(q.id));

    const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

    const goNext = () => {
        if (missingInSection.length > 0) {
            setShowErrors(true);
            return;
        }
        setShowErrors(false);
        setStep((s) => s + 1);
        scrollTop();
    };

    const goBack = () => {
        setShowErrors(false);
        setStep((s) => s - 1);
        scrollTop();
    };

    // Builds the request body in the shape the backend expects.
    const buildPayload = () => {
        const payload = { demographics: {}, ratings: [], openEnded: {} };
        SECTIONS.forEach((s) => {
            if (s.type === "choice") {
                s.questions.forEach((q) => {
                    const value = answers[q.id];
                    payload.demographics[q.id] = typeof value === "string" ? value.trim() : value;
                });
            } else if (s.type === "likert") {
                payload.ratings.push({
                    section: s.id,
                    title: s.title,
                    answers: s.questions.map((q) => ({
                        statement: q.text,
                        rating: Number(answers[q.id]),
                    })),
                });
            } else {
                s.questions.forEach((q, i) => {
                    payload.openEnded[`q${i + 1}`] = (answers[q.id] || "").trim();
                });
            }
        });
        return payload;
    };

    const handleSubmit = async () => {
        if (submitting) return;
        if (missingInSection.length > 0) {
            setShowErrors(true);
            return;
        }

        setSubmitting(true);
        setSubmitError("");
        try {
            const res = await fetch(`${API_URL}/api/ai-survey`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(buildPayload()),
            });
            const data = await res.json().catch(() => ({}));

            if (res.status === 201) {
                clearDraft();
                setSubmitted(data);
                scrollTop();
                return;
            }

            const details = Array.isArray(data.errors) && data.errors.length
                ? ` (${data.errors.join(", ")})`
                : "";
            setSubmitError(`${data.message || "Could not submit the survey."}${details}`);
        } catch {
            setSubmitError("Network error. Please check your connection and try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const startOver = () => {
        if (!window.confirm("Clear all your answers and start again?")) return;
        clearDraft();
        resetSurvey();
        scrollTop();
    };

    const resetSurvey = () => {
        setAnswers({});
        setStep(0);
        setSubmitted(null);
        setShowErrors(false);
        setSubmitError("");
    };

    return (
        <div className="min-h-screen bg-green-50/60 pt-16">
            <Header started={started} onStart={() => setStarted(true)} />

            {started && (
                <main className="max-w-3xl mx-auto px-4 py-8 sm:py-10">
                    {submitted ? (
                        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-green-100">
                            <CheckCircle2 className="mx-auto w-14 h-14 text-green-600" />
                            <h2 className="mt-4 text-2xl font-bold text-green-900">Thank you!</h2>
                            <p className="mt-2 text-gray-600">
                                Your response has been recorded. We appreciate your time and feedback.
                            </p>
                            <button
                                type="button"
                                onClick={resetSurvey}
                                className="mt-6 inline-flex items-center gap-2 rounded-full border border-green-300 px-5 py-2 text-sm font-medium text-green-800 hover:bg-green-50"
                            >
                                Submit another response
                            </button>
                        </div>
                    ) : (
                        <form
                            onSubmit={(e) => e.preventDefault()}
                            className="rounded-2xl bg-white p-5 sm:p-8 shadow-sm ring-1 ring-green-100"
                        >
                            <ProgressBar step={step} total={SECTIONS.length} />
                            <div className="mt-2 flex justify-end">
                                <button
                                    type="button"
                                    onClick={startOver}
                                    className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-red-600"
                                >
                                    <RotateCcw className="w-3 h-3" /> Start over
                                </button>
                            </div>

                            <div className="mt-6 flex items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 font-bold text-green-800">
                                    {section.id}
                                </span>
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-green-700">
                                        Section {section.id}
                                    </p>
                                    <h2 className="text-lg sm:text-xl font-bold text-gray-900">{section.title}</h2>
                                </div>
                            </div>

                            {section.type === "text" && (

                                <div className="mt-3 flex items-start gap-2 rounded-lg bg-lime-50 p-3 text-sm text-green-900 ring-1 ring-lime-200">

                                    <Languages className="w-4 h-4 mt-0.5 shrink-0" />

                                    <div>

                                        <p>You may answer in your own language, such as English or Bahasa Melayu.</p>

                                        <p className="mt-0.5 italic text-green-800">Anda boleh menjawab dalam bahasa anda sendiri, seperti Bahasa Inggeris atau Bahasa Melayu.</p>

                                    </div>

                                </div>

                            )}


                            {section.type === "likert" && (
                                <p className="mt-3 flex items-start gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-900">
                                    <ClipboardList className="w-4 h-4 mt-0.5 shrink-0" />
                                    Rate each statement from 1 (Strongly Disagree) to 5 (Strongly Agree).
                                </p>
                            )}

                            <div className="mt-6 space-y-6">
                                {section.questions.map((q, i) => {
                                    const props = {
                                        question: q,
                                        index: i,
                                        value: answers[q.id],
                                        onChange: (v) => setAnswer(q.id, v),
                                        showError: showErrors && isMissing(q.id),
                                    };
                                    if (q.input) return <InputQuestion key={q.id} {...props} />;
                                    if (section.type === "choice") return <ChoiceQuestion key={q.id} {...props} />;
                                    if (section.type === "likert") return <LikertQuestion key={q.id} {...props} />;
                                    return <TextQuestion key={q.id} {...props} />;
                                })}
                            </div>

                            {submitError && (

                                <p className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">

                                    {submitError} Your answers are saved, so you can try again.

                                </p>

                            )}


                            {showErrors && missingInSection.length > 0 && (
                                <p className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                                    Please answer all required questions before continuing.
                                </p>
                            )}

                            <div className="mt-8 flex items-center justify-between gap-3">
                                <button
                                    type="button"
                                    onClick={goBack}
                                    disabled={step === 0 || submitting}
                                    className="inline-flex items-center gap-2 rounded-full border border-green-200 px-5 py-2.5 text-sm font-medium text-green-800 hover:bg-green-50 disabled:invisible"
                                >
                                    <ArrowLeft className="w-4 h-4" /> Back
                                </button>

                                {isLast ? (
                                    <button
                                        key="submit"
                                        type="button"
                                        onClick={handleSubmit}
                                        disabled={submitting}
                                        className="inline-flex items-center gap-2 rounded-full bg-green-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-70"
                                    >
                                        {submitting ? (
                                            <>
                                                Submitting <Loader2 className="w-4 h-4 animate-spin" />
                                            </>
                                        ) : (
                                            <>
                                                Submit <Send className="w-4 h-4" />
                                            </>
                                        )}
                                    </button>
                                ) : (
                                    <button
                                        key="next"
                                        type="button"
                                        onClick={goNext}
                                        className="inline-flex items-center gap-2 rounded-full bg-green-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
                                    >
                                        Next <ArrowRight className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </form>
                    )}
                </main>
            )}
        </div>
    );
};

export default AiSurvey;
