
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  ClipboardCheck,
  Clock3,
  CheckCircle2,
  FileText,
  Download,
  MessageSquare,
  X,
  LoaderCircle,
  AlertCircle,
  GraduationCap,
  ArrowUpRight,
  CalendarDays,
  Mail,
  BookOpen,
  Sparkles,
  Filter,
  Award,
  Send,
  Eye,
} from "lucide-react";
import api from "../lib/api";

function formatDate(date) {
  if (!date) return "Not available";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getSubmissions(data) {
  if (Array.isArray(data?.submissions)) return data.submissions;
  if (Array.isArray(data?.data?.submissions)) return data.data.submissions;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  const styles = {
    teal: "bg-teal-50 text-teal-700 ring-teal-100",
    amber: "bg-amber-50 text-amber-700 ring-amber-100",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  };

  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {value}
          </h3>
          <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div
          className={`rounded-2xl p-3 ring-1 ${styles[color] || styles.teal}`}
        >
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

export default function TeacherSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [grade, setGrade] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/teacher/submissions");
      setSubmissions(getSubmissions(response.data));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load student submissions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  useEffect(() => {
    if (!success) return;

    const timeout = setTimeout(() => setSuccess(""), 4000);
    return () => clearTimeout(timeout);
  }, [success]);

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((item) => {
      const studentName = item.student?.name || "";
      const studentEmail = item.student?.email || "";
      const assignmentTitle = item.assignment?.title || "Assignment";

      const query = search.toLowerCase().trim();

      const matchesSearch =
        `${studentName} ${studentEmail} ${assignmentTitle}`
          .toLowerCase()
          .includes(query);

      const matchesFilter =
        filter === "all" ||
        (filter === "pending" && item.status !== "reviewed") ||
        (filter === "reviewed" && item.status === "reviewed");

      return matchesSearch && matchesFilter;
    });
  }, [submissions, search, filter]);

  const pendingCount = submissions.filter(
    (item) => item.status !== "reviewed"
  ).length;

  const reviewedCount = submissions.filter(
    (item) => item.status === "reviewed"
  ).length;

  const openReview = (submission) => {
    setSelectedSubmission(submission);
    setGrade(submission.grade ?? "");
    setFeedback(submission.feedback || "");
    setError("");
  };

  const closeReview = () => {
    if (saving) return;
    setSelectedSubmission(null);
    setGrade("");
    setFeedback("");
  };

  const submitReview = async (e) => {
    e.preventDefault();

    if (
      grade === "" ||
      !Number.isFinite(Number(grade)) ||
      Number(grade) < 0 ||
      Number(grade) > 100
    ) {
      setError("Grade must be between 0 and 100.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await api.patch(
        `/teacher/submissions/${selectedSubmission._id}/review`,
        {
          grade: Number(grade),
          feedback,
        }
      );

      setSuccess("Student result submitted successfully.");
      setSelectedSubmission(null);
      setGrade("");
      setFeedback("");

      await loadSubmissions();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to submit review."
      );
    } finally {
      setSaving(false);
    }
  };

  const downloadAttachment = async (submission, index) => {
    try {
      setError("");

      const response = await api.get(
        `/teacher/submissions/${submission._id}/attachments/${index}/download`
      );

      const url =
        response.data?.url ||
        response.data?.data?.url ||
        response.data?.downloadUrl;

      if (!url) {
        setError("Download link not found.");
        return;
      }

      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to download attachment."
      );
    }
  };

  return (
    <div className="min-h-screen space-y-7 pb-8">
      {/* Page Header */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#075E59] via-[#087E78] to-[#0D9488] p-6 text-white shadow-xl shadow-teal-900/10 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-32 h-64 w-64 rounded-full bg-white/5 blur-2xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-50 backdrop-blur">
              <Sparkles size={14} />
              TEACHER WORKSPACE
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Student Submissions
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-6 text-teal-50/85 sm:text-base">
              Review student work, evaluate assignments and share
              meaningful feedback with your students.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-medium text-teal-50/80">
              <span className="flex items-center gap-2">
                <ClipboardCheck size={15} />
                Assignment reviews
              </span>
              <span className="flex items-center gap-2">
                <Award size={15} />
                Grades and feedback
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={loadSubmissions}
            disabled={loading}
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white shadow-sm backdrop-blur transition hover:bg-white/20 disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh submissions
          </button>
        </div>
      </section>

      {/* Notifications */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="rounded-lg p-1 hover:bg-red-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            {success}
          </span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="rounded-lg p-1 hover:bg-emerald-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total submissions"
          value={submissions.length}
          subtitle="All student submissions"
          icon={ClipboardCheck}
          color="teal"
        />
        <StatCard
          title="Pending review"
          value={pendingCount}
          subtitle="Waiting for your evaluation"
          icon={Clock3}
          color="amber"
        />
        <StatCard
          title="Reviewed"
          value={reviewedCount}
          subtitle="Completed evaluations"
          icon={CheckCircle2}
          color="green"
        />
      </section>

      {/* Submission Management */}
      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        {/* Section Heading */}
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700">
                  <BookOpen size={20} />
                </div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Submitted assignments
                </h2>
              </div>

              <p className="mt-2 text-sm text-slate-500">
                Manage and evaluate work submitted by your students.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 sm:self-center">
              <span className="h-2 w-2 rounded-full bg-teal-600" />
              {filteredSubmissions.length} results
            </div>
          </div>

          {/* Search and Filters */}
          <div className="mt-6 flex flex-col gap-3 lg:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by student name, email or assignment..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter size={17} className="shrink-0 text-slate-400" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 sm:flex-none"
              >
                <option value="all">All submissions</option>
                <option value="pending">Pending review</option>
                <option value="reviewed">Reviewed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="rounded-2xl bg-teal-50 p-4">
              <LoaderCircle
                size={30}
                className="animate-spin text-teal-700"
              />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-600">
              Loading submissions...
            </p>
          </div>
        ) : filteredSubmissions.length === 0 ? (
          /* Empty State */
          <div className="px-5 py-20 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-teal-50 text-teal-700">
              {search || filter !== "all" ? (
                <Search size={34} />
              ) : (
                <GraduationCap size={38} />
              )}
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-900">
              {search || filter !== "all"
                ? "No matching submissions"
                : "No submissions yet"}
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              {search || filter !== "all"
                ? "Try changing your search term or selected filter."
                : "When students submit their assignments, their work will appear here for you to review."}
            </p>

            {(search || filter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                className="mt-5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-800"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          /* Submission Cards */
          <div className="divide-y divide-slate-100">
            {filteredSubmissions.map((submission) => {
              const assignment = submission.assignment || {};
              const student = submission.student || {};
              const reviewed = submission.status === "reviewed";

              return (
                <article
                  key={submission._id}
                  className="p-5 transition-colors duration-200 hover:bg-slate-50/70 sm:p-6"
                >
                  {/* Student and Status */}
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-100 to-emerald-50 text-teal-700 ring-1 ring-teal-100">
                        <GraduationCap size={24} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-base font-extrabold text-slate-900">
                          {student.name || "Student"}
                        </h3>

                        <p className="mt-1 flex min-w-0 items-center gap-1.5 break-all text-xs text-slate-500">
                          <Mail size={13} className="shrink-0" />
                          {student.email || "No email available"}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800">
                            {assignment.title || "Assignment"}
                          </span>

                          {assignment.subject && (
                            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                              {assignment.subject}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                        reviewed
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
                          : "bg-amber-50 text-amber-700 ring-1 ring-amber-100"
                      }`}
                    >
                      {reviewed ? (
                        <CheckCircle2 size={14} />
                      ) : (
                        <Clock3 size={14} />
                      )}
                      {reviewed ? "Reviewed" : "Pending review"}
                    </span>
                  </div>

                  {/* Submission Details */}
                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Submitted on
                      </p>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <CalendarDays size={14} className="text-teal-600" />
                        {formatDate(submission.submittedAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Due date
                      </p>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <Clock3 size={14} className="text-amber-600" />
                        {formatDate(assignment.dueDate)}
                      </p>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Attempts
                      </p>
                      <p className="mt-1.5 text-xs font-semibold text-slate-700">
                        {submission.attempts ?? 1} attempt(s)
                      </p>
                    </div>
                  </div>

                  {/* Student Answer */}
                  {submission.answer && (
                    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="mb-2 flex items-center gap-2">
                        <MessageSquare size={15} className="text-teal-700" />
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Student answer
                        </p>
                      </div>

                      <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
                        {submission.answer}
                      </p>
                    </div>
                  )}

                  {/* Attachments */}
                  {submission.attachments?.length > 0 && (
                    <div className="mt-4">
                      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Submitted attachments ({submission.attachments.length})
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {submission.attachments.map((file, index) => (
                          <button
                            key={index}
                            type="button"
                            onClick={() =>
                              downloadAttachment(submission, index)
                            }
                            className="group flex max-w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-teal-300 hover:bg-teal-50"
                          >
                            <div className="rounded-lg bg-red-50 p-2 text-red-500">
                              <FileText size={17} />
                            </div>

                            <span className="max-w-36 truncate text-xs font-semibold text-slate-700">
                              {file.originalName ||
                                file.name ||
                                `Attachment ${index + 1}`}
                            </span>

                            <Download
                              size={15}
                              className="shrink-0 text-slate-400 transition group-hover:text-teal-700"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Review Result */}
                  {reviewed && (
                    <div className="mt-4 overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-teal-50 p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                            <Award size={15} />
                            Evaluation result
                          </p>
                          <p className="mt-2 text-2xl font-extrabold text-emerald-800">
                            {submission.grade ?? "—"}
                            <span className="ml-1 text-sm font-semibold text-emerald-600">
                              / 100
                            </span>
                          </p>
                        </div>

                        <span className="w-fit rounded-xl bg-white/80 px-3 py-2 text-xs font-bold text-emerald-700">
                          <CheckCircle2
                            size={14}
                            className="mr-1 inline"
                          />
                          Evaluation completed
                        </span>
                      </div>

                      {submission.feedback && (
                        <div className="mt-3 border-t border-emerald-200/70 pt-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                            Teacher feedback
                          </p>
                          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-emerald-900">
                            {submission.feedback}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Action */}
                  <div className="mt-5 flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
                    <p className="text-xs text-slate-400">
                      Submission ID: {submission._id?.slice(-8) || "N/A"}
                    </p>

                    <button
                      type="button"
                      onClick={() => openReview(submission)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-teal-700/20 transition hover:-translate-y-0.5 hover:bg-teal-800 hover:shadow-md"
                    >
                      {reviewed ? (
                        <>
                          <Eye size={16} />
                          View / Edit review
                        </>
                      ) : (
                        <>
                          <MessageSquare size={16} />
                          Review submission
                        </>
                      )}
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Review Modal */}
      {selectedSubmission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeReview();
          }}
        >
          <form
            onSubmit={submitReview}
            className="my-auto w-full max-w-xl overflow-hidden rounded-3xl border border-white/30 bg-white shadow-2xl"
          >
            {/* Modal Header */}
            <div className="relative overflow-hidden bg-gradient-to-br from-[#075E59] to-[#0D9488] p-6 text-white">
              <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full border-[25px] border-white/10" />

              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">
                    <ClipboardCheck size={14} />
                    ASSIGNMENT EVALUATION
                  </div>

                  <h2 className="text-xl font-extrabold">
                    {selectedSubmission.status === "reviewed"
                      ? "Edit evaluation"
                      : "Review submission"}
                  </h2>

                  <p className="mt-1 text-sm text-teal-50">
                    Provide a grade and feedback to your student.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeReview}
                  disabled={saving}
                  className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20 disabled:opacity-50"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="space-y-5 p-5 sm:p-6">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Student
                </p>
                <p className="mt-1 font-bold text-slate-900">
                  {selectedSubmission.student?.name || "Student"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedSubmission.assignment?.title || "Assignment"}
                </p>
              </div>

              <div>
                <label
                  htmlFor="submission-grade"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Student grade
                </label>

                <div className="relative">
                  <Award
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-teal-600"
                  />
                  <input
                    id="submission-grade"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    required
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    placeholder="Enter grade (0–100)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-16 text-sm font-semibold text-slate-800 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    / 100
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="submission-feedback"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Teacher feedback
                </label>

                <textarea
                  id="submission-feedback"
                  rows={5}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Write constructive feedback for the student..."
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                />
                <p className="mt-1.5 text-right text-xs text-slate-400">
                  {feedback.length} characters
                </p>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:justify-end sm:px-6">
              <button
                type="button"
                onClick={closeReview}
                disabled={saving}
                className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Send size={16} />
                )}
                {saving ? "Sending result..." : "Submit result"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
