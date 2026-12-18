# IncidentFlow

IncidentFlow is a role-based incident and ticket management web application where users can report incidents, developers can investigate and resolve assigned incidents, and administrators can manage tickets, assignments, and team members.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS (JavaScript)
- **Backend:** Node.js, Express, Mongoose (ES Modules)
- **Database:** MongoDB Atlas

## Project Structure

```text
IncidentFlow/
  client/          # React + Vite + Tailwind CSS frontend
    src/
      assets/
      components/
      context/
      pages/
      services/
      utils/
      App.jsx
      index.css
      main.jsx
  server/          # Express + Mongoose backend API
    src/
      config/
      controllers/
      middleware/
      models/
      routes/
      utils/
      app.js
      server.js
    .env.example
    package.json
  .gitignore
  README.md
```

## Getting Started

### Prerequisites

- Node.js (v20+ recommended)
- npm
- A MongoDB Atlas connection string

### 1. Backend Setup

```bash
cd server
npm install
```

Copy `server/.env.example` to `server/.env` (if not already present) and configure your environment variables:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Start the backend server:

```bash
# Development (Node watch mode)
npm run dev

# Production
npm start
```

Verify the API health endpoint at `GET http://localhost:5000/api/health`.

### 2. Frontend Setup

```bash
cd client
npm install
npm run dev
```

The frontend development server runs at `http://localhost:5173`.
