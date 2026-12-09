-- ============================================================================
-- SignOff AI — Verification, Demo Workflow & Constraint Testing Queries
-- Module: PUSL2019 Information Management & Retrieval
-- File: 04_verification_and_demo_queries.sql
-- ============================================================================

USE SignOffAI;
GO

-- 1. Inspect Views & UDFs
SELECT * FROM dbo.vw_ProjectProgressSummary ORDER BY ProjectId;
SELECT * FROM dbo.vw_ClientPaymentSummary ORDER BY ProjectId;

SELECT
    u.UserId AS FreelancerId,
    u.FullName,
    dbo.fn_GetFreelancerAverageRating(u.UserId) AS AverageRating
FROM dbo.UserAccount u
WHERE u.Role = N'Freelancer';

SELECT
    a.AssignmentId,
    p.Title,
    a.AgreedAmountLKR,
    dbo.fn_GetAssignmentBalance(a.AssignmentId) AS BalanceDueLKR
FROM dbo.Assignment a
INNER JOIN dbo.Project p ON p.ProjectId = a.ProjectId;
GO

-- 2. Demo Walkthrough on Project 1 ("Warehouse Product Counting from Photos")
-- Before sp_AcceptProposal: Project 1 is 'Open'
SELECT ProjectId, Title, Status FROM dbo.Project WHERE ProjectId = 1;

-- Accept Proposal 1 (Kavindu Perera) by Client 1 (Amaya)
EXEC dbo.sp_AcceptProposal @ProjectId = 1, @ProposalId = 1, @ClientId = 1;

-- After sp_AcceptProposal + Trigger 1: Project 1 Status = 'Assigned' and Milestones created
SELECT ProjectId, Title, Status FROM dbo.Project WHERE ProjectId = 1;
SELECT m.* FROM dbo.Milestone m INNER JOIN dbo.Assignment a ON a.AssignmentId = m.AssignmentId WHERE a.ProjectId = 1;

-- Focus on Testing Milestone (SequenceOrder = 2)
DECLARE @TestingMilestoneId INT = (
    SELECT m.MilestoneId
    FROM dbo.Milestone m
    INNER JOIN dbo.Assignment a ON a.AssignmentId = m.AssignmentId
    WHERE a.ProjectId = 1 AND m.SequenceOrder = 2
);

-- Step 1: Freelancer submits Version 1 (15/20)
INSERT INTO dbo.Submission (MilestoneId, FreelancerId, VersionNumber, DeliverableSummary, TestResultMetric, ArtifactUrl)
VALUES (@TestingMilestoneId, 5, 1, N'Initial YOLOv8 counter on 20 warehouse shelf test photos', N'15/20 correct counts', N'https://github.com/kavindu-cv/warehouse-counter/v1');
UPDATE dbo.Milestone SET Status = N'Submitted' WHERE MilestoneId = @TestingMilestoneId;

-- Step 2: Client requests revision via sp_ReviewSubmission
EXEC dbo.sp_ReviewSubmission
    @MilestoneId = @TestingMilestoneId,
    @ClientId    = 1,
    @Decision    = N'Revision Requested',
    @Feedback    = N'Overlapping products were missed';

-- Step 3: Freelancer submits Version 2 (19/20)
INSERT INTO dbo.Submission (MilestoneId, FreelancerId, VersionNumber, DeliverableSummary, TestResultMetric, ArtifactUrl)
VALUES (@TestingMilestoneId, 5, 2, N'Added SAHI tiled slicing + NMS tuning for overlapping cartons', N'19/20 correct counts', N'https://github.com/kavindu-cv/warehouse-counter/v2');
UPDATE dbo.Milestone SET Status = N'Submitted' WHERE MilestoneId = @TestingMilestoneId;

-- Step 4: Client approves Version 2 via sp_ReviewSubmission
EXEC dbo.sp_ReviewSubmission
    @MilestoneId = @TestingMilestoneId,
    @ClientId    = 1,
    @Decision    = N'Approved',
    @Feedback    = N'19/20 meets the 18/20 acceptance criterion. Approved for payment.';

-- Step 5: Before/After Trigger 2 Payment test (LKR 8,000)
SELECT MilestoneId, Title, Status, PaymentStatus FROM dbo.Milestone WHERE MilestoneId = @TestingMilestoneId;

INSERT INTO dbo.Payment (MilestoneId, RecordedByClientId, AmountLKR, PaymentReference, PaymentDate, Notes)
VALUES (@TestingMilestoneId, 1, 8000.00, N'LKR-TXN-20261207-99', '2026-12-07', N'Testing milestone full settlement');

SELECT MilestoneId, Title, Status, PaymentStatus FROM dbo.Milestone WHERE MilestoneId = @TestingMilestoneId;
GO

-- ============================================================================
-- 3. Negative Constraint & Business Rule Tests (Expected Errors!)
-- ============================================================================

-- Test A: Duplicate proposal by same freelancer on same project (UQ_Proposal_FreelancerProject)
BEGIN TRY
    INSERT INTO dbo.Proposal (ProjectId, FreelancerId, QuotedAmountLKR, EstimatedDeliveryDate, ProposalSummary)
    VALUES (8, 10, 23000.00, '2027-01-11', N'Duplicate proposal attempt');
END TRY
BEGIN CATCH
    PRINT 'Expected Error (Duplicate Proposal): ' + ERROR_MESSAGE();
END CATCH;

-- Test B: Second freelancer acceptance on an already assigned project (sp_AcceptProposal)
BEGIN TRY
    EXEC dbo.sp_AcceptProposal @ProjectId = 1, @ProposalId = 2, @ClientId = 1;
END TRY
BEGIN CATCH
    PRINT 'Expected Error (Second Assignment Blocked): ' + ERROR_MESSAGE();
END CATCH;

-- Test C: Earlier submission approval / re-deciding already reviewed version (UQ_SubmissionDecision_Submission / sp_ReviewSubmission)
BEGIN TRY
    INSERT INTO dbo.SubmissionDecision (SubmissionId, ClientId, Decision, Feedback)
    VALUES (3, 2, N'Approved', N'Trying to change decision on earlier Version 1');
END TRY
BEGIN CATCH
    PRINT 'Expected Error (Earlier Submission Re-decision Blocked): ' + ERROR_MESSAGE();
END CATCH;

-- Test D: Overpayment above milestone agreed amount (trg_Payment_AfterChange)
BEGIN TRY
    INSERT INTO dbo.Payment (MilestoneId, RecordedByClientId, AmountLKR, PaymentReference, PaymentDate, Notes)
    VALUES (8, 3, 9000.00, N'LKR-OVERPAY-TEST', '2026-12-07', N'Milestone 8 is 12,000 with 6,000 already paid; 9,000 overpays');
END TRY
BEGIN CATCH
    PRINT 'Expected Error (Overpayment Blocked): ' + ERROR_MESSAGE();
END CATCH;
GO
