import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

// Auto-refresh access token on 401
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401 && !err.config._retry) {
      err.config._retry = true;
      try {
        await api.post("/auth/refresh-token");
        return api(err.config);
      } catch {
        // Refresh failed — let the 401 propagate
      }
    }
    return Promise.reject(err);
  }
);

export default api;
