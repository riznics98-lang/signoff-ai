import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'signoff_ai.sqlite');

export const db = new DatabaseSync(DB_PATH);

export function initSchema() {
  db.exec(`PRAGMA foreign_keys = ON;`);

  db.exec(`
    CREATE TABLE IF NOT EXISTS UserAccount (
      UserId       INTEGER PRIMARY KEY AUTOINCREMENT,
      FullName     TEXT NOT NULL,
      Email        TEXT NOT NULL UNIQUE,
      PasswordHash TEXT NOT NULL,
      Role         TEXT NOT NULL CHECK (Role IN ('Client', 'Freelancer', 'Admin', 'Manager')),
      IsActive     INTEGER NOT NULL DEFAULT 1,
      CreatedAt    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ClientProfile (
      ClientId     INTEGER PRIMARY KEY,
      CompanyName  TEXT NOT NULL,
      Industry     TEXT NOT NULL,
      ContactPhone TEXT,
      Country      TEXT NOT NULL DEFAULT 'Sri Lanka',
      Bio          TEXT,
      FOREIGN KEY (ClientId) REFERENCES UserAccount(UserId)
    );

    CREATE TABLE IF NOT EXISTS FreelancerProfile (
      FreelancerId    INTEGER PRIMARY KEY,
      Headline        TEXT NOT NULL,
      Bio             TEXT NOT NULL,
      HourlyRateLKR   REAL NOT NULL CHECK (HourlyRateLKR > 0),
      YearsExperience INTEGER NOT NULL CHECK (YearsExperience >= 0),
      PortfolioUrl    TEXT,
      City            TEXT NOT NULL DEFAULT 'Colombo',
      FOREIGN KEY (FreelancerId) REFERENCES UserAccount(UserId)
    );

    CREATE TABLE IF NOT EXISTS Skill (
      SkillId    INTEGER PRIMARY KEY AUTOINCREMENT,
      SkillName  TEXT NOT NULL UNIQUE,
      Category   TEXT NOT NULL,
      IsActive   INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS AIService (
      ServiceId        INTEGER PRIMARY KEY AUTOINCREMENT,
      ServiceName      TEXT NOT NULL UNIQUE,
      Description      TEXT NOT NULL,
      BaseTimelineDays INTEGER NOT NULL CHECK (BaseTimelineDays > 0),
      IsActive         INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS FreelancerSkill (
      FreelancerId     INTEGER NOT NULL,
      SkillId          INTEGER NOT NULL,
      ProficiencyLevel TEXT NOT NULL DEFAULT 'Advanced' CHECK (ProficiencyLevel IN ('Beginner', 'Intermediate', 'Advanced', 'Expert')),
      PRIMARY KEY (FreelancerId, SkillId),
      FOREIGN KEY (FreelancerId) REFERENCES FreelancerProfile(FreelancerId),
      FOREIGN KEY (SkillId) REFERENCES Skill(SkillId)
    );

    CREATE TABLE IF NOT EXISTS FreelancerService (
      FreelancerId  INTEGER NOT NULL,
      ServiceId     INTEGER NOT NULL,
      CustomRateLKR REAL NOT NULL CHECK (CustomRateLKR > 0),
      PRIMARY KEY (FreelancerId, ServiceId),
      FOREIGN KEY (FreelancerId) REFERENCES FreelancerProfile(FreelancerId),
      FOREIGN KEY (ServiceId) REFERENCES AIService(ServiceId)
    );

    CREATE TABLE IF NOT EXISTS Project (
      ProjectId    INTEGER PRIMARY KEY AUTOINCREMENT,
      ClientId     INTEGER NOT NULL,
      ServiceId    INTEGER NOT NULL,
      Title        TEXT NOT NULL,
      Description  TEXT NOT NULL,
      BudgetLKR    REAL NOT NULL CHECK (BudgetLKR > 0),
      DeadlineDate TEXT NOT NULL,
      Status       TEXT NOT NULL DEFAULT 'Open' CHECK (Status IN ('Open', 'Assigned', 'In Progress', 'Completed', 'Cancelled')),
      PlannedMilestonesJson TEXT,
      CreatedAt    TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (ClientId) REFERENCES ClientProfile(ClientId),
      FOREIGN KEY (ServiceId) REFERENCES AIService(ServiceId)
    );

    CREATE TABLE IF NOT EXISTS ProjectSkill (
      ProjectId   INTEGER NOT NULL,
      SkillId     INTEGER NOT NULL,
      IsMandatory INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (ProjectId, SkillId),
      FOREIGN KEY (ProjectId) REFERENCES Project(ProjectId),
      FOREIGN KEY (SkillId) REFERENCES Skill(SkillId)
    );

    CREATE TABLE IF NOT EXISTS Proposal (
      ProposalId             INTEGER PRIMARY KEY AUTOINCREMENT,
      ProjectId              INTEGER NOT NULL,
      FreelancerId           INTEGER NOT NULL,
      QuotedAmountLKR        REAL NOT NULL CHECK (QuotedAmountLKR > 0),
      EstimatedDeliveryDate  TEXT NOT NULL,
      ProposalSummary        TEXT NOT NULL,
      ProposedMilestonesJson TEXT,
      Status                 TEXT NOT NULL DEFAULT 'Submitted' CHECK (Status IN ('Submitted', 'Accepted', 'Rejected', 'Withdrawn')),
      SubmittedAt            TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (FreelancerId, ProjectId),
      FOREIGN KEY (ProjectId) REFERENCES Project(ProjectId),
      FOREIGN KEY (FreelancerId) REFERENCES FreelancerProfile(FreelancerId)
    );

    CREATE TABLE IF NOT EXISTS Assignment (
      AssignmentId    INTEGER PRIMARY KEY AUTOINCREMENT,
      ProjectId       INTEGER NOT NULL UNIQUE,
      ProposalId      INTEGER NOT NULL UNIQUE,
      ClientId        INTEGER NOT NULL,
      FreelancerId    INTEGER NOT NULL,
      AgreedAmountLKR REAL NOT NULL CHECK (AgreedAmountLKR > 0),
      AssignedAt      TEXT NOT NULL DEFAULT (datetime('now')),
      Status          TEXT NOT NULL DEFAULT 'Active' CHECK (Status IN ('Active', 'Completed', 'Cancelled')),
      FOREIGN KEY (ProjectId) REFERENCES Project(ProjectId),
      FOREIGN KEY (ProposalId) REFERENCES Proposal(ProposalId),
      FOREIGN KEY (ClientId) REFERENCES ClientProfile(ClientId),
      FOREIGN KEY (FreelancerId) REFERENCES FreelancerProfile(FreelancerId)
    );

    CREATE TABLE IF NOT EXISTS Milestone (
      MilestoneId         INTEGER PRIMARY KEY AUTOINCREMENT,
      AssignmentId        INTEGER NOT NULL,
      SequenceOrder       INTEGER NOT NULL,
      Title               TEXT NOT NULL,
      AcceptanceCriterion TEXT NOT NULL,
      AgreedAmountLKR     REAL NOT NULL CHECK (AgreedAmountLKR > 0),
      DueDate             TEXT,
      Status              TEXT NOT NULL DEFAULT 'Pending' CHECK (Status IN ('Pending', 'Submitted', 'Revision Requested', 'Approved')),
      PaymentStatus       TEXT NOT NULL DEFAULT 'Unpaid' CHECK (PaymentStatus IN ('Unpaid', 'Partially Paid', 'Paid')),
      UNIQUE (AssignmentId, SequenceOrder),
      FOREIGN KEY (AssignmentId) REFERENCES Assignment(AssignmentId)
    );

    CREATE TABLE IF NOT EXISTS Submission (
      SubmissionId       INTEGER PRIMARY KEY AUTOINCREMENT,
      MilestoneId        INTEGER NOT NULL,
      FreelancerId       INTEGER NOT NULL,
      VersionNumber      INTEGER NOT NULL CHECK (VersionNumber >= 1),
      DeliverableSummary TEXT NOT NULL,
      TestResultMetric   TEXT,
      ArtifactUrl        TEXT,
      SubmittedAt        TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (MilestoneId, VersionNumber),
      FOREIGN KEY (MilestoneId) REFERENCES Milestone(MilestoneId),
      FOREIGN KEY (FreelancerId) REFERENCES FreelancerProfile(FreelancerId)
    );

    CREATE TABLE IF NOT EXISTS SubmissionDecision (
      DecisionId   INTEGER PRIMARY KEY AUTOINCREMENT,
      SubmissionId INTEGER NOT NULL UNIQUE,
      ClientId     INTEGER NOT NULL,
      Decision     TEXT NOT NULL CHECK (Decision IN ('Approved', 'Revision Requested')),
      Feedback     TEXT NOT NULL,
      DecidedAt    TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (SubmissionId) REFERENCES Submission(SubmissionId),
      FOREIGN KEY (ClientId) REFERENCES ClientProfile(ClientId)
    );

    CREATE TABLE IF NOT EXISTS Payment (
      PaymentId          INTEGER PRIMARY KEY AUTOINCREMENT,
      MilestoneId        INTEGER NOT NULL,
      RecordedByClientId INTEGER NOT NULL,
      AmountLKR          REAL NOT NULL CHECK (AmountLKR > 0),
      PaymentReference   TEXT NOT NULL,
      PaymentDate        TEXT NOT NULL,
      Notes              TEXT,
      CreatedAt          TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (MilestoneId) REFERENCES Milestone(MilestoneId),
      FOREIGN KEY (RecordedByClientId) REFERENCES ClientProfile(ClientId)
    );

    CREATE TABLE IF NOT EXISTS Review (
      ReviewId       INTEGER PRIMARY KEY AUTOINCREMENT,
      AssignmentId   INTEGER NOT NULL,
      ReviewerUserId INTEGER NOT NULL,
      RevieweeUserId INTEGER NOT NULL,
      ReviewerRole   TEXT NOT NULL CHECK (ReviewerRole IN ('Client', 'Freelancer')),
      Rating         INTEGER NOT NULL CHECK (Rating BETWEEN 1 AND 5),
      Comment        TEXT NOT NULL,
      CreatedAt      TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (AssignmentId, ReviewerUserId),
      CHECK (ReviewerUserId <> RevieweeUserId),
      FOREIGN KEY (AssignmentId) REFERENCES Assignment(AssignmentId),
      FOREIGN KEY (ReviewerUserId) REFERENCES UserAccount(UserId),
      FOREIGN KEY (RevieweeUserId) REFERENCES UserAccount(UserId)
    );

    CREATE TABLE IF NOT EXISTS Complaint (
      ComplaintId    INTEGER PRIMARY KEY AUTOINCREMENT,
      ReporterUserId INTEGER NOT NULL,
      AgainstUserId  INTEGER,
      ProjectId      INTEGER,
      Subject        TEXT NOT NULL,
      Description    TEXT NOT NULL,
      Status         TEXT NOT NULL DEFAULT 'Open' CHECK (Status IN ('Open', 'Under Review', 'Resolved', 'Dismissed')),
      AdminNotes     TEXT,
      CreatedAt      TEXT NOT NULL DEFAULT (datetime('now')),
      ResolvedAt     TEXT,
      FOREIGN KEY (ReporterUserId) REFERENCES UserAccount(UserId),
      FOREIGN KEY (AgainstUserId) REFERENCES UserAccount(UserId),
      FOREIGN KEY (ProjectId) REFERENCES Project(ProjectId)
    );

    -- TRIGGER 1: Assignment inserted -> Project.Status = 'Assigned'
    CREATE TRIGGER IF NOT EXISTS trg_Assignment_AfterInsert
    AFTER INSERT ON Assignment
    BEGIN
      UPDATE Project
      SET Status = 'Assigned'
      WHERE ProjectId = NEW.ProjectId AND Status = 'Open';
    END;

    -- TRIGGER 2: Payment inserted -> enforce Approved + no overpayment + update PaymentStatus
    CREATE TRIGGER IF NOT EXISTS trg_Payment_BeforeInsert
    BEFORE INSERT ON Payment
    BEGIN
      SELECT CASE
        WHEN (SELECT Status FROM Milestone WHERE MilestoneId = NEW.MilestoneId) <> 'Approved'
        THEN RAISE(ABORT, 'Payment cannot be recorded for a milestone that is not Approved.')
      END;
      SELECT CASE
        WHEN (
          COALESCE((SELECT SUM(AmountLKR) FROM Payment WHERE MilestoneId = NEW.MilestoneId), 0) + NEW.AmountLKR
        ) > (SELECT AgreedAmountLKR FROM Milestone WHERE MilestoneId = NEW.MilestoneId) + 0.001
        THEN RAISE(ABORT, 'Total recorded payments cannot exceed the milestone agreed amount.')
      END;
    END;

    CREATE TRIGGER IF NOT EXISTS trg_Payment_AfterInsert
    AFTER INSERT ON Payment
    BEGIN
      UPDATE Milestone
      SET PaymentStatus = CASE
        WHEN COALESCE((SELECT SUM(AmountLKR) FROM Payment WHERE MilestoneId = NEW.MilestoneId), 0) <= 0 THEN 'Unpaid'
        WHEN COALESCE((SELECT SUM(AmountLKR) FROM Payment WHERE MilestoneId = NEW.MilestoneId), 0) < AgreedAmountLKR - 0.001 THEN 'Partially Paid'
        ELSE 'Paid'
      END
      WHERE MilestoneId = NEW.MilestoneId;
    END;

    CREATE TRIGGER IF NOT EXISTS trg_Payment_AfterDelete
    AFTER DELETE ON Payment
    BEGIN
      UPDATE Milestone
      SET PaymentStatus = CASE
        WHEN COALESCE((SELECT SUM(AmountLKR) FROM Payment WHERE MilestoneId = OLD.MilestoneId), 0) <= 0 THEN 'Unpaid'
        WHEN COALESCE((SELECT SUM(AmountLKR) FROM Payment WHERE MilestoneId = OLD.MilestoneId), 0) < AgreedAmountLKR - 0.001 THEN 'Partially Paid'
        ELSE 'Paid'
      END
      WHERE MilestoneId = OLD.MilestoneId;
    END;

    -- VIEW 1: Project Progress Summary
    CREATE VIEW IF NOT EXISTS vw_ProjectProgressSummary AS
    SELECT
      p.ProjectId,
      p.Title AS ProjectTitle,
      p.Status AS ProjectStatus,
      s.ServiceName,
      cu.FullName AS ClientName,
      cp.CompanyName,
      fu.FullName AS FreelancerName,
      COUNT(DISTINCT m.MilestoneId) AS TotalMilestones,
      COUNT(DISTINCT CASE WHEN m.Status = 'Approved' THEN m.MilestoneId END) AS ApprovedMilestones,
      COALESCE(MAX(sd.DecidedAt), MAX(sub.SubmittedAt), MAX(a.AssignedAt), p.CreatedAt) AS LatestActivityAt
    FROM Project p
    INNER JOIN AIService s ON s.ServiceId = p.ServiceId
    INNER JOIN ClientProfile cp ON cp.ClientId = p.ClientId
    INNER JOIN UserAccount cu ON cu.UserId = cp.ClientId
    LEFT JOIN Assignment a ON a.ProjectId = p.ProjectId
    LEFT JOIN UserAccount fu ON fu.UserId = a.FreelancerId
    LEFT JOIN Milestone m ON m.AssignmentId = a.AssignmentId
    LEFT JOIN Submission sub ON sub.MilestoneId = m.MilestoneId
    LEFT JOIN SubmissionDecision sd ON sd.SubmissionId = sub.SubmissionId
    GROUP BY p.ProjectId, p.Title, p.Status, s.ServiceName, cu.FullName, cp.CompanyName, fu.FullName, p.CreatedAt;

    -- VIEW 2: Client Payment Summary
    CREATE VIEW IF NOT EXISTS vw_ClientPaymentSummary AS
    SELECT
      p.ProjectId,
      p.ClientId,
      cu.FullName AS ClientName,
      cp.CompanyName,
      p.Title AS ProjectTitle,
      p.Status AS ProjectStatus,
      COALESCE(a.AgreedAmountLKR, p.BudgetLKR) AS AgreedAmountLKR,
      COALESCE(SUM(pay.AmountLKR), 0) AS AmountPaidLKR,
      COALESCE(a.AgreedAmountLKR, p.BudgetLKR) - COALESCE(SUM(pay.AmountLKR), 0) AS BalanceDueLKR
    FROM Project p
    INNER JOIN ClientProfile cp ON cp.ClientId = p.ClientId
    INNER JOIN UserAccount cu ON cu.UserId = cp.ClientId
    LEFT JOIN Assignment a ON a.ProjectId = p.ProjectId
    LEFT JOIN Milestone m ON m.AssignmentId = a.AssignmentId
    LEFT JOIN Payment pay ON pay.MilestoneId = m.MilestoneId
    GROUP BY p.ProjectId, p.ClientId, cu.FullName, cp.CompanyName, p.Title, p.Status, a.AgreedAmountLKR, p.BudgetLKR;
  `);

  // Register SQLite UDF equivalents matching T-SQL UDF 1 & UDF 2
  db.function('fn_GetAssignmentBalance', (assignmentId) => {
    const row = db.prepare(`
      SELECT
        COALESCE(a.AgreedAmountLKR, 0) - COALESCE((
          SELECT SUM(pay.AmountLKR)
          FROM Payment pay
          INNER JOIN Milestone m ON m.MilestoneId = pay.MilestoneId
          WHERE m.AssignmentId = a.AssignmentId
        ), 0) AS balance
      FROM Assignment a WHERE a.AssignmentId = ?
    `).get(assignmentId);
    return row ? Number(row.balance) : 0;
  });

  db.function('fn_GetFreelancerAverageRating', (freelancerId) => {
    const row = db.prepare(`
      SELECT ROUND(AVG(CAST(Rating AS REAL)), 2) AS avgRating
      FROM Review
      WHERE RevieweeUserId = ? AND ReviewerRole = 'Client'
    `).get(freelancerId);
    return row && row.avgRating !== null ? Number(row.avgRating) : 0;
  });
}

export function resetAndSeedDatabase() {
  db.exec(`PRAGMA foreign_keys = OFF;`);
  const tables = [
    'Complaint', 'Review', 'Payment', 'SubmissionDecision', 'Submission',
    'Milestone', 'Assignment', 'Proposal', 'ProjectSkill', 'Project',
    'FreelancerService', 'FreelancerSkill', 'AIService', 'Skill',
    'FreelancerProfile', 'ClientProfile', 'UserAccount'
  ];
  for (const t of tables) {
    db.exec(`DELETE FROM ${t};`);
    db.exec(`DELETE FROM sqlite_sequence WHERE name = '${t}';`);
  }
  db.exec(`PRAGMA foreign_keys = ON;`);

  db.exec(`BEGIN TRANSACTION;`);
  try {
    const insertUser = db.prepare(`INSERT INTO UserAccount (UserId, FullName, Email, PasswordHash, Role, IsActive) VALUES (?, ?, ?, ?, ?, ?)`);
    const users = [
      [1,  'Amaya Wickramasinghe', 'amaya@ceylonretail.lk',    'demo123', 'Client',     1],
      [2,  'Rohan Jayawardena',    'rohan@lankalogistics.lk',  'demo123', 'Client',     1],
      [3,  'Dilani Fernando',      'dilani@mediscan.lk',       'demo123', 'Client',     1],
      [4,  'Tharindu Senanayake',  'tharindu@finpulse.lk',     'demo123', 'Client',     1],
      [5,  'Kavindu Perera',       'kavindu@visioncraft.ai',   'demo123', 'Freelancer', 1],
      [6,  'Nethmi Silva',         'nethmi@deepgrid.io',       'demo123', 'Freelancer', 1],
      [7,  'Sahan Rajapaksha',     'sahan@nlplabs.lk',         'demo123', 'Freelancer', 1],
      [8,  'Ishara Gunasekara',    'ishara@mlops.dev',         'demo123', 'Freelancer', 1],
      [9,  'Chathura Bandara',     'chathura@dataforge.lk',    'demo123', 'Freelancer', 1],
      [10, 'Malithi De Alwis',     'malithi@speechai.lk',      'demo123', 'Freelancer', 1],
      [11, 'Dinuka Herath',        'dinuka@edgevision.lk',     'demo123', 'Freelancer', 1],
      [12, 'Oshadi Ranasinghe',    'oshadi@promptcraft.lk',    'demo123', 'Freelancer', 1],
      [13, 'Kasun Wijesinghe',     'admin@signoff.ai',         'demo123', 'Admin',      1],
      [14, 'Shalini Ratnayake',    'manager@signoff.ai',       'demo123', 'Manager',    1],
    ];
    for (const u of users) insertUser.run(...u);

    const insertClient = db.prepare(`INSERT INTO ClientProfile (ClientId, CompanyName, Industry, ContactPhone, Country, Bio) VALUES (?, ?, ?, ?, ?, ?)`);
    const clients = [
      [1, 'CeylonMart Online Retail', 'E-Commerce & Warehousing', '+94 77 210 4410', 'Sri Lanka', 'Fast-growing online retailer automating warehouse inventory checks with computer vision.'],
      [2, 'LankaPort Logistics',      'Supply Chain',             '+94 71 340 8821', 'Sri Lanka', 'Freight and customs automation company deploying OCR and forecasting models.'],
      [3, 'MediScan Diagnostics',     'Healthcare Tech',          '+94 77 905 1134', 'Sri Lanka', 'Diagnostic clinics building AI triage and medical document extraction pipelines.'],
      [4, 'FinPulse Microfinance',    'FinTech',                  '+94 76 551 9044', 'Sri Lanka', 'Digital lending platform focused on fraud detection and customer support automation.'],
    ];
    for (const c of clients) insertClient.run(...c);

    const insertFreelancer = db.prepare(`INSERT INTO FreelancerProfile (FreelancerId, Headline, Bio, HourlyRateLKR, YearsExperience, PortfolioUrl, City) VALUES (?, ?, ?, ?, ?, ?, ?)`);
    const freelancers = [
      [5,  'Computer Vision & Retail Object Counting Specialist', '4+ years building YOLO/OpenCV shelf and warehouse counting pipelines with strict accuracy evaluation.', 4500, 4, 'https://github.com/kavindu-cv', 'Colombo'],
      [6,  'Senior Deep Learning & Image Processing Engineer',    'Specialized in dense object detection, overlapping item segmentation, and edge deployment.',        5200, 5, 'https://github.com/nethmi-dl', 'Kandy'],
      [7,  'NLP & Multilingual LLM Engineer',                   'Builds RAG assistants, Sinhala/English intent classifiers, and document summarizers.',             4800, 4, 'https://github.com/sahan-nlp', 'Colombo'],
      [8,  'MLOps & Model Deployment Architect',                'Docker, FastAPI, ONNX optimization, and automated CI/CD evaluation pipelines.',                    5500, 6, 'https://github.com/ishara-mlops', 'Galle'],
      [9,  'Tabular ML & Demand Forecasting Analyst',           'Time-series forecasting, anomaly detection, and credit risk scoring.',                             4000, 3, 'https://github.com/chathura-ml', 'Negombo'],
      [10, 'Speech Recognition & Audio AI Developer',           'Whisper fine-tuning, call-center transcription, and voice activity pipelines.',                    4600, 3, 'https://github.com/malithi-speech', 'Colombo'],
      [11, 'Edge Vision & Quality Inspection Engineer',         'Industrial defect detection and real-time camera stream analytics.',                               4300, 4, 'https://github.com/dinuka-edge', 'Moratuwa'],
      [12, 'Generative AI & Document Extraction Specialist',    'Invoice OCR, structured JSON extraction, and prompt evaluation harnesses.',                        4200, 3, 'https://github.com/oshadi-genai', 'Kurunegala'],
    ];
    for (const f of freelancers) insertFreelancer.run(...f);

    const insertSkill = db.prepare(`INSERT INTO Skill (SkillId, SkillName, Category, IsActive) VALUES (?, ?, ?, 1)`);
    const skills = [
      [1,  'Python',             'Programming'],
      [2,  'Computer Vision',    'AI Domain'],
      [3,  'Image Processing',   'AI Domain'],
      [4,  'PyTorch',            'Framework'],
      [5,  'OpenCV',             'Library'],
      [6,  'NLP',                'AI Domain'],
      [7,  'LLM & RAG',          'Generative AI'],
      [8,  'Document OCR',       'AI Domain'],
      [9,  'Time-Series ML',     'Predictive ML'],
      [10, 'FastAPI Deployment', 'MLOps'],
      [11, 'Speech-to-Text',     'Audio AI'],
      [12, 'Model Evaluation',   'Quality Assurance'],
    ];
    for (const s of skills) insertSkill.run(...s);

    const insertService = db.prepare(`INSERT INTO AIService (ServiceId, ServiceName, Description, BaseTimelineDays, IsActive) VALUES (?, ?, ?, ?, 1)`);
    const services = [
      [1,  'Object Detection & Counting',    'Count and localize items in retail, warehouse, or manufacturing photos.', 14],
      [2,  'Document OCR & Extraction',      'Extract structured fields from invoices, receipts, and customs forms.',    12],
      [3,  'Custom RAG Chatbot',             'Domain-grounded question answering over company policies and docs.',      16],
      [4,  'Visual Defect Inspection',       'Identify surface defects or packaging issues from camera feeds.',         18],
      [5,  'Demand & Inventory Forecasting', 'Predict SKU demand and reorder points from historical sales.',          14],
      [6,  'Fraud & Anomaly Detection',      'Flag suspicious financial or operational transactions in real time.',     20],
      [7,  'Speech Transcription Pipeline',  'Convert customer support audio recordings into searchable transcripts.',  15],
      [8,  'Sentiment & Review Analytics',   'Classify customer feedback polarity and extract product themes.',         10],
      [9,  'Medical Image Triage',           'Pre-screen diagnostic scans and highlight regions of interest.',          25],
      [10, 'MLOps API Containerization',     'Package trained AI models into documented FastAPI/Docker endpoints.',      8],
    ];
    for (const sv of services) insertService.run(...sv);

    const insertFSkill = db.prepare(`INSERT INTO FreelancerSkill (FreelancerId, SkillId, ProficiencyLevel) VALUES (?, ?, ?)`);
    const fSkills = [
      [5,1,'Expert'],[5,2,'Expert'],[5,3,'Expert'],[5,5,'Expert'],[5,12,'Advanced'],
      [6,1,'Expert'],[6,2,'Expert'],[6,3,'Advanced'],[6,4,'Expert'],
      [7,1,'Expert'],[7,6,'Expert'],[7,7,'Expert'],
      [8,1,'Expert'],[8,10,'Expert'],[8,12,'Advanced'],
      [9,1,'Advanced'],[9,9,'Expert'],[9,12,'Advanced'],
      [10,1,'Advanced'],[10,11,'Expert'],[10,6,'Intermediate'],
      [11,1,'Expert'],[11,2,'Advanced'],[11,3,'Advanced'],[11,5,'Advanced'],
      [12,1,'Advanced'],[12,7,'Advanced'],[12,8,'Expert'],
    ];
    for (const fs of fSkills) insertFSkill.run(...fs);

    const insertFService = db.prepare(`INSERT INTO FreelancerService (FreelancerId, ServiceId, CustomRateLKR) VALUES (?, ?, ?)`);
    const fServices = [
      [5,1,20000],[5,4,28000],[6,1,24500],[6,9,38000],[7,3,25000],[7,8,16000],
      [8,10,18000],[8,6,32000],[9,5,22000],[9,6,30000],[10,7,24000],
      [11,1,21000],[11,4,26000],[12,2,19000],[12,3,23000],
    ];
    for (const fsv of fServices) insertFService.run(...fsv);

    const warehousePlan = JSON.stringify([
      { title: 'Prototype', acceptanceCriterion: 'Display product count on sample photos', agreedAmountLKR: 5000, dueDate: '2026-12-12' },
      { title: 'Testing', acceptanceCriterion: 'Correct count on at least 18 out of 20 test photos', agreedAmountLKR: 8000, dueDate: '2026-12-19' },
      { title: 'Handover', acceptanceCriterion: 'Deliver source files and setup guide', agreedAmountLKR: 7000, dueDate: '2026-12-24' },
    ]);

    const insertProject = db.prepare(`INSERT INTO Project (ProjectId, ClientId, ServiceId, Title, Description, BudgetLKR, DeadlineDate, Status, PlannedMilestonesJson, CreatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const projects = [
      [1, 1, 1, 'Warehouse Product Counting from Photos',
       'Online retailer needs an AI tool to count products in warehouse shelf photos, including overlapping cartons, passing at least 18/20 test photos.',
       20000, '2026-12-28', 'Open', warehousePlan, '2026-11-28T09:00:00'],
      [2, 1, 8, 'Customer Review Theme Classifier',
       'Classify 5,000 e-commerce product reviews into delivery, packaging, and product quality themes with confidence scores.',
       18000, '2026-12-15', 'Completed', null, '2026-10-02T10:30:00'],
      [3, 2, 2, 'Customs Waybill OCR Extractor',
       'Extract container ID, HS code, weight, and consignee fields from scanned PDF/JPG customs waybills into JSON.',
       24000, '2026-12-20', 'In Progress', null, '2026-10-18T08:15:00'],
      [4, 2, 5, 'Container Yard Demand Forecasting',
       'Weekly inbound container volume forecasting model for Colombo terminal scheduling.',
       22000, '2026-12-22', 'Completed', null, '2026-09-12T11:00:00'],
      [5, 3, 9, 'Chest X-Ray Quality Triage Screener',
       'Pre-screen uploaded clinic X-rays for blur/orientation issues and flag urgent anomalies for radiologist review.',
       36000, '2026-12-30', 'In Progress', null, '2026-11-05T14:00:00'],
      [6, 3, 3, 'Clinic Policy & SOP RAG Assistant',
       'Internal AI assistant answering staff questions strictly from 120 approved clinical SOP PDFs with citations.',
       25000, '2026-12-18', 'Completed', null, '2026-09-20T09:45:00'],
      [7, 4, 6, 'Micro-Loan Application Fraud Scorer',
       'Detect duplicate identity patterns and anomalous loan applications prior to disbursement.',
       30000, '2027-01-08', 'Assigned', null, '2026-11-22T16:20:00'],
      [8, 4, 7, 'Support Call Audio Transcription',
       'Transcribe recorded English and mixed-language support calls and tag escalation keywords.',
       24000, '2027-01-12', 'Open', null, '2026-11-29T10:10:00'],
      [9, 1, 4, 'Damaged Parcel Box Detector',
       'Detect crushed corners and torn tape on outgoing courier boxes from packing bench camera snapshots.',
       26000, '2027-01-15', 'Open', null, '2026-12-01T12:00:00'],
      [10, 2, 10, 'Waybill OCR FastAPI Dockerization',
       'Package existing OCR inference scripts into a hardened FastAPI microservice with health checks.',
       18000, '2026-12-10', 'Completed', null, '2026-08-28T07:50:00'],
    ];
    for (const p of projects) insertProject.run(...p);

    const insertPSkill = db.prepare(`INSERT INTO ProjectSkill (ProjectId, SkillId, IsMandatory) VALUES (?, ?, ?)`);
    const pSkills = [
      [1,1,1],[1,2,1],[1,3,1],[2,1,1],[2,6,1],[3,1,1],[3,8,1],[3,3,0],
      [4,1,1],[4,9,1],[5,1,1],[5,2,1],[5,4,1],[6,1,1],[6,7,1],
      [7,1,1],[7,9,1],[7,12,1],[8,1,1],[8,11,1],[9,1,1],[9,2,1],[9,5,1],[10,1,1],[10,10,1],
    ];
    for (const ps of pSkills) insertPSkill.run(...ps);

    const insertProposal = db.prepare(`INSERT INTO Proposal (ProposalId, ProjectId, FreelancerId, QuotedAmountLKR, EstimatedDeliveryDate, ProposalSummary, ProposedMilestonesJson, Status, SubmittedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const proposals = [
      [1, 1, 5, 20000, '2026-12-24',
       'I will build a YOLOv8 + SAHI tiled inference counter tailored for dense warehouse shelves so overlapping products are separated cleanly. Includes Prototype, 20-photo Evaluation Benchmark, and Handover.',
       warehousePlan, 'Submitted', '2026-11-29T11:20:00'],
      [2, 1, 6, 24500, '2026-12-27',
       'Custom Faster R-CNN + watershed post-processing pipeline with web test harness and detailed error report across 20 test images.',
       JSON.stringify([
         { title: 'Prototype', acceptanceCriterion: 'Display product count on sample photos', agreedAmountLKR: 6500, dueDate: '2026-12-14' },
         { title: 'Testing', acceptanceCriterion: 'Correct count on at least 18 out of 20 test photos', agreedAmountLKR: 10000, dueDate: '2026-12-21' },
         { title: 'Handover', acceptanceCriterion: 'Deliver source files and setup guide', agreedAmountLKR: 8000, dueDate: '2026-12-27' },
       ]), 'Submitted', '2026-11-29T15:40:00'],
      [3,  2, 7,  18000, '2026-11-15', 'Fine-tuned transformer classifier with calibration report.', null, 'Accepted',  '2026-10-03T12:00:00'],
      [4,  2, 12, 19500, '2026-11-18', 'Zero-shot LLM tagging pipeline with JSON output.', null, 'Rejected',  '2026-10-03T16:10:00'],
      [5,  3, 12, 24000, '2026-12-18', 'PaddleOCR + layout parser for customs waybill fields.', null, 'Accepted',  '2026-10-20T09:00:00'],
      [6,  3, 5,  26000, '2026-12-20', 'OpenCV deskew + Tesseract hybrid pipeline.', null, 'Rejected',  '2026-10-20T14:00:00'],
      [7,  4, 9,  22000, '2026-10-30', 'LightGBM + Prophet ensemble forecasting pipeline.', null, 'Accepted',  '2026-09-14T10:00:00'],
      [8,  5, 6,  36000, '2026-12-28', 'DenseNet quality check + anomaly heatmap generator.', null, 'Accepted',  '2026-11-06T11:30:00'],
      [9,  6, 7,  25000, '2026-11-02', 'Hybrid BM25 + vector RAG with strict page citations.', null, 'Accepted',  '2026-09-21T13:15:00'],
      [10, 7, 9,  30000, '2027-01-05', 'XGBoost fraud scorer with SHAP explainability.', null, 'Accepted',  '2026-11-23T09:30:00'],
      [11, 8, 10, 24000, '2027-01-10', 'Whisper v3 fine-tune with keyword spotting.', null, 'Submitted', '2026-11-30T10:00:00'],
      [12, 10, 8, 18000, '2026-10-10', 'Dockerized FastAPI service with Swagger docs.', null, 'Accepted',  '2026-08-29T11:00:00'],
    ];
    for (const pr of proposals) insertProposal.run(...pr);

    const insertAssignment = db.prepare(`INSERT INTO Assignment (AssignmentId, ProjectId, ProposalId, ClientId, FreelancerId, AgreedAmountLKR, AssignedAt, Status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    const assignments = [
      [1, 2,  3,  1, 7,  18000, '2026-10-04T10:00:00', 'Completed'],
      [2, 3,  5,  2, 12, 24000, '2026-10-21T11:00:00', 'Active'],
      [3, 4,  7,  2, 9,  22000, '2026-09-15T09:00:00', 'Completed'],
      [4, 5,  8,  3, 6,  36000, '2026-11-07T10:30:00', 'Active'],
      [5, 6,  9,  3, 7,  25000, '2026-09-22T15:00:00', 'Completed'],
      [6, 7,  10, 4, 9,  30000, '2026-11-24T12:00:00', 'Active'],
      [7, 10, 12, 2, 8,  18000, '2026-08-30T09:00:00', 'Completed'],
    ];
    for (const a of assignments) insertAssignment.run(...a);

    // Restore statuses that trg_Assignment_AfterInsert set to 'Assigned'
    db.exec(`UPDATE Project SET Status = 'Completed' WHERE ProjectId IN (2, 4, 6, 10);`);
    db.exec(`UPDATE Project SET Status = 'In Progress' WHERE ProjectId IN (3, 5);`);
    db.exec(`UPDATE Project SET Status = 'Assigned' WHERE ProjectId = 7;`);

    const insertMilestone = db.prepare(`INSERT INTO Milestone (MilestoneId, AssignmentId, SequenceOrder, Title, AcceptanceCriterion, AgreedAmountLKR, DueDate, Status, PaymentStatus) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const milestones = [
      [1,  1, 1, 'Baseline Classifier', 'F1 score >= 0.85 on 500 labeled sample reviews', 6000, '2026-10-15', 'Approved', 'Paid'],
      [2,  1, 2, 'Batch Evaluation', 'Process all 5,000 reviews with <= 2% error rate', 12000, '2026-10-30', 'Approved', 'Paid'],
      [3,  2, 1, 'OCR Prototype', 'Extract 4 core fields on 10 sample waybills', 7000, '2026-11-05', 'Approved', 'Paid'],
      [4,  2, 2, 'Accuracy Benchmark', 'Field-level accuracy >= 92% on 25 test waybills', 10000, '2026-11-25', 'Submitted', 'Unpaid'],
      [5,  2, 3, 'Handover Package', 'Source code, sample JSON schema, and README', 7000, '2026-12-15', 'Pending', 'Unpaid'],
      [6,  3, 1, 'Feature Pipeline', 'Clean historical yard logs and holiday calendar features', 7000, '2026-09-28', 'Approved', 'Paid'],
      [7,  3, 2, 'Forecast Validation', 'MAPE under 8% across 12-week holdout window', 15000, '2026-10-20', 'Approved', 'Paid'],
      [8,  4, 1, 'Blur & Orientation Check', 'Flag blurred/rotated X-rays with 95% recall', 12000, '2026-11-22', 'Approved', 'Partially Paid'],
      [9,  4, 2, 'Triage Model Testing', 'Sensitivity >= 90% on 40 validation scans', 14000, '2026-12-10', 'Revision Requested', 'Unpaid'],
      [10, 4, 3, 'Clinic Deployment Guide', 'ONNX model weights and deployment manual', 10000, '2026-12-26', 'Pending', 'Unpaid'],
      [11, 5, 1, 'SOP Ingestion Index', 'Chunk and index all 120 clinical SOP PDFs', 9000, '2026-10-05', 'Approved', 'Paid'],
      [12, 5, 2, 'Citation Accuracy Test', 'Correct grounded answer on 28/30 QA prompts', 16000, '2026-10-28', 'Approved', 'Paid'],
      [13, 6, 1, 'Risk Feature Prototype', 'Feature store script and baseline ROC-AUC', 10000, '2026-12-12', 'Pending', 'Unpaid'],
      [14, 6, 2, 'Production Scoring API', 'Latency < 120ms and SHAP top-3 risk reasons', 20000, '2027-01-03', 'Pending', 'Unpaid'],
      [15, 7, 1, 'FastAPI Docker Release', 'Container passes load test and Swagger verification', 18000, '2026-10-05', 'Approved', 'Paid'],
    ];
    for (const m of milestones) insertMilestone.run(...m);

    const insertSub = db.prepare(`INSERT INTO Submission (SubmissionId, MilestoneId, FreelancerId, VersionNumber, DeliverableSummary, TestResultMetric, ArtifactUrl, SubmittedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    const submissions = [
      [1,  1,  7,  1, 'Trained DistilBERT theme classifier on 500 stratified review samples.', 'F1 = 0.88', 'https://github.com/sahan-nlp/review-clf/releases/v1', '2026-10-13T16:00:00'],
      [2,  2,  7,  1, 'Batch export script executed on 5,000 rows; confusion matrix attached.', 'Error rate = 1.6%', 'https://github.com/sahan-nlp/review-clf/releases/v2', '2026-10-28T17:30:00'],
      [3,  3,  12, 1, 'Initial OCR pipeline using Tesseract on 10 sample waybills.', '8/10 exact matches', 'https://github.com/oshadi-genai/waybill-ocr/v1', '2026-11-01T14:20:00'],
      [4,  3,  12, 2, 'Switched to PaddleOCR + deskew pre-processing to fix rotated container IDs.', '10/10 exact matches', 'https://github.com/oshadi-genai/waybill-ocr/v2', '2026-11-04T18:10:00'],
      [5,  4,  12, 1, 'Evaluated on 25 multi-carrier test waybills with schema validator.', '94.2% field accuracy', 'https://github.com/oshadi-genai/waybill-ocr/v3', '2026-11-24T11:45:00'],
      [6,  6,  9,  1, 'Built automated yard feature pipeline and missing-date imputer.', '0 missing rows', 'https://github.com/chathura-ml/yard-forecast/v1', '2026-09-27T15:00:00'],
      [7,  7,  9,  1, 'Backtested LightGBM + Prophet ensemble over 12-week holdout.', 'MAPE = 6.9%', 'https://github.com/chathura-ml/yard-forecast/v2', '2026-10-18T19:00:00'],
      [8,  8,  6,  1, 'Laplacian variance + orientation classifier evaluated on 60 clinic scans.', '96.7% recall', 'https://github.com/nethmi-dl/xray-triage/v1', '2026-11-20T12:10:00'],
      [9,  9,  6,  1, 'Initial DenseNet triage model tested on 40 validation scans.', 'Sensitivity = 82.5% (33/40)', 'https://github.com/nethmi-dl/xray-triage/v2', '2026-12-02T10:00:00'],
      [10, 11, 7,  1, 'Indexed all 120 SOP PDFs with metadata page tags.', '120/120 PDFs indexed', 'https://github.com/sahan-nlp/sop-rag/v1', '2026-10-04T16:40:00'],
      [11, 12, 7,  1, 'Evaluated 30 clinical SOP benchmark questions with strict page citations.', '29/30 accurate citations', 'https://github.com/sahan-nlp/sop-rag/v2', '2026-10-26T15:30:00'],
      [12, 15, 8,  1, 'Docker image pushed with OpenAPI schema and 100-req load test report.', 'p95 latency = 64ms', 'https://github.com/ishara-mlops/waybill-api/v1', '2026-10-03T13:15:00'],
    ];
    for (const sb of submissions) insertSub.run(...sb);

    const insertDecision = db.prepare(`INSERT INTO SubmissionDecision (DecisionId, SubmissionId, ClientId, Decision, Feedback, DecidedAt) VALUES (?, ?, ?, ?, ?, ?)`);
    const decisions = [
      [1,  1,  1, 'Approved',           'Strong precision across all three review categories.', '2026-10-14T10:00:00'],
      [2,  2,  1, 'Approved',           'Batch export verified on full 5,000-row dataset.', '2026-10-29T11:15:00'],
      [3,  3,  2, 'Revision Requested', 'Rotated container IDs on 2 scanned waybills were misread.', '2026-11-02T09:30:00'],
      [4,  4,  2, 'Approved',           'Deskew pre-processing fixed both rotated scans. Clean JSON output.', '2026-11-05T10:20:00'],
      [5,  6,  2, 'Approved',           'Feature pipeline handles Sri Lankan public holidays accurately.', '2026-09-28T11:00:00'],
      [6,  7,  2, 'Approved',           'MAPE 6.9% beats our 8% target.', '2026-10-19T14:00:00'],
      [7,  8,  3, 'Approved',           'Blur detection catches low-quality portable X-rays reliably.', '2026-11-21T16:00:00'],
      [8,  9,  3, 'Revision Requested', 'Sensitivity is 82.5%; we require >= 90% and fewer missed subtle opacities.', '2026-12-03T09:45:00'],
      [9,  10, 3, 'Approved',           'All 120 SOP documents verified in vector index.', '2026-10-05T09:00:00'],
      [10, 11, 3, 'Approved',           '29/30 citation accuracy confirmed by clinical lead.', '2026-10-27T11:30:00'],
      [11, 12, 2, 'Approved',           'Container runs cleanly in staging.', '2026-10-04T10:00:00'],
    ];
    for (const d of decisions) insertDecision.run(...d);

    const insertPay = db.prepare(`INSERT INTO Payment (PaymentId, MilestoneId, RecordedByClientId, AmountLKR, PaymentReference, PaymentDate, Notes) VALUES (?, ?, ?, ?, ?, ?, ?)`);
    const payments = [
      [1,  1,  1, 6000,  'LKR-TXN-20261014-01', '2026-10-14', 'Milestone 1 full settlement'],
      [2,  2,  1, 12000, 'LKR-TXN-20261029-02', '2026-10-29', 'Final milestone payment'],
      [3,  3,  2, 7000,  'LKR-TXN-20261105-03', '2026-11-05', 'OCR Prototype approved payment'],
      [4,  6,  2, 7000,  'LKR-TXN-20260928-04', '2026-09-28', 'Feature pipeline bank transfer'],
      [5,  7,  2, 15000, 'LKR-TXN-20261019-05', '2026-10-19', 'Forecast validation settlement'],
      [6,  8,  3, 6000,  'LKR-TXN-20261121-06', '2026-11-21', 'First 50% partial payment for Milestone 1'],
      [7,  11, 3, 9000,  'LKR-TXN-20261005-07', '2026-10-05', 'SOP ingestion bank slip'],
      [8,  12, 3, 8000,  'LKR-TXN-20261027-08', '2026-10-27', 'First tranche on Citation Accuracy'],
      [9,  12, 3, 8000,  'LKR-TXN-20261102-09', '2026-11-02', 'Remaining balance on Citation Accuracy'],
      [10, 15, 2, 18000, 'LKR-TXN-20261004-10', '2026-10-04', 'Docker release full settlement'],
    ];
    for (const py of payments) insertPay.run(...py);

    const insertReview = db.prepare(`INSERT INTO Review (ReviewId, AssignmentId, ReviewerUserId, RevieweeUserId, ReviewerRole, Rating, Comment, CreatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    const reviews = [
      [1, 1, 1, 7, 'Client',     5, 'Clear milestone deliverables and accurate classifier results.', '2026-10-30T10:00:00'],
      [2, 1, 7, 1, 'Freelancer', 5, 'Prompt feedback and fast payment recording after approval.', '2026-10-30T12:00:00'],
      [3, 3, 2, 9, 'Client',     5, 'Forecasting error stayed well below our 8% acceptance target.', '2026-10-20T09:00:00'],
      [4, 3, 9, 2, 'Freelancer', 4, 'Well-structured historical data and clear acceptance criteria.', '2026-10-20T15:30:00'],
      [5, 5, 3, 7, 'Client',     5, 'Citation accuracy exceeded expectations across clinical SOPs.', '2026-11-02T14:00:00'],
      [6, 5, 7, 3, 'Freelancer', 5, 'Smooth verification process and great collaboration.', '2026-11-02T17:15:00'],
      [7, 7, 2, 8, 'Client',     5, 'Clean Docker setup and thorough Swagger documentation.', '2026-10-05T11:00:00'],
      [8, 7, 8, 2, 'Freelancer', 5, 'Clear handover checklist and timely settlement.', '2026-10-05T14:20:00'],
    ];
    for (const rv of reviews) insertReview.run(...rv);

    const insertComplaint = db.prepare(`INSERT INTO Complaint (ComplaintId, ReporterUserId, AgainstUserId, ProjectId, Subject, Description, Status, AdminNotes, CreatedAt, ResolvedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const complaints = [
      [1, 6, 3, 5, 'Clarification on chest X-ray validation ground truth labels',
       'Three scans in the 40-image validation set had conflicting radiologist labels.', 'Under Review',
       'Requested client clinic to verify labels for scan IDs #14, #22, and #31.', '2026-12-03T13:00:00', null],
      [2, 2, 12, 3, 'Delayed Milestone 2 benchmark submission',
       'Benchmark test results arrived two days after initial estimate.', 'Resolved',
       'Freelancer submitted Version 1 with 94.2% accuracy; both parties agreed to proceed.', '2026-11-22T10:00:00', '2026-11-24T12:00:00'],
      [3, 8, null, null, 'Request to add ONNX Runtime as a catalogued skill',
       'Clients frequently request ONNX optimization under MLOps projects.', 'Resolved',
       'Admin noted for next skill taxonomy update.', '2026-11-10T09:15:00', '2026-11-11T11:00:00'],
      [4, 1, 6, null, 'Proposal quote discrepancy inquiry',
       'Asked whether quote includes dataset labeling or only inference.', 'Dismissed',
       'Clarified in proposal notes; no policy breach.', '2026-11-30T08:40:00', '2026-12-01T10:00:00'],
    ];
    for (const cp of complaints) insertComplaint.run(...cp);

    // Additional fictional coursework fixtures.
    db.exec(`
      INSERT INTO UserAccount (UserId, FullName, Email, PasswordHash, Role, IsActive) VALUES
      (15, 'Maya Reed', 'client5@example.test', 'demo123', 'Client', 1),
      (16, 'Daniel Park', 'client6@example.test', 'demo123', 'Client', 1),
      (17, 'Leila Gomez', 'client7@example.test', 'demo123', 'Client', 1),
      (18, 'Ava Morgan', 'client8@example.test', 'demo123', 'Client', 1),
      (19, 'Omar Clarke', 'client9@example.test', 'demo123', 'Client', 1),
      (20, 'Nina Patel', 'client10@example.test', 'demo123', 'Client', 1),
      (21, 'Alex Chen', 'alex.chen@example.test', 'demo123', 'Freelancer', 1),
      (22, 'Sam Taylor', 'sam.taylor@example.test', 'demo123', 'Freelancer', 1);
      
      INSERT INTO ClientProfile (ClientId, CompanyName, Industry, ContactPhone, Country, Bio) VALUES
      (15, 'Harbor Books', 'Retail', NULL, 'Sri Lanka', 'Tracks stock availability for independent bookshops.'),
      (16, 'Maple Facilities', 'Property Management', NULL, 'Sri Lanka', 'Processes maintenance requests across office buildings.'),
      (17, 'Bright Courses', 'Education', NULL, 'Sri Lanka', 'Publishes training videos for remote learners.'),
      (18, 'Evergreen Energy', 'Energy', NULL, 'Sri Lanka', 'Tracks solar generation from monitoring reports.'),
      (19, 'Northline Produce', 'Food Distribution', NULL, 'Sri Lanka', 'Plans weekly deliveries using order history.'),
      (20, 'Clearwater Archives', 'Records Management', NULL, 'Sri Lanka', 'Digitizes and indexes historical records.');
      
      INSERT INTO FreelancerProfile (FreelancerId, Headline, Bio, HourlyRateLKR, YearsExperience, PortfolioUrl, City) VALUES
      (21, 'Forecasting and NLP Consultant', 'Builds baseline forecasts and evaluates text routing models.', 4100, 3, NULL, 'Colombo'),
      (22, 'Accessibility and Speech Engineer', 'Develops transcription workflows and measures caption quality.', 4700, 4, NULL, 'Kandy');
      
      INSERT INTO FreelancerSkill (FreelancerId, SkillId, ProficiencyLevel) VALUES
      (21, 9, 'Advanced'),
      (21, 6, 'Advanced'),
      (22, 11, 'Expert');
      
      INSERT INTO FreelancerService (FreelancerId, ServiceId, CustomRateLKR) VALUES
      (21, 5, 4100),
      (21, 2, 4300),
      (22, 7, 4700);
      
      INSERT INTO Project (ProjectId, ClientId, ServiceId, Title, Description, BudgetLKR, DeadlineDate, Status, CreatedAt) VALUES
      (11, 15, 5, 'Bookshop Reorder Forecast', 'Forecast demand for frequently reordered books.', 12000, '2026-11-15', 'Assigned', '2026-10-22T09:00:00'),
      (12, 16, 2, 'Maintenance Request Routing', 'Classify incoming tickets by service team.', 14000, '2026-12-15', 'Assigned', '2026-11-21T09:00:00'),
      (13, 17, 7, 'Training Video Captions', 'Deliver caption files for six training videos.', 16000, '2026-12-17', 'Assigned', '2026-11-25T09:00:00');
      
      INSERT INTO ProjectSkill (ProjectId, SkillId, IsMandatory) VALUES
      (11, 9, 1),
      (12, 6, 1),
      (13, 11, 1);
      
      INSERT INTO Proposal (ProposalId, ProjectId, FreelancerId, QuotedAmountLKR, EstimatedDeliveryDate, ProposalSummary, Status, SubmittedAt) VALUES
      (13, 11, 21, 12000, '2026-11-12', 'Compare seasonal forecasts to a weekly baseline.', 'Accepted', '2026-10-23T10:00:00'),
      (14, 12, 21, 14000, '2026-12-12', 'Train a ticket classifier with a review queue for low confidence.', 'Accepted', '2026-11-22T10:00:00'),
      (15, 13, 22, 16000, '2026-12-14', 'Transcribe six videos and review caption timing.', 'Accepted', '2026-11-26T10:00:00');
      
      INSERT INTO Assignment (AssignmentId, ProjectId, ProposalId, ClientId, FreelancerId, AgreedAmountLKR, AssignedAt, Status) VALUES
      (8, 11, 13, 15, 21, 12000, '2026-10-24T09:00:00', 'Completed'),
      (9, 12, 14, 16, 21, 14000, '2026-11-23T09:00:00', 'Active'),
      (10, 13, 15, 17, 22, 16000, '2026-11-27T09:00:00', 'Active');
      
      INSERT INTO Milestone (MilestoneId, AssignmentId, SequenceOrder, Title, AcceptanceCriterion, AgreedAmountLKR, DueDate, Status, PaymentStatus) VALUES
      (16, 8, 1, 'Forecast Handover', 'Deliver a reproducible report for a four-week holdout.', 12000, '2026-11-12', 'Approved', 'Unpaid'),
      (17, 9, 1, 'Routing Benchmark', 'Evaluate routing on 100 labeled requests.', 14000, '2026-12-12', 'Pending', 'Unpaid'),
      (18, 10, 1, 'Caption Delivery', 'Deliver a timed SRT file for each of six videos.', 16000, '2026-12-14', 'Pending', 'Unpaid');
      
      INSERT INTO Submission (SubmissionId, MilestoneId, FreelancerId, VersionNumber, DeliverableSummary, TestResultMetric, SubmittedAt) VALUES
      (13, 16, 21, 1, 'Forecast report and reproducible notebook delivered.', '12% lower error than weekly baseline', '2026-11-09T09:00:00');
      
      INSERT INTO SubmissionDecision (DecisionId, SubmissionId, ClientId, Decision, Feedback, DecidedAt) VALUES
      (12, 13, 15, 'Approved', 'Four-week validation and setup notes confirmed.', '2026-11-10T09:00:00');
      
      INSERT INTO Review (ReviewId, AssignmentId, ReviewerUserId, RevieweeUserId, ReviewerRole, Rating, Comment, CreatedAt) VALUES
      (9, 8, 15, 21, 'Client', 5, 'The report made forecast errors easy to review.', '2026-11-13T10:00:00'),
      (10, 8, 21, 15, 'Freelancer', 5, 'Stock history and success criteria were clear.', '2026-11-13T11:00:00');
      
      INSERT INTO Complaint (ComplaintId, ReporterUserId, AgainstUserId, ProjectId, Subject, Description, Status, CreatedAt) VALUES
      (5, 15, 21, 11, 'Missing bookstore location tags', 'Two location IDs were unclear in the handover report.', 'Open', '2026-11-14T09:00:00'),
      (6, 16, NULL, 12, 'Duplicate ticket labels', 'The routing benchmark contains both Repairs and Repair as labels.', 'Under Review', '2026-11-29T09:00:00'),
      (7, 17, 22, 13, 'Caption format clarification', 'The client requested that all six files use the same timestamp convention.', 'Open', '2026-11-30T09:00:00'),
      (8, 18, NULL, NULL, 'Solar service category request', 'The service catalogue has no renewable-energy forecasting category.', 'Open', '2026-12-01T09:00:00'),
      (9, 19, NULL, NULL, 'Forecast search filters', 'Searching for demand forecasting returns unrelated speech services.', 'Under Review', '2026-12-02T09:00:00'),
      (10, 20, NULL, NULL, 'Digitization scope question', 'The client needs a service for indexing scanned batches by document type.', 'Open', '2026-12-03T09:00:00');
      
      UPDATE Project SET Status = 'Completed' WHERE ProjectId = 11;
    `);

    db.exec(`COMMIT;`);
  } catch (err) {
    db.exec(`ROLLBACK;`);
    throw err;
  }
}

export function ensureSeeded() {
  initSchema();
  const countRow = db.prepare(`SELECT COUNT(*) AS cnt FROM UserAccount`).get();
  if (!countRow || countRow.cnt === 0) {
    resetAndSeedDatabase();
  }
}
