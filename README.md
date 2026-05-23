# Voice Agent Lab for Operators

An all-in-one workspace designed for operators to configure, test, and monitor voice agents in real-time. This project provides a robust interface to manage system prompts, simulate voice interactions via browser-native STT/TTS, and monitor performance latency in a clean, edge-to-edge dashboard.

## Tech Stack

- **Frontend**: Next.js (App Router, TypeScript)
- **Styling**: Tailwind CSS (Dark Mode optimized)
- **Database ORM**: Prisma Client
- **Database Engine**: PostgreSQL
- **LLM Engine**: Groq SDK (`llama-3.1-8b-instant`)
- **Testing Suite**: Playwright (E2E Testing)

---

## Local Setup & Installation Instructions

Follow these steps to run the Voice Agent Lab locally.

### Step 1: Clone and Install
Clone the repository to your local machine and install the dependencies:
```bash
git clone <repository_url>
cd tvaram-voice-agent-lab
npm install
```

### Step 2: Configure Environment Variables
Create a `.env` file in the root directory. You will need a PostgreSQL connection string and a Groq API key:
```env
# .env

# Your PostgreSQL database connection string
DATABASE_URL="postgresql://user:password@localhost:5432/voice_agent_lab"

# Your Groq API key for LLM inference
GROQ_API_KEY="gsk_your_groq_api_key_here"
```

### Step 3: Database Sync
Sync the Prisma schema to your local database to create the necessary tables:
```bash
npx prisma db push
```

### Step 4: Run the Development Server
Start the Next.js application:
```bash
npm run dev
```
Navigate to `http://localhost:3000` to view the application.

### Step 5: Run Playwright Tests
To validate the application using our end-to-end testing suite:
```bash
# Run tests headlessly
npx playwright test

# Run tests in UI mode
npx playwright test --ui
```

---

## Architecture & Technical Trade-offs

### Real-Time Transport: SSE vs. WebSockets
**Decision**: We chose **Server-Sent Events (SSE)** via Next.js streaming over WebSockets.
**Trade-off Rationale**: While WebSockets provide full duplex communication, they require managing persistent stateful connections and scaling connection pools, which introduces significant infrastructure overhead in serverless environments (like Vercel). Since our architecture primarily requires one-way text streaming from the LLM back to the client, SSE offers a much simpler, highly efficient, and stateless transport layer that integrates natively with the `ReadableStream` API.

### Voice Pipeline Simulation: Web Speech API vs. External Paid Providers
**Decision**: We utilized the browser-native **Web Speech API** (`webkitSpeechRecognition` for STT and `speechSynthesis` for TTS).
**Trade-off Rationale**: Integrating external paid APIs (like Deepgram or ElevenLabs) introduces network latency round-trips and API costs. By offloading STT and TTS orchestration directly to the client's browser, we achieved a zero-latency, cost-free interactive voice prototype. This perfectly satisfies the pipeline orchestration constraints and allows operators to immediately test conversational logic without relying on external keys or dealing with complicated audio byte buffering.

---

## Database Schema Model

The PostgreSQL database is managed via Prisma. The schema is designed with clear relationship boundaries to ensure concurrency isolation across agent configurations and specific session interactions.

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client"
  output   = "../app/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model Agent {
  id             String    @id @default(cuid())
  name           String
  system_prompt  String    @db.Text
  created_at     DateTime  @default(now())
  sessions       Session[]

  @@map("agents")
}

model Session {
  id              String             @id @default(cuid())
  agent_id        String
  agent           Agent              @relation(fields: [agent_id], references: [id], onDelete: Cascade)
  status          String             @default("active")
  started_at      DateTime           @default(now())
  ended_at        DateTime?
  interaction_logs InteractionLog[]

  @@map("sessions")
}

model InteractionLog {
  id          String    @id @default(cuid())
  session_id  String
  session     Session   @relation(fields: [session_id], references: [id], onDelete: Cascade)
  role        String
  content     String    @db.Text
  latency_ms  Int
  created_at  DateTime  @default(now())

  @@map("interaction_logs")
}
```

---

## Testing & Observability

- **End-to-End Testing (E2E)**: The repository integrates **Playwright** to ensure critical workflows (like Agent creation and configuration) function predictably across Chromium, Firefox, and WebKit. Tests are explicitly designed to handle UI states deterministically, bypassing strict-mode race conditions on parallel runs.
- **Latency Monitoring**: Time-to-First-Token (TTFT) and full response generation latencies are calculated directly at the router level during the Groq API call execution. These metrics are pushed into the `InteractionLog` table (`latency_ms`) and are visualized in real-time on the main Dashboard chart to give operators immediate observability into system degradation.
