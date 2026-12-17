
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
  Clock,
  Tag,
  RefreshCw,
  ArrowLeft,
  BookOpen,
  User,
  Filter,
  AlertCircle,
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

function Community() {
  const { user } = useAuth();

  const [questions, setQuestions] = useState([]);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);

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

  const loadQuestions = async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};

      if (search.trim()) params.search = search.trim();
      if (subjectFilter !== "All") params.subject = subjectFilter;
      if (statusFilter !== "All") params.status = statusFilter.toLowerCase();

      const response = await api.get("/community/questions", {
        params,
      });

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

      const response = await api.get(
        `/community/questions/${questionId}`
      );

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
      setError(
        err.response?.data?.message || "Failed to post question."
      );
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

      await api.post(
        `/community/questions/${selectedQuestion._id}/answers`,
        {
          content: answerContent.trim(),
        }
      );

      setAnswerContent("");
      setSuccess("Your answer has been submitted.");

      await loadQuestionDetails(selectedQuestion._id);
      await loadQuestions();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to submit answer."
      );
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
      setError(
        err.response?.data?.message || "Failed to update vote."
      );
    }
  };

  const handleAcceptAnswer = async (answerId) => {
    try {
      setError("");

      await api.patch(`/community/answers/${answerId}/accept`);

      setSuccess("Best answer accepted successfully.");

      await loadQuestionDetails(selectedQuestion._id);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to accept answer."
      );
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
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#087e78]">
            <MessageCircle size={17} />
            Student Community
          </div>

          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-gray-900">
            Community
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Ask questions, share knowledge and help other students.
          </p>
        </div>

        <button
          onClick={() => setShowQuestionForm(true)}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#087e78] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#06635f]"
        >
          <Plus size={19} />
          Ask Question
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={MessageCircle} label="Questions" value={stats.total} />
        <StatCard icon={BookOpen} label="Open Questions" value={stats.open} />
        <StatCard icon={CheckCircle2} label="Answered" value={stats.answered} />
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p className="flex-1">{error}</p>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">
          <CheckCircle2 size={19} />
          {success}
        </div>
      )}

      {/* Question Detail */}
      {selectedQuestion ? (
        <div className="space-y-5">
          <button
            onClick={() => {
              setSelectedQuestion(null);
              setAnswers([]);
              setError("");
            }}
            className="flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-[#087e78]"
          >
            <ArrowLeft size={18} />
            Back to questions
          </button>

          {detailLoading ? (
            <LoadingState />
          ) : (
            <>
              {/* Selected Question */}
              <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#e6f4f2] px-3 py-1 text-xs font-bold text-[#087e78]">
                      {selectedQuestion.subject}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        selectedQuestion.status === "open"
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {selectedQuestion.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5 rounded-xl bg-[#e6f4f2] px-3 py-2 text-xs font-bold text-[#087e78]">
                      <ThumbsUp size={15} />
                      {totalUpvotes} Upvotes
                    </span>

                    {selectedQuestion.status === "open" && (
                      <button
                        type="button"
                        onClick={() =>
                          document.getElementById("write-answer")?.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          })
                        }
                        className="flex items-center gap-2 rounded-xl bg-[#087e78] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#06635f]"
                      >
                        <Send size={15} />
                        Give Answer
                      </button>
                    )}
                  </div>
                </div>

                <h2 className="mt-5 text-2xl font-extrabold leading-snug text-gray-900">
                  {selectedQuestion.title}
                </h2>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1.5">
                    <User size={14} />
                    {selectedQuestion.user?.name || "Student"}
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Clock size={14} />
                    {formatDate(selectedQuestion.createdAt)}
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Eye size={14} />
                    {selectedQuestion.views || 0} views
                  </span>
                </div>

                <div className="mt-6 whitespace-pre-wrap text-sm leading-7 text-gray-600">
                  {selectedQuestion.content}
                </div>

                {selectedQuestion.tags?.length > 0 && (
                  <div className="mt-6 flex flex-wrap gap-2">
                    {selectedQuestion.tags.map((tag, index) => (
                      <span
                        key={`${tag}-${index}`}
                        className="flex items-center gap-1 rounded-lg bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-500"
                      >
                        <Tag size={12} />
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Answers */}
              <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-extrabold text-gray-900">
                    Answers ({answers.length})
                  </h3>
                </div>

                {answers.length === 0 ? (
                  <div className="py-12 text-center">
                    <MessageCircle size={35} className="mx-auto text-gray-300" />
                    <p className="mt-3 font-bold text-gray-700">No answers yet</p>
                    <p className="mt-1 text-sm text-gray-400">
                      Be the first to help this student.
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 space-y-4">
                    {answers.map((answer) => {
                      const answerUserId = answer.user?._id || answer.user;

                      const hasVoted = answer.upvotes?.some(
                        (vote) =>
                          String(vote?._id || vote) === String(currentUserId)
                      );

                      return (
                        <div
                          key={answer._id}
                          className={`rounded-xl border p-5 ${
                            answer.isAccepted
                              ? "border-green-200 bg-green-50/50"
                              : "border-gray-100 bg-gray-50/50"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e6f4f2] font-bold text-[#087e78]">
                                {(answer.user?.name || "S")
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>

                              <div>
                                <p className="text-sm font-bold text-gray-800">
                                  {answer.user?.name || "Student"}
                                </p>
                                <p className="text-xs text-gray-400">
                                  {formatDate(answer.createdAt)}
                                </p>
                              </div>
                            </div>

                            {answer.isAccepted && (
                              <span className="flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-xs font-bold text-green-700">
                                <CheckCircle2 size={14} />
                                Accepted Answer
                              </span>
                            )}
                          </div>

                          <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-gray-600">
                            {answer.content}
                          </p>

                          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4">
                            <button
                              onClick={() => handleVote(answer._id)}
                              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
                                hasVoted
                                  ? "bg-[#e6f4f2] text-[#087e78]"
                                  : "bg-white text-gray-500 hover:bg-[#e6f4f2] hover:text-[#087e78]"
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
                                  className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs font-bold text-green-700 transition hover:bg-green-100"
                                >
                                  <CheckCircle2 size={15} />
                                  Accept Answer
                                </button>
                              )}

                            {String(answerUserId) === String(currentUserId) && (
                              <span className="ml-auto text-xs font-semibold text-gray-400">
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
                  className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
                >
                  <h3 className="text-lg font-extrabold text-gray-900">
                    Write an Answer
                  </h3>

                  <textarea
                    value={answerContent}
                    onChange={(e) => setAnswerContent(e.target.value)}
                    rows={5}
                    maxLength={10000}
                    required
                    placeholder="Share your knowledge or explain your solution..."
                    className="mt-4 w-full resize-y rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm outline-none transition focus:border-[#087e78] focus:bg-white"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-gray-400">
                      {answerContent.length}/10000 characters
                    </span>

                    <button
                      type="submit"
                      disabled={answerSaving || !answerContent.trim()}
                      className="flex items-center gap-2 rounded-xl bg-[#087e78] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#06635f] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send size={16} />
                      {answerSaving ? "Submitting..." : "Submit Answer"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="rounded-xl bg-gray-100 p-5 text-center text-sm font-semibold text-gray-500">
                  This question is closed. New answers are not allowed.
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          {/* Search and Filters */}
          <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
            <form
              onSubmit={handleSearch}
              className="flex flex-col gap-3 lg:flex-row"
            >
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search questions..."
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#087e78] focus:bg-white"
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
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
                  className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                >
                  <option value="All">All Status</option>
                  <option value="Open">Open</option>
                  <option value="Closed">Closed</option>
                </select>

                <button
                  type="submit"
                  className="flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-gray-700"
                >
                  <Filter size={16} />
                  Search
                </button>
              </div>
            </form>
          </div>

          {/* Questions List */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-gray-900">
                Recent Questions
              </h2>

              <button
                onClick={loadQuestions}
                className="flex items-center gap-2 text-sm font-semibold text-gray-400 transition hover:text-[#087e78]"
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>

            {loading ? (
              <LoadingState />
            ) : questions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-16 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e6f4f2] text-[#087e78]">
                  <MessageCircle size={30} />
                </div>

                <h3 className="mt-5 text-lg font-bold text-gray-800">
                  No questions found
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  Be the first to start a discussion.
                </p>

                <button
                  onClick={() => setShowQuestionForm(true)}
                  className="mt-5 rounded-xl bg-[#087e78] px-5 py-3 text-sm font-bold text-white hover:bg-[#06635f]"
                >
                  Ask a Question
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {questions.map((question) => (
                  <button
                    key={question._id}
                    onClick={() => loadQuestionDetails(question._id)}
                    className="w-full rounded-2xl border border-gray-100 bg-white p-5 text-left shadow-sm transition hover:border-[#b8dfda] hover:shadow-md sm:p-6"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#e6f4f2] px-3 py-1 text-xs font-bold text-[#087e78]">
                        {question.subject}
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          question.status === "open"
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {question.status}
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-extrabold leading-snug text-gray-900 transition hover:text-[#087e78]">
                      {question.title}
                    </h3>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-500">
                      {question.content}
                    </p>

                    {question.tags?.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {question.tags.map((tag, index) => (
                          <span
                            key={`${tag}-${index}`}
                            className="rounded-lg bg-gray-50 px-2.5 py-1 text-xs text-gray-500"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-gray-100 pt-4 text-xs text-gray-400">
                      <span className="flex items-center gap-1.5">
                        <User size={14} />
                        {question.user?.name || "Student"}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Clock size={14} />
                        {formatDate(question.createdAt)}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Eye size={14} />
                        {question.views || 0} views
                      </span>

                      <span className="ml-auto flex items-center gap-1.5 font-semibold text-[#087e78]">
                        <MessageCircle size={15} />
                        View Discussion
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Create Question Modal */}
      {showQuestionForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-900/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">
                  Ask a Question
                </h2>
                <p className="mt-1 text-xs text-gray-400">
                  Explain your problem clearly.
                </p>
              </div>

              <button
                onClick={() => setShowQuestionForm(false)}
                className="rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={handleCreateQuestion}
              className="space-y-5 p-6"
            >
              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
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
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-[#087e78] focus:bg-white"
                />

                <p className="mt-1 text-right text-xs text-gray-400">
                  {questionForm.title.length}/200
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
                  Description *
                </label>

                <textarea
                  required
                  rows={6}
                  maxLength={10000}
                  value={questionForm.content}
                  onChange={(e) =>
                    setQuestionForm({
                      ...questionForm,
                      content: e.target.value,
                    })
                  }
                  placeholder="Describe your question in detail..."
                  className="w-full resize-y rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm leading-6 outline-none transition focus:border-[#087e78] focus:bg-white"
                />

                <p className="mt-1 text-right text-xs text-gray-400">
                  {questionForm.content.length}/10000
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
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
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                >
                  {subjects.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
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
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />

                <p className="mt-1 text-xs text-gray-400">
                  Separate tags using commas. Maximum 10 tags.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowQuestionForm(false)}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50"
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
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#087e78] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#06635f] disabled:cursor-not-allowed disabled:opacity-50"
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
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-gray-500">{label}</p>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4f2] text-[#087e78]">
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-3 text-3xl font-extrabold text-gray-900">
        {value}
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white">
      <RefreshCw size={25} className="animate-spin text-[#087e78]" />
      <p className="mt-3 text-sm font-semibold text-gray-400">
        Loading community...
      </p>
    </div>
  );
}

export default Community;
