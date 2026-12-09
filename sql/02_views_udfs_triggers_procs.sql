-- ============================================================================
-- SignOff AI — SQL Server Triggers, UDFs, Views, and Stored Procedures
-- Module: PUSL2019 Information Management & Retrieval
-- File: 02_views_udfs_triggers_procs.sql
-- ============================================================================

USE SignOffAI;
GO

-- ============================================================================
-- TRIGGER 1: Update Project status to 'Assigned' when Assignment is inserted
-- ============================================================================
CREATE OR ALTER TRIGGER dbo.trg_Assignment_AfterInsert
ON dbo.Assignment
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE p
    SET p.Status = N'Assigned'
    FROM dbo.Project p
    INNER JOIN inserted i ON p.ProjectId = i.ProjectId
    WHERE p.Status = N'Open';
END;
GO

-- ============================================================================
-- TRIGGER 2: Recalculate Milestone PaymentStatus & block overpayment
-- ============================================================================
CREATE OR ALTER TRIGGER dbo.trg_Payment_AfterChange
ON dbo.Payment
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @AffectedMilestones TABLE (MilestoneId INT PRIMARY KEY);

    INSERT INTO @AffectedMilestones (MilestoneId)
    SELECT DISTINCT MilestoneId FROM inserted
    UNION
    SELECT DISTINCT MilestoneId FROM deleted;

    -- Guard 1: Payments can only be recorded for Approved milestones
    IF EXISTS (
        SELECT 1
        FROM inserted i
        INNER JOIN dbo.Milestone m ON m.MilestoneId = i.MilestoneId
        WHERE m.Status <> N'Approved'
    )
    BEGIN
        RAISERROR(N'Payment cannot be recorded for a milestone that is not Approved.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;

    -- Guard 2: Total payments for a milestone cannot exceed its AgreedAmountLKR
    IF EXISTS (
        SELECT 1
        FROM @AffectedMilestones am
        INNER JOIN dbo.Milestone m ON m.MilestoneId = am.MilestoneId
        CROSS APPLY (
            SELECT ISNULL(SUM(p.AmountLKR), 0) AS TotalPaid
            FROM dbo.Payment p
            WHERE p.MilestoneId = m.MilestoneId
        ) pay
        WHERE pay.TotalPaid > m.AgreedAmountLKR
    )
    BEGIN
        RAISERROR(N'Total recorded payments cannot exceed the milestone agreed amount.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;

    -- Update PaymentStatus based on calculated total paid
    UPDATE m
    SET m.PaymentStatus = CASE
        WHEN ISNULL(pay.TotalPaid, 0) <= 0 THEN N'Unpaid'
        WHEN pay.TotalPaid < m.AgreedAmountLKR THEN N'Partially Paid'
        ELSE N'Paid'
    END
    FROM dbo.Milestone m
    INNER JOIN @AffectedMilestones am ON am.MilestoneId = m.MilestoneId
    OUTER APPLY (
        SELECT SUM(p.AmountLKR) AS TotalPaid
        FROM dbo.Payment p
        WHERE p.MilestoneId = m.MilestoneId
    ) pay;
END;
GO

-- ============================================================================
-- UDF 1: Calculate Assignment Balance (Agreed Amount - Total Recorded Payments)
-- ============================================================================
CREATE OR ALTER FUNCTION dbo.fn_GetAssignmentBalance (@AssignmentId INT)
RETURNS DECIMAL(12,2)
AS
BEGIN
    DECLARE @Agreed DECIMAL(12,2) = 0;
    DECLARE @Paid   DECIMAL(12,2) = 0;

    SELECT @Agreed = ISNULL(a.AgreedAmountLKR, 0)
    FROM dbo.Assignment a
    WHERE a.AssignmentId = @AssignmentId;

    SELECT @Paid = ISNULL(SUM(p.AmountLKR), 0)
    FROM dbo.Payment p
    INNER JOIN dbo.Milestone m ON m.MilestoneId = p.MilestoneId
    WHERE m.AssignmentId = @AssignmentId;

    RETURN (@Agreed - @Paid);
END;
GO

-- ============================================================================
-- UDF 2: Calculate Freelancer Average Rating from Received Reviews
-- ============================================================================
CREATE OR ALTER FUNCTION dbo.fn_GetFreelancerAverageRating (@FreelancerId INT)
RETURNS DECIMAL(3,2)
AS
BEGIN
    DECLARE @AvgRating DECIMAL(3,2);

    SELECT @AvgRating = CAST(AVG(CAST(r.Rating AS DECIMAL(5,2))) AS DECIMAL(3,2))
    FROM dbo.Review r
    WHERE r.RevieweeUserId = @FreelancerId
      AND r.ReviewerRole = N'Client';

    RETURN ISNULL(@AvgRating, 0.00);
END;
GO

-- ============================================================================
-- VIEW 1: Project Progress Summary
-- ============================================================================
CREATE OR ALTER VIEW dbo.vw_ProjectProgressSummary
AS
SELECT
    p.ProjectId,
    p.Title AS ProjectTitle,
    p.Status AS ProjectStatus,
    s.ServiceName,
    cu.FullName AS ClientName,
    cp.CompanyName,
    fu.FullName AS FreelancerName,
    COUNT(DISTINCT m.MilestoneId) AS TotalMilestones,
    COUNT(DISTINCT CASE WHEN m.Status = N'Approved' THEN m.MilestoneId END) AS ApprovedMilestones,
    COALESCE(
        MAX(sd.DecidedAt),
        MAX(sub.SubmittedAt),
        MAX(a.AssignedAt),
        p.CreatedAt
    ) AS LatestActivityAt
FROM dbo.Project p
INNER JOIN dbo.AIService s ON s.ServiceId = p.ServiceId
INNER JOIN dbo.ClientProfile cp ON cp.ClientId = p.ClientId
INNER JOIN dbo.UserAccount cu ON cu.UserId = cp.ClientId
LEFT JOIN dbo.Assignment a ON a.ProjectId = p.ProjectId
LEFT JOIN dbo.UserAccount fu ON fu.UserId = a.FreelancerId
LEFT JOIN dbo.Milestone m ON m.AssignmentId = a.AssignmentId
LEFT JOIN dbo.Submission sub ON sub.MilestoneId = m.MilestoneId
LEFT JOIN dbo.SubmissionDecision sd ON sd.SubmissionId = sub.SubmissionId
GROUP BY
    p.ProjectId,
    p.Title,
    p.Status,
    s.ServiceName,
    cu.FullName,
    cp.CompanyName,
    fu.FullName,
    p.CreatedAt;
GO

-- ============================================================================
-- VIEW 2: Client Payment Summary by Project
-- ============================================================================
CREATE OR ALTER VIEW dbo.vw_ClientPaymentSummary
AS
SELECT
    p.ProjectId,
    p.ClientId,
    cu.FullName AS ClientName,
    cp.CompanyName,
    p.Title AS ProjectTitle,
    p.Status AS ProjectStatus,
    ISNULL(a.AgreedAmountLKR, p.BudgetLKR) AS AgreedAmountLKR,
    ISNULL(SUM(pay.AmountLKR), 0.00) AS AmountPaidLKR,
    CASE
        WHEN a.AssignmentId IS NOT NULL THEN dbo.fn_GetAssignmentBalance(a.AssignmentId)
        ELSE p.BudgetLKR
    END AS BalanceDueLKR
FROM dbo.Project p
INNER JOIN dbo.ClientProfile cp ON cp.ClientId = p.ClientId
INNER JOIN dbo.UserAccount cu ON cu.UserId = cp.ClientId
LEFT JOIN dbo.Assignment a ON a.ProjectId = p.ProjectId
LEFT JOIN dbo.Milestone m ON m.AssignmentId = a.AssignmentId
LEFT JOIN dbo.Payment pay ON pay.MilestoneId = m.MilestoneId
GROUP BY
    p.ProjectId,
    p.ClientId,
    cu.FullName,
    cp.CompanyName,
    p.Title,
    p.Status,
    a.AssignmentId,
    a.AgreedAmountLKR,
    p.BudgetLKR;
GO

-- ============================================================================
-- STORED PROCEDURE 1: Accept Proposal & Create Assignment + Milestones
-- ============================================================================
CREATE OR ALTER PROCEDURE dbo.sp_AcceptProposal
    @ProjectId  INT,
    @ProposalId INT,
    @ClientId   INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @ProjectOwnerId INT;
        DECLARE @ProjectStatus  NVARCHAR(20);
        DECLARE @FreelancerId   INT;
        DECLARE @QuotedAmount   DECIMAL(12,2);
        DECLARE @MilestonesJson NVARCHAR(MAX);
        DECLARE @ProposalProjId INT;
        DECLARE @ProposalStatus NVARCHAR(20);

        SELECT
            @ProjectOwnerId = p.ClientId,
            @ProjectStatus  = p.Status
        FROM dbo.Project p WITH (UPDLOCK, HOLDLOCK)
        WHERE p.ProjectId = @ProjectId;

        IF @ProjectOwnerId IS NULL
            THROW 50001, N'Project not found.', 1;

        IF @ProjectOwnerId <> @ClientId
            THROW 50002, N'Only the owning client can accept a proposal for this project.', 1;

        IF @ProjectStatus <> N'Open'
            THROW 50003, N'Project is not open for proposal acceptance.', 1;

        IF EXISTS (SELECT 1 FROM dbo.Assignment WHERE ProjectId = @ProjectId)
            THROW 50004, N'An assignment already exists for this project.', 1;

        SELECT
            @ProposalProjId = pr.ProjectId,
            @FreelancerId   = pr.FreelancerId,
            @QuotedAmount   = pr.QuotedAmountLKR,
            @MilestonesJson = pr.ProposedMilestonesJson,
            @ProposalStatus = pr.Status
        FROM dbo.Proposal pr WITH (UPDLOCK, HOLDLOCK)
        WHERE pr.ProposalId = @ProposalId;

        IF @ProposalProjId IS NULL OR @ProposalProjId <> @ProjectId
            THROW 50005, N'Proposal does not belong to the specified project.', 1;

        IF @ProposalStatus <> N'Submitted'
            THROW 50006, N'Only a submitted proposal can be accepted.', 1;

        -- Accept chosen proposal and reject competing proposals
        UPDATE dbo.Proposal
        SET Status = CASE WHEN ProposalId = @ProposalId THEN N'Accepted' ELSE N'Rejected' END
        WHERE ProjectId = @ProjectId AND Status = N'Submitted';

        -- Insert assignment (trg_Assignment_AfterInsert updates Project.Status = 'Assigned')
        INSERT INTO dbo.Assignment (ProjectId, ProposalId, ClientId, FreelancerId, AgreedAmountLKR, Status)
        VALUES (@ProjectId, @ProposalId, @ClientId, @FreelancerId, @QuotedAmount, N'Active');

        DECLARE @AssignmentId INT = SCOPE_IDENTITY();

        -- Create milestones from proposal JSON if provided, else create standard 3-stage split
        IF @MilestonesJson IS NOT NULL AND ISJSON(@MilestonesJson) = 1
        BEGIN
            INSERT INTO dbo.Milestone (AssignmentId, SequenceOrder, Title, AcceptanceCriterion, AgreedAmountLKR, DueDate)
            SELECT
                @AssignmentId,
                ROW_NUMBER() OVER (ORDER BY (SELECT NULL)),
                j.title,
                j.acceptanceCriterion,
                j.agreedAmountLKR,
                TRY_CAST(j.dueDate AS DATE)
            FROM OPENJSON(@MilestonesJson)
            WITH (
                title               NVARCHAR(140) '$.title',
                acceptanceCriterion NVARCHAR(600) '$.acceptanceCriterion',
                agreedAmountLKR     DECIMAL(12,2) '$.agreedAmountLKR',
                dueDate             NVARCHAR(30)  '$.dueDate'
            ) j;
        END
        ELSE
        BEGIN
            INSERT INTO dbo.Milestone (AssignmentId, SequenceOrder, Title, AcceptanceCriterion, AgreedAmountLKR)
            VALUES
                (@AssignmentId, 1, N'Prototype', N'Initial prototype verified on sample inputs', ROUND(@QuotedAmount * 0.25, 2)),
                (@AssignmentId, 2, N'Testing',   N'Evaluation benchmark passes agreed accuracy threshold', ROUND(@QuotedAmount * 0.40, 2)),
                (@AssignmentId, 3, N'Handover',  N'Deliver source files and setup guide', @QuotedAmount - ROUND(@QuotedAmount * 0.25, 2) - ROUND(@QuotedAmount * 0.40, 2));
        END;

        DECLARE @MilestoneTotal DECIMAL(38,2);

        SELECT @MilestoneTotal = SUM(AgreedAmountLKR)
        FROM dbo.Milestone
        WHERE AssignmentId = @AssignmentId;

        IF @MilestoneTotal IS NULL OR @MilestoneTotal <> @QuotedAmount
            THROW 50007, N'The milestone amounts must add up to the quoted amount.', 1;

        COMMIT TRANSACTION;

        SELECT @AssignmentId AS AssignmentId, @ProjectId AS ProjectId, @ProposalId AS AcceptedProposalId;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

-- ============================================================================
-- STORED PROCEDURE 2: Review Latest Pending Submission for a Milestone
-- ============================================================================
CREATE OR ALTER PROCEDURE dbo.sp_ReviewSubmission
    @MilestoneId INT,
    @ClientId    INT,
    @Decision    NVARCHAR(25),
    @Feedback    NVARCHAR(1000)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        IF @Decision NOT IN (N'Approved', N'Revision Requested')
            THROW 50010, N'Decision must be Approved or Revision Requested.', 1;

        DECLARE @AssignedClientId INT;
        DECLARE @AssignmentId     INT;
        DECLARE @ProjectId        INT;

        SELECT
            @AssignedClientId = a.ClientId,
            @AssignmentId     = a.AssignmentId,
            @ProjectId        = a.ProjectId
        FROM dbo.Milestone m
        INNER JOIN dbo.Assignment a ON a.AssignmentId = m.AssignmentId
        WHERE m.MilestoneId = @MilestoneId;

        IF @AssignedClientId IS NULL
            THROW 50011, N'Milestone not found.', 1;

        IF @AssignedClientId <> @ClientId
            THROW 50012, N'Only the assigned client can review submissions for this milestone.', 1;

        -- Pick the latest submission version for this milestone
        DECLARE @LatestSubmissionId INT;
        SELECT TOP 1 @LatestSubmissionId = s.SubmissionId
        FROM dbo.Submission s
        WHERE s.MilestoneId = @MilestoneId
        ORDER BY s.VersionNumber DESC;

        IF @LatestSubmissionId IS NULL
            THROW 50013, N'No submission exists for this milestone.', 1;

        -- Ensure the latest version has not already been reviewed (cannot re-decide or review older version)
        IF EXISTS (SELECT 1 FROM dbo.SubmissionDecision WHERE SubmissionId = @LatestSubmissionId)
            THROW 50014, N'The latest submission version has already been reviewed.', 1;

        INSERT INTO dbo.SubmissionDecision (SubmissionId, ClientId, Decision, Feedback)
        VALUES (@LatestSubmissionId, @ClientId, @Decision, @Feedback);

        UPDATE dbo.Milestone
        SET Status = @Decision
        WHERE MilestoneId = @MilestoneId;

        -- Update Project/Assignment status when all milestones are approved vs still in progress
        IF NOT EXISTS (
            SELECT 1 FROM dbo.Milestone
            WHERE AssignmentId = @AssignmentId AND Status <> N'Approved'
        )
        BEGIN
            UPDATE dbo.Assignment SET Status = N'Completed' WHERE AssignmentId = @AssignmentId;
            UPDATE dbo.Project SET Status = N'Completed' WHERE ProjectId = @ProjectId;
        END
        ELSE
        BEGIN
            UPDATE dbo.Project SET Status = N'In Progress'
            WHERE ProjectId = @ProjectId AND Status = N'Assigned';
        END;

        COMMIT TRANSACTION;

        SELECT @LatestSubmissionId AS ReviewedSubmissionId, @Decision AS RecordedDecision;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO
