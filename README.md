# Meeting-App

A full-stack multi-tenant meeting platform built with Next.js, Express, and PostgreSQL.

## 🚀 Recent Updates & Fixes

### Backend (Express + TypeScript)
- **Render Deployment Fixes**: Moved `@types/*` and `typescript` from `devDependencies` to `dependencies` to ensure they are available during Render's production build step.
- **Automatic Migrations**: Integrated `db.migrate.latest()` into the server startup logic to ensure the database schema is always up to date on deployment.
- **TypeScript Strict Mode Resolution**:
    - Fixed "Could not find declaration file" errors by correcting `tsconfig.json` configurations.
    - Resolved `req.params` type mismatches for Express 5 compatibility.
    - Fixed method signature mismatches between services and repositories (added missing `trx` parameters).
- **Database Schema Updates**:
    - Added `monthly_price`, `currency`, and `icon_key` to subscription plans.
    - Updated repository queries to include new pricing and branding metadata.

### Frontend (Next.js)
- Integrated with the updated backend API structure.
- Enhanced stability for authenticated fetch calls.

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, TailwindCSS, Socket.io-client.
- **Backend**: Node.js, Express 5, Knex.js, PostgreSQL, Socket.io.
- **Authentication**: JWT-based custom auth system.
- **Infrastructure**: BullMQ (Background Jobs), Redis, Cloudinary (Media).

## 📂 Project Structure

```bash
├── backend/          # Express API server
│   ├── src/
│   │   ├── controllers/  # Request handlers
│   │   ├── db/           # Migrations and Seeds
│   │   ├── repositories/ # Database logic (Knex)
│   │   ├── services/     # Business logic
│   │   └── shared/       # Types and Utilities
├── frontend/         # Next.js Application
```

## ⚙️ Getting Started

### Prerequisites
- Node.js (v18+)
- PostgreSQL
- Redis

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   # Create a .env file based on .env.example
   npm run dev
   ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   # Create a .env.local file
   npm run dev
   ```

## 📄 API Documentation
The backend includes a Swagger UI for API exploration:
- **Development**: `http://localhost:5000/api-docs`
- **Production**: `https://<your-app>.onrender.com/api-docs`

## 🛡️ License
ISC