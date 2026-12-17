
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

      const matchesFavorite =
        !favoriteFilter || note.isFavorite;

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
          <p className="text-sm font-semibold text-[#087e78]">STUDY WORKSPACE</p>
          <h1 className="mt-1 text-3xl font-bold text-gray-900">My Notes</h1>
          <p className="mt-2 text-sm text-gray-500">
            Keep your ideas, class notes and important information organized.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#087e78] px-5 py-3 font-semibold text-white hover:bg-[#06635f]"
        >
          <Plus size={19} />
          Create Note
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button onClick={() => setError("")}><X size={18} /></button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-sm">Total Notes</span>
            <FileText size={21} className="text-[#087e78]" />
          </div>
          <p className="mt-3 text-3xl font-bold text-gray-900">{notes.length}</p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-sm">Favorites</span>
            <Heart size={21} className="text-pink-500" />
          </div>
          <p className="mt-3 text-3xl font-bold text-gray-900">
            {notes.filter((note) => note.isFavorite).length}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-sm">Subjects</span>
            <BookOpen size={21} className="text-blue-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-gray-900">
            {subjects.length - 1}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:flex-row">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, content or tags..."
            className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-[#087e78]"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#087e78]"
        >
          {subjects.map((subject) => (
            <option key={subject} value={subject}>{subject}</option>
          ))}
        </select>

        <button
          onClick={() => setFavoriteFilter(!favoriteFilter)}
          className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${
            favoriteFilter
              ? "border-pink-200 bg-pink-50 text-pink-600"
              : "border-gray-200 text-gray-600 hover:bg-gray-50"
          }`}
        >
          <Star size={17} fill={favoriteFilter ? "currentColor" : "none"} />
          Favorites
        </button>
      </div>

      {filteredNotes.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white py-16 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e6f4f2] text-[#087e78]">
            <FileText size={26} />
          </div>
          <h3 className="mt-4 font-bold text-gray-900">
            {notes.length === 0 ? "No notes yet" : "No matching notes"}
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            {notes.length === 0
              ? "Create your first note to get started."
              : "Try changing your search or filters."}
          </p>
          {notes.length === 0 && (
            <button onClick={openCreate} className="mt-4 font-semibold text-[#087e78] hover:underline">
              + Create your first note
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredNotes.map((note) => (
            <div
              key={note._id}
              className="flex min-h-[245px] flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="rounded-full bg-[#e6f4f2] px-3 py-1 text-xs font-semibold text-[#087e78]">
                  {note.subject || "General"}
                </span>
                <button
                  onClick={() => toggleFavorite(note)}
                  title="Toggle favorite"
                  className={`rounded-lg p-2 ${
                    note.isFavorite ? "text-amber-500" : "text-gray-300 hover:text-amber-500"
                  }`}
                >
                  <Star size={19} fill={note.isFavorite ? "currentColor" : "none"} />
                </button>
              </div>

              <button
                onClick={() => setSelectedNote(note)}
                className="mt-4 text-left"
              >
                <h3 className="line-clamp-1 text-lg font-bold text-gray-900 hover:text-[#087e78]">
                  {note.title}
                </h3>
                <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm leading-6 text-gray-500">
                  {note.content}
                </p>
              </button>

              <div className="mt-auto pt-5">
                {(note.tags || []).length > 0 && (
                  <div className="mb-4 flex flex-wrap gap-2">
                    {note.tags.map((tag, index) => (
                      <span key={`${tag}-${index}`} className="flex items-center gap-1 rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-600">
                        <Tag size={11} /> {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                  <span className="flex items-center gap-1.5 text-xs text-gray-400">
                    <Clock size={13} />
                    {formatDate(note.updatedAt)}
                  </span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(note)}
                      className="rounded-lg p-2 text-gray-500 hover:bg-[#e6f4f2] hover:text-[#087e78]"
                      title="Edit"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => setDeleteId(note._id)}
                      className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                      title="Delete"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingId ? "Edit Note" : "Create New Note"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">Write down your thoughts and study notes.</p>
              </div>
              <button onClick={() => setShowForm(false)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">Title *</label>
                <input
                  required
                  maxLength={150}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. JavaScript Fundamentals"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">Subject</label>
                <input
                  maxLength={100}
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="e.g. Programming"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">Content *</label>
                <textarea
                  required
                  maxLength={50000}
                  rows={9}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Write your notes here..."
                  className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm leading-6 outline-none focus:border-[#087e78]"
                />
                <p className="mt-1 text-right text-xs text-gray-400">
                  {form.content.length}/50000
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">Tags</label>
                <input
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  placeholder="javascript, basics, exam (comma separated)"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-gray-50 p-3">
                <input
                  type="checkbox"
                  checked={form.isFavorite}
                  onChange={(e) => setForm({ ...form, isFavorite: e.target.checked })}
                  className="h-4 w-4 accent-[#087e78]"
                />
                <span className="text-sm font-medium text-gray-700">Mark as favorite</span>
              </label>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#087e78] px-6 py-3 text-sm font-semibold text-white hover:bg-[#06635f] disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Create Note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Note details */}
      {selectedNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#e6f4f2] px-3 py-1 text-xs font-semibold text-[#087e78]">
                  {selectedNote.subject || "General"}
                </span>
                <h2 className="mt-4 text-2xl font-bold text-gray-900">{selectedNote.title}</h2>
              </div>
              <button onClick={() => setSelectedNote(null)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <div className="mt-5 max-h-[50vh] overflow-y-auto whitespace-pre-wrap text-sm leading-7 text-gray-700">
              {selectedNote.content}
            </div>
            {(selectedNote.tags || []).length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {selectedNote.tags.map((tag, index) => (
                  <span key={`${tag}-${index}`} className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-600">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-4">
              <button onClick={() => openEdit(selectedNote)} className="flex items-center gap-2 rounded-xl bg-[#087e78] px-4 py-2.5 text-sm font-semibold text-white">
                <Pencil size={16} /> Edit Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={23} />
            </div>
            <h3 className="mt-4 text-center text-lg font-bold text-gray-900">Delete Note?</h3>
            <p className="mt-2 text-center text-sm text-gray-500">
              This note will be permanently deleted.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success popup */}
      {success && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e6f4f2] text-[#087e78]">
              <BookOpen size={24} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-gray-900">Success</h3>
            <p className="mt-2 text-sm text-gray-500">{success}</p>
            <button
              onClick={() => setSuccess("")}
              className="mt-5 w-full rounded-xl bg-[#087e78] py-3 text-sm font-semibold text-white hover:bg-[#06635f]"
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
