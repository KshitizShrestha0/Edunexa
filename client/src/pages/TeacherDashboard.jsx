import { useEffect, useState } from "react";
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
        err.response?.data?.message ||
          "Could not load teacher dashboard."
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

  const filteredSubmissions = submissions.filter((submission) => {
    const studentName = submission.student?.name || "";
    const assignmentTitle = submission.assignment?.title || "";

    const matchesSearch =
      studentName.toLowerCase().includes(search.toLowerCase()) ||
      assignmentTitle.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" || submission.status === filter;

    return matchesSearch && matchesFilter;
  });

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
        err.response?.data?.message ||
          "Could not review this submission."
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
        window.open(
          response.data.url,
          "_blank",
          "noopener,noreferrer"
        );
      } else {
        setError("Download URL was not returned.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not download attachment."
      );
    } finally {
      setDownloading("");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-[#087e78]" />
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Teacher Dashboard
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Manage your assignments and review student submissions.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <span className="flex items-center gap-2">
            <AlertCircle size={17} />
            {error}
          </span>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "My Tasks",
            value: dashboard.totalTasks,
            icon: ClipboardList,
            bg: "bg-blue-50",
            color: "text-blue-600",
          },
          {
            label: "My Exams",
            value: dashboard.totalExams,
            icon: BookOpen,
            bg: "bg-purple-50",
            color: "text-purple-600",
          },
          {
            label: "Assignments",
            value: dashboard.totalAssignments,
            icon: FileText,
            bg: "bg-[#e6f4f2]",
            color: "text-[#087e78]",
          },
          {
            label: "Student Submissions",
            value: submissions.length,
            icon: Users,
            bg: "bg-amber-50",
            color: "text-amber-600",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-xl p-3 ${item.bg}`}>
                  <Icon size={22} className={item.color} />
                </div>
                <span className="text-3xl font-bold text-gray-900">
                  {item.value}
                </span>
              </div>
              <p className="mt-4 text-sm font-medium text-gray-500">
                {item.label}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white p-3">
              <Clock className="text-amber-600" size={22} />
            </div>
            <div>
              <p className="text-sm text-amber-700">Awaiting Review</p>
              <p className="text-2xl font-bold text-amber-900">
                {pendingSubmissions.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white p-3">
              <CheckCircle2 className="text-green-600" size={22} />
            </div>
            <div>
              <p className="text-sm text-green-700">Reviewed</p>
              <p className="text-2xl font-bold text-green-900">
                {reviewedSubmissions.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Assigned Assignments
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Assignments assigned to your teacher account.
          </p>
        </div>

        {assignments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <FileText className="mx-auto text-gray-400" size={30} />
            <p className="mt-3 font-semibold text-gray-700">
              No assignments assigned yet
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {assignments.map((assignment) => (
              <div
                key={assignment._id}
                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-[#e6f4f2] p-3">
                    <FileText className="text-[#087e78]" size={21} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-gray-900">
                      {assignment.title}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {assignment.subject}
                    </p>
                  </div>
                </div>

                {assignment.description && (
                  <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray-600">
                    {assignment.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-3 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <GraduationCap size={15} />
                    {assignment.user?.name || "Student"}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={15} />
                    Due: {formatDate(assignment.dueDate)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Student Submissions
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Review student answers, download files and provide grades.
          </p>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search student or assignment..."
              className="w-full rounded-xl border border-gray-200 py-3 pl-11 pr-4 text-sm outline-none focus:border-[#087e78]"
            />
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#087e78]"
          >
            <option value="all">All submissions</option>
            <option value="submitted">Pending review</option>
            <option value="reviewed">Reviewed</option>
          </select>
        </div>

        {filteredSubmissions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <Users className="mx-auto text-gray-400" size={30} />
            <p className="mt-3 font-semibold text-gray-700">
              No submissions found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Student submissions will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="divide-y divide-gray-100">
              {filteredSubmissions.map((submission) => (
                <div
                  key={submission._id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-900">
                      {submission.assignment?.title || "Assignment"}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {submission.student?.name || "Student"}
                      {submission.student?.email
                        ? ` · ${submission.student.email}`
                        : ""}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Submitted: {formatDate(submission.submittedAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        submission.status === "reviewed"
                          ? "bg-green-50 text-green-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {submission.status === "reviewed"
                        ? "Reviewed"
                        : "Pending review"}
                    </span>

                    {submission.status === "reviewed" && (
                      <span className="text-sm font-bold text-[#087e78]">
                        {submission.grade}/100
                      </span>
                    )}

                    <button
                      onClick={() => openReview(submission)}
                      className="flex items-center gap-2 rounded-xl bg-[#087e78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#06635f]"
                    >
                      <Eye size={16} />
                      {submission.status === "reviewed" ? "View / Edit" : "Review"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {selectedSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <form
            onSubmit={handleReview}
            className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Review Submission
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedSubmission.assignment?.title || "Assignment"}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Student: {selectedSubmission.student?.name || "Student"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            {selectedSubmission.answer && (
              <div className="mb-5">
                <h3 className="mb-2 text-sm font-semibold text-gray-700">
                  Student Answer
                </h3>
                <div className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl bg-gray-50 p-4 text-sm leading-6 text-gray-700">
                  {selectedSubmission.answer}
                </div>
              </div>
            )}

            {selectedSubmission.attachments?.length > 0 && (
              <div className="mb-5">
                <h3 className="mb-2 text-sm font-semibold text-gray-700">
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
                        className="flex w-full items-center justify-between rounded-xl border border-gray-100 p-3 text-left text-sm hover:bg-gray-50 disabled:opacity-50"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <FileText
                            size={17}
                            className="shrink-0 text-[#087e78]"
                          />
                          <span className="truncate">
                            {file.name || `Attachment ${index + 1}`}
                          </span>
                        </span>
                        {downloading === key ? (
                          <span className="text-xs text-gray-400">
                            Loading...
                          </span>
                        ) : (
                          <Download size={17} className="text-gray-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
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
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <MessageSquare size={16} />
                  Feedback
                </label>
                <textarea
                  rows={4}
                  maxLength={2000}
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  placeholder="Write feedback for the student..."
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
                <p className="mt-1 text-right text-xs text-gray-400">
                  {feedback.length}/2000
                </p>
              </div>
            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                disabled={reviewing}
                type="submit"
                className="rounded-xl bg-[#087e78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#06635f] disabled:opacity-60"
              >
                {reviewing ? "Saving..." : "Save Review"}
              </button>
            </div>
          </form>
        </div>
      )}

      {success && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 size={34} className="text-green-600" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-gray-900">
              Success!
            </h2>
            <p className="mt-2 text-sm text-gray-500">{success}</p>
            <button
              onClick={() => setSuccess("")}
              className="mt-6 w-full rounded-xl bg-[#087e78] px-5 py-3 text-sm font-semibold text-white hover:bg-[#06635f]"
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