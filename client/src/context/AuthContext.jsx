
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

const AuthContext = createContext(null);

// Handle different API response structures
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

  // Check existing session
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
      } catch {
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

  // Login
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

  // Register
  const register = async (userData) => {
    return await registerUser(userData);
  };

  // Update user profile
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
    } finally {
      setUser(null);
    };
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
