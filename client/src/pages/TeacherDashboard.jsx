import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ClipboardList,
  FileText,
  Users,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  Eye,
  X,
  Download,
  MessageSquare,
  GraduationCap,
  AlertCircle,
  Trophy,
} from "lucide-react";
import api from "../lib/api";

function formatDate(date) {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getBubbleSize(count, maxCount) {
  if (!count || count <= 0) return 28;
  const ratio = Math.min(1, count / Math.max(maxCount, 1));
  return Math.round(30 + ratio * 24);
}

function TeacherDashboard() {
  const [dashboard, setDashboard] = useState({
    totalTasks: 0,
    totalExams: 0,
    totalAssignments: 0,
  });

  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [grade, setGrade] = useState("");
  const [reviewing, setReviewing] = useState(false);

  const [downloading, setDownloading] = useState("");

  const loadDashboard = async () => {
    try {
      setError("");

      const [dashboardResponse, assignmentResponse, submissionResponse] =
        await Promise.all([
          api.get("/teacher/dashboard"),
          api.get("/teacher/assignments"),
          api.get("/teacher/submissions"),
        ]);

      setDashboard(
        dashboardResponse.data.dashboard || {
          totalTasks: 0,
          totalExams: 0,
          totalAssignments: 0,
        }
      );

      setAssignments(assignmentResponse.data.assignments || []);
      setSubmissions(submissionResponse.data.submissions || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not load teacher dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const pendingSubmissions = submissions.filter(
    (item) => item.status !== "reviewed"
  );

  const reviewedSubmissions = submissions.filter(
    (item) => item.status === "reviewed"
  );

  const averageGrade = useMemo(() => {
    const graded = submissions.filter(
      (s) => s.grade !== null && s.grade !== undefined && Number.isFinite(Number(s.grade))
    );
    if (graded.length === 0) return 0;
    const sum = graded.reduce((acc, s) => acc + Number(s.grade), 0);
    return Math.round(sum / graded.length);
  }, [submissions]);

  const submissionRate = useMemo(() => {
    if (submissions.length === 0) return 0;
    return Math.round((reviewedSubmissions.length / submissions.length) * 100);
  }, [submissions.length, reviewedSubmissions.length]);

  const filteredSubmissions = submissions.filter((submission) => {
    const studentName = submission.student?.name || "";
    const assignmentTitle = submission.assignment?.title || "";

    const matchesSearch =
      studentName.toLowerCase().includes(search.toLowerCase()) ||
      assignmentTitle.toLowerCase().includes(search.toLowerCase());

    const matchesFilter = filter === "all" || submission.status === filter;

    return matchesSearch && matchesFilter;
  });

  // Group submissions by student for the proficiency-style table
  const studentRows = useMemo(() => {
    const map = new Map();

    filteredSubmissions.forEach((sub) => {
      const key = sub.student?._id || sub.student?.email || sub.student?.name || sub._id;
      if (!map.has(key)) {
        map.set(key, {
          key,
          studentName: sub.student?.name || "Student",
          studentEmail: sub.student?.email || "",
          submissions: [],
          totalCount: 0,
          reviewedCount: 0,
          pendingCount: 0,
          grades: [],
        });
      }
      const entry = map.get(key);
      entry.submissions.push(sub);
      entry.totalCount += 1;
      if (sub.status === "reviewed") {
        entry.reviewedCount += 1;
      } else {
        entry.pendingCount += 1;
      }
      if (sub.grade !== null && sub.grade !== undefined && Number.isFinite(Number(sub.grade))) {
        entry.grades.push(Number(sub.grade));
      }
    });

    return Array.from(map.values()).map((row) => {
      const avg =
        row.grades.length > 0
          ? Math.round(row.grades.reduce((a, b) => a + b, 0) / row.grades.length)
          : null;
      const needsAttention = row.submissions.filter(
        (s) => s.status !== "reviewed" || (typeof s.grade === "number" && s.grade < 50)
      ).length;
      const workingTowards = row.submissions.filter(
        (s) => typeof s.grade === "number" && s.grade >= 50 && s.grade < 75
      ).length;
      const mastered = row.submissions.filter(
        (s) => typeof s.grade === "number" && s.grade >= 75
      ).length;

      return {
        ...row,
        avg,
        needsAttention,
        workingTowards,
        mastered,
      };
    });
  }, [filteredSubmissions]);

  const maxBubbleMetric = useMemo(() => {
    let maxVal = 1;
    studentRows.forEach((r) => {
      maxVal = Math.max(maxVal, r.needsAttention, r.workingTowards, r.mastered);
    });
    return maxVal;
  }, [studentRows]);

  const openReview = (submission) => {
    setSelectedSubmission(submission);
    setFeedback(submission.feedback || "");
    setGrade(
      submission.grade !== null && submission.grade !== undefined
        ? String(submission.grade)
        : ""
    );
    setError("");
  };

  const handleReview = async (event) => {
    event.preventDefault();

    const numericGrade = Number(grade);

    if (
      grade === "" ||
      !Number.isFinite(numericGrade) ||
      numericGrade < 0 ||
      numericGrade > 100
    ) {
      setError("Grade must be between 0 and 100.");
      return;
    }

    try {
      setReviewing(true);
      setError("");

      await api.patch(
        `/teacher/submissions/${selectedSubmission._id}/review`,
        {
          feedback: feedback.trim(),
          grade: numericGrade,
        }
      );

      setSelectedSubmission(null);
      setSuccess("Submission reviewed successfully!");

      await loadDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not review this submission."
      );
    } finally {
      setReviewing(false);
    }
  };

  const downloadAttachment = async (submission, index) => {
    const key = `${submission._id}-${index}`;

    try {
      setDownloading(key);
      setError("");

      const response = await api.get(
        `/teacher/submissions/${submission._id}/attachments/${index}/download`
      );

      if (response.data.url) {
        window.open(response.data.url, "_blank", "noopener,noreferrer");
      } else {
        setError("Download URL was not returned.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not download attachment."
      );
    } finally {
      setDownloading("");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#CFE8D6] border-t-[#76C81E]" />
      </div>
    );
  }

  const totalSubmissions = submissions.length || 1;
  const pendingPct = Math.round((pendingSubmissions.length / totalSubmissions) * 100);
  const reviewedPct = Math.round((reviewedSubmissions.length / totalSubmissions) * 100);

  return (
    <div className="min-h-screen space-y-7 rounded-[28px] bg-[#F1F8F3] p-4 pb-12 sm:p-6 lg:p-8">
      {/* Top Color Dots & Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5A36]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#F5B700]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#84D21E]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#24B6E8]" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your assignments and review student submissions.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <span className="flex items-center gap-2">
            <AlertCircle size={17} />
            {error}
          </span>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Top Hero Row: Summary Card + 3 Colored Metric Blocks */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Summary Card (Overall Class Score + Work Assigned) */}
        <div className="grid grid-cols-1 gap-6 rounded-[26px] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:grid-cols-2 xl:col-span-6">
          <div className="flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                Overall Class Score
              </p>
              <p className="mt-1 text-4xl font-extrabold text-slate-900">
                {averageGrade}%
              </p>
            </div>

            <div className="my-4 flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F8D8] text-[#76C81E]">
                <Trophy size={28} />
              </div>
              <div className="text-xs text-slate-500">
                <p className="font-semibold text-slate-700">
                  {dashboard.totalExams} Exams
                </p>
                <p>{dashboard.totalTasks} Tasks tracked</p>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              Completion rate:{" "}
              <span className="font-bold text-slate-700">{submissionRate}%</span>
            </p>
          </div>

          <div className="flex flex-col justify-between border-t border-slate-100 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                Work Assigned
              </p>
              <p className="mt-1 text-4xl font-extrabold text-slate-900">
                {dashboard.totalAssignments}
              </p>
            </div>

            <div className="my-4 flex items-center gap-2">
              <span className="h-5 w-5 rounded-full bg-[#84D21E]" />
              <span className="h-8 w-8 rounded-full bg-[#F5B700]/80" />
              <span className="h-4 w-4 rounded-full bg-[#FF7A59]" />
              <span className="h-6 w-6 rounded-full bg-[#A3E635]/70" />
            </div>

            <p className="text-xs text-slate-400">
              Submissions:{" "}
              <span className="font-bold text-slate-700">
                {submissions.length}
              </span>
            </p>
          </div>
        </div>

        {/* 3 Colored Stat Blocks (Lime, Amber, Coral) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 xl:col-span-6">
          <div className="flex flex-col justify-between rounded-[26px] bg-[#84D21E] p-5 text-slate-950 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-900/75">
                Reviewed
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[#599E08]">
                <CheckCircle2 size={18} />
              </span>
            </div>
            <div className="my-4">
              <p className="text-4xl font-extrabold">
                {reviewedSubmissions.length}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-900/75">
                {reviewedPct}% of submissions
              </p>
            </div>
            <p className="text-xs font-medium text-slate-900/70">
              Graded &amp; feedback sent
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-[26px] bg-[#F5B700] p-5 text-slate-950 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-900/75">
                Awaiting
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[#B47B00]">
                <Clock size={18} />
              </span>
            </div>
            <div className="my-4">
              <p className="text-4xl font-extrabold">
                {pendingSubmissions.length}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-900/75">
                {pendingPct}% of submissions
              </p>
            </div>
            <p className="text-xs font-medium text-slate-900/70">
              Needs teacher review
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-[26px] bg-[#FF7A59] p-5 text-slate-950 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-900/75">
                Exams
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[#C94322]">
                <BookOpen size={18} />
              </span>
            </div>
            <div className="my-4">
              <p className="text-4xl font-extrabold">{dashboard.totalExams}</p>
              <p className="mt-1 text-xs font-semibold text-slate-900/75">
                {dashboard.totalTasks} tasks active
              </p>
            </div>
            <p className="text-xs font-medium text-slate-900/70">
              Coursework overview
            </p>
          </div>
        </div>
      </div>

      {/* Assigned Assignments Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Assigned Assignments
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Assignments assigned to your teacher account.
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 shadow-2xs">
            {assignments.length} total
          </span>
        </div>

        {assignments.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-slate-300 bg-white p-10 text-center">
            <FileText className="mx-auto text-slate-400" size={30} />
            <p className="mt-3 font-semibold text-slate-700">
              No assignments assigned yet
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {assignments.map((assignment) => (
              <div
                key={assignment._id}
                className="rounded-[22px] bg-white p-5 shadow-[0_6px_20px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-2xl bg-[#E8F8D8] p-3 text-[#599E08]">
                    <FileText size={20} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900">
                      {assignment.title}
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {assignment.subject}
                    </p>
                  </div>
                </div>

                {assignment.description && (
                  <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">
                    {assignment.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1 rounded-full bg-[#F1F8F3] px-2.5 py-1 font-medium">
                    <GraduationCap size={14} />
                    {assignment.user?.name || "Student"}
                  </span>
                  <span className="flex items-center gap-1 rounded-full bg-[#FFF7E0] px-2.5 py-1 font-medium text-amber-800">
                    <Clock size={14} />
                    Due: {formatDate(assignment.dueDate)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Students Proficiency / Submissions Section */}
      <section className="rounded-[26px] bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Students Proficiency &amp; Submissions
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Review student answers, download files and provide grades.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search student or assignment..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FBF9] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#84D21E] sm:w-60"
              />
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-[#84D21E]"
            >
              <option value="all">All submissions</option>
              <option value="submitted">Pending review</option>
              <option value="reviewed">Reviewed</option>
            </select>
          </div>
        </div>

        {studentRows.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-[#F8FBF9] p-10 text-center">
            <Users className="mx-auto text-slate-400" size={30} />
            <p className="mt-3 font-semibold text-slate-700">
              No submissions found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Student submissions will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <div className="min-w-[760px] space-y-3">
              {/* Column Headers */}
              <div className="grid grid-cols-12 items-center px-4 text-[11px] font-semibold text-slate-400">
                <div className="col-span-3">Full Name</div>
                <div className="col-span-2 text-center">Work Reviewed</div>
                <div className="col-span-2 text-center">Average Score</div>
                <div className="col-span-1 text-center">Pending</div>
                <div className="col-span-2 text-center">Working</div>
                <div className="col-span-2 text-center">Mastered</div>
              </div>

              {studentRows.map((row) => {
                const score = row.avg ?? 0;
                const rowBg =
                  score >= 75
                    ? "bg-[#E9F5E3]"
                    : score >= 50
                    ? "bg-[#FFF6DF]"
                    : "bg-[#FCECE7]";
                const barColor =
                  score >= 75
                    ? "bg-[#84D21E]"
                    : score >= 50
                    ? "bg-[#F5B700]"
                    : "bg-[#FF7A59]";

                const pendingSize = getBubbleSize(row.needsAttention, maxBubbleMetric);
                const workingSize = getBubbleSize(row.workingTowards, maxBubbleMetric);
                const masteredSize = getBubbleSize(row.mastered, maxBubbleMetric);

                const primarySubmission = row.submissions[0];

                return (
                  <div
                    key={row.key}
                    className={`grid grid-cols-12 items-center gap-3 rounded-2xl px-4 py-3.5 ${rowBg}`}
                  >
                    {/* Student */}
                    <div className="col-span-3 flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-extrabold text-slate-800 shadow-2xs">
                        {row.studentName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {row.studentName}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {primarySubmission?.assignment?.title || "Submission"}
                        </p>
                      </div>
                    </div>

                    {/* Work Reviewed */}
                    <div className="col-span-2 text-center text-sm font-bold text-slate-800">
                      {row.reviewedCount} / {row.totalCount}
                    </div>

                    {/* Average Score Bar */}
                    <div className="col-span-2">
                      <div className="relative h-9 w-full overflow-hidden rounded-lg bg-white">
                        <div
                          className={`h-full ${barColor} transition-all`}
                          style={{ width: `${Math.min(100, Math.max(8, score))}%` }}
                        />
                        <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold text-slate-900">
                          {row.avg !== null ? `${row.avg}%` : "—"}
                        </span>
                      </div>
                    </div>

                    {/* Pending Bubble */}
                    <div className="col-span-1 flex justify-center">
                      <div
                        style={{ width: pendingSize, height: pendingSize }}
                        className="flex items-center justify-center rounded-full bg-[#FF7A59] text-xs font-extrabold text-slate-950"
                      >
                        {row.needsAttention}
                      </div>
                    </div>

                    {/* Working Bubble */}
                    <div className="col-span-2 flex justify-center">
                      <div
                        style={{ width: workingSize, height: workingSize }}
                        className="flex items-center justify-center rounded-full bg-[#F5B700] text-xs font-extrabold text-slate-950"
                      >
                        {row.workingTowards}
                      </div>
                    </div>

                    {/* Mastered + Review Action */}
                    <div className="col-span-2 flex items-center justify-center gap-2">
                      <div
                        style={{ width: masteredSize, height: masteredSize }}
                        className="flex items-center justify-center rounded-full bg-[#84D21E] text-xs font-extrabold text-slate-950"
                      >
                        {row.mastered}
                      </div>

                      <button
                        onClick={() => openReview(primarySubmission)}
                        className="flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                        title="Review submission"
                      >
                        <Eye size={14} />
                        Review
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Review Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleReview}
            className="my-8 w-full max-w-2xl rounded-[26px] bg-white p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Review Submission
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedSubmission.assignment?.title || "Assignment"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Student: {selectedSubmission.student?.name || "Student"} ·
                  Submitted: {formatDate(selectedSubmission.submittedAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            {selectedSubmission.answer && (
              <div className="mb-5">
                <h3 className="mb-2 text-sm font-bold text-slate-700">
                  Student Answer
                </h3>
                <div className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-2xl bg-[#F1F8F3] p-4 text-sm leading-6 text-slate-700">
                  {selectedSubmission.answer}
                </div>
              </div>
            )}

            {selectedSubmission.attachments?.length > 0 && (
              <div className="mb-5">
                <h3 className="mb-2 text-sm font-bold text-slate-700">
                  Attached Files
                </h3>
                <div className="space-y-2">
                  {selectedSubmission.attachments.map((file, index) => {
                    const key = `${selectedSubmission._id}-${index}`;

                    return (
                      <button
                        key={`${file.publicId || file.name}-${index}`}
                        type="button"
                        disabled={downloading === key}
                        onClick={() =>
                          downloadAttachment(selectedSubmission, index)
                        }
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left text-sm hover:bg-slate-50 disabled:opacity-50"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <FileText
                            size={17}
                            className="shrink-0 text-[#599E08]"
                          />
                          <span className="truncate">
                            {file.name || `Attachment ${index + 1}`}
                          </span>
                        </span>
                        {downloading === key ? (
                          <span className="text-xs text-slate-400">
                            Loading...
                          </span>
                        ) : (
                          <Download size={17} className="text-slate-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-700">
                  Grade (0–100) *
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={grade}
                  onChange={(event) => setGrade(event.target.value)}
                  placeholder="Enter grade"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#84D21E]"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-sm font-bold text-slate-700">
                  <MessageSquare size={16} />
                  Feedback
                </label>
                <textarea
                  rows={4}
                  maxLength={2000}
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  placeholder="Write feedback for the student..."
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#84D21E]"
                />
                <p className="mt-1 text-right text-xs text-slate-400">
                  {feedback.length}/2000
                </p>
              </div>
            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                disabled={reviewing}
                type="submit"
                className="rounded-xl bg-[#84D21E] px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#75BE16] disabled:opacity-60"
              >
                {reviewing ? "Saving..." : "Save Review"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Success Modal */}
      {success && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-[26px] bg-white p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F8D8]">
              <CheckCircle2 size={34} className="text-[#599E08]" />
            </div>
            <h2 className="mt-5 text-xl font-extrabold text-slate-900">
              Success!
            </h2>
            <p className="mt-2 text-sm text-slate-500">{success}</p>
            <button
              onClick={() => setSuccess("")}
              className="mt-6 w-full rounded-xl bg-[#84D21E] px-5 py-3 text-sm font-bold text-slate-950 hover:bg-[#75BE16]"
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeacherDashboard;