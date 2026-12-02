# Deploying NutriPlan cheaply

## What the app needs

Measured with `docker stats` while running:

| Service | RAM |
|---|---|
| MySQL | ~450 MB |
| Recommender (Python, 501k recipes in memory) | ~460 MB |
| Backend (Spring Boot) | ~300 MB |
| nginx + Caddy | ~30 MB |
| **Total** | **≈ 1.3 GB** |

Disk: ~1 GB for the recipe index, ~1 GB for images, plus the database.
**Building** the index needs ~3 GB RAM for a few minutes, so build it on your own PC and upload it
(step 4) instead of building it on a small server.

## Recommended: one small VPS + Docker Compose

Everything runs on one virtual server with the same `docker compose` setup you use locally, plus
Caddy for free automatic HTTPS. It is the cheapest option because the recommender keeps
~500 MB in memory all the time; "free" platform tiers (Render, Railway, Fly.io free plans…) either
sleep, cap RAM below that, or charge per GB of RAM, and you would also pay for a managed MySQL.

| Option | Specs | Price (check the provider's page) | Notes |
|---|---|---|---|
| **Hetzner Cloud CX23** | 2 vCPU, 4 GB RAM, 40 GB | ≈ €6/month (+VAT) | Best value. Hourly billing: delete it after the presentation and pay cents. |
| Oracle Cloud Always Free (Arm) | 2 OCPU / 12 GB (was 4/24) | €0 | Free but needs a card at signup, capacity is often "out of stock", and an idle free VM can be reclaimed. All images used here run on Arm. |
| DigitalOcean / Vultr / Linode | 2 GB RAM | ≈ $12/month | Works (add 2 GB swap); costs about twice as much. |
| GitHub Student Developer Pack | credits (e.g. DigitalOcean) | €0 for a while | If your team has student accounts. |

A domain is optional: use `<your-server-ip>.sslip.io` for a free HTTPS-capable name, or buy one
(~€10/year).

## Step by step (Hetzner, Ubuntu 24.04)

**1. Create the server.** Hetzner Cloud → Add server → Ubuntu 24.04 → CX23 → add your SSH key.

**2. Install Docker** (on the server):

```bash
ssh root@SERVER_IP
curl -fsSL https://get.docker.com | sh
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
```

**3. Get the code** (on the server):

```bash
git clone --recurse-submodules <this repository URL> /opt/nutriplan
cd /opt/nutriplan
cp .env.example .env
nano .env    # strong passwords, JWT_SECRET, and DOMAIN=your-domain or SERVER_IP.sslip.io
```

**4. Upload the recipe index** (from your PC, PowerShell):

```powershell
scp nutriplan-recipe-index.zip root@SERVER_IP:/opt/nutriplan/
```

then on the server: `apt install -y unzip && unzip nutriplan-recipe-index.zip -d mealRecommander/`

**5. Start with HTTPS:**

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

Open `https://DOMAIN`. Caddy gets the certificate automatically (the domain's DNS must point at
the server; `sslip.io` names do this by themselves).

**6. Update later:**

```bash
cd /opt/nutriplan && git pull --recurse-submodules
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

**Backups:** `docker compose exec db sh -c 'mysqldump -u root -p"$MYSQL_ROOT_PASSWORD" nutriplan' > backup.sql`.
Hetzner snapshots (~€0.01/GB/month) are the easy alternative.

## Before it is public

* Use long random values for `DB_PASSWORD`, `DB_ROOT_PASSWORD` and `JWT_SECRET` (never the examples).
* MySQL is not exposed to the internet (no `ports:` on `db`), and neither are the backend or
  recommender; only Caddy listens on 80/443.
* Rotate the MySQL and Gmail passwords that are in the old git history of the backend repository.
