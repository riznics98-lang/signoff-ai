-- ============================================================================
-- SignOff AI — AI Freelancing Platform with Milestone Approval and Payment Tracking
-- Module: PUSL2019 Information Management & Retrieval
-- File: 01_create_tables.sql (SQL Server / T-SQL)
-- Purpose: Creates the normalized (3NF) relational schema with PK, FK, UNIQUE,
--          and CHECK constraints.
-- ============================================================================

IF DB_ID(N'SignOffAI') IS NULL
BEGIN
    CREATE DATABASE SignOffAI;
END
GO

USE SignOffAI;
GO

-- Drop tables in reverse dependency order for clean re-runs
IF OBJECT_ID(N'dbo.Complaint', N'U') IS NOT NULL DROP TABLE dbo.Complaint;
IF OBJECT_ID(N'dbo.Review', N'U') IS NOT NULL DROP TABLE dbo.Review;
IF OBJECT_ID(N'dbo.Payment', N'U') IS NOT NULL DROP TABLE dbo.Payment;
IF OBJECT_ID(N'dbo.SubmissionDecision', N'U') IS NOT NULL DROP TABLE dbo.SubmissionDecision;
IF OBJECT_ID(N'dbo.Submission', N'U') IS NOT NULL DROP TABLE dbo.Submission;
IF OBJECT_ID(N'dbo.Milestone', N'U') IS NOT NULL DROP TABLE dbo.Milestone;
IF OBJECT_ID(N'dbo.Assignment', N'U') IS NOT NULL DROP TABLE dbo.Assignment;
IF OBJECT_ID(N'dbo.Proposal', N'U') IS NOT NULL DROP TABLE dbo.Proposal;
IF OBJECT_ID(N'dbo.ProjectSkill', N'U') IS NOT NULL DROP TABLE dbo.ProjectSkill;
IF OBJECT_ID(N'dbo.Project', N'U') IS NOT NULL DROP TABLE dbo.Project;
IF OBJECT_ID(N'dbo.FreelancerService', N'U') IS NOT NULL DROP TABLE dbo.FreelancerService;
IF OBJECT_ID(N'dbo.FreelancerSkill', N'U') IS NOT NULL DROP TABLE dbo.FreelancerSkill;
IF OBJECT_ID(N'dbo.AIService', N'U') IS NOT NULL DROP TABLE dbo.AIService;
IF OBJECT_ID(N'dbo.Skill', N'U') IS NOT NULL DROP TABLE dbo.Skill;
IF OBJECT_ID(N'dbo.FreelancerProfile', N'U') IS NOT NULL DROP TABLE dbo.FreelancerProfile;
IF OBJECT_ID(N'dbo.ClientProfile', N'U') IS NOT NULL DROP TABLE dbo.ClientProfile;
IF OBJECT_ID(N'dbo.UserAccount', N'U') IS NOT NULL DROP TABLE dbo.UserAccount;
GO

-- 1. UserAccount
CREATE TABLE dbo.UserAccount (
    UserId        INT IDENTITY(1,1) NOT NULL,
    FullName      NVARCHAR(120)     NOT NULL,
    Email         NVARCHAR(160)     NOT NULL,
    PasswordHash  NVARCHAR(255)     NOT NULL,
    Role          NVARCHAR(20)      NOT NULL,
    IsActive      BIT               NOT NULL CONSTRAINT DF_UserAccount_IsActive DEFAULT (1),
    CreatedAt     DATETIME2         NOT NULL CONSTRAINT DF_UserAccount_CreatedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_UserAccount PRIMARY KEY (UserId),
    CONSTRAINT UQ_UserAccount_Email UNIQUE (Email),
    CONSTRAINT CK_UserAccount_Role CHECK (Role IN (N'Client', N'Freelancer', N'Admin', N'Manager'))
);
GO

-- 2. ClientProfile (1:1 subtype of UserAccount)
CREATE TABLE dbo.ClientProfile (
    ClientId      INT               NOT NULL,
    CompanyName   NVARCHAR(150)     NOT NULL,
    Industry      NVARCHAR(100)     NOT NULL,
    ContactPhone  NVARCHAR(30)      NULL,
    Country       NVARCHAR(80)      NOT NULL CONSTRAINT DF_ClientProfile_Country DEFAULT (N'Sri Lanka'),
    Bio           NVARCHAR(500)     NULL,
    CONSTRAINT PK_ClientProfile PRIMARY KEY (ClientId),
    CONSTRAINT FK_ClientProfile_User FOREIGN KEY (ClientId) REFERENCES dbo.UserAccount(UserId)
);
GO

-- 3. FreelancerProfile (1:1 subtype of UserAccount)
CREATE TABLE dbo.FreelancerProfile (
    FreelancerId     INT            NOT NULL,
    Headline         NVARCHAR(160)  NOT NULL,
    Bio              NVARCHAR(1000) NOT NULL,
    HourlyRateLKR    DECIMAL(12,2)  NOT NULL,
    YearsExperience  INT            NOT NULL,
    PortfolioUrl     NVARCHAR(255)  NULL,
    City             NVARCHAR(80)   NOT NULL CONSTRAINT DF_FreelancerProfile_City DEFAULT (N'Colombo'),
    CONSTRAINT PK_FreelancerProfile PRIMARY KEY (FreelancerId),
    CONSTRAINT FK_FreelancerProfile_User FOREIGN KEY (FreelancerId) REFERENCES dbo.UserAccount(UserId),
    CONSTRAINT CK_FreelancerProfile_Rate CHECK (HourlyRateLKR > 0),
    CONSTRAINT CK_FreelancerProfile_Exp CHECK (YearsExperience >= 0)
);
GO

-- 4. Skill
CREATE TABLE dbo.Skill (
    SkillId       INT IDENTITY(1,1) NOT NULL,
    SkillName     NVARCHAR(80)      NOT NULL,
    Category      NVARCHAR(80)      NOT NULL,
    IsActive      BIT               NOT NULL CONSTRAINT DF_Skill_IsActive DEFAULT (1),
    CONSTRAINT PK_Skill PRIMARY KEY (SkillId),
    CONSTRAINT UQ_Skill_SkillName UNIQUE (SkillName)
);
GO

-- 5. AIService
CREATE TABLE dbo.AIService (
    ServiceId         INT IDENTITY(1,1) NOT NULL,
    ServiceName       NVARCHAR(120)     NOT NULL,
    Description       NVARCHAR(500)     NOT NULL,
    BaseTimelineDays  INT               NOT NULL,
    IsActive          BIT               NOT NULL CONSTRAINT DF_AIService_IsActive DEFAULT (1),
    CONSTRAINT PK_AIService PRIMARY KEY (ServiceId),
    CONSTRAINT UQ_AIService_ServiceName UNIQUE (ServiceName),
    CONSTRAINT CK_AIService_Timeline CHECK (BaseTimelineDays > 0)
);
GO

-- 6. FreelancerSkill (M:N bridge)
CREATE TABLE dbo.FreelancerSkill (
    FreelancerId      INT          NOT NULL,
    SkillId           INT          NOT NULL,
    ProficiencyLevel  NVARCHAR(30) NOT NULL CONSTRAINT DF_FreelancerSkill_Level DEFAULT (N'Advanced'),
    CONSTRAINT PK_FreelancerSkill PRIMARY KEY (FreelancerId, SkillId),
    CONSTRAINT FK_FreelancerSkill_Freelancer FOREIGN KEY (FreelancerId) REFERENCES dbo.FreelancerProfile(FreelancerId),
    CONSTRAINT FK_FreelancerSkill_Skill FOREIGN KEY (SkillId) REFERENCES dbo.Skill(SkillId),
    CONSTRAINT CK_FreelancerSkill_Level CHECK (ProficiencyLevel IN (N'Beginner', N'Intermediate', N'Advanced', N'Expert'))
);
GO

-- 7. FreelancerService (M:N bridge)
CREATE TABLE dbo.FreelancerService (
    FreelancerId   INT           NOT NULL,
    ServiceId      INT           NOT NULL,
    CustomRateLKR  DECIMAL(12,2) NOT NULL,
    CONSTRAINT PK_FreelancerService PRIMARY KEY (FreelancerId, ServiceId),
    CONSTRAINT FK_FreelancerService_Freelancer FOREIGN KEY (FreelancerId) REFERENCES dbo.FreelancerProfile(FreelancerId),
    CONSTRAINT FK_FreelancerService_Service FOREIGN KEY (ServiceId) REFERENCES dbo.AIService(ServiceId),
    CONSTRAINT CK_FreelancerService_Rate CHECK (CustomRateLKR > 0)
);
GO

-- 8. Project
CREATE TABLE dbo.Project (
    ProjectId      INT IDENTITY(1,1) NOT NULL,
    ClientId       INT               NOT NULL,
    ServiceId      INT               NOT NULL,
    Title          NVARCHAR(180)     NOT NULL,
    Description    NVARCHAR(2000)    NOT NULL,
    BudgetLKR      DECIMAL(12,2)     NOT NULL,
    DeadlineDate   DATE              NOT NULL,
    Status         NVARCHAR(20)      NOT NULL CONSTRAINT DF_Project_Status DEFAULT (N'Open'),
    CreatedAt      DATETIME2         NOT NULL CONSTRAINT DF_Project_CreatedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Project PRIMARY KEY (ProjectId),
    CONSTRAINT FK_Project_Client FOREIGN KEY (ClientId) REFERENCES dbo.ClientProfile(ClientId),
    CONSTRAINT FK_Project_Service FOREIGN KEY (ServiceId) REFERENCES dbo.AIService(ServiceId),
    CONSTRAINT CK_Project_Budget CHECK (BudgetLKR > 0),
    CONSTRAINT CK_Project_Status CHECK (Status IN (N'Open', N'Assigned', N'In Progress', N'Completed', N'Cancelled'))
);
GO

-- 9. ProjectSkill (M:N bridge)
CREATE TABLE dbo.ProjectSkill (
    ProjectId    INT NOT NULL,
    SkillId      INT NOT NULL,
    IsMandatory  BIT NOT NULL CONSTRAINT DF_ProjectSkill_Mandatory DEFAULT (1),
    CONSTRAINT PK_ProjectSkill PRIMARY KEY (ProjectId, SkillId),
    CONSTRAINT FK_ProjectSkill_Project FOREIGN KEY (ProjectId) REFERENCES dbo.Project(ProjectId),
    CONSTRAINT FK_ProjectSkill_Skill FOREIGN KEY (SkillId) REFERENCES dbo.Skill(SkillId)
);
GO

-- 10. Proposal
CREATE TABLE dbo.Proposal (
    ProposalId             INT IDENTITY(1,1) NOT NULL,
    ProjectId              INT               NOT NULL,
    FreelancerId           INT               NOT NULL,
    QuotedAmountLKR        DECIMAL(12,2)     NOT NULL,
    EstimatedDeliveryDate  DATE              NOT NULL,
    ProposalSummary        NVARCHAR(1500)    NOT NULL,
    ProposedMilestonesJson NVARCHAR(MAX)     NULL,
    Status                 NVARCHAR(20)      NOT NULL CONSTRAINT DF_Proposal_Status DEFAULT (N'Submitted'),
    SubmittedAt            DATETIME2         NOT NULL CONSTRAINT DF_Proposal_SubmittedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Proposal PRIMARY KEY (ProposalId),
    CONSTRAINT FK_Proposal_Project FOREIGN KEY (ProjectId) REFERENCES dbo.Project(ProjectId),
    CONSTRAINT FK_Proposal_Freelancer FOREIGN KEY (FreelancerId) REFERENCES dbo.FreelancerProfile(FreelancerId),
    CONSTRAINT UQ_Proposal_FreelancerProject UNIQUE (FreelancerId, ProjectId),
    CONSTRAINT CK_Proposal_Amount CHECK (QuotedAmountLKR > 0),
    CONSTRAINT CK_Proposal_Status CHECK (Status IN (N'Submitted', N'Accepted', N'Rejected', N'Withdrawn'))
);
GO

-- 11. Assignment (1:1 with Project by design assumption)
CREATE TABLE dbo.Assignment (
    AssignmentId     INT IDENTITY(1,1) NOT NULL,
    ProjectId        INT               NOT NULL,
    ProposalId       INT               NOT NULL,
    ClientId         INT               NOT NULL,
    FreelancerId     INT               NOT NULL,
    AgreedAmountLKR  DECIMAL(12,2)     NOT NULL,
    AssignedAt       DATETIME2         NOT NULL CONSTRAINT DF_Assignment_AssignedAt DEFAULT (SYSUTCDATETIME()),
    Status           NVARCHAR(20)      NOT NULL CONSTRAINT DF_Assignment_Status DEFAULT (N'Active'),
    CONSTRAINT PK_Assignment PRIMARY KEY (AssignmentId),
    CONSTRAINT FK_Assignment_Project FOREIGN KEY (ProjectId) REFERENCES dbo.Project(ProjectId),
    CONSTRAINT FK_Assignment_Proposal FOREIGN KEY (ProposalId) REFERENCES dbo.Proposal(ProposalId),
    CONSTRAINT FK_Assignment_Client FOREIGN KEY (ClientId) REFERENCES dbo.ClientProfile(ClientId),
    CONSTRAINT FK_Assignment_Freelancer FOREIGN KEY (FreelancerId) REFERENCES dbo.FreelancerProfile(FreelancerId),
    CONSTRAINT UQ_Assignment_Project UNIQUE (ProjectId),
    CONSTRAINT UQ_Assignment_Proposal UNIQUE (ProposalId),
    CONSTRAINT CK_Assignment_Amount CHECK (AgreedAmountLKR > 0),
    CONSTRAINT CK_Assignment_Status CHECK (Status IN (N'Active', N'Completed', N'Cancelled'))
);
GO

-- 12. Milestone
CREATE TABLE dbo.Milestone (
    MilestoneId          INT IDENTITY(1,1) NOT NULL,
    AssignmentId         INT               NOT NULL,
    SequenceOrder        INT               NOT NULL,
    Title                NVARCHAR(140)     NOT NULL,
    AcceptanceCriterion  NVARCHAR(600)     NOT NULL,
    AgreedAmountLKR      DECIMAL(12,2)     NOT NULL,
    DueDate              DATE              NULL,
    Status               NVARCHAR(25)      NOT NULL CONSTRAINT DF_Milestone_Status DEFAULT (N'Pending'),
    PaymentStatus        NVARCHAR(20)      NOT NULL CONSTRAINT DF_Milestone_PaymentStatus DEFAULT (N'Unpaid'),
    CONSTRAINT PK_Milestone PRIMARY KEY (MilestoneId),
    CONSTRAINT FK_Milestone_Assignment FOREIGN KEY (AssignmentId) REFERENCES dbo.Assignment(AssignmentId),
    CONSTRAINT UQ_Milestone_Order UNIQUE (AssignmentId, SequenceOrder),
    CONSTRAINT CK_Milestone_Amount CHECK (AgreedAmountLKR > 0),
    CONSTRAINT CK_Milestone_Status CHECK (Status IN (N'Pending', N'Submitted', N'Revision Requested', N'Approved')),
    CONSTRAINT CK_Milestone_PaymentStatus CHECK (PaymentStatus IN (N'Unpaid', N'Partially Paid', N'Paid'))
);
GO

-- 13. Submission
CREATE TABLE dbo.Submission (
    SubmissionId        INT IDENTITY(1,1) NOT NULL,
    MilestoneId         INT               NOT NULL,
    FreelancerId        INT               NOT NULL,
    VersionNumber       INT               NOT NULL,
    DeliverableSummary  NVARCHAR(1200)    NOT NULL,
    TestResultMetric    NVARCHAR(120)     NULL,
    ArtifactUrl         NVARCHAR(300)     NULL,
    SubmittedAt         DATETIME2         NOT NULL CONSTRAINT DF_Submission_SubmittedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Submission PRIMARY KEY (SubmissionId),
    CONSTRAINT FK_Submission_Milestone FOREIGN KEY (MilestoneId) REFERENCES dbo.Milestone(MilestoneId),
    CONSTRAINT FK_Submission_Freelancer FOREIGN KEY (FreelancerId) REFERENCES dbo.FreelancerProfile(FreelancerId),
    CONSTRAINT UQ_Submission_MilestoneVersion UNIQUE (MilestoneId, VersionNumber),
    CONSTRAINT CK_Submission_Version CHECK (VersionNumber >= 1)
);
GO

-- 14. SubmissionDecision (links client review directly to a specific submission version)
CREATE TABLE dbo.SubmissionDecision (
    DecisionId    INT IDENTITY(1,1) NOT NULL,
    SubmissionId  INT               NOT NULL,
    ClientId      INT               NOT NULL,
    Decision      NVARCHAR(25)      NOT NULL,
    Feedback      NVARCHAR(1000)    NOT NULL,
    DecidedAt     DATETIME2         NOT NULL CONSTRAINT DF_SubmissionDecision_DecidedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_SubmissionDecision PRIMARY KEY (DecisionId),
    CONSTRAINT FK_SubmissionDecision_Submission FOREIGN KEY (SubmissionId) REFERENCES dbo.Submission(SubmissionId),
    CONSTRAINT FK_SubmissionDecision_Client FOREIGN KEY (ClientId) REFERENCES dbo.ClientProfile(ClientId),
    CONSTRAINT UQ_SubmissionDecision_Submission UNIQUE (SubmissionId),
    CONSTRAINT CK_SubmissionDecision_Decision CHECK (Decision IN (N'Approved', N'Revision Requested'))
);
GO

-- 15. Payment (multiple partial payments allowed per milestone)
CREATE TABLE dbo.Payment (
    PaymentId           INT IDENTITY(1,1) NOT NULL,
    MilestoneId         INT               NOT NULL,
    RecordedByClientId  INT               NOT NULL,
    AmountLKR           DECIMAL(12,2)     NOT NULL,
    PaymentReference    NVARCHAR(100)     NOT NULL,
    PaymentDate         DATE              NOT NULL,
    Notes               NVARCHAR(300)     NULL,
    CreatedAt           DATETIME2         NOT NULL CONSTRAINT DF_Payment_CreatedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Payment PRIMARY KEY (PaymentId),
    CONSTRAINT FK_Payment_Milestone FOREIGN KEY (MilestoneId) REFERENCES dbo.Milestone(MilestoneId),
    CONSTRAINT FK_Payment_Client FOREIGN KEY (RecordedByClientId) REFERENCES dbo.ClientProfile(ClientId),
    CONSTRAINT CK_Payment_Amount CHECK (AmountLKR > 0)
);
GO

-- 16. Review (two-way reviews per assignment: one from Client, one from Freelancer)
CREATE TABLE dbo.Review (
    ReviewId        INT IDENTITY(1,1) NOT NULL,
    AssignmentId    INT               NOT NULL,
    ReviewerUserId  INT               NOT NULL,
    RevieweeUserId  INT               NOT NULL,
    ReviewerRole    NVARCHAR(20)      NOT NULL,
    Rating          INT               NOT NULL,
    Comment         NVARCHAR(1000)    NOT NULL,
    CreatedAt       DATETIME2         NOT NULL CONSTRAINT DF_Review_CreatedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Review PRIMARY KEY (ReviewId),
    CONSTRAINT FK_Review_Assignment FOREIGN KEY (AssignmentId) REFERENCES dbo.Assignment(AssignmentId),
    CONSTRAINT FK_Review_Reviewer FOREIGN KEY (ReviewerUserId) REFERENCES dbo.UserAccount(UserId),
    CONSTRAINT FK_Review_Reviewee FOREIGN KEY (RevieweeUserId) REFERENCES dbo.UserAccount(UserId),
    CONSTRAINT UQ_Review_AssignmentReviewer UNIQUE (AssignmentId, ReviewerUserId),
    CONSTRAINT CK_Review_Role CHECK (ReviewerRole IN (N'Client', N'Freelancer')),
    CONSTRAINT CK_Review_Rating CHECK (Rating BETWEEN 1 AND 5),
    CONSTRAINT CK_Review_DifferentUsers CHECK (ReviewerUserId <> RevieweeUserId)
);
GO

-- 17. Complaint
CREATE TABLE dbo.Complaint (
    ComplaintId     INT IDENTITY(1,1) NOT NULL,
    ReporterUserId  INT               NOT NULL,
    AgainstUserId   INT               NULL,
    ProjectId       INT               NULL,
    Subject         NVARCHAR(180)     NOT NULL,
    Description     NVARCHAR(1500)    NOT NULL,
    Status          NVARCHAR(25)      NOT NULL CONSTRAINT DF_Complaint_Status DEFAULT (N'Open'),
    AdminNotes      NVARCHAR(1000)    NULL,
    CreatedAt       DATETIME2         NOT NULL CONSTRAINT DF_Complaint_CreatedAt DEFAULT (SYSUTCDATETIME()),
    ResolvedAt      DATETIME2         NULL,
    CONSTRAINT PK_Complaint PRIMARY KEY (ComplaintId),
    CONSTRAINT FK_Complaint_Reporter FOREIGN KEY (ReporterUserId) REFERENCES dbo.UserAccount(UserId),
    CONSTRAINT FK_Complaint_Against FOREIGN KEY (AgainstUserId) REFERENCES dbo.UserAccount(UserId),
    CONSTRAINT FK_Complaint_Project FOREIGN KEY (ProjectId) REFERENCES dbo.Project(ProjectId),
    CONSTRAINT CK_Complaint_Status CHECK (Status IN (N'Open', N'Under Review', N'Resolved', N'Dismissed'))
);
GO
