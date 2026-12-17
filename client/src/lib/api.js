
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

// Automatically fetch and attach CSRF token
api.interceptors.request.use(async (config) => {
  const method = (config.method || "get").toLowerCase();

  const protectedMethods = ["post", "put", "patch", "delete"];

  if (protectedMethods.includes(method)) {
    const csrfResponse = await axios.get(
      `${import.meta.env.VITE_API_URL}/auth/csrf-token`,
      { withCredentials: true }
    );

    config.headers = config.headers || {};
    config.headers["x-csrf-token"] = csrfResponse.data.csrfToken;
  }

  // Let the browser/Axios set the multipart boundary for FormData
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  } else if (config.data && !config.headers["Content-Type"]) {
    config.headers["Content-Type"] = "application/json";
  }

  return config;
});

export default api;
