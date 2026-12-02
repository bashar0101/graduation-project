import axios from "axios";

const TOKEN_KEY = "nutriplan.token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** All calls go to the Spring Boot backend; it talks to the recommendation service itself. */
export const api = axios.create({
  // Same origin: nginx (Docker/production) or the Vite dev proxy forwards /api to the backend.
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && tokenStore.get()) {
      tokenStore.clear();
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(error);
  }
);

/** Human-readable message from any API error. */
export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error?.response) return "Can't reach the server. Is the backend running?";
  return error.response.data?.message || fallback;
}

export function fieldErrors(error) {
  return error?.response?.data?.fields || {};
}

/** Local calendar date (yyyy-mm-dd), so "today" matches the user's clock, not the server's. */
export function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const Recipes = {
  recommend: (body) => api.post("/recommendations", { date: today(), ...body }).then((r) => r.data),
  mealPlan: (seed) => api.post("/meal-plan", null, { params: { date: today(), seed } }).then((r) => r.data),
  search: (params) => api.get("/recipes/search", { params }).then((r) => r.data),
  get: (id) => api.get(`/recipes/${id}`).then((r) => r.data),
  similar: (id, n = 8) => api.get(`/recipes/${id}/similar`, { params: { n } }).then((r) => r.data.items),
  meta: () => api.get("/meta").then((r) => r.data),
};

export const Likes = {
  ids: () => api.get("/likes/ids").then((r) => r.data),
  list: () => api.get("/likes").then((r) => r.data),
  stats: () => api.get("/likes/stats").then((r) => r.data),
  add: (recipeId) => api.post("/likes", { recipeId }).then((r) => r.data),
  remove: (recipeId) => api.delete(`/likes/${recipeId}`),
};

export const Meals = {
  day: (date = today()) => api.get("/meals", { params: { date } }).then((r) => r.data),
  history: (days = 7) => api.get("/meals/history", { params: { to: today(), days } }).then((r) => r.data),
  add: (recipeId, slot, servings = 1) =>
    api.post("/meals", { recipeId, slot, servings, date: today() }).then((r) => r.data),
  remove: (id) => api.delete(`/meals/${id}`),
};

export const Profile = {
  get: () => api.get("/profile").then((r) => r.data),
  save: (p) => api.put("/profile", p).then((r) => r.data),
  needs: () => api.get("/needs").then((r) => r.data),
};
