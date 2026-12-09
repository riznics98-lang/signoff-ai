import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Send, Users } from 'lucide-react';
import { apiRequest, formatDate, formatLKR } from '../api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function ProjectDetails() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { currentUser, currentUserId, users, switchUser } = useAuth();
  const [project, setProject] = useState(null);
  const [allProjects, setAllProjects] = useState([]);
  const [quotedAmountLKR, setQuotedAmountLKR] = useState('21000');
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState('2026-12-26');
  const [proposalSummary, setProposalSummary] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const [proj, list] = await Promise.all([
      apiRequest(`/projects/${projectId}`),
      apiRequest('/projects'),
    ]);
    setProject(proj);
    setAllProjects(list);
    setQuotedAmountLKR(String(proj.BudgetLKR));
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmitProposal = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await apiRequest(
        `/projects/${projectId}/proposals`,
        {
          method: 'POST',
          body: JSON.stringify({
            quotedAmountLKR: Number(quotedAmountLKR),
            estimatedDeliveryDate,
            proposalSummary,
          }),
        },
        currentUserId
      );
      setSuccess('Proposal submitted successfully.');
      setProposalSummary('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!project) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading Project Details...</div>;
  }

  const isFreelancer = currentUser?.Role === 'Freelancer';
  const myExistingProposal = project.Proposals?.find((pr) => pr.FreelancerId === currentUserId);
  const sampleFreelancer = users.find((u) => u.Role === 'Freelancer' && u.UserId === 7);

  let plannedMilestones = [];
  if (project.PlannedMilestonesJson) {
    try {
      plannedMilestones = JSON.parse(project.PlannedMilestonesJson);
    } catch {
      plannedMilestones = [];
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Project Details</span>
            <StatusBadge status={project.Status} />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{project.Title}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Posted by <strong>{project.CompanyName}</strong> ({project.ClientName}) · {project.ServiceName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select project"
            value={project.ProjectId}
            onChange={(e) => {
              navigate(`/projects/${e.target.value}`);
            }}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700"
          >
            {allProjects.map((p) => (
              <option key={p.ProjectId} value={p.ProjectId}>
                #{p.ProjectId} {p.Title} ({p.Status})
              </option>
            ))}
          </select>
          <Link
            to={`/projects/${project.ProjectId}/proposals`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs sm:text-sm font-semibold border border-indigo-200"
          >
            <Users className="w-4 h-4" />
            Compare Proposals ({project.Proposals?.length || 0})
          </Link>
          <Link
            to={`/projects/${project.ProjectId}/workspace`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs sm:text-sm font-semibold"
          >
            Workspace
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Requirements */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="text-xs font-semibold uppercase text-slate-400">Budget</div>
              <div className="text-lg font-extrabold font-mono text-slate-900 mt-0.5">{formatLKR(project.BudgetLKR)}</div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase text-slate-400">Deadline</div>
              <div className="text-lg font-bold text-slate-900 mt-0.5">{formatDate(project.DeadlineDate)}</div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase text-slate-400">Proposals</div>
              <div className="text-lg font-bold font-mono text-indigo-600 mt-0.5">{project.Proposals?.length || 0}</div>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Requirements</h2>
            <p className="text-sm text-slate-700 leading-relaxed mt-2">{project.Description}</p>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Required Skills</h2>
            <div className="flex flex-wrap gap-2 mt-2">
              {project.Skills?.map((sk) => (
                <span key={sk.SkillId} className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold">
                  {sk.SkillName}
                </span>
              ))}
            </div>
          </div>

          {plannedMilestones.length > 0 && (
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">
                Planned Milestone Breakdown
              </h2>
              <div className="space-y-2">
                {plannedMilestones.map((m, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        M{idx + 1}: {m.title}
                      </div>
                      <div className="text-xs text-slate-600">{m.acceptanceCriterion}</div>
                    </div>
                    <span className="font-mono text-sm font-bold text-slate-900 shrink-0">
                      {formatLKR(m.agreedAmountLKR)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Proposal Submission */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Submit a Proposal</h2>
            {!isFreelancer && sampleFreelancer && (
              <button
                type="button"
                onClick={() => switchUser(sampleFreelancer.UserId)}
                className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg cursor-pointer"
              >
                Switch to Freelancer
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {project.Status !== 'Open' ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              This project is <strong>{project.Status}</strong> and no longer accepting new proposals.
            </div>
          ) : myExistingProposal ? (
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 space-y-1.5 text-xs text-indigo-900">
              <div className="font-bold">You already submitted a proposal (Rule: 1 proposal per freelancer/project)</div>
              <div>Quote: <span className="font-mono font-bold">{formatLKR(myExistingProposal.QuotedAmountLKR)}</span></div>
              <div>Status: <StatusBadge status={myExistingProposal.Status} /></div>
            </div>
          ) : (
            <form onSubmit={handleSubmitProposal} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Quoted Amount (LKR) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  disabled={!isFreelancer}
                  value={quotedAmountLKR}
                  onChange={(e) => setQuotedAmountLKR(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Estimated Delivery Date *</label>
                <input
                  type="date"
                  required
                  disabled={!isFreelancer}
                  value={estimatedDeliveryDate}
                  onChange={(e) => setEstimatedDeliveryDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Proposal Summary *</label>
                <textarea
                  required
                  rows={4}
                  disabled={!isFreelancer}
                  placeholder="Explain your model architecture, evaluation approach, and timeline..."
                  value={proposalSummary}
                  onChange={(e) => setProposalSummary(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
                />
              </div>
              <button
                type="submit"
                disabled={!isFreelancer || submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-45 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Submit Proposal
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
