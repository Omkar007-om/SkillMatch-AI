# Deploying SkillMatch AI on Render

SkillMatch AI includes a root [`render.yaml`](../render.yaml) Blueprint that provisions all three services on Render:

1. **`skillmatch-ai-ml`** — Python FastAPI ML Service (`ml-service/`)
2. **`skillmatch-ai-backend`** — Node.js Express Gateway (`backend/`)
3. **`skillmatch-ai-frontend`** — React + Vite Static Site (`frontend/`)

---

## Prerequisites

1. A free [Render](https://render.com) account connected to your GitHub (`Omkar007-om/SkillMatch-AI`).
2. A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (M0 Free Tier) because Render does not provide managed MongoDB:
   - Create an M0 cluster on MongoDB Atlas.
   - Under **Network Access**, allow `0.0.0.0/0` (required for Render dynamic outbound IPs).
   - Copy your connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/skillmatch_ai?retryWrites=true&w=majority`).

---

## Step-by-Step Blueprint Deployment

1. Open the Render Dashboard → **New +** → **Blueprint** (or visit `https://dashboard.render.com/blueprint/new?repo=https://github.com/Omkar007-om/SkillMatch-AI`).
2. Connect and select `Omkar007-om/SkillMatch-AI` (`main` branch). Render automatically detects `render.yaml`.
3. When prompted for `MONGODB_URI` on `skillmatch-ai-backend`, paste your MongoDB Atlas connection string.
4. Click **Apply**. Render will build and deploy:
   - `https://skillmatch-ai-ml.onrender.com/health`
   - `https://skillmatch-ai-backend.onrender.com/api/health`
   - `https://skillmatch-ai-frontend.onrender.com`
5. On first backend startup against an empty Atlas database, `ensureDemoSeeded()` automatically seeds the 8 demo jobs and demo accounts (`candidate@skillmatch.ai` / `Candidate@123` and `admin@skillmatch.ai` / `Admin@123`).

---

## Important Notes for Render Free Tier

- **Service URLs**: If Render assigns a suffix to `skillmatch-ai-ml` or `skillmatch-ai-backend` (for example, `skillmatch-ai-backend-xxxx.onrender.com`), update:
  - `ML_SERVICE_URL` on `skillmatch-ai-backend`
  - `VITE_API_URL` on `skillmatch-ai-frontend` (then trigger a manual redeploy of the static site since Vite bakes env vars at build time)
- **Cold Starts**: Free web services spin down after 15 minutes of inactivity. The first request after sleep can take ~30–50 seconds while FastAPI reloads `all-MiniLM-L6-v2` (`mlClient` uses a 60s timeout).
- **Memory Limit (512 MB)**: `render.yaml` installs CPU-only PyTorch (`download.pytorch.org/whl/cpu`) and sets `OMP_NUM_THREADS=1`, `TOKENIZERS_PARALLELISM=false`, and `MALLOC_ARENA_MAX=2` to minimize memory overhead. If PyTorch + MiniLM exceeds 512 MB under heavy load, upgrade `skillmatch-ai-ml` to the Starter (512 MB → 2 GB) plan.
- **Ephemeral Uploads**: Render's local filesystem is ephemeral on Free Tier; uploaded PDFs in `./uploads` are reset on redeploy/restart unless backed by object storage (e.g., S3/R2).
