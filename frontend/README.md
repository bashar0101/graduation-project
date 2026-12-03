# NutriPlan frontend

React 18 + Vite + Tailwind CSS v4. Talks only to the Spring Boot backend.

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

The backend URL defaults to `http://localhost:8080/api`; override with `VITE_API_URL` in `.env.local`.

Pages: Sign in / Sign up · 3-step onboarding · Today (progress rings, daily plan, ideas per meal) ·
Discover (search 500k recipes) · Recipe (ingredients, steps, nutrition, similar) · Favourites · Profile.
