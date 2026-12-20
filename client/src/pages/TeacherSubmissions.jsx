
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  FileText,
  Download,
  CheckCircle2,
  Clock,
  AlertCircle,
  User,
  BookOpen,
  Send,
  Eye,
  X,
  ClipboardCheck,
} from "lucide-react";
import api from "../lib/api";

const getArray = (response) => {
  const data = response?.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.submissions)) return data.submissions;
  if (Array.isArray(data?.data?.submissions)) return data.data.submissions;
  if (Array.isArray(data?.data)) return data.data;

  return [];
};

const getStudentName = (submission) =>
  submission?.student?.name || "Unknown Student";

const getAssignmentName = (submission) =>
  submission?.assignment?.title || "Untitled Assignment";

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "ST";

const getSubmissionStatus = (submission) => {
  if (submission?.status === "missing") return "missing";

  if (submission?.status === "reviewed") return "graded";

  const submittedAt = submission?.submittedAt;
  const dueDate = submission?.assignment?.dueDate;

  if (submittedAt && dueDate) {
    const submitted = new Date(submittedAt);
    const due = new Date(dueDate);

    if (
      !Number.isNaN(submitted.getTime()) &&
      !Number.isNaN(due.getTime()) &&
      submitted > due
    ) {
      return "late";
    }
  }

  return "pending";
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusConfig = {
  pending: {
    label: "Pending Review",
    className: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock,
  },
  graded: {
    label: "Graded",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  late: {
    label: "Late",
    className: "bg-blue-50 text-blue-700 border-blue-200",
    icon: AlertCircle,
  },
  missing: {
    label: "Missing",
    className: "bg-red-50 text-red-700 border-red-200",
    icon: AlertCircle,
  },
};

function StatusBadge({ status, grade }) {
  const config = statusConfig[status] || statusConfig.pending;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${config.className}`}
    >
      <Icon size={13} />
      {status === "graded" && grade !== undefined && grade !== null
        ? `Graded · ${grade}/100`
        : config.label}
    </span>
  );
}

export default function TeacherSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  const [statusFilter, setStatusFilter] = useState("all");
  const [assignmentFilter, setAssignmentFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [grade, setGrade] = useState("");
  const [feedback, setFeedback] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [previewFile, setPreviewFile] = useState(null);

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/teacher/submissions");
      const list = getArray(response);

      setSubmissions(list);

      setSelectedId((current) => {
        if (current && list.some((item) => item._id === current)) {
          return current;
        }

        return list[0]?._id || null;
      });
    } catch (err) {
      console.error("Submissions loading error:", err);
      setError(
        err.response?.data?.message || "Unable to load student submissions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  const assignments = useMemo(() => {
    const unique = new Map();

    submissions.forEach((submission) => {
      const assignment = submission.assignment;

      if (assignment?._id) {
        unique.set(assignment._id, {
          id: assignment._id,
          title: assignment.title || "Untitled Assignment",
        });
      }
    });

    return Array.from(unique.values());
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((submission) => {
      const status = getSubmissionStatus(submission);

      const matchesStatus =
        statusFilter === "all" || status === statusFilter;

      const assignmentId =
        submission.assignment?._id || submission.assignment;

      const matchesAssignment =
        assignmentFilter === "all" ||
        assignmentId === assignmentFilter;

      const query = search.trim().toLowerCase();

      const studentName = getStudentName(submission).toLowerCase();
      const studentEmail = (
        submission.student?.email || ""
      ).toLowerCase();
      const studentId = (
        submission.student?._id || ""
      ).toLowerCase();
      const assignmentName = getAssignmentName(submission).toLowerCase();

      const matchesSearch =
        !query ||
        studentName.includes(query) ||
        studentEmail.includes(query) ||
        studentId.includes(query) ||
        assignmentName.includes(query);

      return matchesStatus && matchesAssignment && matchesSearch;
    });
  }, [submissions, statusFilter, assignmentFilter, search]);

  const selectedSubmission = useMemo(
    () =>
      filteredSubmissions.find((item) => item._id === selectedId) ||
      filteredSubmissions[0] ||
      null,
    [filteredSubmissions, selectedId]
  );

  useEffect(() => {
    if (!selectedSubmission) {
      setGrade("");
      setFeedback("");
      return;
    }

    setGrade(
      selectedSubmission.grade === null ||
        selectedSubmission.grade === undefined
        ? ""
        : String(selectedSubmission.grade)
    );

    setFeedback(selectedSubmission.feedback || "");
    setPreviewFile(null);
  }, [selectedSubmission?._id]);

  const counts = useMemo(() => {
    return submissions.reduce(
      (result, submission) => {
        const status = getSubmissionStatus(submission);
        result[status] = (result[status] || 0) + 1;
        return result;
      },
      { all: submissions.length }
    );
  }, [submissions]);

  const pendingCount =
    (counts.pending || 0) + (counts.late || 0);

  const showMessage = (text) => {
    setMessage(text);
    window.setTimeout(() => setMessage(""), 3000);
  };

  const saveGrade = async (event) => {
    event.preventDefault();

    if (!selectedSubmission) return;

    const numericGrade = Number(grade);

    if (
      grade === "" ||
      !Number.isFinite(numericGrade) ||
      numericGrade < 0 ||
      numericGrade > 100
    ) {
      showMessage("Enter a valid score between 0 and 100.");
      return;
    }

    try {
      setSaving(true);

      await api.patch(
        `/teacher/submissions/${selectedSubmission._id}/review`,
        {
          grade: numericGrade,
          feedback: feedback.trim(),
        }
      );

      setSubmissions((previous) =>
        previous.map((item) =>
          item._id === selectedSubmission._id
            ? {
                ...item,
                grade: numericGrade,
                feedback: feedback.trim(),
                status: "reviewed",
              }
            : item
        )
      );

      showMessage("Grade and feedback saved successfully.");
    } catch (err) {
      console.error("Grade saving error:", err);
      showMessage(
        err.response?.data?.message || "Unable to save grade."
      );
    } finally {
      setSaving(false);
    }
  };

  const downloadAttachment = async (submission, index) => {
    try {
      setDownloading(`${submission._id}-${index}`);

      const response = await api.get(
        `/teacher/submissions/${submission._id}/attachments/${index}/download`
      );

      const url =
        response.data?.url ||
        response.data?.data?.url ||
        response.data?.downloadUrl;

      if (!url) {
        throw new Error("Download URL was not returned by the server.");
      }

      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Attachment download error:", err);
      showMessage(
        err.response?.data?.message ||
          err.message ||
          "Unable to download attachment."
      );
    } finally {
      setDownloading(null);
    }
  };

  const quickScore = (value) => {
    setGrade(String(value));
  };

  const getFileName = (file, index) =>
    file?.originalName ||
    file?.name ||
    file?.filename ||
    `Attachment ${index + 1}`;

  const getFileExtension = (fileName) => {
    const extension = fileName.split(".").pop();

    return extension && extension !== fileName
      ? extension.toUpperCase().slice(0, 5)
      : "FILE";
  };

  const tabs = [
    { id: "all", label: "All" },
    { id: "pending", label: "Pending" },
    { id: "graded", label: "Graded" },
    { id: "late", label: "Late" },
    { id: "missing", label: "Missing" },
  ];

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">
            Student Submissions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Inspect submitted files, grade work, and send feedback.
          </p>
        </div>

        <button
          onClick={loadSubmissions}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Submissions</p>
            <FileText size={19} className="text-teal-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-800">
            {submissions.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Pending Review</p>
            <Clock size={19} className="text-amber-500" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-800">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Graded</p>
            <CheckCircle2 size={19} className="text-emerald-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-800">
            {counts.graded || 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Late Submissions</p>
            <AlertCircle size={19} className="text-blue-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-800">
            {counts.late || 0}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  statusFilter === tab.id
                    ? "bg-teal-700 text-white shadow-sm"
                    : "bg-slate-50 text-slate-600 hover:bg-teal-50 hover:text-teal-700"
                }`}
              >
                {tab.label}
                <span className="ml-2 opacity-75">
                  {counts[tab.id] || 0}
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={assignmentFilter}
              onChange={(event) => setAssignmentFilter(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            >
              <option value="all">All Assignments</option>
              {assignments.map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                  {assignment.title}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search student or assignment..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={loadSubmissions}>
            <RefreshCw size={16} />
          </button>
        </div>
      )}

      {/* Master detail */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[0.95fr_1.25fr]">
        {/* Submission list */}
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold text-slate-800">
              Submissions
              <span className="ml-2 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                {filteredSubmissions.length}
              </span>
            </h2>

            <ClipboardCheck size={19} className="text-teal-700" />
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center">
              <RefreshCw className="animate-spin text-teal-700" size={25} />
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <FileText className="mx-auto text-slate-300" size={35} />
              <p className="mt-3 font-semibold text-slate-700">
                No submissions found
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Try changing your filters or search.
              </p>
            </div>
          ) : (
            <div className="max-h-[760px] overflow-y-auto">
              {filteredSubmissions.map((submission) => {
                const status = getSubmissionStatus(submission);
                const isSelected = selectedSubmission?._id === submission._id;

                return (
                  <button
                    key={submission._id}
                    onClick={() => setSelectedId(submission._id)}
                    className={`flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 text-left transition last:border-b-0 hover:bg-slate-50 ${
                      isSelected
                        ? "border-l-4 border-l-teal-700 bg-teal-50/70 pl-3"
                        : "border-l-4 border-l-transparent"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teal-50 text-sm font-bold text-teal-800">
                        {getInitials(getStudentName(submission))}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-800">
                          {getStudentName(submission)}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {submission.student?.email || "No email"}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-400">
                          {getAssignmentName(submission)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <StatusBadge
                        status={status}
                        grade={submission.grade}
                      />
                      <span className="text-[11px] text-slate-400">
                        {formatDate(submission.submittedAt)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Detail panel */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm xl:sticky xl:top-24">
          {!selectedSubmission ? (
            <div className="flex min-h-80 flex-col items-center justify-center px-5 text-center">
              <User size={38} className="text-slate-300" />
              <p className="mt-3 font-semibold text-slate-700">
                Select a submission
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Choose a student from the list to review their work.
              </p>
            </div>
          ) : (
            <>
              {/* Detail header */}
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-start">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-teal-50 font-bold text-teal-800">
                    {getInitials(getStudentName(selectedSubmission))}
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate font-bold text-slate-800">
                      {getStudentName(selectedSubmission)}
                    </h2>
                    <p className="mt-1 break-all text-xs text-slate-500">
                      {selectedSubmission.student?.email || "No email"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {selectedSubmission.assignment?.subject || "Assignment"}
                      {" · "}
                      {getAssignmentName(selectedSubmission)}
                    </p>
                  </div>
                </div>

                <StatusBadge
                  status={getSubmissionStatus(selectedSubmission)}
                  grade={selectedSubmission.grade}
                />
              </div>

              <div className="space-y-6 p-5">
                {/* Submitted at */}
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Submitted At
                  </p>
                  <p className="text-sm font-medium text-slate-700">
                    {formatDate(selectedSubmission.submittedAt)}
                  </p>

                  {selectedSubmission.attempts > 0 && (
                    <p className="mt-1 text-xs text-slate-400">
                      Submission attempts: {selectedSubmission.attempts}
                    </p>
                  )}
                </div>

                {/* Student answer / note */}
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Student Note / Answer
                  </p>
                  <div className="whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                    {selectedSubmission.answer || "No note provided."}
                  </div>
                </div>

                {/* Attachments */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Submitted Files (
                      {selectedSubmission.attachments?.length || 0})
                    </p>
                  </div>

                  {selectedSubmission.attachments?.length ? (
                    <div className="space-y-2">
                      {selectedSubmission.attachments.map((file, index) => {
                        const fileName = getFileName(file, index);
                        const extension = getFileExtension(fileName);
                        const isDownloading =
                          downloading === `${selectedSubmission._id}-${index}`;

                        return (
                          <div
                            key={`${fileName}-${index}`}
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-teal-50 text-[10px] font-bold text-teal-700">
                                {extension}
                              </div>

                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-700">
                                  {fileName}
                                </p>
                                <p className="text-xs text-slate-400">
                                  {file.size
                                    ? `${(file.size / 1024).toFixed(1)} KB`
                                    : "Attachment"}
                                </p>
                              </div>
                            </div>

                            <button
                              onClick={() =>
                                downloadAttachment(selectedSubmission, index)
                              }
                              disabled={isDownloading}
                              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 disabled:opacity-50"
                            >
                              {isDownloading ? (
                                <RefreshCw size={15} className="animate-spin" />
                              ) : (
                                <Download size={15} />
                              )}
                              Download
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-400">
                      No files submitted by this student.
                    </div>
                  )}
                </div>

                {/* Grading */}
                <form onSubmit={saveGrade} className="space-y-4 border-t border-slate-100 pt-5">
                  <div>
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                      Grade Submission
                    </p>

                    <label
                      htmlFor="submissionGrade"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Score (out of 100)
                    </label>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        id="submissionGrade"
                        type="number"
                        min="0"
                        max="100"
                        required
                        value={grade}
                        onChange={(event) => setGrade(event.target.value)}
                        placeholder="Enter score"
                        className="w-32 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />

                      <span className="text-sm text-slate-400">/ 100</span>

                      {[100, 90, 80, 70].map((score) => (
                        <button
                          key={score}
                          type="button"
                          onClick={() => quickScore(score)}
                          className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-teal-600 hover:bg-teal-50 hover:text-teal-700"
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="submissionFeedback"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Teacher Feedback
                    </label>

                    <textarea
                      id="submissionFeedback"
                      rows={4}
                      value={feedback}
                      onChange={(event) => setFeedback(event.target.value)}
                      placeholder="Write constructive feedback for the student..."
                      className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? (
                      <RefreshCw size={17} className="animate-spin" />
                    ) : (
                      <Send size={17} />
                    )}
                    {saving ? "Saving..." : "Save & Return Grade"}
                  </button>
                </form>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Notification */}
      {message && (
        <div className="fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-40px)] items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
          <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
          {message}
          <button onClick={() => setMessage("")}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
