# SignOff AI — AI Freelancing Platform with Milestone Approval and Payment Tracking

**Module:** PUSL2019 Information Management & Retrieval  
**Report Title:** SignOff AI — AI Freelancing Platform with Milestone Approval and Payment Tracking

## Project Structure

- `sql/` — Complete SQL Server (T-SQL) deliverables for SSMS & PUSL2019 report:
  - `01_create_tables.sql` — 17 normalized (3NF) tables with PK, FK, UNIQUE, and CHECK constraints
  - `02_views_udfs_triggers_procs.sql` — 2 Triggers, 2 UDFs, 2 Views, and 2 Stored Procedures
  - `03_seed_data.sql` — 10+ meaningful sample records across core tables + Warehouse Product Counting demo data
  - `04_verification_and_demo_queries.sql` — Live walkthrough & negative constraint tests
- `server/` — Node.js + Express REST API backed by `node:sqlite` (`signoff_ai.sqlite`) with SQLite tables and application logic for the local demo. Execute the T-SQL objects separately in SQL Server
- `client/` — React + Vite + Tailwind CSS frontend implementing all 10 required pages and the **Milestone Review Timeline**

## Running Locally

Use Node.js 22.13 or later. Install the locked dependencies the first time you run each folder.

Start the backend API (port `4000`):
```powershell
cd server
npm.cmd ci
npm.cmd start
```

Start the frontend UI (port `5173`):
```powershell
cd client
npm.cmd ci
npm.cmd run dev
```

After installing dependencies, you can also run `./start.ps1` from the project root. Open http://localhost:5173.

If Vite cannot read parent directories in a sandbox, run `npm.cmd run build -- --configLoader runner` and then `npm.cmd run preview -- --configLoader runner` from the client folder. Keep the API running.

For the SQL Server screenshots, run scripts 01 through 04 in order against a disposable coursework database. Script 01 recreates the SignOffAI tables, and script 04 advances the warehouse demo. The web app runs separately on SQLite.

When a freelancer quotes a different price, the app allocates that quote proportionally across the planned milestones. Explicit milestone amounts must add up to the quote, and acceptance validates the total again.

## Live Demo Walkthrough ("Warehouse Product Counting from Photos")

1. Open **Compare Proposals** (`/projects/1/proposals`) as **Amaya Wickramasinghe (Client)**.
2. Click **Accept Proposal** for **Kavindu Perera** (LKR 20,000: Prototype 5,000 · Testing 8,000 · Handover 7,000).
3. Switch user (top-right dropdown) to **Kavindu Perera (Freelancer)** and open **Testing (M2)** in **Project Workspace**.
4. Submit **Version 1** with metric `15/20 correct counts`.
5. Switch back to **Amaya (Client)**, click **Request Revision**, and enter `"Overlapping products were missed"`.
6. Switch to **Kavindu (Freelancer)** and submit **Version 2** with metric `19/20 correct counts`.
7. Switch to **Amaya (Client)** and click **Approve Submission** — inspect both versions, feedback, and approval on the **Milestone Review Timeline**.
8. Record **LKR 8,000** payment on the Testing milestone and observe its balance drop to **LKR 0** (`Paid`).
9. Use **Reset Demo** in the top bar anytime to return to the initial seeded state.
