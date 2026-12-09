import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  ExternalLink,
  FileCheck2,
  GitCommitHorizontal,
  MessageSquareWarning,
  Send,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { apiRequest, formatDate, formatDateTime, formatLKR } from '../api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function ProjectWorkspace() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { currentUser, currentUserId } = useAuth();
  const [data, setData] = useState(null);
  const [projects, setProjects] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [timelineFilter, setTimelineFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  // Form states keyed by milestoneId
  const [subForms, setSubForms] = useState({});
  const [reviewForms, setReviewForms] = useState({});
  const [payForms, setPayForms] = useState({});
  const [busyId, setBusyId] = useState(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ws, allProjects] = await Promise.all([
        apiRequest(`/projects/${projectId}/workspace`, {}, currentUserId),
        apiRequest('/projects', {}, currentUserId),
      ]);
      setData(ws);
      setProjects(allProjects);

      // Auto-expand the Testing milestone (or first non-approved milestone, or first milestone)
      if (ws.milestones?.length) {
        const focus =
          ws.milestones.find((m) => m.Status === 'Submitted' || m.Status === 'Revision Requested') ||
          ws.milestones.find((m) => m.Title.toLowerCase().includes('testing')) ||
          ws.milestones[0];
        setExpandedId((prev) => prev || focus.MilestoneId);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [projectId, currentUserId]);

  useEffect(() => {
    setExpandedId(null);
    loadWorkspace();
  }, [loadWorkspace]);

  const handleSubmitWork = async (milestoneId, e) => {
    e.preventDefault();
    const form = subForms[milestoneId] || {};
    setBusyId(`sub-${milestoneId}`);
    setError('');
    setActionMsg('');
    try {
      const res = await apiRequest(
        `/milestones/${milestoneId}/submissions`,
        {
          method: 'POST',
          body: JSON.stringify({
            deliverableSummary: form.deliverableSummary,
            testResultMetric: form.testResultMetric,
            artifactUrl: form.artifactUrl,
          }),
        },
        currentUserId
      );
      setActionMsg(`Submitted Version ${res.versionNumber} successfully.`);
      setSubForms((prev) => ({ ...prev, [milestoneId]: {} }));
      await loadWorkspace();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewDecision = async (milestoneId, decision) => {
    const form = reviewForms[milestoneId] || {};
    setBusyId(`rev-${milestoneId}`);
    setError('');
    setActionMsg('');
    try {
      const res = await apiRequest(
        `/milestones/${milestoneId}/review`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision,
            feedback: form.feedback || (decision === 'Approved' ? 'Meets acceptance criteria. Approved.' : ''),
          }),
        },
        currentUserId
      );
      setActionMsg(`Recorded decision '${res.decision}' on Version ${res.versionNumber}.`);
      setReviewForms((prev) => ({ ...prev, [milestoneId]: {} }));
      await loadWorkspace();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleRecordPayment = async (milestone, e) => {
    e.preventDefault();
    const form = payForms[milestone.MilestoneId] || {};
    setBusyId(`pay-${milestone.MilestoneId}`);
    setError('');
    setActionMsg('');
    try {
      const res = await apiRequest(
        `/milestones/${milestone.MilestoneId}/payments`,
        {
          method: 'POST',
          body: JSON.stringify({
            amountLKR: form.amountLKR ?? milestone.BalanceDueLKR,
            paymentReference: form.paymentReference || `LKR-TXN-${Date.now().toString().slice(-6)}`,
            paymentDate: form.paymentDate || new Date().toISOString().slice(0, 10),
            notes: form.notes || '',
          }),
        },
        currentUserId
      );
      setActionMsg(`Payment recorded. Milestone payment status is now '${res.paymentStatus}'.`);
      setPayForms((prev) => ({ ...prev, [milestone.MilestoneId]: {} }));
      await loadWorkspace();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading Project Workspace...</div>;
  }

  if (!data) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">
        {error || 'Project not found.'}
      </div>
    );
  }

  const { project, summary, milestones, timelineEvents, reviews } = data;
  const isAssignedClient = currentUser && currentUser.UserId === project.ClientId && currentUser.Role === 'Client';
  const isAssignedFreelancer = currentUser && currentUser.UserId === project.FreelancerId && currentUser.Role === 'Freelancer';

  const filteredTimeline = timelineEvents.filter((ev) => {
    if (timelineFilter === 'all') return true;
    if (timelineFilter === 'submissions') return ev.type === 'submission';
    if (timelineFilter === 'decisions') return ev.type === 'revision' || ev.type === 'approval';
    if (timelineFilter === 'payments') return ev.type === 'payment';
    return true;
  });

  const approvedCount = milestones.filter((m) => m.Status === 'Approved').length;
  const allApproved = milestones.length > 0 && approvedCount === milestones.length;

  return (
    <div className="space-y-6">
      {/* Workspace Header & Project Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
              Project Workspace
            </span>
            <StatusBadge status={project.Status} />
            <span className="text-xs text-slate-500">{project.ServiceName}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-2">{project.Title}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Client: <span className="font-semibold text-slate-800">{project.CompanyName}</span> ({project.ClientName})
            {project.FreelancerName && (
              <>
                {' · '}Assigned Freelancer:{' '}
                <Link to={`/freelancers/${project.FreelancerId}`} className="font-semibold text-indigo-600 hover:underline">
                  {project.FreelancerName}
                </Link>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Switch project workspace"
            value={project.ProjectId}
            onChange={(e) => {
              navigate(`/projects/${e.target.value}/workspace`);
            }}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700"
          >
            {projects.map((p) => (
              <option key={p.ProjectId} value={p.ProjectId}>
                #{p.ProjectId} {p.Title} ({p.Status})
              </option>
            ))}
          </select>
          <Link
            to={`/projects/${project.ProjectId}`}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700"
          >
            Project Details
          </Link>
        </div>
      </div>

      {/* Top Financial & Progress Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Agreed</div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            {formatLKR(summary.totalAgreedLKR)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {milestones.length > 0 ? `${approvedCount} of ${milestones.length} milestones approved` : 'Awaiting proposal acceptance'}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-emerald-200 p-4 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Paid</div>
          <div className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">
            {formatLKR(summary.totalPaidLKR)}
          </div>
          <div className="text-xs text-emerald-600 mt-1">Calculated from recorded payment rows</div>
        </div>

        <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-700">Balance Due</div>
          <div className="text-2xl font-extrabold font-mono text-amber-700 mt-1">
            {formatLKR(summary.balanceDueLKR)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Agreed amount minus recorded payments</div>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {actionMsg && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* Unassigned state CTA */}
      {!project.AssignmentId ? (
        <div className="bg-white rounded-2xl border border-indigo-200 p-6 sm:p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">This project is still Open for Proposals</h2>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">
            Accept one of the submitted freelancer proposals first to lock the agreed milestones, activate the workspace, and start tracking submissions and payments.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              to={`/projects/${project.ProjectId}/proposals`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
            >
              Compare & Accept Proposals
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        /* Main Workspace Grid: Milestones (left 7 cols) + Standout Milestone Review Timeline (right 5 cols) */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Milestones & Interactive Actions */}
          <div className="xl:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Agreed Milestones & Deliverables</h2>
              <span className="text-xs text-slate-500">Click a milestone to view versions, feedback & actions</span>
            </div>

            {milestones.map((m) => {
              const isOpen = expandedId === m.MilestoneId;
              const latestSub = m.Submissions?.[m.Submissions.length - 1];
              const awaitingClientReview = latestSub && !latestSub.DecisionId;
              const subForm = subForms[m.MilestoneId] || {};
              const revForm = reviewForms[m.MilestoneId] || {};
              const payForm = payForms[m.MilestoneId] || {};

              return (
                <div
                  key={m.MilestoneId}
                  className={`bg-white rounded-2xl border transition overflow-hidden ${
                    isOpen ? 'border-indigo-300 shadow-sm' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Milestone Header */}
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : m.MilestoneId)}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        M{m.SequenceOrder}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-slate-900">{m.Title}</span>
                          <StatusBadge status={m.Status} />
                          <StatusBadge status={m.PaymentStatus} />
                        </div>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-1">
                          Criterion: {m.AcceptanceCriterion}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <div className="text-sm font-bold font-mono text-slate-900">{formatLKR(m.AgreedAmountLKR)}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Bal: {formatLKR(m.BalanceDueLKR)}
                        </div>
                      </div>
                      {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </div>
                  </button>

                  {/* Milestone Expanded Body */}
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 py-4 space-y-5 bg-slate-50/40">
                      {/* Acceptance Criterion Box */}
                      <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                          Agreed Acceptance Criterion
                        </div>
                        <div className="text-sm font-medium text-slate-900 mt-1">{m.AcceptanceCriterion}</div>
                        <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-600 font-mono">
                          <span>Agreed: {formatLKR(m.AgreedAmountLKR)}</span>
                          <span>Paid: {formatLKR(m.PaidLKR)}</span>
                          <span>Balance: {formatLKR(m.BalanceDueLKR)}</span>
                          {m.DueDate && <span>Due: {formatDate(m.DueDate)}</span>}
                        </div>
                      </div>

                      {/* Submission Versions & Client Feedback */}
                      <div className="space-y-3">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Submission Versions ({m.Submissions?.length || 0})
                        </div>
                        {(!m.Submissions || m.Submissions.length === 0) ? (
                          <div className="p-4 rounded-xl bg-white border border-dashed border-slate-300 text-xs text-slate-500">
                            No work submitted yet for this milestone.
                          </div>
                        ) : (
                          m.Submissions.map((sub) => (
                            <div key={sub.SubmissionId} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-mono text-xs font-bold">
                                    Version {sub.VersionNumber}
                                  </span>
                                  {sub.TestResultMetric && (
                                    <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 font-mono text-xs font-semibold">
                                      Result: {sub.TestResultMetric}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-slate-400">{formatDateTime(sub.SubmittedAt)}</span>
                              </div>

                              <p className="text-sm text-slate-700">{sub.DeliverableSummary}</p>

                              {sub.ArtifactUrl && (
                                <a
                                  href={sub.ArtifactUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  {sub.ArtifactUrl}
                                </a>
                              )}

                              {sub.DecisionId ? (
                                <div
                                  className={`p-3 rounded-lg border text-xs ${
                                    sub.Decision === 'Approved'
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                      : 'bg-rose-50 border-rose-200 text-rose-900'
                                  }`}
                                >
                                  <div className="flex items-center justify-between font-bold">
                                    <span>Client Decision: {sub.Decision}</span>
                                    <span className="font-normal opacity-75">{formatDateTime(sub.DecidedAt)}</span>
                                  </div>
                                  <div className="mt-1">Feedback: “{sub.Feedback}”</div>
                                </div>
                              ) : (
                                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                                  Awaiting client decision on Version {sub.VersionNumber}.
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>

                      {/* Role Action 1: Freelancer Submit Work */}
                      {m.Status !== 'Approved' && m.Status !== 'Submitted' && (
                        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                              <UploadCloud className="w-4 h-4 text-indigo-600" />
                              Submit Work (Version {(m.Submissions?.length || 0) + 1})
                            </div>
                            {!isAssignedFreelancer && (
                              <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                                Switch user to {project.FreelancerName} (Freelancer) to submit
                              </span>
                            )}
                          </div>

                          <form onSubmit={(e) => handleSubmitWork(m.MilestoneId, e)} className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">
                                  Test Result / Metric (e.g. 15/20 or 19/20)
                                </label>
                                <input
                                  type="text"
                                  disabled={!isAssignedFreelancer}
                                  placeholder={m.Title.toLowerCase().includes('testing') ? '15/20 correct counts' : 'Sample test verified'}
                                  value={subForm.testResultMetric || ''}
                                  onChange={(e) =>
                                    setSubForms((prev) => ({
                                      ...prev,
                                      [m.MilestoneId]: { ...subForm, testResultMetric: e.target.value },
                                    }))
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">
                                  Artifact / Repo Link
                                </label>
                                <input
                                  type="text"
                                  disabled={!isAssignedFreelancer}
                                  placeholder="https://github.com/..."
                                  value={subForm.artifactUrl || ''}
                                  onChange={(e) =>
                                    setSubForms((prev) => ({
                                      ...prev,
                                      [m.MilestoneId]: { ...subForm, artifactUrl: e.target.value },
                                    }))
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">
                                Deliverable Summary *
                              </label>
                              <textarea
                                required
                                rows={2}
                                disabled={!isAssignedFreelancer}
                                placeholder="Describe what was built or improved in this version..."
                                value={subForm.deliverableSummary || ''}
                                onChange={(e) =>
                                  setSubForms((prev) => ({
                                    ...prev,
                                    [m.MilestoneId]: { ...subForm, deliverableSummary: e.target.value },
                                  }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
                              />
                            </div>
                            <button
                              type="submit"
                              disabled={!isAssignedFreelancer || busyId === `sub-${m.MilestoneId}`}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-45 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              Submit Work
                            </button>
                          </form>
                        </div>
                      )}

                      {/* Role Action 2: Client Approve / Request Revision */}
                      {awaitingClientReview && (
                        <div className="bg-white rounded-xl border border-indigo-200 p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                              <FileCheck2 className="w-4 h-4 text-indigo-600" />
                              Client Review — Version {latestSub.VersionNumber}
                            </div>
                            {!isAssignedClient && (
                              <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                                Switch user to {project.ClientName} (Client) to decide
                              </span>
                            )}
                          </div>

                          <textarea
                            rows={2}
                            disabled={!isAssignedClient}
                            placeholder='Enter review feedback (e.g. "Overlapping products were missed")...'
                            value={revForm.feedback || ''}
                            onChange={(e) =>
                              setReviewForms((prev) => ({
                                ...prev,
                                [m.MilestoneId]: { ...revForm, feedback: e.target.value },
                              }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
                          />

                          <div className="flex flex-wrap gap-2.5">
                            <button
                              type="button"
                              disabled={!isAssignedClient || busyId === `rev-${m.MilestoneId}`}
                              onClick={() => handleReviewDecision(m.MilestoneId, 'Approved')}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-45 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Approve Submission
                            </button>
                            <button
                              type="button"
                              disabled={!isAssignedClient || busyId === `rev-${m.MilestoneId}`}
                              onClick={() => handleReviewDecision(m.MilestoneId, 'Revision Requested')}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-45 cursor-pointer"
                            >
                              <MessageSquareWarning className="w-4 h-4" />
                              Request Revision
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Recorded Payments & Record Payment Action */}
                      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                            <CreditCard className="w-4 h-4 text-emerald-600" />
                            Milestone Payments
                          </div>
                          <span className="text-xs font-mono text-slate-600">
                            Remaining: <strong>{formatLKR(m.BalanceDueLKR)}</strong>
                          </span>
                        </div>

                        {m.Payments?.length > 0 && (
                          <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg">
                            {m.Payments.map((pay) => (
                              <div key={pay.PaymentId} className="px-3 py-2 flex items-center justify-between text-xs">
                                <div>
                                  <span className="font-mono font-semibold text-slate-800">{pay.PaymentReference}</span>
                                  <span className="text-slate-500 ml-2">({formatDate(pay.PaymentDate)})</span>
                                  {pay.Notes && <div className="text-slate-500 mt-0.5">{pay.Notes}</div>}
                                </div>
                                <span className="font-mono font-bold text-emerald-700">
                                  {formatLKR(pay.AmountLKR)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {m.Status === 'Approved' && m.BalanceDueLKR > 0 && (
                          <form onSubmit={(e) => handleRecordPayment(m, e)} className="pt-2 border-t border-slate-100 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                                Record Payment
                              </span>
                              {!isAssignedClient && (
                                <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                                  Switch to {project.ClientName} (Client) to record
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Amount (LKR)</label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="1"
                                  disabled={!isAssignedClient}
                                  value={payForm.amountLKR ?? m.BalanceDueLKR}
                                  onChange={(e) =>
                                    setPayForms((prev) => ({
                                      ...prev,
                                      [m.MilestoneId]: { ...payForm, amountLKR: e.target.value },
                                    }))
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm font-mono disabled:bg-slate-50"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Reference</label>
                                <input
                                  type="text"
                                  required
                                  disabled={!isAssignedClient}
                                  placeholder="LKR-TXN-20261207"
                                  value={payForm.paymentReference ?? ''}
                                  onChange={(e) =>
                                    setPayForms((prev) => ({
                                      ...prev,
                                      [m.MilestoneId]: { ...payForm, paymentReference: e.target.value },
                                    }))
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm font-mono disabled:bg-slate-50"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Date</label>
                                <input
                                  type="date"
                                  required
                                  disabled={!isAssignedClient}
                                  value={payForm.paymentDate ?? new Date().toISOString().slice(0, 10)}
                                  onChange={(e) =>
                                    setPayForms((prev) => ({
                                      ...prev,
                                      [m.MilestoneId]: { ...payForm, paymentDate: e.target.value },
                                    }))
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
                                />
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                disabled={!isAssignedClient}
                                placeholder="Optional payment note..."
                                value={payForm.notes ?? ''}
                                onChange={(e) =>
                                  setPayForms((prev) => ({
                                    ...prev,
                                    [m.MilestoneId]: { ...payForm, notes: e.target.value },
                                  }))
                                }
                                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
                              />
                              <button
                                type="submit"
                                disabled={!isAssignedClient || busyId === `pay-${m.MilestoneId}`}
                                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-45 cursor-pointer"
                              >
                                Record Payment
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {allApproved && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-emerald-900">
                    All milestones approved ({reviews.length}/2 reviews submitted)
                  </div>
                  <div className="text-xs text-emerald-700">
                    Both the client and freelancer can now submit mutual project reviews.
                  </div>
                </div>
                <Link
                  to="/payments-reviews"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0"
                >
                  Go to Payments & Reviews
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* Standout Feature: Milestone Review Timeline */}
          <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs sticky top-20">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
                  <GitCommitHorizontal className="w-4 h-4" />
                  Standout Feature
                </div>
                <h2 className="text-lg font-extrabold text-slate-900">Milestone Review Timeline</h2>
              </div>
            </div>

            {/* Filter Chips */}
            <div className="flex flex-wrap gap-1.5 my-3">
              {[
                { id: 'all', label: 'All Activity' },
                { id: 'submissions', label: 'Submissions' },
                { id: 'decisions', label: 'Feedback & Approvals' },
                { id: 'payments', label: 'Payments' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTimelineFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    timelineFilter === f.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Chronological Audit Trail */}
            <div className="relative pl-5 space-y-4 mt-4 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {filteredTimeline.map((ev) => {
                const dotColor =
                  ev.type === 'approval'
                    ? 'bg-emerald-500 ring-emerald-100'
                    : ev.type === 'revision'
                    ? 'bg-rose-500 ring-rose-100'
                    : ev.type === 'payment'
                    ? 'bg-emerald-600 ring-emerald-100'
                    : ev.type === 'submission'
                    ? 'bg-sky-500 ring-sky-100'
                    : 'bg-indigo-600 ring-indigo-100';

                return (
                  <div key={ev.id} className="relative">
                    <span
                      className={`absolute -left-[18px] top-1.5 w-3 h-3 rounded-full ring-4 ${dotColor}`}
                    />
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{ev.title}</span>
                        <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(ev.timestamp)}
                        </span>
                      </div>
                      {ev.metric && (
                        <div className="inline-block px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-mono text-[11px] font-semibold">
                          {ev.metric}
                        </div>
                      )}
                      <p className="text-xs text-slate-600 leading-relaxed">{ev.subtitle}</p>
                      {ev.actor && (
                        <div className="text-[11px] text-slate-400">By {ev.actor}</div>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredTimeline.length === 0 && (
                <div className="text-xs text-slate-500 py-4">No events match this filter.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
