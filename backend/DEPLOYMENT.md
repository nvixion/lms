# Deployment Guide — Nvixion LMS

This guide covers deploying **Nvixion LMS** across:
1. **Vercel** (`nvixion-lms-frontend`)
2. **Render (Dev)** (`nvixion-lms-backend`)
3. **cPanel Shared Hosting + MySQL (Production)** (`nvixion-lms-backend` via Phusion Passenger)

---

## 1. Vercel (`nvixion-lms-frontend`)

1. Import the `nvixion-lms-frontend` repository in [Vercel](https://vercel.com/).
2. Configure the frontend API base URL environment variable (e.g., `NEXT_PUBLIC_API_URL` or `VITE_API_URL`) to point to your backend `/api` URL:
   - **Dev**: `https://<your-render-service>.onrender.com/api`
   - **Production**: `https://api.<yourdomain>.com/api`
3. Deploy the project and copy the generated Vercel URL (e.g., `https://nvixion-lms.vercel.app`).
4. Add that URL to the backend's `FRONTEND_URL` environment variable so CORS permits requests from Vercel.

---

## 2. Render Dev (`nvixion-lms-backend`)

1. Create a new **Web Service** on [Render](https://render.com/) connected to `nvixion-lms-backend`.
2. Set the build and start commands:
   - **Build Command**:
     ```bash
     npm install && npx prisma generate && npx prisma db push
     ```
   - **Start Command**:
     ```bash
     npm start
     ```
3. Configure **Environment Variables** in the Render dashboard:
   - `NODE_ENV`: `development` (or `production`)
   - `DATABASE_URL`: `mysql://USER:PASSWORD@HOST:3306/DATABASE?connection_limit=5&pool_timeout=20`
   - `FRONTEND_URL`: `https://nvixion-lms.vercel.app` (supports comma-separated URLs)
   - `JWT_SECRET`: strong random secret
   - `JWT_REFRESH_SECRET`: strong random secret
   - `JWT_EXPIRES_IN`: `15m`
   - `JWT_REFRESH_EXPIRES_IN`: `7d`
   - `GOOGLE_CLIENT_ID`: *(optional)* Google OAuth Web Client ID
4. Render injects `PORT` automatically. Verify health at `GET https://<your-render-service>.onrender.com/api/health`.

---

## 3. cPanel Shared Hosting + MySQL (Production)

### A. Create the MySQL Database
1. Open **MySQL® Databases** in cPanel.
2. Create a new database (e.g., `cpaneluser_nvixion_lms`).
3. Create a database user and password, then grant **ALL PRIVILEGES** to that user on the database.
4. Construct your connection string with `connection_limit=5` to stay well within shared-hosting MySQL connection limits:
   ```env
   DATABASE_URL="mysql://cpaneluser_dbuser:YOUR_PASSWORD@localhost:3306/cpaneluser_nvixion_lms?connection_limit=5&pool_timeout=20"
   ```
   *(URL-encode any special characters in the password, such as `@`, `#`, `/`, or `%`.)*

### B. Configure Node.js App (Phusion Passenger)
1. Open **Setup Node.js App** in cPanel and click **Create Application**.
2. Set the following options:
   - **Node.js version**: `20.x` (minimum `18.x` required for Express 5 & Prisma 6)
   - **Application mode**: `Production`
   - **Application root**: path to your backend directory (e.g., `nvixion-lms-backend`)
   - **Application URL**: your API subdomain/domain (e.g., `api.yourdomain.com`)
   - **Application startup file**: `app.js` *(or `src/server.js` — `app.js` at the root re-exports `./src/server.js`)*
3. Add **Environment Variables** in the cPanel Node.js App interface (or in a `.env` file inside the application root):
   - `NODE_ENV=production`
   - `DATABASE_URL=mysql://cpaneluser_dbuser:YOUR_PASSWORD@localhost:3306/cpaneluser_nvixion_lms?connection_limit=5&pool_timeout=20`
   - `FRONTEND_URL=https://nvixion-lms.vercel.app`
   - `JWT_SECRET=your_production_jwt_secret`
   - `JWT_REFRESH_SECRET=your_production_refresh_secret`
   - `JWT_EXPIRES_IN=15m`
   - `JWT_REFRESH_EXPIRES_IN=7d`
   - `GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com` *(optional)*
   - *Do not hardcode `PORT`; Phusion Passenger manages the listening socket automatically.*

### C. Install Dependencies & Push MySQL Schema
1. Open cPanel **Terminal** (or SSH) and activate the Node.js virtual environment command displayed at the top of your **Setup Node.js App** page:
   ```bash
   source /home/<cpaneluser>/nodevenv/<app-root>/20/bin/activate && cd /home/<cpaneluser>/<app-root>
   ```
2. Install dependencies (including `devDependencies` so the `prisma` CLI is available):
   ```bash
   npm install --include=dev
   ```
3. Generate the Prisma Client and push the MySQL schema:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

### D. Restart Phusion Passenger
1. Click **Restart** in cPanel's **Setup Node.js App** dashboard, or trigger a Passenger restart from the terminal:
   ```bash
   mkdir -p tmp && touch tmp/restart.txt
   ```
2. Verify the deployment:
   ```bash
   curl https://api.yourdomain.com/api/health
   ```
   Expected response:
   ```json
   {
     "status": "ok",
     "uptime": 12.34,
     "timestamp": "2026-11-29T18:30:00.000Z",
     "database": "connected"
   }
   ```
