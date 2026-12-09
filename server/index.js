import express from 'express';
import cors from 'cors';
import { db, ensureSeeded, resetAndSeedDatabase } from './db.js';

ensureSeeded();

const app = express();
app.use(cors());
app.use(express.json());

function getCurrentUser(req) {
  const rawId = req.headers['x-user-id'];
  const userId = rawId ? Number(rawId) : 1;
  const user = db.prepare(`SELECT UserId, FullName, Email, Role, IsActive FROM UserAccount WHERE UserId = ?`).get(userId);
  return user || null;
}

function requireUser(req, res, allowedRoles = null) {
  const user = getCurrentUser(req);
  if (!user) {
    res.status(401).json({ error: 'Active user account not found.' });
    return null;
  }
  if (!user.IsActive) {
    res.status(403).json({ error: 'This user account is deactivated.' });
    return null;
  }
  if (allowedRoles && !allowedRoles.includes(user.Role)) {
    res.status(403).json({ error: `Role '${user.Role}' is not permitted for this action. Required: ${allowedRoles.join(' or ')}.` });
    return null;
  }
  return user;
}

function toCents(value) {
  const amount = Number(value);
  const cents = Math.round(amount * 100);
  if (!(cents > 0 && Number.isSafeInteger(cents)) || Math.abs(amount * 100 - cents) > 0.000001) {
    throw new Error('Amounts must be positive and have at most two decimal places.');
  }
  return cents;
}

function validateMilestoneTotal(milestones, quote) {
  const totalCents = milestones.reduce((sum, milestone) => sum + toCents(milestone.agreedAmountLKR), 0);
  if (totalCents !== toCents(quote)) {
    throw new Error('The milestone amounts must add up to the quoted amount.');
  }
}

function translateDbError(err) {
  const msg = String(err?.message || err);
  if (msg.includes('UNIQUE constraint failed: Proposal.FreelancerId, Proposal.ProjectId')) {
    return { status: 409, message: 'You have already submitted a proposal for this project.' };
  }
  if (msg.includes('UNIQUE constraint failed: Assignment.ProjectId')) {
    return { status: 409, message: 'This project already has an accepted assignment.' };
  }
  if (msg.includes('UNIQUE constraint failed: SubmissionDecision.SubmissionId')) {
    return { status: 409, message: 'This submission version has already been reviewed.' };
  }
  if (msg.includes('UNIQUE constraint failed: Review.AssignmentId, Review.ReviewerUserId')) {
    return { status: 409, message: 'You have already submitted a review for this assignment.' };
  }
  if (msg.includes('UNIQUE constraint failed: Skill.SkillName')) {
    return { status: 409, message: 'A skill with that name already exists.' };
  }
  if (msg.includes('UNIQUE constraint failed: AIService.ServiceName')) {
    return { status: 409, message: 'An AI service with that name already exists.' };
  }
  if (msg.includes('Payment cannot be recorded for a milestone that is not Approved')) {
    return { status: 400, message: 'Payment cannot be recorded until the milestone is Approved.' };
  }
  if (msg.includes('Total recorded payments cannot exceed the milestone agreed amount')) {
    return { status: 400, message: 'Overpayment blocked: total payments cannot exceed the milestone agreed amount.' };
  }
  return { status: 400, message: msg };
}

// ============================================================================
// Health & Demo Reset
// ============================================================================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'SignOff AI' });
});

app.post('/api/demo/reset', (_req, res) => {
  resetAndSeedDatabase();
  res.json({ ok: true, message: 'Demo database reset to initial seeded state.' });
});

// ============================================================================
// Users & Auth
// ============================================================================
app.get('/api/users', (_req, res) => {
  const users = db.prepare(`
    SELECT
      u.UserId, u.FullName, u.Email, u.Role, u.IsActive, u.CreatedAt,
      cp.CompanyName, cp.Industry,
      fp.Headline, fp.HourlyRateLKR, fp.City,
      CASE WHEN u.Role = 'Freelancer' THEN fn_GetFreelancerAverageRating(u.UserId) ELSE NULL END AS AverageRating
    FROM UserAccount u
    LEFT JOIN ClientProfile cp ON cp.ClientId = u.UserId
    LEFT JOIN FreelancerProfile fp ON fp.FreelancerId = u.UserId
    ORDER BY
      CASE u.Role WHEN 'Client' THEN 1 WHEN 'Freelancer' THEN 2 WHEN 'Admin' THEN 3 ELSE 4 END,
      u.UserId
  `).all();
  res.json(users);
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare(`
    SELECT UserId, FullName, Email, Role, IsActive
    FROM UserAccount
    WHERE LOWER(Email) = LOWER(?) AND PasswordHash = ?
  `).get(email || '', password || '');
  if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
  if (!user.IsActive) return res.status(403).json({ error: 'Account is deactivated by administrator.' });
  res.json(user);
});

// ============================================================================
// Catalogs (Skills & AI Services)
// ============================================================================
app.get('/api/catalog', (_req, res) => {
  const skills = db.prepare(`SELECT * FROM Skill WHERE IsActive = 1 ORDER BY SkillName`).all();
  const services = db.prepare(`SELECT * FROM AIService WHERE IsActive = 1 ORDER BY ServiceName`).all();
  res.json({ skills, services });
});

// ============================================================================
// Client Dashboard
// ============================================================================
app.get('/api/dashboards/client/:clientId', (req, res) => {
  const clientId = Number(req.params.clientId);
  const client = db.prepare(`
    SELECT u.UserId, u.FullName, u.Email, cp.CompanyName, cp.Industry, cp.Country
    FROM UserAccount u
    INNER JOIN ClientProfile cp ON cp.ClientId = u.UserId
    WHERE u.UserId = ?
  `).get(clientId);
  if (!client) return res.status(404).json({ error: 'Client not found.' });

  const myProjects = db.prepare(`
    SELECT
      vps.*,
      p.BudgetLKR,
      p.DeadlineDate,
      (SELECT COUNT(*) FROM Proposal pr WHERE pr.ProjectId = p.ProjectId AND pr.Status = 'Submitted') AS OpenProposalCount,
      COALESCE(vcps.AmountPaidLKR, 0) AS AmountPaidLKR,
      COALESCE(vcps.BalanceDueLKR, p.BudgetLKR) AS BalanceDueLKR
    FROM vw_ProjectProgressSummary vps
    INNER JOIN Project p ON p.ProjectId = vps.ProjectId
    LEFT JOIN vw_ClientPaymentSummary vcps ON vcps.ProjectId = p.ProjectId
    WHERE p.ClientId = ?
    ORDER BY p.ProjectId ASC
  `).all(clientId);

  const openProposals = db.prepare(`
    SELECT
      pr.ProposalId, pr.ProjectId, p.Title AS ProjectTitle, pr.FreelancerId,
      u.FullName AS FreelancerName, fp.Headline,
      fn_GetFreelancerAverageRating(pr.FreelancerId) AS AverageRating,
      pr.QuotedAmountLKR, pr.EstimatedDeliveryDate, pr.SubmittedAt
    FROM Proposal pr
    INNER JOIN Project p ON p.ProjectId = pr.ProjectId
    INNER JOIN FreelancerProfile fp ON fp.FreelancerId = pr.FreelancerId
    INNER JOIN UserAccount u ON u.UserId = fp.FreelancerId
    WHERE p.ClientId = ? AND p.Status = 'Open' AND pr.Status = 'Submitted'
    ORDER BY pr.SubmittedAt DESC
  `).all(clientId);

  const awaitingReview = db.prepare(`
    SELECT
      m.MilestoneId, m.Title AS MilestoneTitle, m.SequenceOrder, m.AgreedAmountLKR,
      p.ProjectId, p.Title AS ProjectTitle,
      u.FullName AS FreelancerName,
      s.VersionNumber, s.TestResultMetric, s.SubmittedAt
    FROM Milestone m
    INNER JOIN Assignment a ON a.AssignmentId = m.AssignmentId
    INNER JOIN Project p ON p.ProjectId = a.ProjectId
    INNER JOIN UserAccount u ON u.UserId = a.FreelancerId
    INNER JOIN Submission s ON s.MilestoneId = m.MilestoneId
      AND s.VersionNumber = (SELECT MAX(s2.VersionNumber) FROM Submission s2 WHERE s2.MilestoneId = m.MilestoneId)
    WHERE a.ClientId = ? AND m.Status = 'Submitted'
    ORDER BY s.SubmittedAt DESC
  `).all(clientId);

  const outstandingPayments = db.prepare(`
    SELECT
      m.MilestoneId, m.Title AS MilestoneTitle, m.AgreedAmountLKR, m.Status, m.PaymentStatus,
      p.ProjectId, p.Title AS ProjectTitle,
      u.FullName AS FreelancerName,
      COALESCE((SELECT SUM(pay.AmountLKR) FROM Payment pay WHERE pay.MilestoneId = m.MilestoneId), 0) AS PaidLKR,
      m.AgreedAmountLKR - COALESCE((SELECT SUM(pay.AmountLKR) FROM Payment pay WHERE pay.MilestoneId = m.MilestoneId), 0) AS BalanceDueLKR
    FROM Milestone m
    INNER JOIN Assignment a ON a.AssignmentId = m.AssignmentId
    INNER JOIN Project p ON p.ProjectId = a.ProjectId
    INNER JOIN UserAccount u ON u.UserId = a.FreelancerId
    WHERE a.ClientId = ? AND m.Status = 'Approved' AND m.PaymentStatus <> 'Paid'
    ORDER BY p.ProjectId, m.SequenceOrder
  `).all(clientId);

  res.json({ client, myProjects, openProposals, awaitingReview, outstandingPayments });
});

// ============================================================================
// Freelancer Dashboard
// ============================================================================
app.get('/api/dashboards/freelancer/:freelancerId', (req, res) => {
  const freelancerId = Number(req.params.freelancerId);
  const freelancer = db.prepare(`
    SELECT u.UserId, u.FullName, u.Email, fp.*, fn_GetFreelancerAverageRating(u.UserId) AS AverageRating
    FROM UserAccount u
    INNER JOIN FreelancerProfile fp ON fp.FreelancerId = u.UserId
    WHERE u.UserId = ?
  `).get(freelancerId);
  if (!freelancer) return res.status(404).json({ error: 'Freelancer not found.' });

  const openProjects = db.prepare(`
    SELECT
      p.*, s.ServiceName, cu.FullName AS ClientName, cp.CompanyName,
      (SELECT COUNT(*) FROM Proposal pr WHERE pr.ProjectId = p.ProjectId) AS ProposalCount,
      (SELECT pr2.Status FROM Proposal pr2 WHERE pr2.ProjectId = p.ProjectId AND pr2.FreelancerId = ?) AS MyProposalStatus
    FROM Project p
    INNER JOIN AIService s ON s.ServiceId = p.ServiceId
    INNER JOIN ClientProfile cp ON cp.ClientId = p.ClientId
    INNER JOIN UserAccount cu ON cu.UserId = cp.ClientId
    WHERE p.Status = 'Open'
    ORDER BY p.ProjectId ASC
  `).all(freelancerId);

  for (const proj of openProjects) {
    proj.Skills = db.prepare(`
      SELECT sk.SkillId, sk.SkillName, ps.IsMandatory
      FROM ProjectSkill ps
      INNER JOIN Skill sk ON sk.SkillId = ps.SkillId
      WHERE ps.ProjectId = ?
    `).all(proj.ProjectId);
  }

  const myProposals = db.prepare(`
    SELECT
      pr.*, p.Title AS ProjectTitle, p.Status AS ProjectStatus, p.BudgetLKR, cp.CompanyName
    FROM Proposal pr
    INNER JOIN Project p ON p.ProjectId = pr.ProjectId
    INNER JOIN ClientProfile cp ON cp.ClientId = p.ClientId
    WHERE pr.FreelancerId = ?
    ORDER BY pr.SubmittedAt DESC
  `).all(freelancerId);

  const activeAssignments = db.prepare(`
    SELECT
      a.*, p.Title AS ProjectTitle, p.Status AS ProjectStatus, p.DeadlineDate,
      cp.CompanyName, cu.FullName AS ClientName,
      fn_GetAssignmentBalance(a.AssignmentId) AS BalanceDueLKR,
      (SELECT COUNT(*) FROM Milestone m WHERE m.AssignmentId = a.AssignmentId) AS TotalMilestones,
      (SELECT COUNT(*) FROM Milestone m WHERE m.AssignmentId = a.AssignmentId AND m.Status = 'Approved') AS ApprovedMilestones
    FROM Assignment a
    INNER JOIN Project p ON p.ProjectId = a.ProjectId
    INNER JOIN ClientProfile cp ON cp.ClientId = a.ClientId
    INNER JOIN UserAccount cu ON cu.UserId = cp.ClientId
    WHERE a.FreelancerId = ?
    ORDER BY a.AssignedAt DESC
  `).all(freelancerId);

  const upcomingMilestones = db.prepare(`
    SELECT
      m.*, p.ProjectId, p.Title AS ProjectTitle, cp.CompanyName
    FROM Milestone m
    INNER JOIN Assignment a ON a.AssignmentId = m.AssignmentId
    INNER JOIN Project p ON p.ProjectId = a.ProjectId
    INNER JOIN ClientProfile cp ON cp.ClientId = a.ClientId
    WHERE a.FreelancerId = ? AND m.Status IN ('Pending', 'Revision Requested', 'Submitted')
    ORDER BY CASE m.Status WHEN 'Revision Requested' THEN 1 WHEN 'Pending' THEN 2 ELSE 3 END, m.DueDate ASC
  `).all(freelancerId);

  res.json({ freelancer, openProjects, myProposals, activeAssignments, upcomingMilestones });
});

// ============================================================================
// Freelancer Profile
// ============================================================================
app.get('/api/freelancers', (_req, res) => {
  const list = db.prepare(`
    SELECT
      u.UserId AS FreelancerId, u.FullName, u.Email, u.IsActive,
      fp.Headline, fp.Bio, fp.HourlyRateLKR, fp.YearsExperience, fp.PortfolioUrl, fp.City,
      fn_GetFreelancerAverageRating(u.UserId) AS AverageRating,
      (SELECT COUNT(*) FROM Review r WHERE r.RevieweeUserId = u.UserId AND r.ReviewerRole = 'Client') AS ReviewCount,
      (SELECT COUNT(*) FROM Assignment a WHERE a.FreelancerId = u.UserId AND a.Status = 'Completed') AS CompletedCount
    FROM UserAccount u
    INNER JOIN FreelancerProfile fp ON fp.FreelancerId = u.UserId
    ORDER BY AverageRating DESC, u.UserId ASC
  `).all();
  for (const f of list) {
    f.Skills = db.prepare(`
      SELECT sk.SkillId, sk.SkillName, fs.ProficiencyLevel
      FROM FreelancerSkill fs INNER JOIN Skill sk ON sk.SkillId = fs.SkillId
      WHERE fs.FreelancerId = ?
    `).all(f.FreelancerId);
    f.Services = db.prepare(`
      SELECT sv.ServiceId, sv.ServiceName, fsv.CustomRateLKR
      FROM FreelancerService fsv INNER JOIN AIService sv ON sv.ServiceId = fsv.ServiceId
      WHERE fsv.FreelancerId = ?
    `).all(f.FreelancerId);
  }
  res.json(list);
});

app.get('/api/freelancers/:freelancerId', (req, res) => {
  const freelancerId = Number(req.params.freelancerId);
  const profile = db.prepare(`
    SELECT
      u.UserId AS FreelancerId, u.FullName, u.Email, u.IsActive,
      fp.Headline, fp.Bio, fp.HourlyRateLKR, fp.YearsExperience, fp.PortfolioUrl, fp.City,
      fn_GetFreelancerAverageRating(u.UserId) AS AverageRating,
      (SELECT COUNT(*) FROM Assignment a WHERE a.FreelancerId = u.UserId AND a.Status = 'Completed') AS CompletedCount
    FROM UserAccount u
    INNER JOIN FreelancerProfile fp ON fp.FreelancerId = u.UserId
    WHERE u.UserId = ?
  `).get(freelancerId);
  if (!profile) return res.status(404).json({ error: 'Freelancer not found.' });

  profile.Skills = db.prepare(`
    SELECT sk.SkillId, sk.SkillName, sk.Category, fs.ProficiencyLevel
    FROM FreelancerSkill fs INNER JOIN Skill sk ON sk.SkillId = fs.SkillId
    WHERE fs.FreelancerId = ?
  `).all(freelancerId);

  profile.Services = db.prepare(`
    SELECT sv.ServiceId, sv.ServiceName, sv.Description, fsv.CustomRateLKR
    FROM FreelancerService fsv INNER JOIN AIService sv ON sv.ServiceId = fsv.ServiceId
    WHERE fsv.FreelancerId = ?
  `).all(freelancerId);

  profile.Reviews = db.prepare(`
    SELECT r.*, p.Title AS ProjectTitle, ru.FullName AS ReviewerName, cp.CompanyName
    FROM Review r
    INNER JOIN Assignment a ON a.AssignmentId = r.AssignmentId
    INNER JOIN Project p ON p.ProjectId = a.ProjectId
    INNER JOIN UserAccount ru ON ru.UserId = r.ReviewerUserId
    LEFT JOIN ClientProfile cp ON cp.ClientId = ru.UserId
    WHERE r.RevieweeUserId = ?
    ORDER BY r.CreatedAt DESC
  `).all(freelancerId);

  res.json(profile);
});

app.put('/api/freelancers/:freelancerId', (req, res) => {
  const user = requireUser(req, res, ['Freelancer', 'Admin']);
  if (!user) return;
  const freelancerId = Number(req.params.freelancerId);
  if (user.Role === 'Freelancer' && user.UserId !== freelancerId) {
    return res.status(403).json({ error: 'You can only update your own freelancer profile.' });
  }
  const { headline, bio, hourlyRateLKR, city, portfolioUrl } = req.body || {};
  db.prepare(`
    UPDATE FreelancerProfile
    SET Headline = COALESCE(?, Headline),
        Bio = COALESCE(?, Bio),
        HourlyRateLKR = COALESCE(?, HourlyRateLKR),
        City = COALESCE(?, City),
        PortfolioUrl = COALESCE(?, PortfolioUrl)
    WHERE FreelancerId = ?
  `).run(headline, bio, hourlyRateLKR ? Number(hourlyRateLKR) : null, city, portfolioUrl, freelancerId);
  res.json({ ok: true });
});

// ============================================================================
// Projects: List, Create, Details, Proposals, Accept Proposal (sp_AcceptProposal)
// ============================================================================
app.get('/api/projects', (_req, res) => {
  const projects = db.prepare(`
    SELECT
      p.*, s.ServiceName, cu.FullName AS ClientName, cp.CompanyName,
      a.AssignmentId, a.FreelancerId, fu.FullName AS FreelancerName, a.AgreedAmountLKR,
      (SELECT COUNT(*) FROM Proposal pr WHERE pr.ProjectId = p.ProjectId) AS ProposalCount,
      (SELECT COUNT(*) FROM Milestone m WHERE m.AssignmentId = a.AssignmentId) AS TotalMilestones,
      (SELECT COUNT(*) FROM Milestone m WHERE m.AssignmentId = a.AssignmentId AND m.Status = 'Approved') AS ApprovedMilestones
    FROM Project p
    INNER JOIN AIService s ON s.ServiceId = p.ServiceId
    INNER JOIN ClientProfile cp ON cp.ClientId = p.ClientId
    INNER JOIN UserAccount cu ON cu.UserId = cp.ClientId
    LEFT JOIN Assignment a ON a.ProjectId = p.ProjectId
    LEFT JOIN UserAccount fu ON fu.UserId = a.FreelancerId
    ORDER BY p.ProjectId ASC
  `).all();

  for (const p of projects) {
    p.Skills = db.prepare(`
      SELECT sk.SkillId, sk.SkillName
      FROM ProjectSkill ps INNER JOIN Skill sk ON sk.SkillId = ps.SkillId
      WHERE ps.ProjectId = ?
    `).all(p.ProjectId);
  }
  res.json(projects);
});

app.post('/api/projects', (req, res) => {
  const user = requireUser(req, res, ['Client']);
  if (!user) return;

  const { title, description, budgetLKR, deadlineDate, serviceId, skillIds, plannedMilestones } = req.body || {};
  if (!title || !description || !budgetLKR || !deadlineDate || !serviceId) {
    return res.status(400).json({ error: 'Title, description, budget, deadline, and AI service are required.' });
  }
  const budget = Number(budgetLKR);
  if (!(budget > 0)) return res.status(400).json({ error: 'Budget must be greater than zero.' });

  try {
    db.exec('BEGIN TRANSACTION;');
    const milestonesJson = Array.isArray(plannedMilestones) && plannedMilestones.length > 0
      ? JSON.stringify(plannedMilestones)
      : null;

    const info = db.prepare(`
      INSERT INTO Project (ClientId, ServiceId, Title, Description, BudgetLKR, DeadlineDate, Status, PlannedMilestonesJson)
      VALUES (?, ?, ?, ?, ?, ?, 'Open', ?)
    `).run(user.UserId, Number(serviceId), title.trim(), description.trim(), budget, deadlineDate, milestonesJson);

    const projectId = Number(info.lastInsertRowid);
    if (Array.isArray(skillIds)) {
      const insSkill = db.prepare(`INSERT OR IGNORE INTO ProjectSkill (ProjectId, SkillId, IsMandatory) VALUES (?, ?, 1)`);
      for (const sid of skillIds) insSkill.run(projectId, Number(sid));
    }
    db.exec('COMMIT;');
    res.status(201).json({ projectId });
  } catch (err) {
    db.exec('ROLLBACK;');
    const translated = translateDbError(err);
    res.status(translated.status).json({ error: translated.message });
  }
});

app.get('/api/projects/:projectId', (req, res) => {
  const projectId = Number(req.params.projectId);
  const project = db.prepare(`
    SELECT
      p.*, s.ServiceName, s.BaseTimelineDays,
      cu.FullName AS ClientName, cu.Email AS ClientEmail, cp.CompanyName, cp.Industry,
      a.AssignmentId, a.FreelancerId, fu.FullName AS FreelancerName, a.AgreedAmountLKR, a.AssignedAt
    FROM Project p
    INNER JOIN AIService s ON s.ServiceId = p.ServiceId
    INNER JOIN ClientProfile cp ON cp.ClientId = p.ClientId
    INNER JOIN UserAccount cu ON cu.UserId = cp.ClientId
    LEFT JOIN Assignment a ON a.ProjectId = p.ProjectId
    LEFT JOIN UserAccount fu ON fu.UserId = a.FreelancerId
    WHERE p.ProjectId = ?
  `).get(projectId);

  if (!project) return res.status(404).json({ error: 'Project not found.' });

  project.Skills = db.prepare(`
    SELECT sk.SkillId, sk.SkillName, sk.Category, ps.IsMandatory
    FROM ProjectSkill ps INNER JOIN Skill sk ON sk.SkillId = ps.SkillId
    WHERE ps.ProjectId = ?
  `).all(projectId);

  project.Proposals = db.prepare(`
    SELECT
      pr.*, u.FullName AS FreelancerName, u.Email AS FreelancerEmail,
      fp.Headline, fp.HourlyRateLKR, fp.YearsExperience, fp.City, fp.PortfolioUrl,
      fn_GetFreelancerAverageRating(pr.FreelancerId) AS AverageRating
    FROM Proposal pr
    INNER JOIN FreelancerProfile fp ON fp.FreelancerId = pr.FreelancerId
    INNER JOIN UserAccount u ON u.UserId = fp.FreelancerId
    WHERE pr.ProjectId = ?
    ORDER BY CASE pr.Status WHEN 'Accepted' THEN 1 WHEN 'Submitted' THEN 2 ELSE 3 END, pr.SubmittedAt ASC
  `).all(projectId);

  for (const pr of project.Proposals) {
    pr.Skills = db.prepare(`
      SELECT sk.SkillName, fs.ProficiencyLevel
      FROM FreelancerSkill fs INNER JOIN Skill sk ON sk.SkillId = fs.SkillId
      WHERE fs.FreelancerId = ?
    `).all(pr.FreelancerId);
  }

  res.json(project);
});

app.post('/api/projects/:projectId/proposals', (req, res) => {
  const user = requireUser(req, res, ['Freelancer']);
  if (!user) return;
  const projectId = Number(req.params.projectId);
  const project = db.prepare(`SELECT * FROM Project WHERE ProjectId = ?`).get(projectId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  if (project.Status !== 'Open') {
    return res.status(400).json({ error: 'Proposals can only be submitted to Open projects.' });
  }

  const { quotedAmountLKR, estimatedDeliveryDate, proposalSummary, proposedMilestones } = req.body || {};
  const amount = Number(quotedAmountLKR);
  if (!(amount > 0) || !estimatedDeliveryDate || !proposalSummary) {
    return res.status(400).json({ error: 'Quoted amount, estimated delivery date, and proposal summary are required.' });
  }

  try {
    const quoteCents = toCents(amount);
    let milestones = proposedMilestones;
    if (!Array.isArray(milestones) || milestones.length === 0) {
      milestones = project.PlannedMilestonesJson ? JSON.parse(project.PlannedMilestonesJson) : [];
      if (milestones.length > 0) {
        const planCents = milestones.reduce((sum, milestone) => sum + toCents(milestone.agreedAmountLKR), 0);
        let cumulativePlan = 0;
        let allocatedCents = 0;
        milestones = milestones.map((milestone) => {
          cumulativePlan += toCents(milestone.agreedAmountLKR);
          const cumulativeQuote = Math.round(cumulativePlan / planCents * quoteCents);
          const agreedAmountLKR = (cumulativeQuote - allocatedCents) / 100;
          allocatedCents = cumulativeQuote;
          return { ...milestone, agreedAmountLKR };
        });
      }
    }
    if (milestones.length > 0) validateMilestoneTotal(milestones, amount);
    const milestonesJson = milestones.length > 0 ? JSON.stringify(milestones) : null;
    const info = db.prepare(`
      INSERT INTO Proposal (ProjectId, FreelancerId, QuotedAmountLKR, EstimatedDeliveryDate, ProposalSummary, ProposedMilestonesJson, Status)
      VALUES (?, ?, ?, ?, ?, ?, 'Submitted')
    `).run(projectId, user.UserId, amount, estimatedDeliveryDate, proposalSummary.trim(), milestonesJson);
    res.status(201).json({ proposalId: Number(info.lastInsertRowid) });
  } catch (err) {
    const translated = translateDbError(err);
    res.status(translated.status).json({ error: translated.message });
  }
});

// Stored Procedure 1 equivalent: sp_AcceptProposal
app.post('/api/projects/:projectId/proposals/:proposalId/accept', (req, res) => {
  const user = requireUser(req, res, ['Client']);
  if (!user) return;

  const projectId = Number(req.params.projectId);
  const proposalId = Number(req.params.proposalId);

  try {
    db.exec('BEGIN IMMEDIATE TRANSACTION;');

    const project = db.prepare(`SELECT * FROM Project WHERE ProjectId = ?`).get(projectId);
    if (!project) throw new Error('Project not found.');
    if (project.ClientId !== user.UserId) {
      db.exec('ROLLBACK;');
      return res.status(403).json({ error: 'Only the owning client can accept a proposal for this project.' });
    }
    if (project.Status !== 'Open') {
      db.exec('ROLLBACK;');
      return res.status(409).json({ error: 'Project is no longer Open for proposal acceptance.' });
    }

    const existingAssignment = db.prepare(`SELECT AssignmentId FROM Assignment WHERE ProjectId = ?`).get(projectId);
    if (existingAssignment) {
      db.exec('ROLLBACK;');
      return res.status(409).json({ error: 'An assignment already exists for this project.' });
    }

    const proposal = db.prepare(`SELECT * FROM Proposal WHERE ProposalId = ?`).get(proposalId);
    if (!proposal || proposal.ProjectId !== projectId) {
      db.exec('ROLLBACK;');
      return res.status(404).json({ error: 'Proposal does not belong to this project.' });
    }
    if (proposal.Status !== 'Submitted') {
      db.exec('ROLLBACK;');
      return res.status(409).json({ error: 'Only a Submitted proposal can be accepted.' });
    }

    db.prepare(`
      UPDATE Proposal
      SET Status = CASE WHEN ProposalId = ? THEN 'Accepted' ELSE 'Rejected' END
      WHERE ProjectId = ? AND Status = 'Submitted'
    `).run(proposalId, projectId);

    // Trigger trg_Assignment_AfterInsert automatically updates Project.Status = 'Assigned'
    const assignInfo = db.prepare(`
      INSERT INTO Assignment (ProjectId, ProposalId, ClientId, FreelancerId, AgreedAmountLKR, Status)
      VALUES (?, ?, ?, ?, ?, 'Active')
    `).run(projectId, proposalId, user.UserId, proposal.FreelancerId, proposal.QuotedAmountLKR);

    const assignmentId = Number(assignInfo.lastInsertRowid);

    let milestones = [];
    const jsonSource = proposal.ProposedMilestonesJson || project.PlannedMilestonesJson;
    if (jsonSource) {
      try {
        const parsed = JSON.parse(jsonSource);
        if (Array.isArray(parsed) && parsed.length > 0) milestones = parsed;
      } catch {
        // fallback below
      }
    }
    if (milestones.length === 0) {
      const quoteCents = toCents(proposal.QuotedAmountLKR);
      const prototypeCents = Math.round(quoteCents * 0.25);
      const testingCents = Math.round(quoteCents * 0.40);
      const m1 = prototypeCents / 100;
      const m2 = testingCents / 100;
      const m3 = (quoteCents - prototypeCents - testingCents) / 100;
      milestones = [
        { title: 'Prototype', acceptanceCriterion: 'Sample inputs demonstrate core AI model output', agreedAmountLKR: m1, dueDate: null },
        { title: 'Testing', acceptanceCriterion: 'Evaluation metrics pass agreed accuracy threshold', agreedAmountLKR: m2, dueDate: null },
        { title: 'Handover', acceptanceCriterion: 'Deliver source files and setup guide', agreedAmountLKR: m3, dueDate: proposal.EstimatedDeliveryDate },
      ];
    }

    validateMilestoneTotal(milestones, proposal.QuotedAmountLKR);

    const insMilestone = db.prepare(`
      INSERT INTO Milestone (AssignmentId, SequenceOrder, Title, AcceptanceCriterion, AgreedAmountLKR, DueDate)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    milestones.forEach((m, idx) => {
      insMilestone.run(
        assignmentId,
        idx + 1,
        m.title || `Milestone ${idx + 1}`,
        m.acceptanceCriterion || 'Deliverable verified against project requirements',
        Number(m.agreedAmountLKR),
        m.dueDate || null
      );
    });

    db.exec('COMMIT;');
    res.json({ ok: true, assignmentId, projectId, acceptedProposalId: proposalId });
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch { /* ignore */ }
    const translated = translateDbError(err);
    res.status(translated.status).json({ error: translated.message });
  }
});

// ============================================================================
// Project Workspace & Standout Milestone Review Timeline
// ============================================================================
app.get('/api/projects/:projectId/workspace', (req, res) => {
  const projectId = Number(req.params.projectId);
  const project = db.prepare(`
    SELECT
      p.*, s.ServiceName,
      cu.FullName AS ClientName, cu.Email AS ClientEmail, cp.CompanyName,
      a.AssignmentId, a.ProposalId, a.FreelancerId, a.AgreedAmountLKR, a.AssignedAt, a.Status AS AssignmentStatus,
      fu.FullName AS FreelancerName, fu.Email AS FreelancerEmail, fp.Headline AS FreelancerHeadline,
      fn_GetFreelancerAverageRating(a.FreelancerId) AS FreelancerRating,
      CASE WHEN a.AssignmentId IS NOT NULL THEN fn_GetAssignmentBalance(a.AssignmentId) ELSE p.BudgetLKR END AS BalanceDueLKR
    FROM Project p
    INNER JOIN AIService s ON s.ServiceId = p.ServiceId
    INNER JOIN ClientProfile cp ON cp.ClientId = p.ClientId
    INNER JOIN UserAccount cu ON cu.UserId = cp.ClientId
    LEFT JOIN Assignment a ON a.ProjectId = p.ProjectId
    LEFT JOIN FreelancerProfile fp ON fp.FreelancerId = a.FreelancerId
    LEFT JOIN UserAccount fu ON fu.UserId = fp.FreelancerId
    WHERE p.ProjectId = ?
  `).get(projectId);

  if (!project) return res.status(404).json({ error: 'Project not found.' });

  let milestones = [];
  let timelineEvents = [];
  let totalPaid = 0;
  let reviews = [];

  if (project.AssignmentId) {
    milestones = db.prepare(`
      SELECT
        m.*,
        COALESCE((SELECT SUM(pay.AmountLKR) FROM Payment pay WHERE pay.MilestoneId = m.MilestoneId), 0) AS PaidLKR
      FROM Milestone m
      WHERE m.AssignmentId = ?
      ORDER BY m.SequenceOrder ASC
    `).all(project.AssignmentId);

    timelineEvents.push({
      id: `assign-${project.AssignmentId}`,
      type: 'assignment',
      timestamp: project.AssignedAt,
      title: `Proposal Accepted & Project Assigned`,
      subtitle: `${project.FreelancerName} hired by ${project.CompanyName} for LKR ${Number(project.AgreedAmountLKR).toLocaleString()}`,
      milestoneId: null,
      milestoneTitle: null,
    });

    for (const m of milestones) {
      totalPaid += Number(m.PaidLKR || 0);
      m.BalanceDueLKR = Number(m.AgreedAmountLKR) - Number(m.PaidLKR || 0);

      const submissions = db.prepare(`
        SELECT
          sub.*,
          sd.DecisionId, sd.Decision, sd.Feedback, sd.DecidedAt,
          cu.FullName AS DecidedByName
        FROM Submission sub
        LEFT JOIN SubmissionDecision sd ON sd.SubmissionId = sub.SubmissionId
        LEFT JOIN UserAccount cu ON cu.UserId = sd.ClientId
        WHERE sub.MilestoneId = ?
        ORDER BY sub.VersionNumber ASC
      `).all(m.MilestoneId);

      m.Submissions = submissions;

      for (const sub of submissions) {
        timelineEvents.push({
          id: `sub-${sub.SubmissionId}`,
          type: 'submission',
          timestamp: sub.SubmittedAt,
          milestoneId: m.MilestoneId,
          milestoneTitle: m.Title,
          versionNumber: sub.VersionNumber,
          title: `${m.Title} — Version ${sub.VersionNumber} Submitted`,
          subtitle: sub.DeliverableSummary,
          metric: sub.TestResultMetric,
          artifactUrl: sub.ArtifactUrl,
          actor: project.FreelancerName,
        });

        if (sub.DecisionId) {
          timelineEvents.push({
            id: `dec-${sub.DecisionId}`,
            type: sub.Decision === 'Approved' ? 'approval' : 'revision',
            timestamp: sub.DecidedAt,
            milestoneId: m.MilestoneId,
            milestoneTitle: m.Title,
            versionNumber: sub.VersionNumber,
            decision: sub.Decision,
            title: `${m.Title} (v${sub.VersionNumber}) — ${sub.Decision}`,
            subtitle: sub.Feedback,
            actor: sub.DecidedByName || project.ClientName,
          });
        }
      }

      const payments = db.prepare(`
        SELECT pay.*, cu.FullName AS RecordedByName
        FROM Payment pay
        INNER JOIN UserAccount cu ON cu.UserId = pay.RecordedByClientId
        WHERE pay.MilestoneId = ?
        ORDER BY pay.PaymentDate ASC, pay.PaymentId ASC
      `).all(m.MilestoneId);

      m.Payments = payments;

      for (const pay of payments) {
        timelineEvents.push({
          id: `pay-${pay.PaymentId}`,
          type: 'payment',
          timestamp: pay.CreatedAt || `${pay.PaymentDate}T12:00:00`,
          milestoneId: m.MilestoneId,
          milestoneTitle: m.Title,
          amountLKR: pay.AmountLKR,
          reference: pay.PaymentReference,
          paymentDate: pay.PaymentDate,
          title: `${m.Title} — Payment Recorded (LKR ${Number(pay.AmountLKR).toLocaleString()})`,
          subtitle: `Ref: ${pay.PaymentReference}${pay.Notes ? ` · ${pay.Notes}` : ''}`,
          actor: pay.RecordedByName,
        });
      }
    }

    reviews = db.prepare(`
      SELECT r.*, u.FullName AS ReviewerName
      FROM Review r
      INNER JOIN UserAccount u ON u.UserId = r.ReviewerUserId
      WHERE r.AssignmentId = ?
      ORDER BY r.CreatedAt ASC
    `).all(project.AssignmentId);

    timelineEvents.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }

  const totalAgreed = project.AssignmentId ? Number(project.AgreedAmountLKR) : Number(project.BudgetLKR);
  const balanceDue = Math.max(0, totalAgreed - totalPaid);

  res.json({
    project,
    summary: {
      totalAgreedLKR: totalAgreed,
      totalPaidLKR: totalPaid,
      balanceDueLKR: balanceDue,
    },
    milestones,
    timelineEvents,
    reviews,
  });
});

// Freelancer submits work version
app.post('/api/milestones/:milestoneId/submissions', (req, res) => {
  const user = requireUser(req, res, ['Freelancer']);
  if (!user) return;
  const milestoneId = Number(req.params.milestoneId);

  const milestone = db.prepare(`
    SELECT m.*, a.FreelancerId, a.ProjectId
    FROM Milestone m
    INNER JOIN Assignment a ON a.AssignmentId = m.AssignmentId
    WHERE m.MilestoneId = ?
  `).get(milestoneId);

  if (!milestone) return res.status(404).json({ error: 'Milestone not found.' });
  if (milestone.FreelancerId !== user.UserId) {
    return res.status(403).json({ error: 'Only the assigned freelancer can submit work for this milestone.' });
  }
  if (milestone.Status === 'Approved') {
    return res.status(409).json({ error: 'This milestone is already Approved.' });
  }
  if (milestone.Status === 'Submitted') {
    return res.status(409).json({ error: 'Latest submission is awaiting client review before submitting a new version.' });
  }

  const { deliverableSummary, testResultMetric, artifactUrl } = req.body || {};
  if (!deliverableSummary) {
    return res.status(400).json({ error: 'Deliverable summary is required.' });
  }

  try {
    db.exec('BEGIN IMMEDIATE TRANSACTION;');
    const maxRow = db.prepare(`SELECT COALESCE(MAX(VersionNumber), 0) AS maxVer FROM Submission WHERE MilestoneId = ?`).get(milestoneId);
    const nextVersion = Number(maxRow.maxVer) + 1;

    const info = db.prepare(`
      INSERT INTO Submission (MilestoneId, FreelancerId, VersionNumber, DeliverableSummary, TestResultMetric, ArtifactUrl)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(milestoneId, user.UserId, nextVersion, deliverableSummary.trim(), testResultMetric || null, artifactUrl || null);

    db.prepare(`UPDATE Milestone SET Status = 'Submitted' WHERE MilestoneId = ?`).run(milestoneId);
    db.prepare(`UPDATE Project SET Status = 'In Progress' WHERE ProjectId = ? AND Status = 'Assigned'`).run(milestone.ProjectId);

    db.exec('COMMIT;');
    res.status(201).json({ submissionId: Number(info.lastInsertRowid), versionNumber: nextVersion });
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch { /* ignore */ }
    const translated = translateDbError(err);
    res.status(translated.status).json({ error: translated.message });
  }
});

// Stored Procedure 2 equivalent: sp_ReviewSubmission
app.post('/api/milestones/:milestoneId/review', (req, res) => {
  const user = requireUser(req, res, ['Client']);
  if (!user) return;
  const milestoneId = Number(req.params.milestoneId);
  const { decision, feedback } = req.body || {};

  if (!['Approved', 'Revision Requested'].includes(decision)) {
    return res.status(400).json({ error: "Decision must be 'Approved' or 'Revision Requested'." });
  }
  if (!feedback || !feedback.trim()) {
    return res.status(400).json({ error: 'Client review feedback is required.' });
  }

  try {
    db.exec('BEGIN IMMEDIATE TRANSACTION;');

    const milestone = db.prepare(`
      SELECT m.*, a.ClientId, a.AssignmentId, a.ProjectId
      FROM Milestone m
      INNER JOIN Assignment a ON a.AssignmentId = m.AssignmentId
      WHERE m.MilestoneId = ?
    `).get(milestoneId);

    if (!milestone) {
      db.exec('ROLLBACK;');
      return res.status(404).json({ error: 'Milestone not found.' });
    }
    if (milestone.ClientId !== user.UserId) {
      db.exec('ROLLBACK;');
      return res.status(403).json({ error: 'Only the assigned client can review submissions for this milestone.' });
    }

    const latestSub = db.prepare(`
      SELECT * FROM Submission
      WHERE MilestoneId = ?
      ORDER BY VersionNumber DESC
      LIMIT 1
    `).get(milestoneId);

    if (!latestSub) {
      db.exec('ROLLBACK;');
      return res.status(400).json({ error: 'No submission exists to review for this milestone.' });
    }

    const alreadyDecided = db.prepare(`SELECT DecisionId FROM SubmissionDecision WHERE SubmissionId = ?`).get(latestSub.SubmissionId);
    if (alreadyDecided) {
      db.exec('ROLLBACK;');
      return res.status(409).json({ error: 'The latest submission version has already been reviewed.' });
    }

    db.prepare(`
      INSERT INTO SubmissionDecision (SubmissionId, ClientId, Decision, Feedback)
      VALUES (?, ?, ?, ?)
    `).run(latestSub.SubmissionId, user.UserId, decision, feedback.trim());

    db.prepare(`UPDATE Milestone SET Status = ? WHERE MilestoneId = ?`).run(decision, milestoneId);

    const remaining = db.prepare(`
      SELECT COUNT(*) AS cnt FROM Milestone WHERE AssignmentId = ? AND Status <> 'Approved'
    `).get(milestone.AssignmentId);

    if (remaining.cnt === 0) {
      db.prepare(`UPDATE Assignment SET Status = 'Completed' WHERE AssignmentId = ?`).run(milestone.AssignmentId);
      db.prepare(`UPDATE Project SET Status = 'Completed' WHERE ProjectId = ?`).run(milestone.ProjectId);
    } else {
      db.prepare(`UPDATE Project SET Status = 'In Progress' WHERE ProjectId = ? AND Status = 'Assigned'`).run(milestone.ProjectId);
    }

    db.exec('COMMIT;');
    res.json({ ok: true, reviewedSubmissionId: latestSub.SubmissionId, versionNumber: latestSub.VersionNumber, decision });
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch { /* ignore */ }
    const translated = translateDbError(err);
    res.status(translated.status).json({ error: translated.message });
  }
});

// ============================================================================
// Payments & Two-Way Reviews
// ============================================================================
app.post('/api/milestones/:milestoneId/payments', (req, res) => {
  const user = requireUser(req, res, ['Client']);
  if (!user) return;
  const milestoneId = Number(req.params.milestoneId);
  const { amountLKR, paymentReference, paymentDate, notes } = req.body || {};

  const amount = Number(amountLKR);
  if (!(amount > 0) || !paymentReference || !paymentDate) {
    return res.status(400).json({ error: 'Amount (> 0), payment reference, and payment date are required.' });
  }

  const milestone = db.prepare(`
    SELECT m.*, a.ClientId
    FROM Milestone m INNER JOIN Assignment a ON a.AssignmentId = m.AssignmentId
    WHERE m.MilestoneId = ?
  `).get(milestoneId);

  if (!milestone) return res.status(404).json({ error: 'Milestone not found.' });
  if (milestone.ClientId !== user.UserId) {
    return res.status(403).json({ error: 'Only the assigned client can record payments for this milestone.' });
  }

  try {
    const info = db.prepare(`
      INSERT INTO Payment (MilestoneId, RecordedByClientId, AmountLKR, PaymentReference, PaymentDate, Notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(milestoneId, user.UserId, amount, paymentReference.trim(), paymentDate, notes?.trim() || null);

    const updated = db.prepare(`SELECT Status, PaymentStatus FROM Milestone WHERE MilestoneId = ?`).get(milestoneId);
    res.status(201).json({ paymentId: Number(info.lastInsertRowid), paymentStatus: updated.PaymentStatus });
  } catch (err) {
    const translated = translateDbError(err);
    res.status(translated.status).json({ error: translated.message });
  }
});

app.get('/api/payments-reviews', (_req, res) => {
  const payments = db.prepare(`
    SELECT
      pay.*,
      m.Title AS MilestoneTitle, m.AgreedAmountLKR AS MilestoneAgreedLKR, m.PaymentStatus,
      p.ProjectId, p.Title AS ProjectTitle,
      cu.FullName AS ClientName, cp.CompanyName,
      fu.FullName AS FreelancerName
    FROM Payment pay
    INNER JOIN Milestone m ON m.MilestoneId = pay.MilestoneId
    INNER JOIN Assignment a ON a.AssignmentId = m.AssignmentId
    INNER JOIN Project p ON p.ProjectId = a.ProjectId
    INNER JOIN ClientProfile cp ON cp.ClientId = a.ClientId
    INNER JOIN UserAccount cu ON cu.UserId = cp.ClientId
    INNER JOIN UserAccount fu ON fu.UserId = a.FreelancerId
    ORDER BY pay.PaymentDate DESC, pay.PaymentId DESC
  `).all();

  const projectSummaries = db.prepare(`SELECT * FROM vw_ClientPaymentSummary ORDER BY ProjectId ASC`).all();

  const assignmentsForReview = db.prepare(`
    SELECT
      a.AssignmentId, a.ProjectId, p.Title AS ProjectTitle, p.Status AS ProjectStatus,
      a.ClientId, cu.FullName AS ClientName, cp.CompanyName,
      a.FreelancerId, fu.FullName AS FreelancerName,
      a.AgreedAmountLKR,
      (SELECT COUNT(*) FROM Milestone m WHERE m.AssignmentId = a.AssignmentId) AS TotalMilestones,
      (SELECT COUNT(*) FROM Milestone m WHERE m.AssignmentId = a.AssignmentId AND m.Status = 'Approved') AS ApprovedMilestones,
      (SELECT COUNT(*) FROM Review r WHERE r.AssignmentId = a.AssignmentId AND r.ReviewerUserId = a.ClientId) AS ClientReviewed,
      (SELECT COUNT(*) FROM Review r WHERE r.AssignmentId = a.AssignmentId AND r.ReviewerUserId = a.FreelancerId) AS FreelancerReviewed
    FROM Assignment a
    INNER JOIN Project p ON p.ProjectId = a.ProjectId
    INNER JOIN ClientProfile cp ON cp.ClientId = a.ClientId
    INNER JOIN UserAccount cu ON cu.UserId = cp.ClientId
    INNER JOIN UserAccount fu ON fu.UserId = a.FreelancerId
    ORDER BY a.AssignmentId ASC
  `).all();

  const reviews = db.prepare(`
    SELECT
      r.*, p.ProjectId, p.Title AS ProjectTitle,
      ru.FullName AS ReviewerName, ee.FullName AS RevieweeName
    FROM Review r
    INNER JOIN Assignment a ON a.AssignmentId = r.AssignmentId
    INNER JOIN Project p ON p.ProjectId = a.ProjectId
    INNER JOIN UserAccount ru ON ru.UserId = r.ReviewerUserId
    INNER JOIN UserAccount ee ON ee.UserId = r.RevieweeUserId
    ORDER BY r.CreatedAt DESC
  `).all();

  res.json({ payments, projectSummaries, assignmentsForReview, reviews });
});

app.post('/api/assignments/:assignmentId/reviews', (req, res) => {
  const user = requireUser(req, res, ['Client', 'Freelancer']);
  if (!user) return;
  const assignmentId = Number(req.params.assignmentId);
  const { rating, comment } = req.body || {};

  const numRating = Number(rating);
  if (!(numRating >= 1 && numRating <= 5) || !comment || !comment.trim()) {
    return res.status(400).json({ error: 'Rating (1 to 5) and review comment are required.' });
  }

  const assignment = db.prepare(`SELECT * FROM Assignment WHERE AssignmentId = ?`).get(assignmentId);
  if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });

  if (user.UserId !== assignment.ClientId && user.UserId !== assignment.FreelancerId) {
    return res.status(403).json({ error: 'Only assignment participants can leave a review.' });
  }

  const pendingMilestones = db.prepare(`
    SELECT COUNT(*) AS cnt FROM Milestone WHERE AssignmentId = ? AND Status <> 'Approved'
  `).get(assignmentId);
  if (pendingMilestones.cnt > 0) {
    return res.status(400).json({ error: 'All milestones must be approved before submitting project reviews.' });
  }

  const reviewerRole = user.UserId === assignment.ClientId ? 'Client' : 'Freelancer';
  const revieweeUserId = user.UserId === assignment.ClientId ? assignment.FreelancerId : assignment.ClientId;

  try {
    const info = db.prepare(`
      INSERT INTO Review (AssignmentId, ReviewerUserId, RevieweeUserId, ReviewerRole, Rating, Comment)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(assignmentId, user.UserId, revieweeUserId, reviewerRole, numRating, comment.trim());
    res.status(201).json({ reviewId: Number(info.lastInsertRowid) });
  } catch (err) {
    const translated = translateDbError(err);
    res.status(translated.status).json({ error: translated.message });
  }
});

// ============================================================================
// Admin Dashboard & Complaints
// ============================================================================
app.get('/api/admin/overview', (_req, res) => {
  const accounts = db.prepare(`SELECT UserId, FullName, Email, Role, IsActive, CreatedAt FROM UserAccount ORDER BY UserId`).all();
  const skills = db.prepare(`SELECT * FROM Skill ORDER BY SkillId`).all();
  const services = db.prepare(`SELECT * FROM AIService ORDER BY ServiceId`).all();
  const complaints = db.prepare(`
    SELECT
      c.*,
      rep.FullName AS ReporterName, rep.Role AS ReporterRole,
      ag.FullName AS AgainstName,
      p.Title AS ProjectTitle
    FROM Complaint c
    INNER JOIN UserAccount rep ON rep.UserId = c.ReporterUserId
    LEFT JOIN UserAccount ag ON ag.UserId = c.AgainstUserId
    LEFT JOIN Project p ON p.ProjectId = c.ProjectId
    ORDER BY CASE c.Status WHEN 'Open' THEN 1 WHEN 'Under Review' THEN 2 ELSE 3 END, c.CreatedAt DESC
  `).all();
  res.json({ accounts, skills, services, complaints });
});

app.patch('/api/admin/users/:userId/toggle', (req, res) => {
  const admin = requireUser(req, res, ['Admin']);
  if (!admin) return;
  const targetId = Number(req.params.userId);
  if (targetId === admin.UserId) {
    return res.status(400).json({ error: 'You cannot deactivate your own active Admin session.' });
  }
  const target = db.prepare(`SELECT IsActive FROM UserAccount WHERE UserId = ?`).get(targetId);
  if (!target) return res.status(404).json({ error: 'Account not found.' });
  const next = target.IsActive ? 0 : 1;
  db.prepare(`UPDATE UserAccount SET IsActive = ? WHERE UserId = ?`).run(next, targetId);
  res.json({ ok: true, isActive: Boolean(next) });
});

app.post('/api/admin/skills', (req, res) => {
  const admin = requireUser(req, res, ['Admin']);
  if (!admin) return;
  const { skillName, category } = req.body || {};
  if (!skillName || !category) return res.status(400).json({ error: 'Skill name and category are required.' });
  try {
    const info = db.prepare(`INSERT INTO Skill (SkillName, Category, IsActive) VALUES (?, ?, 1)`).run(skillName.trim(), category.trim());
    res.status(201).json({ skillId: Number(info.lastInsertRowid) });
  } catch (err) {
    const translated = translateDbError(err);
    res.status(translated.status).json({ error: translated.message });
  }
});

app.patch('/api/admin/skills/:skillId/toggle', (req, res) => {
  const admin = requireUser(req, res, ['Admin']);
  if (!admin) return;
  const skillId = Number(req.params.skillId);
  const row = db.prepare(`SELECT IsActive FROM Skill WHERE SkillId = ?`).get(skillId);
  if (!row) return res.status(404).json({ error: 'Skill not found.' });
  db.prepare(`UPDATE Skill SET IsActive = ? WHERE SkillId = ?`).run(row.IsActive ? 0 : 1, skillId);
  res.json({ ok: true });
});

app.post('/api/admin/services', (req, res) => {
  const admin = requireUser(req, res, ['Admin']);
  if (!admin) return;
  const { serviceName, description, baseTimelineDays } = req.body || {};
  if (!serviceName || !description || !(Number(baseTimelineDays) > 0)) {
    return res.status(400).json({ error: 'Service name, description, and positive timeline days are required.' });
  }
  try {
    const info = db.prepare(`
      INSERT INTO AIService (ServiceName, Description, BaseTimelineDays, IsActive) VALUES (?, ?, ?, 1)
    `).run(serviceName.trim(), description.trim(), Number(baseTimelineDays));
    res.status(201).json({ serviceId: Number(info.lastInsertRowid) });
  } catch (err) {
    const translated = translateDbError(err);
    res.status(translated.status).json({ error: translated.message });
  }
});

app.patch('/api/admin/services/:serviceId/toggle', (req, res) => {
  const admin = requireUser(req, res, ['Admin']);
  if (!admin) return;
  const serviceId = Number(req.params.serviceId);
  const row = db.prepare(`SELECT IsActive FROM AIService WHERE ServiceId = ?`).get(serviceId);
  if (!row) return res.status(404).json({ error: 'Service not found.' });
  db.prepare(`UPDATE AIService SET IsActive = ? WHERE ServiceId = ?`).run(row.IsActive ? 0 : 1, serviceId);
  res.json({ ok: true });
});

app.post('/api/complaints', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { againstUserId, projectId, subject, description } = req.body || {};
  if (!subject || !description) return res.status(400).json({ error: 'Subject and description are required.' });
  const info = db.prepare(`
    INSERT INTO Complaint (ReporterUserId, AgainstUserId, ProjectId, Subject, Description, Status)
    VALUES (?, ?, ?, ?, ?, 'Open')
  `).run(user.UserId, againstUserId ? Number(againstUserId) : null, projectId ? Number(projectId) : null, subject.trim(), description.trim());
  res.status(201).json({ complaintId: Number(info.lastInsertRowid) });
});

app.patch('/api/admin/complaints/:complaintId', (req, res) => {
  const admin = requireUser(req, res, ['Admin']);
  if (!admin) return;
  const complaintId = Number(req.params.complaintId);
  const { status, adminNotes } = req.body || {};
  if (!['Open', 'Under Review', 'Resolved', 'Dismissed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid complaint status.' });
  }
  const resolvedAt = ['Resolved', 'Dismissed'].includes(status) ? new Date().toISOString() : null;
  db.prepare(`
    UPDATE Complaint SET Status = ?, AdminNotes = ?, ResolvedAt = ? WHERE ComplaintId = ?
  `).run(status, adminNotes || null, resolvedAt, complaintId);
  res.json({ ok: true });
});

// ============================================================================
// Manager Reports
// ============================================================================
app.get('/api/reports/manager', (_req, res) => {
  const projectsByStatus = db.prepare(`
    SELECT Status, COUNT(*) AS ProjectCount, SUM(BudgetLKR) AS TotalBudgetLKR
    FROM Project
    GROUP BY Status
    ORDER BY ProjectCount DESC
  `).all();

  const popularServices = db.prepare(`
    SELECT
      s.ServiceId, s.ServiceName,
      COUNT(p.ProjectId) AS ProjectCount,
      COALESCE(ROUND(AVG(p.BudgetLKR), 2), 0) AS AvgBudgetLKR,
      COUNT(CASE WHEN p.Status = 'Completed' THEN 1 END) AS CompletedCount
    FROM AIService s
    LEFT JOIN Project p ON p.ServiceId = s.ServiceId
    GROUP BY s.ServiceId, s.ServiceName
    ORDER BY ProjectCount DESC, s.ServiceName ASC
  `).all();

  const monthlyPayments = db.prepare(`
    SELECT
      substr(PaymentDate, 1, 7) AS Month,
      COUNT(*) AS PaymentCount,
      SUM(AmountLKR) AS TotalPaidLKR
    FROM Payment
    GROUP BY substr(PaymentDate, 1, 7)
    ORDER BY Month ASC
  `).all();

  const progressView = db.prepare(`SELECT * FROM vw_ProjectProgressSummary ORDER BY ProjectId ASC`).all();
  const paymentView = db.prepare(`SELECT * FROM vw_ClientPaymentSummary ORDER BY ProjectId ASC`).all();

  res.json({
    projectsByStatus,
    popularServices,
    monthlyPayments,
    progressView,
    paymentView,
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`SignOff AI API listening on http://localhost:${PORT}`);
});
