
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  GraduationCap,
  Eye,
  EyeOff,
  UserRound,
  BookOpen,
} from "lucide-react";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register(formData);

      navigate("/login", {
        state: {
          message:
            "Registration successful! Your account is pending Admin approval. You can sign in after your account is approved.",
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f9f8] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-8 shadow-xl shadow-gray-200/50 sm:p-10">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#087e78] text-white">
            <GraduationCap size={30} />
          </div>

          <h1 className="mt-5 text-3xl font-extrabold">
            Create Account
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Join Edunexa and manage your learning.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Account Role */}
          <div>
            <label className="mb-3 block text-sm font-semibold">
              Select Account Type
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  setFormData({ ...formData, role: "student" })
                }
                className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-sm font-semibold transition ${
                  formData.role === "student"
                    ? "border-[#087e78] bg-[#e6f4f2] text-[#087e78]"
                    : "border-gray-200 text-gray-500 hover:border-gray-300"
                }`}
              >
                <BookOpen size={19} />
                Student
              </button>

              <button
                type="button"
                onClick={() =>
                  setFormData({ ...formData, role: "teacher" })
                }
                className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-sm font-semibold transition ${
                  formData.role === "teacher"
                    ? "border-[#087e78] bg-[#e6f4f2] text-[#087e78]"
                    : "border-gray-200 text-gray-500 hover:border-gray-300"
                }`}
              >
                <UserRound size={19} />
                Teacher
              </button>
            </div>

            <p className="mt-2 text-xs text-gray-400">
              Your account requires Admin approval before login.
            </p>
          </div>

          {/* Full Name */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Full Name
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your full name"
              minLength={2}
              maxLength={60}
              required
              className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none transition focus:border-[#087e78] focus:ring-2 focus:ring-[#087e78]/10"
            />
          </div>

          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Email Address
            </label>

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              maxLength={254}
              required
              className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none transition focus:border-[#087e78] focus:ring-2 focus:ring-[#087e78]/10"
            />
          </div>

          {/* Password */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a password"
                minLength={8}
                required
                className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-12 outline-none transition focus:border-[#087e78] focus:ring-2 focus:ring-[#087e78]/10"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                {showPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>

            <p className="mt-2 text-xs text-gray-400">
              Minimum 8 characters.
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#087e78] py-3.5 font-bold text-white transition hover:bg-[#06635f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-gray-500">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-bold text-[#087e78] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
