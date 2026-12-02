# NutriPlan: personalised meal recommendation (graduation project)

```
frontend/        React 18 + Vite + Tailwind, served by nginx
backend/         Spring Boot 3 + MySQL + JWT login
mealRecommander/ Python recommender over ≈501,000 Food.com recipes
```

```
browser ──► web (nginx :3000) ──/api──► backend (Spring Boot) ──► recommender (Python)
                                               └──► db (MySQL)
```

## Run everything with Docker (recommended)

You only need **Docker Desktop** (Windows/Mac) or Docker Engine (Linux), with **≥ 4 GB memory** assigned to Docker.

### 1. Get the code

```powershell
git clone --recurse-submodules <this repository URL> nutriplan
cd nutriplan
```

### 2. Get the recipe data (pick ONE)

| Option | What to do | First start |
|---|---|---|
| **A. Ready-made index** (fastest) | Ask Bashar for `nutriplan-recipe-index.zip` and unzip it into `mealRecommander/` so you get `mealRecommander/artifacts/cards.parquet` etc. | ~10 s |
| **B. Original Kaggle data** | Download `recipes.parquet` (or `recipes.csv`) from [Food.com Recipes and Reviews](https://www.kaggle.com/datasets/irkaal/foodcom-recipes-and-reviews) into a folder named `data/` | ~5 min, needs ~3 GB RAM |
| **C. Quick demo** | Option B, plus `BUILD_LIMIT=20000` in `.env` (indexes only 20,000 recipes) | ~20 s |

With B or C the index is built automatically on the first start and kept in
`mealRecommander/artifacts/`, so later starts are instant. Delete that folder to rebuild.

### 3. Configure and start

```powershell
copy .env.example .env      # Mac/Linux: cp .env.example .env
# open .env and change the three passwords/secrets
docker compose up --build
```

Open **http://localhost:3000**, create an account and fill in the 3-step profile.

### Useful commands

```powershell
docker compose ps                     # status of the 4 services
docker compose logs -f backend        # follow one service's logs
docker compose down                   # stop (data is kept)
docker compose down -v                # stop AND delete the database
docker compose up --build backend     # rebuild one service after code changes
```

### Connect to the database

With Docker running, MySQL is open to your own computer only:

| Setting | Value |
|---|---|
| Host / port | `127.0.0.1` / `3307` |
| User | `nutriplan` (or `root`) |
| Password | `DB_PASSWORD` (or `DB_ROOT_PASSWORD`) from `.env` |
| Database | `nutriplan` |

Use MySQL Workbench / DBeaver with those settings, or the terminal (no client install needed):

```powershell
docker compose exec db mysql -u nutriplan -p nutriplan
```

Tables: `app_user`, `user_profile`, `user_like`, `meal_log`. Recipes are not in MySQL; they are
in `mealRecommander/artifacts/` (see the recommender README).

## Develop without Docker

Run the three parts separately (hot reload for the frontend):

```powershell
# 1. recommender (needs Python 3.11+)
cd mealRecommander
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
.venv\Scripts\python build_index.py --data-dir ..\data      # once
.venv\Scripts\python app.py                                 # :5000

# 2. backend (needs Java 17 + Maven). Without MySQL add: -Dspring-boot.run.profiles=h2
cd backend
mvn spring-boot:run                                         # :8080, reads backend/.env

# 3. frontend (needs Node 20+)
cd frontend
npm install
npm run dev                                                 # :5173, proxies /api to :8080
```

## Tests

```powershell
cd mealRecommander; .venv\Scripts\python -m pytest -q tests   # 9 tests
cd backend; mvn test                                          # 5 integration tests (H2, no MySQL needed)
cd frontend; npm run build
```

## Docs

* How the recommender works, and why the old approach was replaced: [mealRecommander/README.md](mealRecommander/README.md)
* Putting it online for a few euros a month: [DEPLOY.md](DEPLOY.md)
