
import { useEffect, useRef, useState } from "react";
import {
  User,
  Code2,
  Globe,
  Plus,
  Pencil,
  Trash2,
  Save,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Award,
  GraduationCap,
  X,
  Camera,
} from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";

import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

const initialProfile = {
  name: "",
  email: "",
  bio: "",
  avatar: "",
  socialLinks: { github: "", linkedin: "", website: "" },
  skills: [],
  projects: [],
  achievements: [],
  certificates: [],
};

const getSafeUrl = (url) => {
  if (!url?.trim()) return "";
  const value = /^https?:\/\//i.test(url.trim())
    ? url.trim()
    : `https://${url.trim()}`;

  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol) ? value : "";
  } catch {
    return "";
  }
};

function EntrySection({
  title,
  description,
  items = [],
  fields,
  onChange,
  icon: Icon,
}) {
  const [editingIndex, setEditingIndex] = useState(null);
  const [form, setForm] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");

  const openAdd = () => {
    if (items.length >= 30) {
      setFormError("Maximum 30 entries allowed.");
      return;
    }
    setEditingIndex(null);
    setForm({});
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (item, index) => {
    setEditingIndex(index);
    setForm({
      ...item,
      technologies: Array.isArray(item.technologies)
        ? item.technologies.join(", ")
        : "",
      date: item.date ? String(item.date).slice(0, 10) : "",
      issueDate: item.issueDate
        ? String(item.issueDate).slice(0, 10)
        : "",
    });
    setFormError("");
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!form.title?.trim()) {
      setFormError("Title is required.");
      return;
    }

    const newItem = { ...form, title: form.title.trim() };

    if ("technologies" in newItem) {
      newItem.technologies = String(newItem.technologies || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
    }

    if (editingIndex !== null) {
      const updated = [...items];
      updated[editingIndex] = newItem;
      onChange(updated);
    } else {
      onChange([...items, newItem]);
    }

    setShowForm(false);
    setForm({});
    setEditingIndex(null);
    setFormError("");
  };

  const deleteItem = (index) => {
    if (!window.confirm(`Delete this ${title.toLowerCase()} entry?`)) return;
    onChange(items.filter((_, i) => i !== index));
  };

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#e6f4f2] p-2.5 text-[#087e78]">
            <Icon size={21} />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">{title}</h2>
            <p className="text-xs text-gray-400">{description}</p>
            <p className="mt-1 text-xs text-gray-400">
              {items.length}/30 added
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAdd}
          disabled={items.length >= 30}
          className="flex items-center gap-1.5 rounded-xl bg-[#087e78] px-3 py-2 text-sm font-semibold text-white hover:bg-[#066b66] disabled:opacity-50"
        >
          <Plus size={16} /> Add
        </button>
      </div>

      {showForm && (
        <div className="mb-5 space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-800">
              {editingIndex !== null ? `Edit ${title}` : `Add ${title}`}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-gray-400 hover:bg-gray-200"
            >
              <X size={18} />
            </button>
          </div>

          {fields.map((field) => (
            <div key={field.name}>
              <label className="mb-1.5 block text-sm font-medium text-gray-600">
                {field.label}
                {field.name === "title" && (
                  <span className="text-red-500"> *</span>
                )}
              </label>

              {field.type === "textarea" ? (
                <textarea
                  rows={3}
                  value={form[field.name] || ""}
                  onChange={(e) => {
                    setForm({ ...form, [field.name]: e.target.value });
                    setFormError("");
                  }}
                  placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#087e78]"
                />
              ) : (
                <input
                  type={field.type || "text"}
                  value={form[field.name] || ""}
                  onChange={(e) => {
                    setForm({ ...form, [field.name]: e.target.value });
                    setFormError("");
                  }}
                  placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#087e78]"
                />
              )}
            </div>
          ))}

          {formError && (
            <p className="text-sm text-red-600">{formError}</p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSubmit}
              className="rounded-xl bg-[#087e78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#066b66]"
            >
              {editingIndex !== null ? "Update" : "Add"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 py-8 text-center text-sm text-gray-400">
          No {title.toLowerCase()} added yet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, index) => (
            <div
              key={item._id || index}
              className="flex items-start justify-between gap-3 rounded-xl border border-gray-100 p-4"
            >
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-gray-800">
                  {item.title || "Untitled"}
                </h3>

                {item.issuer && (
                  <p className="mt-1 text-sm text-[#087e78]">{item.issuer}</p>
                )}

                {item.description && (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-500">
                    {item.description}
                  </p>
                )}

                {item.technologies?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.technologies.map((tech, i) => (
                      <span
                        key={i}
                        className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs text-gray-600"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}

                {(item.date || item.issueDate) && (
                  <p className="mt-2 text-xs text-gray-400">
                    {new Date(item.date || item.issueDate).toLocaleDateString()}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-3">
                  {item.githubUrl && getSafeUrl(item.githubUrl) && (
                    <a
                      href={getSafeUrl(item.githubUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-xs font-semibold text-[#087e78] hover:underline"
                    >
                      GitHub <ExternalLink size={12} />
                    </a>
                  )}
                  {item.liveUrl && getSafeUrl(item.liveUrl) && (
                    <a
                      href={getSafeUrl(item.liveUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-xs font-semibold text-[#087e78] hover:underline"
                    >
                      Live Project <ExternalLink size={12} />
                    </a>
                  )}
                  {item.credentialUrl && getSafeUrl(item.credentialUrl) && (
                    <a
                      href={getSafeUrl(item.credentialUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-xs font-semibold text-[#087e78] hover:underline"
                    >
                      View Certificate <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(item, index)}
                  className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-[#087e78]"
                >
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => deleteItem(index)}
                  className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Profile() {
  const { updateUser } = useAuth();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState(initialProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/users/me");
        const user = response.data.user || response.data.data || response.data;

        setProfile({
          ...initialProfile,
          ...user,
          socialLinks: {
            ...initialProfile.socialLinks,
            ...(user.socialLinks || {}),
          },
          skills: user.skills || [],
          projects: user.projects || [],
          achievements: user.achievements || [],
          certificates: user.certificates || [],
        });
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const updateField = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const updateSocialLink = (field, value) => {
    setProfile((prev) => ({
      ...prev,
      socialLinks: { ...prev.socialLinks, [field]: value },
    }));
  };

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Image size must be less than 2MB.");
      return;
    }

    setUploadingPhoto(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("avatar", file);

      const response = await api.post("/users/me/avatar", formData);
      const updatedUser = response.data.user || response.data.data || response.data;
      const newAvatar = updatedUser.avatar;

      if (!newAvatar) throw new Error("No avatar URL returned.");

      setProfile((prev) => ({ ...prev, avatar: newAvatar }));
      if (updateUser) updateUser({ ...updatedUser, avatar: newAvatar });
      setSuccess("Profile picture updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Photo upload failed.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        name: profile.name,
        bio: profile.bio,
        socialLinks: {
          github: profile.socialLinks.github.trim(),
          linkedin: profile.socialLinks.linkedin.trim(),
          website: profile.socialLinks.website.trim(),
        },
        skills: profile.skills,
        projects: profile.projects,
        achievements: profile.achievements.map((item) => ({
          ...item,
          date: item.date || null,
        })),
        certificates: profile.certificates.map((item) => ({
          ...item,
          issueDate: item.issueDate || null,
        })),
      };

      const response = await api.patch("/users/me", payload);
      const updatedUser = response.data.user || response.data.data || response.data;

      setProfile((prev) => ({
        ...prev,
        ...updatedUser,
        socialLinks: {
          ...prev.socialLinks,
          ...(updatedUser.socialLinks || {}),
        },
        projects: updatedUser.projects || payload.projects,
        achievements: updatedUser.achievements || payload.achievements,
        certificates: updatedUser.certificates || payload.certificates,
      }));

      if (updateUser) updateUser(updatedUser);
      setSuccess("Profile saved successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle className="animate-spin text-[#087e78]" size={32} />
      </div>
    );
  }

  const initials = profile.name ? profile.name.charAt(0).toUpperCase() : "U";
  const githubUrl = getSafeUrl(profile.socialLinks.github);
  const linkedinUrl = getSafeUrl(profile.socialLinks.linkedin);
  const websiteUrl = getSafeUrl(profile.socialLinks.website);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900">My Profile</h1>
        <p className="mt-2 text-sm text-gray-500">
          Manage your student profile, skills and achievements.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 size={18} /> {success}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Profile Photo */}
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#e6f4f2] text-3xl font-bold text-[#087e78]">
              {profile.avatar ? (
                <img
                  src={profile.avatar}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : initials}
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {profile.name || "Your Name"}
              </h2>
              <p className="mt-1 text-sm text-gray-500">{profile.email}</p>

              <div className="mt-3 flex items-center gap-3">
                {githubUrl && (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="GitHub"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-800 hover:border-[#087e78] hover:bg-[#e6f4f2]"
                  >
                    <FaGithub size={22} />
                  </a>
                )}
                {linkedinUrl && (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="LinkedIn"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-[#0A66C2] hover:border-[#087e78] hover:bg-[#e6f4f2]"
                  >
                    <FaLinkedin size={22} />
                  </a>
                )}
                {websiteUrl && (
                  <a
                    href={websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Website"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 hover:border-[#087e78] hover:bg-[#e6f4f2]"
                  >
                    <Globe size={22} />
                  </a>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoSelect}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="mt-3 flex items-center gap-2 rounded-xl border border-[#087e78] px-4 py-2 text-sm font-semibold text-[#087e78] hover:bg-[#e6f4f2] disabled:opacity-60"
              >
                {uploadingPhoto ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Camera size={16} />
                )}
                {uploadingPhoto ? "Uploading..." : "Change Photo"}
              </button>
              <p className="mt-2 text-xs text-gray-400">
                JPG, PNG or WEBP. Maximum 2MB.
              </p>
            </div>
          </div>
        </section>

        {/* Personal Information */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-[#e6f4f2] p-2.5 text-[#087e78]">
              <User size={21} />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Personal Information</h2>
              <p className="text-xs text-gray-400">Your basic profile details</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-600">
                Full Name
              </label>
              <input
                value={profile.name}
                onChange={(e) => updateField("name", e.target.value)}
                required
                maxLength={60}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-600">
                Email Address
              </label>
              <input
                value={profile.email}
                disabled
                className="w-full cursor-not-allowed rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-400"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-600">
                Bio
              </label>
              <textarea
                rows={4}
                maxLength={500}
                value={profile.bio}
                onChange={(e) => updateField("bio", e.target.value)}
                placeholder="Tell us about yourself, your interests and goals..."
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
              />
              <p className="mt-1 text-right text-xs text-gray-400">
                {profile.bio.length}/500
              </p>
            </div>
          </div>
        </section>

        {/* Skills */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-xl bg-[#e6f4f2] p-2.5 text-[#087e78]">
              <Code2 size={21} />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Skills</h2>
              <p className="text-xs text-gray-400">Add your technical and personal skills.</p>
            </div>
          </div>

          <input
            value={profile.skills.join(", ")}
            onChange={(e) =>
              updateField(
                "skills",
                e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
              )
            }
            placeholder="React, JavaScript, Node.js, MongoDB..."
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
          />
          <p className="mt-2 text-xs text-gray-400">Separate each skill with a comma.</p>

          <div className="mt-3 flex flex-wrap gap-2">
            {profile.skills.map((skill, index) => (
              <span
                key={`${skill}-${index}`}
                className="rounded-lg bg-[#e6f4f2] px-3 py-1.5 text-xs font-semibold text-[#087e78]"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>

        {/* Projects */}
        <EntrySection
          title="Projects"
          description="Showcase your work and personal projects."
          icon={Code2}
          items={profile.projects}
          onChange={(items) => updateField("projects", items)}
          fields={[
            { name: "title", label: "Project Title" },
            { name: "description", label: "Description", type: "textarea" },
            {
              name: "technologies",
              label: "Technologies",
              placeholder: "React, Node.js, MongoDB",
            },
            { name: "githubUrl", label: "GitHub URL", type: "url" },
            { name: "liveUrl", label: "Live Project URL", type: "url" },
          ]}
        />

        {/* Achievements */}
        <EntrySection
          title="Achievements"
          description="Add your academic and personal achievements."
          icon={Award}
          items={profile.achievements}
          onChange={(items) => updateField("achievements", items)}
          fields={[
            { name: "title", label: "Achievement Title" },
            { name: "issuer", label: "Organization / Issuer" },
            { name: "description", label: "Description", type: "textarea" },
            { name: "date", label: "Date", type: "date" },
          ]}
        />

        {/* Certificates */}
        <EntrySection
          title="Certificates"
          description="Show your courses and professional certificates."
          icon={GraduationCap}
          items={profile.certificates}
          onChange={(items) => updateField("certificates", items)}
          fields={[
            { name: "title", label: "Certificate Title" },
            { name: "issuer", label: "Issued By" },
            { name: "issueDate", label: "Issue Date", type: "date" },
            { name: "credentialUrl", label: "Certificate URL", type: "url" },
          ]}
        />

        {/* Social Links */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-[#e6f4f2] p-2.5 text-[#087e78]">
              <Globe size={21} />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Social Links</h2>
              <p className="text-xs text-gray-400">Add your social profiles and website.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-gray-600">
                <FaGithub size={18} /> GitHub URL
              </label>
              <input
                type="url"
                value={profile.socialLinks.github}
                onChange={(e) => updateSocialLink("github", e.target.value)}
                placeholder="https://github.com/username"
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-gray-600">
                <FaLinkedin size={18} /> LinkedIn URL
              </label>
              <input
                type="url"
                value={profile.socialLinks.linkedin}
                onChange={(e) => updateSocialLink("linkedin", e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-gray-600">
                <Globe size={17} /> Personal Website
              </label>
              <input
                type="url"
                value={profile.socialLinks.website}
                onChange={(e) => updateSocialLink("website", e.target.value)}
                placeholder="https://yourwebsite.com"
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
              />
            </div>
          </div>
        </section>

        {/* Main Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || uploadingPhoto}
            className="flex items-center gap-2 rounded-xl bg-[#087e78] px-6 py-3 font-semibold text-white hover:bg-[#066b66] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle size={18} className="animate-spin" />
            ) : (
              <Save size={18} />
            )}
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default Profile;
