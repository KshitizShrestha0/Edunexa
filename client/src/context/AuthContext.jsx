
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

import socket from "../lib/socket";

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
  const [loggingOut, setLoggingOut] = useState(false);

  // Check existing login session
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
        console.error("Auth check failed:", error);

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

  // Connect Socket.IO when authenticated
  useEffect(() => {
    const userId = user?._id || user?.id;

    if (!userId) {
      socket.disconnect();
      return;
    }

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.disconnect();
    };
  }, [user?._id, user?.id]);

  // Login
  const login = async (credentials) => {
    const response = await loginUser(credentials);
    const loggedInUser = extractUser(response);

    if (!loggedInUser?.role) {
      throw new Error(
        "User information missing from login response."
      );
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

  // Update user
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
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logoutUser();
      console.log("Logout successful");
    } catch (error) {
      console.error(
        "Logout API failed:",
        error.response?.status,
        error.response?.data || error.message
      );

      throw error;
    } finally {
      setUser(null);
      socket.disconnect();
      setLoggingOut(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loggingOut,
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
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
