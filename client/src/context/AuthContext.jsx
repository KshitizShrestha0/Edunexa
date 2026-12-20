
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  getCurrentUser,
  loginUser,
  registerUser,
  logoutUser,
} from "../services/authService";

import api from "../lib/api";

const AuthContext = createContext(null);

const extractUser = (response) => {
  return (
    response?.user ||
    response?.data?.user ||
    response?.data?.data ||
    response?.data ||
    response
  );
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const checkAuth = async () => {
      try {
        const response = await getCurrentUser();
        const currentUser = extractUser(response);

        if (mounted) {
          setUser(
            currentUser?._id || currentUser?.id
              ? currentUser
              : null
          );
        }
      } catch (error) {
        if (mounted) {
          setUser(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    checkAuth();

    return () => {
      mounted = false;
    };
  }, []);

  const login = async (credentials) => {
    const response = await loginUser(credentials);
    const loggedInUser = extractUser(response);

    if (!loggedInUser?.role) {
      throw new Error("User information missing from login response.");
    }

    setUser(loggedInUser);

    return {
      ...response,
      user: loggedInUser,
    };
  };

  const register = async (userData) => {
    return await registerUser(userData);
  };

  const updateUser = (updatedUser) => {
    setUser((currentUser) => {
      if (!currentUser) return updatedUser;

      return {
        ...currentUser,
        ...updatedUser,
      };
    });
  };

  // Logout
  const logout = async () => {
    try {
      await logoutUser();
    } catch (error) {
      console.error("Server logout failed:", error);
    } finally {
      // Clear local authentication immediately
      setUser(null);

      // Clear any cached user-related state if needed
      try {
        await api.post("/auth/logout");
      } catch {
        // Local logout remains effective even if the request fails
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
