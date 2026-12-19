# CareFlow AI — Smart Appointment Booking & Priority-Based Queue Management System

> **Google Cloud Hackathon Edition — Healthcare Track**  
> *"Smarter Appointments. Transparent Queues. Better Care."*

CareFlow AI is a full-stack healthcare web application designed to eliminate overcrowded clinic waiting rooms, prevent booking collisions, enforce deterministic clinical triage, and provide transparent live queue updates via Socket.IO.

---

## 🏥 Architecture & Tech Stack

```
   ┌──────────────────────────────────────────────────────────────┐
   │            CareFlow AI Responsive Frontend (Vite + React)     │
   │  • Patient Portal  • Reception Hub  • Doctor Consultation     │
   │  • Admin Console   • Waiting Room Digital Signage (TV Mode)   │
   └──────────────────────────────┬───────────────────────────────┘
                                  │ HTTP / WebSockets
                                  ▼
   ┌──────────────────────────────────────────────────────────────┐
   │             Express.js REST API & Socket.IO Gateway          │
   │  • Rate Limiting  • RBAC Middleware  • Centralized Errors     │
   │  • Deterministic Queue Engine  • Concurrency Collision Lock │
   └───────────────┬──────────────────────────────┬───────────────┘
                   │                              │
                   ▼                              ▼
   ┌───────────────────────────────┐  ┌───────────────────────────┐
   │    MongoDB Atlas / Database   │  │   Google Cloud Ecosystem  │
   │  • Users & RBAC Permissions   │  │  • Cloud Run Container    │
   │  • Appointments & Slots       │  │  • Secret Manager         │
   │  • Unified Queue & Visits     │  │  • Cloud Logging & Metrics│
   │  • Immutable Audit Logs       │  │  • Vertex AI (Gemini)     │
   └───────────────────────────────┘  └───────────────────────────┘
```

- **Frontend**: React 18, Vite, React Router 6, Tailwind CSS, Lucide React, Socket.IO Client, Axios, React Hot Toast.
- **Backend**: Node.js, Express, Socket.IO, Mongoose, bcryptjs, jsonwebtoken, express-validator, helmet, express-rate-limit.
- **Database**: MongoDB Atlas (or local MongoDB fallback).
- **Google Cloud Integrations**:
  - **Cloud Run**: Containerized backend API deployment binding to `0.0.0.0:${PORT}`.
  - **Artifact Registry**: Docker container image repository.
  - **Secret Manager**: Secure storage for JWT secrets and database URIs.
  - **Cloud Logging & Monitoring**: Health checks and structured error diagnosis.
  - **Vertex AI / Gemini (Optional)**: Patient healthcare navigation assistant for hospital departments, policies, and FAQs.

---

## 🔑 Pre-Configured Demo Accounts

For demonstration and testing, use the **1-Click Login buttons** on the sign-in page or the following credentials:

| Role | Email | Password | Primary Capabilities |
| :--- | :--- | :--- | :--- |
| **👑 Admin** | `admin@careflow.com` | `AdminPassword123!` | Operational analytics, staff provisioning, queue policies, audit trail |
| **💼 Receptionist** | `receptionist@careflow.com` | `ReceptionPassword123!` | Check-in arrived patients, register walk-ins, issue tokens (`W-XXX`) |
| **🩺 Doctor (Med)** | `dr.chen@careflow.com` | `DoctorPassword123!` | Call patient, start/complete consultation, clinical priority override |
| **🩺 Doctor (Card)** | `dr.sarah@careflow.com` | `DoctorPassword123!` | Cardiology appointments and station consultations |
| **👤 Patient 1** | `john.doe@example.com` | `PatientPassword123!` | Book appointments, self check-in, real-time live queue ticket tracker |
| **👤 Patient 2** | `jane.smith@example.com` | `PatientPassword123!` | Walk-in patient record with active Urgent triage ticket |

---

## 🚀 Quick Start Guide (Local Setup)

### 1. Prerequisites
- **Node.js** v18+ installed.
- **MongoDB** running locally on port 27017 or a **MongoDB Atlas** cluster connection string.

### 2. Environment Configuration
Create or inspect `.env` in `server/`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/careflow_ai
JWT_SECRET=careflow-super-secret-jwt-key-2026-replace-in-production
JWT_EXPIRES_IN=24h
CLIENT_URL=http://localhost:5173

# Optional: Google Cloud Vertex AI
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Seed Database with Demonstration Records
Populate medical departments, schedules, doctors, and active queue entries:
```bash
cd server
npm run seed
```

### 4. Run Automated Acceptance Test Suite
Execute the built-in integration test suite verifying authentication, booking collision prevention, role permissions, and audit logs:
```bash
cd server
node tests/run-tests.js
```
*(Result: 19 Tests Passed, 0 Failed)*

### 5. Launch the Full-Stack Application
Start both backend and frontend servers:

**Terminal 1 (Backend Server)**:
```bash
cd server
npm start
# Server listens at http://localhost:5000
```

**Terminal 2 (Frontend Client)**:
```bash
cd client
npm run dev
# Frontend runs at http://localhost:5173
```

Open your browser to: **`http://localhost:5173`**

---

## 🎯 Core Features & Clinical Governance

### 1. Online Appointment Booking with Collision Prevention
- Doctors have weekly schedules and configurable slot durations (e.g. 20 mins).
- Available slots are calculated dynamically on the server:
  - `GET /api/doctors/:id/slots?date=YYYY-MM-DD`
- Atomic uniqueness constraint index on `{ doctorId: 1, appointmentDate: 1, startTime: 1 }` strictly rejects simultaneous booking attempts with HTTP 409 Conflict.

### 2. Front-Desk Walk-In Registration
- Arriving patients without an existing booking can be looked up or registered on the fly.
- Unique token numbers are generated sequentially (`W-001`, `W-002`) and linked to an active visit in MongoDB.

### 3. Priority-Based Deterministic Queue Ordering
The queue engine orders waiting patients deterministically:
1. **Emergency**: Displayed with prominent alert instructions. Normal queue algorithms bypass emergency assessment.
2. **Urgent**: Priority is strictly restricted to authorized clinical staff (`doctor` or `admin`). Requires a clinical justification (e.g. acute dyspnea) which is recorded in the immutable audit log.
3. **Standard**: Fair balance between scheduled appointments and walk-in arrivals with dynamic wait estimation.

### 4. Live Queue Tracking & Digital Signage (Socket.IO)
- **Patient Tracker**: Shows live token, current position in line, estimated wait time, and doctor suite room.
- **Waiting Room TV Signage (`/public-queue`)**: Digital display board showing the currently called token, audible announcements, and up-next queue.
- **Physician Station**: Real-time consultation controls (Call Patient ➔ Start Consultation ➔ Complete Consultation).

---

## ☁️ Google Cloud Deployment Guide

### Deploying the Backend API to Google Cloud Run

#### Step 1: Set Google Cloud Project & Enable APIs
```bash
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
```

#### Step 2: Build and Push Docker Container to Artifact Registry
```bash
# Create Artifact Registry repository
gcloud artifacts repositories create careflow-repo \
    --repository-format=docker \
    --location=us-central1 \
    --description="CareFlow AI Container Images"

# Build image using Cloud Build
gcloud builds submit --tag us-central1-docker.pkg.dev/YOUR_PROJECT_ID/careflow-repo/careflow-server:latest .
```

#### Step 3: Configure Secrets in Secret Manager
```bash
echo -n "mongodb+srv://user:pass@cluster.mongodb.net/careflow_ai" | \
    gcloud secrets create MONGODB_URI --data-file=-

echo -n "super-secure-production-jwt-secret" | \
    gcloud secrets create JWT_SECRET --data-file=-
```

#### Step 4: Deploy Container to Cloud Run
```bash
gcloud run deploy careflow-api \
    --image us-central1-docker.pkg.dev/YOUR_PROJECT_ID/careflow-repo/careflow-server:latest \
    --platform managed \
    --region us-central1 \
    --allow-unauthenticated \
    --port 8080 \
    --set-secrets=MONGODB_URI=MONGODB_URI:latest,JWT_SECRET=JWT_SECRET:latest \
    --set-env-vars=NODE_ENV=production,CLIENT_URL=https://your-frontend-domain.web.app
```

---

## 🔒 Security & Safety Summary

- **No Public Role Escalation**: Public registration strictly provisions `patient` accounts. Staff accounts require administrative credentials.
- **Clinical Safety Guardrail**: AI is never permitted to make clinical decisions or autonomous triage ranking.
- **Audit Logging**: Important clinical priority changes and administrative operations are recorded in MongoDB [AuditLog](file:///f:/GoogleHackathon/server/src/models/AuditLog.js).
