-- ============================================================================
-- SignOff AI — Sample Seed Data (10+ meaningful records across core tables)
-- Module: PUSL2019 Information Management & Retrieval
-- File: 03_seed_data.sql (SQL Server / T-SQL)
-- ============================================================================

USE SignOffAI;
GO

SET NOCOUNT ON;

-- 1. UserAccount (14 accounts: 4 Clients, 8 Freelancers, 1 Admin, 1 Manager)
SET IDENTITY_INSERT dbo.UserAccount ON;
INSERT INTO dbo.UserAccount (UserId, FullName, Email, PasswordHash, Role, IsActive) VALUES
(1,  N'Amaya Wickramasinghe', N'amaya@ceylonretail.lk',    N'demo-hash-client1',     N'Client',     1),
(2,  N'Rohan Jayawardena',    N'rohan@lankalogistics.lk',  N'demo-hash-client2',     N'Client',     1),
(3,  N'Dilani Fernando',      N'dilani@mediscan.lk',       N'demo-hash-client3',     N'Client',     1),
(4,  N'Tharindu Senanayake',  N'tharindu@finpulse.lk',     N'demo-hash-client4',     N'Client',     1),
(5,  N'Kavindu Perera',       N'kavindu@visioncraft.ai',   N'demo-hash-freelancer1', N'Freelancer', 1),
(6,  N'Nethmi Silva',         N'nethmi@deepgrid.io',       N'demo-hash-freelancer2', N'Freelancer', 1),
(7,  N'Sahan Rajapaksha',     N'sahan@nlplabs.lk',         N'demo-hash-freelancer3', N'Freelancer', 1),
(8,  N'Ishara Gunasekara',    N'ishara@mlops.dev',         N'demo-hash-freelancer4', N'Freelancer', 1),
(9,  N'Chathura Bandara',     N'chathura@dataforge.lk',    N'demo-hash-freelancer5', N'Freelancer', 1),
(10, N'Malithi De Alwis',     N'malithi@speechai.lk',      N'demo-hash-freelancer6', N'Freelancer', 1),
(11, N'Dinuka Herath',        N'dinuka@edgevision.lk',     N'demo-hash-freelancer7', N'Freelancer', 1),
(12, N'oshadi Ranasinghe',    N'oshadi@promptcraft.lk',    N'demo-hash-freelancer8', N'Freelancer', 1),
(13, N'Kasun Wijesinghe',     N'admin@signoff.ai',         N'demo-hash-admin',       N'Admin',      1),
(14, N'Shalini Ratnayake',    N'manager@signoff.ai',       N'demo-hash-manager',     N'Manager',    1);
SET IDENTITY_INSERT dbo.UserAccount OFF;
GO

-- 2. ClientProfile (4 clients)
INSERT INTO dbo.ClientProfile (ClientId, CompanyName, Industry, ContactPhone, Country, Bio) VALUES
(1, N'CeylonMart Online Retail',   N'E-Commerce & Warehousing', N'+94 77 210 4410', N'Sri Lanka', N'Fast-growing online retailer automating warehouse inventory checks with computer vision.'),
(2, N'LankaPort Logistics',        N'Supply Chain',             N'+94 71 340 8821', N'Sri Lanka', N'Freight and customs automation company deploying OCR and forecasting models.'),
(3, N'MediScan Diagnostics',       N'Healthcare Tech',          N'+94 77 905 1134', N'Sri Lanka', N'Diagnostic clinics building AI triage and medical document extraction pipelines.'),
(4, N'FinPulse Microfinance',      N'FinTech',                  N'+94 76 551 9044', N'Sri Lanka', N'Digital lending platform focused on fraud detection and Sinhala/English customer support.');
GO

-- 3. FreelancerProfile (8 freelancers)
INSERT INTO dbo.FreelancerProfile (FreelancerId, Headline, Bio, HourlyRateLKR, YearsExperience, PortfolioUrl, City) VALUES
(5,  N'Computer Vision & Retail Object Counting Specialist', N'4+ years building YOLO/OpenCV shelf and warehouse counting pipelines with strict accuracy evaluation.', 4500.00, 4, N'https://github.com/kavindu-cv', N'Colombo'),
(6,  N'Senior Deep Learning & Image Processing Engineer',    N'Specialized in dense object detection, overlapping item segmentation, and edge deployment.',        5200.00, 5, N'https://github.com/nethmi-dl', N'Kandy'),
(7,  N'NLP & Multilingual LLM Engineer',                   N'Builds RAG assistants, Sinhala/English intent classifiers, and document summarizers.',             4800.00, 4, N'https://github.com/sahan-nlp', N'Colombo'),
(8,  N'MLOps & Model Deployment Architect',                N'Docker, FastAPI, ONNX optimization, and automated CI/CD evaluation pipelines.',                    5500.00, 6, N'https://github.com/ishara-mlops', N'Galle'),
(9,  N'Tabular ML & Demand Forecasting Analyst',           N'Time-series forecasting, anomaly detection, and credit risk scoring.',                             4000.00, 3, N'https://github.com/chathura-ml', N'Negombo'),
(10, N'Speech Recognition & Audio AI Developer',           N'Whisper fine-tuning, call-center transcription, and voice activity pipelines.',                    4600.00, 3, N'https://github.com/malithi-speech', N'Colombo'),
(11, N'Edge Vision & Quality Inspection Engineer',         N'Industrial defect detection and real-time camera stream analytics.',                               4300.00, 4, N'https://github.com/dinuka-edge', N'Moratuwa'),
(12, N'Generative AI & Document Extraction Specialist',    N'Invoice OCR, structured JSON extraction, and prompt evaluation harnesses.',                        4200.00, 3, N'https://github.com/oshadi-genai', N'Kurunegala');
GO

-- 4. Skill (12 skills)
SET IDENTITY_INSERT dbo.Skill ON;
INSERT INTO dbo.Skill (SkillId, SkillName, Category, IsActive) VALUES
(1,  N'Python',              N'Programming',       1),
(2,  N'Computer Vision',     N'AI Domain',         1),
(3,  N'Image Processing',    N'AI Domain',         1),
(4,  N'PyTorch',             N'Framework',         1),
(5,  N'OpenCV',              N'Library',           1),
(6,  N'NLP',                 N'AI Domain',         1),
(7,  N'LLM & RAG',           N'Generative AI',     1),
(8,  N'Document OCR',        N'AI Domain',         1),
(9,  N'Time-Series ML',      N'Predictive ML',     1),
(10, N'FastAPI Deployment',  N'MLOps',             1),
(11, N'Speech-to-Text',      N'Audio AI',          1),
(12, N'Model Evaluation',    N'Quality Assurance', 1);
SET IDENTITY_INSERT dbo.Skill OFF;
GO

-- 5. AIService (10 AI services)
SET IDENTITY_INSERT dbo.AIService ON;
INSERT INTO dbo.AIService (ServiceId, ServiceName, Description, BaseTimelineDays, IsActive) VALUES
(1,  N'Object Detection & Counting',   N'Count and localize items in retail, warehouse, or manufacturing photos.', 14, 1),
(2,  N'Document OCR & Extraction',     N'Extract structured fields from invoices, receipts, and customs forms.',    12, 1),
(3,  N'Custom RAG Chatbot',            N'Domain-grounded question answering over company policies and docs.',      16, 1),
(4,  N'Visual Defect Inspection',      N'Identify surface defects or packaging issues from camera feeds.',         18, 1),
(5,  N'Demand & Inventory Forecasting',N'Predict SKU demand and reorder points from historical sales.',          14, 1),
(6,  N'Fraud & Anomaly Detection',     N'Flag suspicious financial or operational transactions in real time.',     20, 1),
(7,  N'Speech Transcription Pipeline', N'Convert customer support audio recordings into searchable transcripts.',  15, 1),
(8,  N'Sentiment & Review Analytics',  N'Classify customer feedback polarity and extract product themes.',         10, 1),
(9,  N'Medical Image Triage',          N'Pre-screen diagnostic scans and highlight regions of interest.',          25, 1),
(10, N'MLOps API Containerization',    N'Package trained AI models into documented FastAPI/Docker endpoints.',      8, 1);
SET IDENTITY_INSERT dbo.AIService OFF;
GO

-- 6. FreelancerSkill
INSERT INTO dbo.FreelancerSkill (FreelancerId, SkillId, ProficiencyLevel) VALUES
(5, 1, N'Expert'), (5, 2, N'Expert'), (5, 3, N'Expert'), (5, 5, N'Expert'), (5, 12, N'Advanced'),
(6, 1, N'Expert'), (6, 2, N'Expert'), (6, 3, N'Advanced'), (6, 4, N'Expert'),
(7, 1, N'Expert'), (7, 6, N'Expert'), (7, 7, N'Expert'),
(8, 1, N'Expert'), (8, 10, N'Expert'), (8, 12, N'Advanced'),
(9, 1, N'Advanced'), (9, 9, N'Expert'), (9, 12, N'Advanced'),
(10, 1, N'Advanced'), (10, 11, N'Expert'), (10, 6, N'Intermediate'),
(11, 1, N'Expert'), (11, 2, N'Advanced'), (11, 3, N'Advanced'), (11, 5, N'Advanced'),
(12, 1, N'Advanced'), (12, 7, N'Advanced'), (12, 8, N'Expert');
GO

-- 7. FreelancerService
INSERT INTO dbo.FreelancerService (FreelancerId, ServiceId, CustomRateLKR) VALUES
(5, 1, 20000.00), (5, 4, 28000.00),
(6, 1, 24500.00), (6, 9, 38000.00),
(7, 3, 25000.00), (7, 8, 16000.00),
(8, 10, 18000.00), (8, 6, 32000.00),
(9, 5, 22000.00), (9, 6, 30000.00),
(10, 7, 24000.00),
(11, 1, 21000.00), (11, 4, 26000.00),
(12, 2, 19000.00), (12, 3, 23000.00);
GO

-- 8. Project (10 projects: Project 1 is the main live demo story!)
SET IDENTITY_INSERT dbo.Project ON;
INSERT INTO dbo.Project (ProjectId, ClientId, ServiceId, Title, Description, BudgetLKR, DeadlineDate, Status, CreatedAt) VALUES
(1,  1, 1, N'Warehouse Product Counting from Photos',
     N'We need an AI tool to accurately count stocked products in warehouse shelf photos, including partially overlapping cartons and multi-row items, with an evaluation pass of at least 18/20 test photos.',
     20000.00, '2026-12-28', N'Open', '2026-11-28T09:00:00'),
(2,  1, 8, N'Customer Review Theme Classifier',
     N'Classify 5,000 e-commerce product reviews into delivery, packaging, and product quality themes with confidence scores.',
     18000.00, '2026-12-15', N'Completed', '2026-10-02T10:30:00'),
(3,  2, 2, N'Customs Waybill OCR Extractor',
     N'Extract container ID, HS code, weight, and consignee fields from scanned PDF/JPG customs waybills into JSON.',
     24000.00, '2026-12-20', N'In Progress', '2026-10-18T08:15:00'),
(4,  2, 5, N'Container Yard Demand Forecasting',
     N'Weekly inbound container volume forecasting model for Colombo terminal scheduling.',
     22000.00, '2026-12-22', N'Completed', '2026-09-12T11:00:00'),
(5,  3, 9, N'Chest X-Ray Quality Triage Screener',
     N'Pre-screen uploaded clinic X-rays for blur/orientation issues and flag urgent anomalies for radiologist review.',
     36000.00, '2026-12-30', N'In Progress', '2026-11-05T14:00:00'),
(6,  3, 3, N'Clinic Policy & SOP RAG Assistant',
     N'Internal AI assistant answering staff questions strictly from 120 approved clinical SOP PDFs with citations.',
     25000.00, '2026-12-18', N'Completed', '2026-09-20T09:45:00'),
(7,  4, 6, N'Micro-Loan Application Fraud Scorer',
     N'Detect duplicate identity patterns and anomalous loan applications prior to disbursement.',
     30000.00, '2027-01-08', N'Assigned', '2026-11-22T16:20:00'),
(8,  4, 7, N'Support Call Audio Transcription',
     N'Transcribe recorded English and mixed-language support calls and tag escalation keywords.',
     24000.00, '2027-01-12', N'Open', '2026-11-29T10:10:00'),
(9,  1, 4, N'Damaged Parcel Box Detector',
     N'Detect crushed corners and torn tape on outgoing courier boxes from packing bench camera snapshots.',
     26000.00, '2027-01-15', N'Open', '2026-12-01T12:00:00'),
(10, 2, 10, N'Waybill OCR FastAPI Dockerization',
     N'Package existing OCR inference scripts into a hardened FastAPI microservice with health checks.',
     18000.00, '2026-12-10', N'Completed', '2026-08-28T07:50:00');
SET IDENTITY_INSERT dbo.Project OFF;
GO

-- 9. ProjectSkill
INSERT INTO dbo.ProjectSkill (ProjectId, SkillId, IsMandatory) VALUES
(1, 1, 1), (1, 2, 1), (1, 3, 1),
(2, 1, 1), (2, 6, 1),
(3, 1, 1), (3, 8, 1), (3, 3, 0),
(4, 1, 1), (4, 9, 1),
(5, 1, 1), (5, 2, 1), (5, 4, 1),
(6, 1, 1), (6, 7, 1),
(7, 1, 1), (7, 9, 1), (7, 12, 1),
(8, 1, 1), (8, 11, 1),
(9, 1, 1), (9, 2, 1), (9, 5, 1),
(10, 1, 1), (10, 10, 1);
GO

-- 10. Proposal (12 proposals: including 2 competing proposals on Project 1!)
SET IDENTITY_INSERT dbo.Proposal ON;
INSERT INTO dbo.Proposal (ProposalId, ProjectId, FreelancerId, QuotedAmountLKR, EstimatedDeliveryDate, ProposalSummary, ProposedMilestonesJson, Status, SubmittedAt) VALUES
(1,  1, 5, 20000.00, '2026-12-24',
     N'I will build a YOLOv8 + SAHI tiled inference counter tailored for dense warehouse shelves so overlapping products are separated cleanly. Includes Prototype, 20-photo Evaluation Benchmark, and Handover.',
     N'[{"title":"Prototype","acceptanceCriterion":"Sample photos must display accurate bounding boxes and product count","agreedAmountLKR":5000,"dueDate":"2026-12-12"},{"title":"Testing","acceptanceCriterion":"Achieve correct product count on at least 18 out of 20 test photos","agreedAmountLKR":8000,"dueDate":"2026-12-19"},{"title":"Handover","acceptanceCriterion":"Deliver source files, weights, and setup guide","agreedAmountLKR":7000,"dueDate":"2026-12-24"}]',
     N'Submitted', '2026-11-29T11:20:00'),
(2,  1, 6, 24500.00, '2026-12-27',
     N'Custom Faster R-CNN + watershed post-processing pipeline with web test harness and detailed error report across 20 test images.',
     N'[{"title":"Prototype","acceptanceCriterion":"Sample photos display product count","agreedAmountLKR":6500,"dueDate":"2026-12-14"},{"title":"Testing","acceptanceCriterion":"At least 18/20 test photos counted accurately","agreedAmountLKR":10000,"dueDate":"2026-12-21"},{"title":"Handover","acceptanceCriterion":"Deliver source files and setup guide","agreedAmountLKR":8000,"dueDate":"2026-12-27"}]',
     N'Submitted', '2026-11-29T15:40:00'),
(3,  2, 7, 18000.00, '2026-11-15', N'Fine-tuned transformer classifier with calibration report.', NULL, N'Accepted',  '2026-10-03T12:00:00'),
(4,  2, 12, 19500.00, '2026-11-18', N'Zero-shot LLM tagging pipeline with JSON output.', NULL, N'Rejected',  '2026-10-03T16:10:00'),
(5,  3, 12, 24000.00, '2026-12-18', N'PaddleOCR + layout parser for customs waybill fields.', NULL, N'Accepted',  '2026-10-20T09:00:00'),
(6,  3, 5, 26000.00, '2026-12-20', N'OpenCV deskew + Tesseract hybrid pipeline.', NULL, N'Rejected',  '2026-10-20T14:00:00'),
(7,  4, 9, 22000.00, '2026-10-30', N'LightGBM + Prophet ensemble forecasting pipeline.', NULL, N'Accepted',  '2026-09-14T10:00:00'),
(8,  5, 6, 36000.00, '2026-12-28', N'DenseNet quality check + anomaly heatmap generator.', NULL, N'Accepted',  '2026-11-06T11:30:00'),
(9,  6, 7, 25000.00, '2026-11-02', N'Hybrid BM25 + vector RAG with strict page citations.', NULL, N'Accepted',  '2026-09-21T13:15:00'),
(10, 7, 9, 30000.00, '2027-01-05', N'XGBoost fraud scorer with SHAP explainability.', NULL, N'Accepted',  '2026-11-23T09:30:00'),
(11, 8, 10, 24000.00, '2027-01-10', N'Whisper v3 fine-tune with keyword spotting.', NULL, N'Submitted', '2026-11-30T10:00:00'),
(12, 10, 8, 18000.00, '2026-10-10', N'Dockerized FastAPI service with Swagger docs.', NULL, N'Accepted',  '2026-08-29T11:00:00');
SET IDENTITY_INSERT dbo.Proposal OFF;
GO

-- 11. Assignment (6 active/completed assignments; Project 1 stays Open until live demo!)
SET IDENTITY_INSERT dbo.Assignment ON;
INSERT INTO dbo.Assignment (AssignmentId, ProjectId, ProposalId, ClientId, FreelancerId, AgreedAmountLKR, AssignedAt, Status) VALUES
(1, 2, 3,  1, 7,  18000.00, '2026-10-04T10:00:00', N'Completed'),
(2, 3, 5,  2, 12, 24000.00, '2026-10-21T11:00:00', N'Active'),
(3, 4, 7,  2, 9,  22000.00, '2026-09-15T09:00:00', N'Completed'),
(4, 5, 8,  3, 6,  36000.00, '2026-11-07T10:30:00', N'Active'),
(5, 6, 9,  3, 7,  25000.00, '2026-09-22T15:00:00', N'Completed'),
(6, 7, 10, 4, 9,  30000.00, '2026-11-24T12:00:00', N'Active'),
(7, 10, 12, 2, 8, 18000.00, '2026-08-30T09:00:00', N'Completed');
SET IDENTITY_INSERT dbo.Assignment OFF;
GO

-- Ensure Project statuses match Assignments
UPDATE dbo.Project SET Status = N'Completed' WHERE ProjectId IN (2, 4, 6, 10);
UPDATE dbo.Project SET Status = N'In Progress' WHERE ProjectId IN (3, 5);
UPDATE dbo.Project SET Status = N'Assigned' WHERE ProjectId = 7;
GO

-- 12. Milestone (15 milestones across Assignments 1..7)
SET IDENTITY_INSERT dbo.Milestone ON;
INSERT INTO dbo.Milestone (MilestoneId, AssignmentId, SequenceOrder, Title, AcceptanceCriterion, AgreedAmountLKR, DueDate, Status, PaymentStatus) VALUES
-- Assignment 1 (Project 2 - Completed)
(1, 1, 1, N'Baseline Classifier', N'F1 score >= 0.85 on 500 labeled sample reviews', 6000.00, '2026-10-15', N'Approved', N'Paid'),
(2, 1, 2, N'Batch Evaluation',    N'Process all 5,000 reviews with <= 2% error rate', 12000.00, '2026-10-30', N'Approved', N'Paid'),
-- Assignment 2 (Project 3 - In Progress, shows Revision -> Approval timeline)
(3, 2, 1, N'OCR Prototype',       N'Extract 4 core fields on 10 sample waybills', 7000.00, '2026-11-05', N'Approved', N'Paid'),
(4, 2, 2, N'Accuracy Benchmark',  N'Field-level accuracy >= 92% on 25 test waybills', 10000.00, '2026-11-25', N'Submitted', N'Unpaid'),
(5, 2, 3, N'Handover Package',    N'Source code, sample JSON schema, and README', 7000.00, '2026-12-15', N'Pending', N'Unpaid'),
-- Assignment 3 (Project 4 - Completed)
(6, 3, 1, N'Feature Pipeline',    N'Clean historical yard logs and holiday calendar features', 7000.00, '2026-09-28', N'Approved', N'Paid'),
(7, 3, 2, N'Forecast Validation', N'MAPE under 8% across 12-week holdout window', 15000.00, '2026-10-20', N'Approved', N'Paid'),
-- Assignment 4 (Project 5 - In Progress, shows Revision Requested)
(8, 4, 1, N'Blur & Orientation Check', N'Flag blurred/rotated X-rays with 95% recall', 12000.00, '2026-11-22', N'Approved', N'Partially Paid'),
(9, 4, 2, N'Triage Model Testing',     N'Sensitivity >= 90% on 40 validation scans', 14000.00, '2026-12-10', N'Revision Requested', N'Unpaid'),
(10, 4, 3, N'Clinic Deployment Guide', N'ONNX model weights and deployment manual', 10000.00, '2026-12-26', N'Pending', N'Unpaid'),
-- Assignment 5 (Project 6 - Completed)
(11, 5, 1, N'SOP Ingestion Index', N'Chunk and index all 120 clinical SOP PDFs', 9000.00, '2026-10-05', N'Approved', N'Paid'),
(12, 5, 2, N'Citation Accuracy Test', N'Correct grounded answer on 28/30 QA prompts', 16000.00, '2026-10-28', N'Approved', N'Paid'),
-- Assignment 6 (Project 7 - Assigned)
(13, 6, 1, N'Risk Feature Prototype', N'Feature store script and baseline ROC-AUC', 10000.00, '2026-12-12', N'Pending', N'Unpaid'),
(14, 6, 2, N'Production Scoring API', N'Latency < 120ms and SHAP top-3 risk reasons', 20000.00, '2027-01-03', N'Pending', N'Unpaid'),
-- Assignment 7 (Project 10 - Completed)
(15, 7, 1, N'FastAPI Docker Release', N'Container passes load test and Swagger verification', 18000.00, '2026-10-05', N'Approved', N'Paid');
SET IDENTITY_INSERT dbo.Milestone OFF;
GO

-- 13. Submission (11 submission versions demonstrating v1 -> v2 iteration!)
SET IDENTITY_INSERT dbo.Submission ON;
INSERT INTO dbo.Submission (SubmissionId, MilestoneId, FreelancerId, VersionNumber, DeliverableSummary, TestResultMetric, ArtifactUrl, SubmittedAt) VALUES
(1,  1, 7,  1, N'Trained DistilBERT theme classifier on 500 stratified review samples.', N'F1 = 0.88', N'https://github.com/sahan-nlp/review-clf/releases/v1', '2026-10-13T16:00:00'),
(2,  2, 7,  1, N'Batch export script executed on 5,000 rows; confusion matrix attached.', N'Error rate = 1.6%', N'https://github.com/sahan-nlp/review-clf/releases/v2', '2026-10-28T17:30:00'),
(3,  3, 12, 1, N'Initial OCR pipeline using Tesseract on 10 sample waybills.', N'8/10 exact matches', N'https://github.com/oshadi-genai/waybill-ocr/v1', '2026-11-01T14:20:00'),
(4,  3, 12, 2, N'Switched to PaddleOCR + deskew pre-processing to fix rotated container IDs.', N'10/10 exact matches', N'https://github.com/oshadi-genai/waybill-ocr/v2', '2026-11-04T18:10:00'),
(5,  4, 12, 1, N'Evaluated on 25 multi-carrier test waybills with schema validator.', N'94.2% field accuracy', N'https://github.com/oshadi-genai/waybill-ocr/v3', '2026-11-24T11:45:00'),
(6,  6, 9,  1, N'Built automated yard feature pipeline and missing-date imputer.', N'0 missing rows', N'https://github.com/chathura-ml/yard-forecast/v1', '2026-09-27T15:00:00'),
(7,  7, 9,  1, N'Backtested LightGBM + Prophet ensemble over 12-week holdout.', N'MAPE = 6.9%', N'https://github.com/chathura-ml/yard-forecast/v2', '2026-10-18T19:00:00'),
(8,  8, 6,  1, N'Laplacian variance + orientation classifier evaluated on 60 clinic scans.', N'96.7% recall', N'https://github.com/nethmi-dl/xray-triage/v1', '2026-11-20T12:10:00'),
(9,  9, 6,  1, N'Initial DenseNet triage model tested on 40 validation scans.', N'Sensitivity = 82.5% (33/40)', N'https://github.com/nethmi-dl/xray-triage/v2', '2026-12-02T10:00:00'),
(10, 11, 7, 1, N'Indexed all 120 SOP PDFs with metadata page tags.', N'120/120 PDFs indexed', N'https://github.com/sahan-nlp/sop-rag/v1', '2026-10-04T16:40:00'),
(11, 12, 7, 1, N'Evaluated 30 clinical SOP benchmark questions with strict page citations.', N'29/30 accurate citations', N'https://github.com/sahan-nlp/sop-rag/v2', '2026-10-26T15:30:00'),
(12, 15, 8, 1, N'Docker image pushed with OpenAPI schema and 100-req load test report.', N'p95 latency = 64ms', N'https://github.com/ishara-mlops/waybill-api/v1', '2026-10-03T13:15:00');
SET IDENTITY_INSERT dbo.Submission OFF;
GO

-- 14. SubmissionDecision (10 decisions tracing revisions & approvals)
SET IDENTITY_INSERT dbo.SubmissionDecision ON;
INSERT INTO dbo.SubmissionDecision (DecisionId, SubmissionId, ClientId, Decision, Feedback, DecidedAt) VALUES
(1,  1,  1, N'Approved',           N'Strong precision across all three review categories.', '2026-10-14T10:00:00'),
(2,  2,  1, N'Approved',           N'Batch export verified on full 5,000-row dataset.', '2026-10-29T11:15:00'),
(3,  3,  2, N'Revision Requested', N'Rotated container IDs on 2 scanned waybills were misread.', '2026-11-02T09:30:00'),
(4,  4,  2, N'Approved',           N'Deskew pre-processing fixed both rotated scans. Clean JSON output.', '2026-11-05T10:20:00'),
(5,  6,  2, N'Approved',           N'Feature pipeline handles Sri Lankan public holidays accurately.', '2026-09-28T11:00:00'),
(6,  7,  2, N'Approved',           N'MAPE 6.9% beats our 8% target.', '2026-10-19T14:00:00'),
(7,  8,  3, N'Approved',           N'Blur detection catches low-quality portable X-rays reliably.', '2026-11-21T16:00:00'),
(8,  9,  3, N'Revision Requested', N'Sensitivity is 82.5%; we require >= 90% and fewer missed subtle opacities.', '2026-12-03T09:45:00'),
(9,  10, 3, N'Approved',           N'All 120 SOP documents verified in vector index.', '2026-10-05T09:00:00'),
(10, 11, 3, N'Approved',           N'29/30 citation accuracy confirmed by clinical lead.', '2026-10-27T11:30:00'),
(11, 12, 2, N'Approved',           N'Container runs cleanly in staging.', '2026-10-04T10:00:00');
SET IDENTITY_INSERT dbo.SubmissionDecision OFF;
GO

-- 15. Payment (10 payment records across milestones, including partial payments on Milestone 8)
SET IDENTITY_INSERT dbo.Payment ON;
INSERT INTO dbo.Payment (PaymentId, MilestoneId, RecordedByClientId, AmountLKR, PaymentReference, PaymentDate, Notes) VALUES
(1,  1,  1,  6000.00, N'LKR-TXN-20261014-01', '2026-10-14', N'Milestone 1 full settlement'),
(2,  2,  1, 12000.00, N'LKR-TXN-20261029-02', '2026-10-29', N'Final milestone payment'),
(3,  3,  2,  7000.00, N'LKR-TXN-20261105-03', '2026-11-05', N'OCR Prototype approved payment'),
(4,  6,  2,  7000.00, N'LKR-TXN-20260928-04', '2026-09-28', N'Feature pipeline bank transfer'),
(5,  7,  2, 15000.00, N'LKR-TXN-20261019-05', '2026-10-19', N'Forecast validation settlement'),
(6,  8,  3,  6000.00, N'LKR-TXN-20261121-06', '2026-11-21', N'First 50% partial payment for Milestone 1'),
(7,  11, 3,  9000.00, N'LKR-TXN-20261005-07', '2026-10-05', N'SOP ingestion bank slip'),
(8,  12, 3,  8000.00, N'LKR-TXN-20261027-08', '2026-10-27', N'First tranche on Citation Accuracy'),
(9,  12, 3,  8000.00, N'LKR-TXN-20261102-09', '2026-11-02', N'Remaining balance on Citation Accuracy'),
(10, 15, 2, 18000.00, N'LKR-TXN-20261004-10', '2026-10-04', N'Docker release full settlement');
SET IDENTITY_INSERT dbo.Payment OFF;
GO

-- 16. Review (8 two-way reviews across the 4 completed assignments)
SET IDENTITY_INSERT dbo.Review ON;
INSERT INTO dbo.Review (ReviewId, AssignmentId, ReviewerUserId, RevieweeUserId, ReviewerRole, Rating, Comment, CreatedAt) VALUES
(1, 1, 1, 7,  N'Client',     5, N'Clear milestone deliverables and accurate classifier results.', '2026-10-30T10:00:00'),
(2, 1, 7, 1,  N'Freelancer', 5, N'Prompt feedback and fast payment recording after approval.', '2026-10-30T12:00:00'),
(3, 3, 2, 9,  N'Client',     5, N'Forecasting error stayed well below our 8% acceptance target.', '2026-10-20T09:00:00'),
(4, 3, 9, 2,  N'Freelancer', 4, N'Well-structured historical data and clear acceptance criteria.', '2026-10-20T15:30:00'),
(5, 5, 3, 7,  N'Client',     5, N'Citation accuracy exceeded expectations across clinical SOPs.', '2026-11-02T14:00:00'),
(6, 5, 7, 3,  N'Freelancer', 5, N'Smooth verification process and great collaboration.', '2026-11-02T17:15:00'),
(7, 7, 2, 8,  N'Client',     5, N'Clean Docker setup and thorough Swagger documentation.', '2026-10-05T11:00:00'),
(8, 7, 8, 2,  N'Freelancer', 5, N'Clear handover checklist and timely settlement.', '2026-10-05T14:20:00');
SET IDENTITY_INSERT dbo.Review OFF;
GO

-- 17. Complaint (4 realistic moderation tickets for Admin Dashboard)
SET IDENTITY_INSERT dbo.Complaint ON;
INSERT INTO dbo.Complaint (ComplaintId, ReporterUserId, AgainstUserId, ProjectId, Subject, Description, Status, AdminNotes, CreatedAt, ResolvedAt) VALUES
(1, 6, 3, 5, N'Clarification on chest X-ray validation ground truth labels',
     N'Three scans in the 40-image validation set had conflicting radiologist labels.', N'Under Review',
     N'Requested client clinic to verify labels for scan IDs #14, #22, and #31.', '2026-12-03T13:00:00', NULL),
(2, 2, 12, 3, N'Delayed Milestone 2 benchmark submission',
     N'Benchmark test results arrived two days after initial estimate.', N'Resolved',
     N'Freelancer submitted Version 1 with 94.2% accuracy; both parties agreed to proceed.', '2026-11-22T10:00:00', '2026-11-24T12:00:00'),
(3, 8, NULL, NULL, N'Request to add ONNX Runtime as a catalogued skill',
     N'Clients frequently request ONNX optimization under MLOps projects.', N'Resolved',
     N'Admin noted for next skill taxonomy update.', '2026-11-10T09:15:00', '2026-11-11T11:00:00'),
(4, 1, 6, NULL, N'Proposal quote discrepancy inquiry',
     N'Asked whether quote includes dataset labeling or only inference.', N'Dismissed',
     N'Clarified in proposal notes; no policy breach.', '2026-11-30T08:40:00', '2026-12-01T10:00:00');
SET IDENTITY_INSERT dbo.Complaint OFF;
GO

-- Additional fictional coursework fixtures.
SET IDENTITY_INSERT dbo.UserAccount ON;
INSERT INTO dbo.UserAccount (UserId, FullName, Email, PasswordHash, Role, IsActive) VALUES
(15, N'Maya Reed', N'client5@example.test', N'demo-only', N'Client', 1),
(16, N'Daniel Park', N'client6@example.test', N'demo-only', N'Client', 1),
(17, N'Leila Gomez', N'client7@example.test', N'demo-only', N'Client', 1),
(18, N'Ava Morgan', N'client8@example.test', N'demo-only', N'Client', 1),
(19, N'Omar Clarke', N'client9@example.test', N'demo-only', N'Client', 1),
(20, N'Nina Patel', N'client10@example.test', N'demo-only', N'Client', 1),
(21, N'Alex Chen', N'alex.chen@example.test', N'demo-only', N'Freelancer', 1),
(22, N'Sam Taylor', N'sam.taylor@example.test', N'demo-only', N'Freelancer', 1);
SET IDENTITY_INSERT dbo.UserAccount OFF;

INSERT INTO dbo.ClientProfile (ClientId, CompanyName, Industry, ContactPhone, Country, Bio) VALUES
(15, N'Harbor Books', N'Retail', NULL, N'Sri Lanka', N'Tracks stock availability for independent bookshops.'),
(16, N'Maple Facilities', N'Property Management', NULL, N'Sri Lanka', N'Processes maintenance requests across office buildings.'),
(17, N'Bright Courses', N'Education', NULL, N'Sri Lanka', N'Publishes training videos for remote learners.'),
(18, N'Evergreen Energy', N'Energy', NULL, N'Sri Lanka', N'Tracks solar generation from monitoring reports.'),
(19, N'Northline Produce', N'Food Distribution', NULL, N'Sri Lanka', N'Plans weekly deliveries using order history.'),
(20, N'Clearwater Archives', N'Records Management', NULL, N'Sri Lanka', N'Digitizes and indexes historical records.');

INSERT INTO dbo.FreelancerProfile (FreelancerId, Headline, Bio, HourlyRateLKR, YearsExperience, PortfolioUrl, City) VALUES
(21, N'Forecasting and NLP Consultant', N'Builds baseline forecasts and evaluates text routing models.', 4100, 3, NULL, N'Colombo'),
(22, N'Accessibility and Speech Engineer', N'Develops transcription workflows and measures caption quality.', 4700, 4, NULL, N'Kandy');

INSERT INTO dbo.FreelancerSkill (FreelancerId, SkillId, ProficiencyLevel) VALUES
(21, 9, N'Advanced'),
(21, 6, N'Advanced'),
(22, 11, N'Expert');

INSERT INTO dbo.FreelancerService (FreelancerId, ServiceId, CustomRateLKR) VALUES
(21, 5, 4100),
(21, 2, 4300),
(22, 7, 4700);

SET IDENTITY_INSERT dbo.Project ON;
INSERT INTO dbo.Project (ProjectId, ClientId, ServiceId, Title, Description, BudgetLKR, DeadlineDate, Status, CreatedAt) VALUES
(11, 15, 5, N'Bookshop Reorder Forecast', N'Forecast demand for frequently reordered books.', 12000, N'2026-11-15', N'Assigned', N'2026-10-22T09:00:00'),
(12, 16, 2, N'Maintenance Request Routing', N'Classify incoming tickets by service team.', 14000, N'2026-12-15', N'Assigned', N'2026-11-21T09:00:00'),
(13, 17, 7, N'Training Video Captions', N'Deliver caption files for six training videos.', 16000, N'2026-12-17', N'Assigned', N'2026-11-25T09:00:00');
SET IDENTITY_INSERT dbo.Project OFF;

INSERT INTO dbo.ProjectSkill (ProjectId, SkillId, IsMandatory) VALUES
(11, 9, 1),
(12, 6, 1),
(13, 11, 1);

SET IDENTITY_INSERT dbo.Proposal ON;
INSERT INTO dbo.Proposal (ProposalId, ProjectId, FreelancerId, QuotedAmountLKR, EstimatedDeliveryDate, ProposalSummary, Status, SubmittedAt) VALUES
(13, 11, 21, 12000, N'2026-11-12', N'Compare seasonal forecasts to a weekly baseline.', N'Accepted', N'2026-10-23T10:00:00'),
(14, 12, 21, 14000, N'2026-12-12', N'Train a ticket classifier with a review queue for low confidence.', N'Accepted', N'2026-11-22T10:00:00'),
(15, 13, 22, 16000, N'2026-12-14', N'Transcribe six videos and review caption timing.', N'Accepted', N'2026-11-26T10:00:00');
SET IDENTITY_INSERT dbo.Proposal OFF;

SET IDENTITY_INSERT dbo.Assignment ON;
INSERT INTO dbo.Assignment (AssignmentId, ProjectId, ProposalId, ClientId, FreelancerId, AgreedAmountLKR, AssignedAt, Status) VALUES
(8, 11, 13, 15, 21, 12000, N'2026-10-24T09:00:00', N'Completed'),
(9, 12, 14, 16, 21, 14000, N'2026-11-23T09:00:00', N'Active'),
(10, 13, 15, 17, 22, 16000, N'2026-11-27T09:00:00', N'Active');
SET IDENTITY_INSERT dbo.Assignment OFF;

SET IDENTITY_INSERT dbo.Milestone ON;
INSERT INTO dbo.Milestone (MilestoneId, AssignmentId, SequenceOrder, Title, AcceptanceCriterion, AgreedAmountLKR, DueDate, Status, PaymentStatus) VALUES
(16, 8, 1, N'Forecast Handover', N'Deliver a reproducible report for a four-week holdout.', 12000, N'2026-11-12', N'Approved', N'Unpaid'),
(17, 9, 1, N'Routing Benchmark', N'Evaluate routing on 100 labeled requests.', 14000, N'2026-12-12', N'Pending', N'Unpaid'),
(18, 10, 1, N'Caption Delivery', N'Deliver a timed SRT file for each of six videos.', 16000, N'2026-12-14', N'Pending', N'Unpaid');
SET IDENTITY_INSERT dbo.Milestone OFF;

SET IDENTITY_INSERT dbo.Submission ON;
INSERT INTO dbo.Submission (SubmissionId, MilestoneId, FreelancerId, VersionNumber, DeliverableSummary, TestResultMetric, SubmittedAt) VALUES
(13, 16, 21, 1, N'Forecast report and reproducible notebook delivered.', N'12% lower error than weekly baseline', N'2026-11-09T09:00:00');
SET IDENTITY_INSERT dbo.Submission OFF;

SET IDENTITY_INSERT dbo.SubmissionDecision ON;
INSERT INTO dbo.SubmissionDecision (DecisionId, SubmissionId, ClientId, Decision, Feedback, DecidedAt) VALUES
(12, 13, 15, N'Approved', N'Four-week validation and setup notes confirmed.', N'2026-11-10T09:00:00');
SET IDENTITY_INSERT dbo.SubmissionDecision OFF;

SET IDENTITY_INSERT dbo.Review ON;
INSERT INTO dbo.Review (ReviewId, AssignmentId, ReviewerUserId, RevieweeUserId, ReviewerRole, Rating, Comment, CreatedAt) VALUES
(9, 8, 15, 21, N'Client', 5, N'The report made forecast errors easy to review.', N'2026-11-13T10:00:00'),
(10, 8, 21, 15, N'Freelancer', 5, N'Stock history and success criteria were clear.', N'2026-11-13T11:00:00');
SET IDENTITY_INSERT dbo.Review OFF;

SET IDENTITY_INSERT dbo.Complaint ON;
INSERT INTO dbo.Complaint (ComplaintId, ReporterUserId, AgainstUserId, ProjectId, Subject, Description, Status, CreatedAt) VALUES
(5, 15, 21, 11, N'Missing bookstore location tags', N'Two location IDs were unclear in the handover report.', N'Open', N'2026-11-14T09:00:00'),
(6, 16, NULL, 12, N'Duplicate ticket labels', N'The routing benchmark contains both Repairs and Repair as labels.', N'Under Review', N'2026-11-29T09:00:00'),
(7, 17, 22, 13, N'Caption format clarification', N'The client requested that all six files use the same timestamp convention.', N'Open', N'2026-11-30T09:00:00'),
(8, 18, NULL, NULL, N'Solar service category request', N'The service catalogue has no renewable-energy forecasting category.', N'Open', N'2026-12-01T09:00:00'),
(9, 19, NULL, NULL, N'Forecast search filters', N'Searching for demand forecasting returns unrelated speech services.', N'Under Review', N'2026-12-02T09:00:00'),
(10, 20, NULL, NULL, N'Digitization scope question', N'The client needs a service for indexing scanned batches by document type.', N'Open', N'2026-12-03T09:00:00');
SET IDENTITY_INSERT dbo.Complaint OFF;

UPDATE dbo.Project SET Status = 'Completed' WHERE ProjectId = 11;
GO
