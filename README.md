# Punch-In-Glow 🕒✨

A modern employee time-tracking system with HiBob integration, designed for tablet-based punch-in/punch-out interfaces.

## Features

- 🔄 **Automatic Employee Sync**: Fetches employee data from HiBob every 15 minutes
- ⏱️ **Smart Queue System**: Queues punch events and flushes them every minute
- 📊 **Real-time State Tracking**: Maintains accurate IN/OUT status for all employees
- 🔒 **Reliable**: Uses SQLite with WAL mode for concurrent access
- ✅ **Validated**: Request validation with Zod
- 🚀 **Modern Stack**: TypeScript, Express, Better-SQLite3

## Prerequisites

- Node.js 18+ (recommend using LTS version)
- HiBob API credentials

## Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment:**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your HiBob API credentials:

   ```env
   HIBOB_API_KEY=your_api_key_here
   HIBOB_SERVICE_USER_ID=your_service_user_id_here
   ```

3. **Run in development mode:**

   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   npm start
   ```

## API Endpoints

### Core Endpoints

- **GET `/health`** - Health check
- **GET `/api/employees`** - List all employees
- **GET `/api/employees-with-state`** - List employees with punch state
- **POST `/api/punch`** - Queue a punch event
  ```json
  {
    "employeeId": "employee-id-123"
  }
  ```

### Debug Endpoints

- **GET `/api/debug/queue`** - View pending punches in queue
- **GET `/api/debug/state`** - View all employee punch states

## Architecture

### Data Flow

1. **Employee Sync**: Fetches from HiBob API → Upserts to SQLite
2. **Punch Event**: Tablet POST → Queue in SQLite → Auto-flush every minute → Send to HiBob API
3. **State Management**: Tracks last action (IN/OUT) per employee

### Database Schema

- **employees**: Employee master data
- **punch_state**: Current punch state per employee
- **punch_queue**: Pending punches awaiting flush

### Queue System

Punches are queued immediately and flushed every minute to:

- Batch requests to HiBob API
- Handle temporary network issues
- Provide immediate feedback to users

## Environment Variables

| Variable                | Required | Default              | Description                  |
| ----------------------- | -------- | -------------------- | ---------------------------- |
| `PORT`                  | No       | `3000`               | Server port                  |
| `NODE_ENV`              | No       | `development`        | Environment mode             |
| `HIBOB_API_KEY`         | Yes      | -                    | HiBob API authentication key |
| `HIBOB_SERVICE_USER_ID` | Yes      | -                    | HiBob service user ID        |
| `DATABASE_PATH`         | No       | `./punch-in-glow.db` | SQLite database path         |

## Development

- **Type checking**: `npm run typecheck`
- **Watch mode**: `npm run dev`

## Production Deployment

1. Set environment variables
2. Build the project: `npm run build`
3. Run with process manager (PM2, systemd, etc.)
4. Consider:
   - Reverse proxy (nginx/caddy)
   - SSL/TLS certificates
   - Database backups
   - Log rotation

## License

MIT
