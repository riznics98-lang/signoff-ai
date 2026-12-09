import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Clock, Compass, FileText, Star } from 'lucide-react';
import { apiRequest, formatDate, formatLKR } from '../api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function FreelancerDashboard() {
  const { currentUser, users, switchUser } = useAuth();
  const freelancerId = currentUser?.Role === 'Freelancer' ? currentUser.UserId : 5;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`/dashboards/freelancer/${freelancerId}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [freelancerId]);

  useEffect(() => {
    load();
  }, [load]);

  const freelancers = users.filter((u) => u.Role === 'Freelancer');

  if (loading || !data) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading Freelancer Dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Freelancer Dashboard</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {data.freelancer.FullName} · {data.freelancer.Headline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentUser?.Role !== 'Freelancer' && freelancers.length > 0 && (
            <button
              type="button"
              onClick={() => switchUser(freelancers[0].UserId)}
              className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold cursor-pointer"
            >
              Switch to {freelancers[0].FullName} (Freelancer)
            </button>
          )}
          <Link
            to={`/freelancers/${freelancerId}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700"
          >
            <Star className="w-4 h-4 text-amber-500" />
            My Public Profile (★ {Number(data.freelancer.AverageRating || 0).toFixed(1)})
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">Open AI Projects</div>
          <div className="text-2xl font-extrabold font-mono text-sky-600 mt-1">{data.openProjects.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">My Proposals</div>
          <div className="text-2xl font-extrabold font-mono text-indigo-600 mt-1">{data.myProposals.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">Active Assignments</div>
          <div className="text-2xl font-extrabold font-mono text-emerald-600 mt-1">
            {data.activeAssignments.filter((a) => a.Status === 'Active').length}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">Upcoming Milestones</div>
          <div className="text-2xl font-extrabold font-mono text-amber-600 mt-1">{data.upcomingMilestones.length}</div>
        </div>
      </div>

      {/* Browse Open Projects */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Compass className="w-4 h-4 text-indigo-600" />
          Browse Open Projects
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.openProjects.map((p) => (
            <div key={p.ProjectId} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{p.Title}</h3>
                  <StatusBadge status={p.MyProposalStatus || p.Status} />
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {p.CompanyName} · {p.ServiceName} · Due {formatDate(p.DeadlineDate)}
                </div>
                <p className="text-xs text-slate-600 mt-2 line-clamp-2">{p.Description}</p>
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {p.Skills?.map((s) => (
                    <span key={s.SkillId} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-slate-700">
                      {s.SkillName}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/80">
                <span className="font-mono text-sm font-bold text-slate-900">{formatLKR(p.BudgetLKR)}</span>
                <Link
                  to={`/projects/${p.ProjectId}`}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                >
                  {p.MyProposalStatus ? 'View Details' : 'View & Submit Proposal'}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Proposals */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            My Proposals
          </h2>
          {data.myProposals.length === 0 ? (
            <p className="text-xs text-slate-500">No proposals submitted yet.</p>
          ) : (
            data.myProposals.map((pr) => (
              <div key={pr.ProposalId} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-slate-900">{pr.ProjectTitle}</div>
                  <div className="text-xs text-slate-500">
                    {pr.CompanyName} · Quote: <span className="font-mono font-semibold">{formatLKR(pr.QuotedAmountLKR)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={pr.Status} />
                  <Link to={`/projects/${pr.ProjectId}/workspace`} className="text-xs font-semibold text-indigo-600 hover:underline">
                    Open
                  </Link>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Active Assignments & Upcoming Milestones */}
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-emerald-600" />
              Active Assignments
            </h2>
            {data.activeAssignments.length === 0 ? (
              <p className="text-xs text-slate-500">No assignments yet.</p>
            ) : (
              data.activeAssignments.map((a) => (
                <div key={a.AssignmentId} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{a.ProjectTitle}</div>
                    <div className="text-xs text-slate-500">
                      {a.CompanyName} · {a.ApprovedMilestones}/{a.TotalMilestones} milestones approved
                    </div>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={a.ProjectStatus} />
                    <div>
                      <Link
                        to={`/projects/${a.ProjectId}/workspace`}
                        className="inline-block mt-1 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        Open Workspace →
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              Upcoming & Revision Milestones
            </h2>
            {data.upcomingMilestones.length === 0 ? (
              <p className="text-xs text-slate-500">No pending or revision milestones.</p>
            ) : (
              data.upcomingMilestones.map((m) => (
                <div key={m.MilestoneId} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{m.Title}</span>
                      <StatusBadge status={m.Status} />
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{m.ProjectTitle} · {formatLKR(m.AgreedAmountLKR)}</div>
                  </div>
                  <Link
                    to={`/projects/${m.ProjectId}/workspace`}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold shrink-0"
                  >
                    Submit Work
                  </Link>
                </div>
              ))
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
