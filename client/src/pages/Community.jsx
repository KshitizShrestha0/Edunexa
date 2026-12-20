
import { useEffect, useMemo, useState } from "react";
import {
  MessageCircle,
  Plus,
  Search,
  X,
  Send,
  ThumbsUp,
  CheckCircle2,
  Eye,
  Tag,
  RefreshCw,
  ArrowLeft,
  BookOpen,
  Filter,
  AlertCircle,
  Bookmark,
  MoreVertical,
} from "lucide-react";

import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

const subjects = [
  "General",
  "Programming",
  "Mathematics",
  "Science",
  "Computer Science",
  "English",
  "Management",
  "Other",
];

const formatDate = (date) => {
  if (!date) return "";

  const now = new Date();
  const created = new Date(date);
  const diff = Math.floor((now - created) / 1000);

  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;

  return created.toLocaleDateString();
};

const getUserId = (user) => user?._id || user?.id;

const getProfileImage = (user) => {
  const image =
    user?.avatar ||
    user?.profilePicture ||
    user?.profileImage ||
    user?.image ||
    user?.photo ||
    user?.picture;

  if (typeof image === "string") return image;

  return image?.url || image?.secure_url || "";
};

function Avatar({ user, size = "md" }) {
  const [imageError, setImageError] = useState(false);

  const image = getProfileImage(user);

  const sizes = {
    sm: "h-9 w-9 text-sm",
    md: "h-11 w-11 text-base",
    lg: "h-12 w-12 text-lg",
  };

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E6F4F2] font-bold text-[#087E78] ${sizes[size]}`}
    >
      {image && !imageError ? (
        <img
          src={image}
          alt={user?.name || "Profile"}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        (user?.name || "S").charAt(0).toUpperCase()
      )}
    </div>
  );
}

function Community() {
  const { user } = useAuth();

  const [questions, setQuestions] = useState([]);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [savedIds, setSavedIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [questionSaving, setQuestionSaving] = useState(false);

  const [questionForm, setQuestionForm] = useState({
    title: "",
    content: "",
    subject: "General",
    tags: "",
  });

  const [answerContent, setAnswerContent] = useState("");
  const [answerSaving, setAnswerSaving] = useState(false);

  const currentUserId = getUserId(user);

  const totalUpvotes = answers.reduce(
    (total, answer) => total + (answer.upvotes?.length || 0),
    0
  );

  const toggleSaveQuestion = (e, questionId) => {
    e.stopPropagation();

    setSavedIds((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId]
    );
  };

  const loadQuestions = async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};

      if (search.trim()) params.search = search.trim();
      if (subjectFilter !== "All") params.subject = subjectFilter;
      if (statusFilter !== "All") params.status = statusFilter.toLowerCase();

      const response = await api.get("/community/questions", { params });

      setQuestions(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load community questions."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadQuestionDetails = async (questionId) => {
    try {
      setDetailLoading(true);
      setError("");

      const response = await api.get(`/community/questions/${questionId}`);

      setSelectedQuestion(response.data.data.question);
      setAnswers(response.data.data.answers || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load question details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [subjectFilter, statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadQuestions();
  };

  const handleCreateQuestion = async (e) => {
    e.preventDefault();

    try {
      setQuestionSaving(true);
      setError("");

      const tags = questionForm.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 10);

      await api.post("/community/questions", {
        title: questionForm.title.trim(),
        content: questionForm.content.trim(),
        subject: questionForm.subject,
        tags,
      });

      setQuestionForm({
        title: "",
        content: "",
        subject: "General",
        tags: "",
      });

      setShowQuestionForm(false);
      setSuccess("Your question has been posted successfully.");

      await loadQuestions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to post question.");
    } finally {
      setQuestionSaving(false);
    }
  };

  const handleAnswerSubmit = async (e) => {
    e.preventDefault();

    if (!selectedQuestion || !answerContent.trim()) return;

    try {
      setAnswerSaving(true);
      setError("");

      await api.post(`/community/questions/${selectedQuestion._id}/answers`, {
        content: answerContent.trim(),
      });

      setAnswerContent("");
      setSuccess("Your answer has been submitted.");

      await loadQuestionDetails(selectedQuestion._id);
      await loadQuestions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit answer.");
    } finally {
      setAnswerSaving(false);
    }
  };

  const handleVote = async (answerId) => {
    try {
      setError("");

      await api.patch(`/community/answers/${answerId}/vote`);

      await loadQuestionDetails(selectedQuestion._id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update vote.");
    }
  };

  const handleAcceptAnswer = async (answerId) => {
    try {
      setError("");

      await api.patch(`/community/answers/${answerId}/accept`);

      setSuccess("Best answer accepted successfully.");

      await loadQuestionDetails(selectedQuestion._id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to accept answer.");
    }
  };

  const stats = useMemo(() => {
    return {
      total: questions.length,
      open: questions.filter((q) => q.status === "open").length,
      answered: questions.filter((q) => q.answerCount > 0).length,
    };
  }, [questions]);

  useEffect(() => {
    if (!success) return;

    const timeout = setTimeout(() => setSuccess(""), 3000);

    return () => clearTimeout(timeout);
  }, [success]);

  const isQuestionOwner =
    selectedQuestion &&
    currentUserId &&
    String(selectedQuestion.user?._id || selectedQuestion.user) ===
      String(currentUserId);

  return (
    <div className="min-h-full w-full min-w-0 space-y-5 overflow-x-hidden rounded-[24px] bg-[#F2F8F7] p-3 pb-8 sm:p-5">

      {/* Header */}
      <div className="flex min-w-0 flex-col justify-between gap-3 rounded-[20px] border border-border bg-surface p-4 shadow-sm sm:flex-row sm:items-center sm:px-5">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E6F4F2] px-3 py-1 text-xs font-semibold text-[#087E78]">
            <MessageCircle size={14} />
            Student Community
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Community
          </h1>

          <p className="mt-1 text-sm text-text-secondary">
            Ask questions, share knowledge and help other students.
          </p>
        </div>

        <button
          onClick={() => setShowQuestionForm(true)}
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#087E78] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#075E59] sm:w-auto"
        >
          <Plus size={18} />
          Ask Question
        </button>
      </div>

      {/* Stats */}
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard icon={MessageCircle} label="Questions" value={stats.total} />
        <StatCard icon={BookOpen} label="Open Questions" value={stats.open} />
        <StatCard icon={CheckCircle2} label="Answered" value={stats.answered} />
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex min-w-0 items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p className="min-w-0 flex-1 break-words">{error}</p>
          <button onClick={() => setError("")} className="shrink-0">
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[#BFE4DF] bg-[#E6F4F2] p-3 text-sm font-semibold text-[#075E59]">
          <CheckCircle2 size={18} className="shrink-0" />
          <span className="break-words">{success}</span>
        </div>
      )}

      {/* Question Detail */}
      {selectedQuestion ? (
        <div className="min-w-0 space-y-4">

          <button
            onClick={() => {
              setSelectedQuestion(null);
              setAnswers([]);
              setError("");
            }}
            className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-semibold text-text-secondary shadow-sm transition hover:bg-[#E6F4F2] hover:text-[#087E78]"
          >
            <ArrowLeft size={17} />
            Back to questions
          </button>

          {detailLoading ? (
            <LoadingState />
          ) : (
            <>
              {/* Selected Question */}
              <div className="min-w-0 overflow-hidden rounded-[22px] border border-border bg-surface p-4 shadow-sm sm:p-6">

                <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar user={selectedQuestion.user} size="lg" />

                    <div className="min-w-0">
                      <span className="break-words text-sm font-bold text-text-primary sm:text-base">
                        {selectedQuestion.user?.name || "Student"}
                      </span>

                      <p className="text-xs text-text-muted">
                        Posted {formatDate(selectedQuestion.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="max-w-full break-words rounded-full bg-[#E6F4F2] px-3 py-1 text-xs font-semibold text-[#087E78]">
                      {selectedQuestion.subject}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        selectedQuestion.status === "open"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {selectedQuestion.status}
                    </span>

                    <button
                      type="button"
                      onClick={(e) =>
                        toggleSaveQuestion(e, selectedQuestion._id)
                      }
                      className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        savedIds.includes(selectedQuestion._id)
                          ? "bg-[#087E78] text-white"
                          : "bg-[#E6F4F2] text-[#075E59] hover:bg-[#D5ECE8]"
                      }`}
                    >
                      <Bookmark size={14} />
                      {savedIds.includes(selectedQuestion._id)
                        ? "Saved"
                        : "Save"}
                    </button>
                  </div>
                </div>

                <h2 className="mt-4 break-words [overflow-wrap:anywhere] text-xl font-bold leading-snug text-text-primary sm:text-2xl">
                  {selectedQuestion.title}
                </h2>

                <div className="mt-3 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-7 text-text-secondary">
                  {selectedQuestion.content}
                </div>

                {selectedQuestion.tags?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {selectedQuestion.tags.map((tag, index) => (
                      <span
                        key={`${tag}-${index}`}
                        className="flex max-w-full items-center gap-1 break-all rounded-full bg-[#E6F4F2] px-3 py-1 text-xs font-medium text-[#087E78]"
                      >
                        <Tag size={12} className="shrink-0" />
                        #{tag.replace(/^#/, "")}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-5 flex min-w-0 flex-col justify-between gap-3 border-t border-border pt-3 text-sm font-medium text-text-secondary sm:flex-row sm:flex-wrap sm:items-center">
                  <div className="flex flex-wrap items-center gap-5">
                    <span className="flex items-center gap-1.5">
                      <Eye size={17} />
                      {selectedQuestion.views || 0}
                    </span>

                    <span className="flex items-center gap-1.5">
                      <ThumbsUp size={17} className="text-[#087E78]" />
                      {totalUpvotes}
                    </span>

                    <span className="flex items-center gap-1.5">
                      <MessageCircle size={17} />
                      {answers.length}
                    </span>
                  </div>

                  {selectedQuestion.status === "open" && (
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById("write-answer")
                          ?.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          })
                      }
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087E78] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#075E59] sm:w-auto"
                    >
                      <Send size={14} />
                      Give Answer
                    </button>
                  )}
                </div>
              </div>

              {/* Answers */}
              <div className="min-w-0 overflow-hidden rounded-[22px] border border-border bg-surface p-4 shadow-sm sm:p-6">
                <h3 className="text-lg font-bold text-text-primary">
                  Answers ({answers.length})
                </h3>

                {answers.length === 0 ? (
                  <div className="py-8 text-center">
                    <MessageCircle
                      size={32}
                      className="mx-auto text-[#87BDB6]"
                    />

                    <p className="mt-3 font-semibold text-text-primary">
                      No answers yet
                    </p>

                    <p className="mt-1 text-sm text-text-muted">
                      Be the first to help this student.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 min-w-0 space-y-3">
                    {answers.map((answer) => {
                      const answerUserId = answer.user?._id || answer.user;

                      const hasVoted = answer.upvotes?.some(
                        (vote) =>
                          String(vote?._id || vote) === String(currentUserId)
                      );

                      return (
                        <div
                          key={answer._id}
                          className={`min-w-0 overflow-hidden rounded-xl border p-3 sm:p-4 ${
                            answer.isAccepted
                              ? "border-[#87C9C0] bg-[#F0F9F7]"
                              : "border-border bg-surface-secondary"
                          }`}
                        >
                          <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div className="flex min-w-0 items-center gap-3">
                              <Avatar user={answer.user} size="sm" />

                              <div className="min-w-0">
                                <p className="break-words text-sm font-semibold text-text-primary">
                                  {answer.user?.name || "Student"}
                                </p>

                                <p className="text-xs text-text-muted">
                                  {formatDate(answer.createdAt)}
                                </p>
                              </div>
                            </div>

                            {answer.isAccepted && (
                              <span className="flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-[#087E78] px-3 py-1 text-xs font-semibold text-white">
                                <CheckCircle2 size={14} />
                                Accepted Answer
                              </span>
                            )}
                          </div>

                          <p className="mt-3 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-7 text-text-secondary">
                            {answer.content}
                          </p>

                          <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2 border-t border-border pt-3">
                            <button
                              onClick={() => handleVote(answer._id)}
                              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                hasVoted
                                  ? "bg-[#087E78] text-white"
                                  : "bg-[#E6F4F2] text-[#075E59] hover:bg-[#D5ECE8]"
                              }`}
                            >
                              <ThumbsUp size={15} />
                              {answer.upvotes?.length || 0} Upvotes
                            </button>

                            {isQuestionOwner &&
                              !answer.isAccepted &&
                              selectedQuestion.status === "open" && (
                                <button
                                  onClick={() => handleAcceptAnswer(answer._id)}
                                  className="flex shrink-0 items-center gap-2 rounded-lg bg-emerald-100 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-200"
                                >
                                  <CheckCircle2 size={15} />
                                  Accept Answer
                                </button>
                              )}

                            {String(answerUserId) === String(currentUserId) && (
                              <span className="ml-auto text-xs font-medium text-text-muted">
                                Your answer
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Write Answer */}
              {selectedQuestion.status === "open" ? (
                <form
                  id="write-answer"
                  onSubmit={handleAnswerSubmit}
                  className="min-w-0 overflow-hidden rounded-[22px] border border-border bg-surface p-4 shadow-sm sm:p-5"
                >
                  <h3 className="text-base font-bold text-text-primary">
                    Write an Answer
                  </h3>

                  <textarea
                    value={answerContent}
                    onChange={(e) => setAnswerContent(e.target.value)}
                    rows={4}
                    maxLength={10000}
                    required
                    placeholder="Share your knowledge or explain your solution..."
                    className="mt-3 block w-full min-w-0 resize-y rounded-xl border border-border bg-surface-secondary p-3 text-sm text-text-primary outline-none transition focus:border-[#087E78] focus:bg-surface focus:ring-4 focus:ring-[#087E78]/10"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-text-muted">
                      {answerContent.length}/10000 characters
                    </span>

                    <button
                      type="submit"
                      disabled={answerSaving || !answerContent.trim()}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087E78] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#075E59] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Send size={16} />
                      {answerSaving ? "Submitting..." : "Submit Answer"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="rounded-xl bg-[#E6F4F2] p-4 text-center text-sm font-semibold text-[#075E59]">
                  This question is closed. New answers are not allowed.
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          {/* Search and Filters */}
          <div className="min-w-0 overflow-hidden rounded-[20px] border border-border bg-surface p-4 shadow-sm">
            <form onSubmit={handleSearch} className="flex min-w-0 flex-col gap-3 lg:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search questions..."
                  className="w-full min-w-0 rounded-xl border border-border bg-surface-secondary py-3 pl-10 pr-4 text-sm text-text-primary outline-none transition placeholder:text-text-muted focus:border-[#087E78] focus:bg-surface focus:ring-4 focus:ring-[#087E78]/10"
                />
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-3 lg:flex">
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-border bg-surface-secondary px-3 py-3 text-sm text-text-primary outline-none focus:border-[#087E78] sm:px-4"
                >
                  <option value="All">All Subjects</option>
                  {subjects.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-border bg-surface-secondary px-3 py-3 text-sm text-text-primary outline-none focus:border-[#087E78] sm:px-4"
                >
                  <option value="All">All Status</option>
                  <option value="Open">Open</option>
                  <option value="Closed">Closed</option>
                </select>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087E78] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#075E59]"
                >
                  <Filter size={16} />
                  Search
                </button>
              </div>
            </form>
          </div>

          {/* Questions Feed */}
          <div className="min-w-0">
            <div className="mb-3 flex min-w-0 items-center justify-between gap-2 px-1">
              <h2 className="text-lg font-bold text-text-primary">
                Recent Questions
              </h2>

              <button
                onClick={loadQuestions}
                className="flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-[#087E78] transition hover:bg-[#E6F4F2]"
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>

            {loading ? (
              <LoadingState />
            ) : questions.length === 0 ? (
              <div className="rounded-[22px] border border-dashed border-[#A6D9D3] bg-surface p-8 text-center sm:py-12">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E6F4F2] text-[#087E78]">
                  <MessageCircle size={28} />
                </div>

                <h3 className="mt-4 font-bold text-text-primary">
                  No questions found
                </h3>

                <p className="mt-1 text-sm text-text-muted">
                  Be the first to start a discussion.
                </p>

                <button
                  onClick={() => setShowQuestionForm(true)}
                  className="mt-4 rounded-xl bg-[#087E78] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#075E59]"
                >
                  Ask a Question
                </button>
              </div>
            ) : (
              <div className="min-w-0 space-y-3">
                {questions.map((question) => {
                  const isSaved = savedIds.includes(question._id);

                  return (
                    <article
                      key={question._id}
                      onClick={() => loadQuestionDetails(question._id)}
                      className="w-full min-w-0 cursor-pointer overflow-hidden rounded-[20px] border border-border bg-surface p-3 shadow-sm transition hover:border-[#A6D9D3] hover:shadow-md sm:p-5"
                    >
                      {/* Author Row */}
                      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar user={question.user} size="md" />

                          <div className="min-w-0 flex-1">
                            <span className="block break-words text-sm font-semibold text-text-primary sm:text-base">
                              {question.user?.name || "Student"}
                            </span>

                            <p className="text-xs text-text-muted">
                              Posted {formatDate(question.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
                          <span className="max-w-full break-words rounded-full bg-[#E6F4F2] px-3 py-1 text-xs font-semibold text-[#087E78]">
                            {question.subject}
                          </span>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              question.status === "open"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {question.status}
                          </span>

                          <MoreVertical
                            size={17}
                            className="shrink-0 text-text-muted"
                          />
                        </div>
                      </div>

                      {/* Full Question Title */}
                      <h3 className="mt-3 break-words [overflow-wrap:anywhere] text-base font-bold leading-snug text-text-primary sm:text-lg">
                        {question.title}
                      </h3>

                      {/* Full Question Description */}
                      <p className="mt-1.5 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-6 text-text-secondary">
                        {question.content}
                      </p>

                      {question.tags?.length > 0 && (
                        <div className="mt-3 flex min-w-0 flex-wrap gap-2">
                          {question.tags.map((tag, index) => (
                            <span
                              key={`${tag}-${index}`}
                              className="max-w-full break-all text-xs font-medium text-[#087E78]"
                            >
                              #{tag.replace(/^#/, "")}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Footer */}
                      <div className="mt-4 flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-sm font-medium text-text-secondary">
                        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
                          <span className="flex items-center gap-1.5">
                            <Eye size={16} />
                            {question.views || 0}
                          </span>

                          <span className="flex items-center gap-1.5">
                            <MessageCircle size={16} />
                            {question.answerCount ?? 0}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => toggleSaveQuestion(e, question._id)}
                          className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                            isSaved
                              ? "bg-[#087E78] text-white"
                              : "text-text-secondary hover:bg-[#E6F4F2] hover:text-[#087E78]"
                          }`}
                        >
                          <Bookmark
                            size={15}
                            className={isSaved ? "fill-white" : ""}
                          />

                          {isSaved ? "Saved" : "Save"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Create Question Modal */}
      {showQuestionForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#082F2D]/50 p-3 backdrop-blur-sm sm:p-4">
          <div className="my-auto max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-[22px] border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-text-primary">
                  Ask a Question
                </h2>

                <p className="mt-1 text-xs text-text-muted">
                  Explain your problem clearly.
                </p>
              </div>

              <button
                onClick={() => setShowQuestionForm(false)}
                className="rounded-xl p-2 text-text-secondary transition hover:bg-surface-secondary hover:text-text-primary"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateQuestion} className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
                  Question Title *
                </label>

                <input
                  required
                  maxLength={200}
                  value={questionForm.title}
                  onChange={(e) =>
                    setQuestionForm({
                      ...questionForm,
                      title: e.target.value,
                    })
                  }
                  placeholder="e.g. How does React useEffect work?"
                  className="w-full min-w-0 rounded-xl border border-border bg-surface-secondary px-4 py-3 text-sm text-text-primary outline-none transition focus:border-[#087E78] focus:bg-surface focus:ring-4 focus:ring-[#087E78]/10"
                />

                <p className="mt-1 text-right text-xs text-text-muted">
                  {questionForm.title.length}/200
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
                  Description *
                </label>

                <textarea
                  required
                  rows={5}
                  maxLength={10000}
                  value={questionForm.content}
                  onChange={(e) =>
                    setQuestionForm({
                      ...questionForm,
                      content: e.target.value,
                    })
                  }
                  placeholder="Describe your question in detail..."
                  className="w-full min-w-0 resize-y rounded-xl border border-border bg-surface-secondary px-4 py-3 text-sm leading-6 text-text-primary outline-none transition focus:border-[#087E78] focus:bg-surface focus:ring-4 focus:ring-[#087E78]/10"
                />

                <p className="mt-1 text-right text-xs text-text-muted">
                  {questionForm.content.length}/10000
                </p>
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-1.5 block text-sm font-semibold text-text-primary">
                    Subject
                  </label>

                  <select
                    value={questionForm.subject}
                    onChange={(e) =>
                      setQuestionForm({
                        ...questionForm,
                        subject: e.target.value,
                      })
                    }
                    className="w-full min-w-0 rounded-xl border border-border bg-surface-secondary px-4 py-3 text-sm text-text-primary outline-none focus:border-[#087E78]"
                  >
                    {subjects.map((subject) => (
                      <option key={subject} value={subject}>
                        {subject}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label className="mb-1.5 block text-sm font-semibold text-text-primary">
                    Tags
                  </label>

                  <input
                    value={questionForm.tags}
                    onChange={(e) =>
                      setQuestionForm({
                        ...questionForm,
                        tags: e.target.value,
                      })
                    }
                    placeholder="react, javascript, frontend"
                    className="w-full min-w-0 rounded-xl border border-border bg-surface-secondary px-4 py-3 text-sm text-text-primary outline-none focus:border-[#087E78]"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowQuestionForm(false)}
                  className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-text-secondary transition hover:bg-surface-secondary"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    questionSaving ||
                    !questionForm.title.trim() ||
                    !questionForm.content.trim()
                  }
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#087E78] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#075E59] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send size={16} />
                  {questionSaving ? "Posting..." : "Post Question"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-center justify-between rounded-[20px] border border-border bg-surface p-4 shadow-sm">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
          {label}
        </p>

        <p className="mt-1 text-2xl font-bold text-text-primary">{value}</p>
      </div>

      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F2] text-[#087E78]">
        <Icon size={21} />
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex justify-center rounded-[20px] border border-border bg-surface py-10">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D9EFEC] border-t-[#087E78]" />
    </div>
  );
}

export default Community;
