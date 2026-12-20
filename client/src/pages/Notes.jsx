
import { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, Pencil, Trash2, X, Star,
  FileText, Tag, Clock, BookOpen, Heart,
} from "lucide-react";
import api from "../lib/api";

const emptyForm = {
  title: "",
  subject: "General",
  content: "",
  tags: "",
  isFavorite: false,
};

function Notes() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [favoriteFilter, setFavoriteFilter] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);
  const [success, setSuccess] = useState("");

  const loadNotes = async () => {
    try {
      setError("");
      const response = await api.get("/notes");
      setNotes(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load notes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();
  }, []);

  const subjects = useMemo(
    () => ["All", ...new Set(notes.map((note) => note.subject || "General"))],
    [notes]
  );

  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      const matchesSearch =
        `${note.title} ${note.content} ${(note.tags || []).join(" ")}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesSubject =
        subjectFilter === "All" || note.subject === subjectFilter;

      const matchesFavorite = !favoriteFilter || note.isFavorite;

      return matchesSearch && matchesSubject && matchesFavorite;
    });
  }, [notes, search, subjectFilter, favoriteFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (note) => {
    setEditingId(note._id);
    setForm({
      title: note.title,
      subject: note.subject || "General",
      content: note.content,
      tags: (note.tags || []).join(", "),
      isFavorite: note.isFavorite || false,
    });
    setSelectedNote(null);
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const tags = form.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (tags.length > 20 || tags.some((tag) => tag.length > 30)) {
      setError("Maximum 20 tags are allowed, each up to 30 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        title: form.title.trim(),
        subject: form.subject.trim() || "General",
        content: form.content,
        tags,
        isFavorite: form.isFavorite,
      };

      if (editingId) {
        await api.patch(`/notes/${editingId}`, payload);
        setSuccess("Note updated successfully.");
      } else {
        await api.post("/notes", payload);
        setSuccess("Note created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadNotes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save note.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await api.delete(`/notes/${deleteId}`);
      setDeleteId(null);
      setSelectedNote(null);
      setSuccess("Note deleted successfully.");
      await loadNotes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete note.");
    } finally {
      setDeleting(false);
    }
  };

  const toggleFavorite = async (note) => {
    try {
      await api.patch(`/notes/${note._id}`, {
        isFavorite: !note.isFavorite,
      });
      await loadNotes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update favorite.");
    }
  };

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  const inputClass =
    "w-full min-w-0 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-text-primary outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10";

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
    setEditingId(null);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-5 pb-8 sm:space-y-7">
      {/* Header */}
      <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-[0.16em] text-primary">
            STUDY WORKSPACE
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            My Notes
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-text-secondary">
            Keep your ideas, class notes and important information organized.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover sm:w-auto"
        >
          <Plus size={19} />
          Create Note
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-danger/20 bg-danger-light p-3 text-sm text-danger sm:p-4">
          <span className="min-w-0 break-words">{error}</span>
          <button
            onClick={() => setError("")}
            className="shrink-0 rounded-lg p-1 hover:bg-danger/10"
            aria-label="Close error"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-text-secondary sm:text-sm">
              Total Notes
            </span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
              <FileText size={19} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-text-primary sm:text-3xl">
            {notes.length}
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-text-secondary sm:text-sm">
              Favorites
            </span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-danger-light text-danger">
              <Heart size={19} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-text-primary sm:text-3xl">
            {notes.filter((note) => note.isFavorite).length}
          </p>
        </div>

        <div className="col-span-2 min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:col-span-1 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-text-secondary sm:text-sm">
              Subjects
            </span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-info-light text-info">
              <BookOpen size={19} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-text-primary sm:text-3xl">
            {subjects.length - 1}
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="min-w-0 rounded-2xl border border-border bg-surface p-3 shadow-sm sm:p-4">
        <div className="flex min-w-0 flex-col gap-3 md:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes, content or tags..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 md:flex">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className={`${inputClass} min-w-0 md:w-44`}
            >
              {subjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>

            <button
              onClick={() => setFavoriteFilter(!favoriteFilter)}
              className={`flex min-w-0 items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition sm:px-4 ${
                favoriteFilter
                  ? "border-danger/20 bg-danger-light text-danger"
                  : "border-border bg-surface text-text-secondary hover:bg-page"
              }`}
            >
              <Star
                size={17}
                fill={favoriteFilter ? "currentColor" : "none"}
              />
              Favorites
            </button>
          </div>
        </div>
      </div>

      {/* Notes grid */}
      {filteredNotes.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface px-4 py-14 text-center shadow-sm sm:py-16">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary">
            <FileText size={26} />
          </div>
          <h3 className="mt-4 font-bold text-text-primary">
            {notes.length === 0 ? "No notes yet" : "No matching notes"}
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-text-secondary">
            {notes.length === 0
              ? "Create your first note to get started."
              : "Try changing your search or filters."}
          </p>
          {notes.length === 0 && (
            <button
              onClick={openCreate}
              className="mt-4 font-semibold text-primary hover:underline"
            >
              + Create your first note
            </button>
          )}
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 sm:gap-5">
          {filteredNotes.map((note) => (
            <div
              key={note._id}
              className="flex min-h-[235px] min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 shadow-sm transition hover:shadow-md sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="max-w-[80%] truncate rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
                  {note.subject || "General"}
                </span>
                <button
                  onClick={() => toggleFavorite(note)}
                  title="Toggle favorite"
                  aria-label="Toggle favorite"
                  className={`shrink-0 rounded-lg p-2 transition ${
                    note.isFavorite
                      ? "text-warning"
                      : "text-text-secondary hover:text-warning"
                  }`}
                >
                  <Star
                    size={19}
                    fill={note.isFavorite ? "currentColor" : "none"}
                  />
                </button>
              </div>

              <button
                onClick={() => setSelectedNote(note)}
                className="mt-3 min-w-0 text-left"
              >
                <h3 className="break-words text-base font-bold text-text-primary transition hover:text-primary sm:text-lg">
                  {note.title}
                </h3>
                <p className="mt-2 line-clamp-4 whitespace-pre-wrap break-words text-sm leading-6 text-text-secondary">
                  {note.content}
                </p>
              </button>

              <div className="mt-auto min-w-0 pt-5">
                {(note.tags || []).length > 0 && (
                  <div className="mb-4 flex flex-wrap gap-2">
                    {note.tags.map((tag, index) => (
                      <span
                        key={`${tag}-${index}`}
                        className="flex max-w-full items-center gap-1 rounded-md bg-page px-2 py-1 text-xs text-text-secondary"
                      >
                        <Tag size={11} className="shrink-0" />
                        <span className="break-all">{tag}</span>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="flex min-w-0 items-center gap-1.5 text-xs text-text-secondary">
                    <Clock size={13} className="shrink-0" />
                    <span className="truncate">{formatDate(note.updatedAt)}</span>
                  </span>
                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() => openEdit(note)}
                      className="rounded-lg p-2 text-text-secondary transition hover:bg-primary-light hover:text-primary"
                      title="Edit"
                      aria-label="Edit note"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => setDeleteId(note._id)}
                      className="rounded-lg p-2 text-text-secondary transition hover:bg-danger-light hover:text-danger"
                      title="Delete"
                      aria-label="Delete note"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-[2px] sm:p-5">
          <div className="my-auto max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-2xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-text-primary sm:text-xl">
                  {editingId ? "Edit Note" : "Create New Note"}
                </h2>
                <p className="mt-1 text-xs leading-5 text-text-secondary sm:text-sm">
                  Write down your thoughts and study notes.
                </p>
              </div>
              <button
                onClick={closeForm}
                className="shrink-0 rounded-lg p-2 text-text-secondary hover:bg-page"
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
                  Title *
                </label>
                <input
                  required
                  maxLength={150}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. JavaScript Fundamentals"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
                  Subject
                </label>
                <input
                  maxLength={100}
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="e.g. Programming"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
                  Content *
                </label>
                <textarea
                  required
                  maxLength={50000}
                  rows={8}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Write your notes here..."
                  className={`${inputClass} resize-y leading-6`}
                />
                <p className="mt-1 text-right text-xs text-text-secondary">
                  {form.content.length}/50000
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
                  Tags
                </label>
                <input
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  placeholder="javascript, basics, exam (comma separated)"
                  className={inputClass}
                />
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-page p-3">
                <input
                  type="checkbox"
                  checked={form.isFavorite}
                  onChange={(e) =>
                    setForm({ ...form, isFavorite: e.target.checked })
                  }
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <span className="text-sm font-medium text-text-primary">
                  Mark as favorite
                </span>
              </label>

              <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="w-full rounded-xl border border-border px-5 py-3 text-sm font-semibold text-text-secondary transition hover:bg-page disabled:opacity-60 sm:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60 sm:w-auto"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Note details */}
      {selectedNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-[2px] sm:p-5">
          <div className="my-auto max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-block max-w-full truncate rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
                  {selectedNote.subject || "General"}
                </span>
                <h2 className="mt-3 break-words text-xl font-bold text-text-primary sm:mt-4 sm:text-2xl">
                  {selectedNote.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedNote(null)}
                className="shrink-0 rounded-lg p-2 text-text-secondary hover:bg-page"
                aria-label="Close note details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 max-h-[45dvh] overflow-y-auto whitespace-pre-wrap break-words text-sm leading-7 text-text-secondary">
              {selectedNote.content}
            </div>

            {(selectedNote.tags || []).length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {selectedNote.tags.map((tag, index) => (
                  <span
                    key={`${tag}-${index}`}
                    className="max-w-full break-all rounded-md bg-page px-2 py-1 text-xs text-text-secondary"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
              <button
                onClick={() => openEdit(selectedNote)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover sm:w-auto"
              >
                <Pencil size={16} />
                Edit Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-2xl sm:p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-light text-danger">
              <Trash2 size={23} />
            </div>
            <h3 className="mt-4 text-center text-lg font-bold text-text-primary">
              Delete Note?
            </h3>
            <p className="mt-2 text-center text-sm leading-6 text-text-secondary">
              This note will be permanently deleted.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                disabled={deleting}
                className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold text-text-secondary hover:bg-page disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-xl bg-danger py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success popup */}
      {success && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 p-3 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 text-center shadow-2xl sm:p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-light text-success">
              <BookOpen size={24} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-text-primary">
              Success
            </h3>
            <p className="mt-2 text-sm text-text-secondary">{success}</p>
            <button
              onClick={() => setSuccess("")}
              className="mt-5 w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Notes;
