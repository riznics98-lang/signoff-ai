import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Star, UserCheck } from 'lucide-react';
import { apiRequest, formatDate, formatLKR } from '../api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function CompareProposals() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { currentUser, currentUserId, switchUser } = useAuth();
  const [project, setProject] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await apiRequest(`/projects/${projectId}`);
    setProject(res);
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAccept = async (proposalId) => {
    setBusyId(proposalId);
    setError('');
    try {
      await apiRequest(
        `/projects/${projectId}/proposals/${proposalId}/accept`,
        { method: 'POST' },
        currentUserId
      );
      navigate(`/projects/${projectId}/workspace`);
    } catch (err) {
      setError(err.message);
      setBusyId(null);
    }
  };

  if (!project) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading Proposals...</div>;
  }

  const isOwningClient = currentUser?.Role === 'Client' && currentUser?.UserId === project.ClientId;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Compare Proposals</span>
            <StatusBadge status={project.Status} />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{project.Title}</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Client Budget: <span className="font-mono font-bold">{formatLKR(project.BudgetLKR)}</span> · Deadline {formatDate(project.DeadlineDate)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isOwningClient && project.Status === 'Open' && (
            <button
              type="button"
              onClick={() => switchUser(project.ClientId)}
              className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-xs font-semibold cursor-pointer"
            >
              Switch to {project.ClientName} (Owner) to Accept
            </button>
          )}
          <Link
            to={`/projects/${project.ProjectId}/workspace`}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700"
          >
            Go to Workspace
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {project.Proposals?.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No proposals submitted yet for this project.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {project.Proposals.map((pr) => {
            let proposedMilestones = [];
            if (pr.ProposedMilestonesJson) {
              try {
                proposedMilestones = JSON.parse(pr.ProposedMilestonesJson);
              } catch {
                proposedMilestones = [];
              }
            }

            return (
              <div
                key={pr.ProposalId}
                className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                  pr.Status === 'Accepted' ? 'border-emerald-300 ring-2 ring-emerald-100' : 'border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/freelancers/${pr.FreelancerId}`}
                          className="text-lg font-extrabold text-slate-900 hover:text-indigo-600"
                        >
                          {pr.FreelancerName}
                        </Link>
                        <StatusBadge status={pr.Status} />
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">{pr.Headline}</div>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          {Number(pr.AverageRating || 0).toFixed(1)} rating
                        </span>
                        <span>{pr.YearsExperience} yrs exp</span>
                        <span>{pr.City}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-lg font-extrabold font-mono text-indigo-700">
                        {formatLKR(pr.QuotedAmountLKR)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Est. Delivery: {formatDate(pr.EstimatedDeliveryDate)}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                    {pr.ProposalSummary}
                  </p>

                  {pr.Skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {pr.Skills.map((sk) => (
                        <span key={sk.SkillName} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                          {sk.SkillName} ({sk.ProficiencyLevel})
                        </span>
                      ))}
                    </div>
                  )}

                  {proposedMilestones.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Proposed Milestones
                      </div>
                      {proposedMilestones.map((m, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-lg">
                          <span className="text-slate-700">
                            <strong>{m.title}:</strong> {m.acceptanceCriterion}
                          </span>
                          <span className="font-mono font-bold text-slate-900 ml-2 shrink-0">
                            {formatLKR(m.agreedAmountLKR)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <Link
                    to={`/freelancers/${pr.FreelancerId}`}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    View Full Profile →
                  </Link>

                  {project.Status === 'Open' && pr.Status === 'Submitted' && (
                    <button
                      type="button"
                      disabled={!isOwningClient || busyId === pr.ProposalId}
                      onClick={() => handleAccept(pr.ProposalId)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-45 cursor-pointer transition"
                    >
                      <UserCheck className="w-4 h-4" />
                      {busyId === pr.ProposalId ? 'Accepting...' : 'Accept Proposal'}
                    </button>
                  )}

                  {pr.Status === 'Accepted' && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" /> Hired & Assigned
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
