import React, { useEffect, useState } from 'react';
import { BarChart3, PieChart, TrendingUp } from 'lucide-react';
import { apiRequest, formatDateTime, formatLKR } from '../api';
import StatusBadge from '../components/StatusBadge';

export default function ManagerReports() {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest('/reports/manager').then(setData);
  }, []);

  if (!data) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading Manager Reports...</div>;
  }

  const maxStatusCount = Math.max(1, ...data.projectsByStatus.map((s) => s.ProjectCount));
  const maxServiceCount = Math.max(1, ...data.popularServices.map((s) => s.ProjectCount));
  const maxMonthPaid = Math.max(1, ...data.monthlyPayments.map((m) => m.TotalPaidLKR));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <PieChart className="w-6 h-6 text-indigo-600" />
          Manager Reports
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Executive summary of projects by status, popular AI services, monthly recorded payments, and SQL views.
        </p>
      </div>

      {/* 3 Report Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Projects by Status */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            Projects by Status
          </h2>
          <div className="space-y-3">
            {data.projectsByStatus.map((row) => (
              <div key={row.Status} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <StatusBadge status={row.Status} />
                  <span className="font-mono font-bold text-slate-800">
                    {row.ProjectCount} · {formatLKR(row.TotalBudgetLKR)}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${(row.ProjectCount / maxStatusCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Popular AI Services */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Popular AI Services</h2>
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {data.popularServices.map((sv) => (
              <div key={sv.ServiceId} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 truncate pr-2">{sv.ServiceName}</span>
                  <span className="font-mono font-bold text-indigo-700 shrink-0">
                    {sv.ProjectCount} proj
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-500"
                    style={{ width: `${(sv.ProjectCount / maxServiceCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Monthly Recorded Payments */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            Monthly Recorded Payments
          </h2>
          <div className="space-y-3">
            {data.monthlyPayments.map((m) => (
              <div key={m.Month} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-slate-800">{m.Month}</span>
                  <span className="font-mono font-bold text-emerald-700">
                    {formatLKR(m.TotalPaidLKR)} ({m.PaymentCount} txns)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: `${(m.TotalPaidLKR / maxMonthPaid) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* SQL View 1 Live Table */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">SQL View 1: vw_ProjectProgressSummary</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Project</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Freelancer</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Milestones</th>
                <th className="px-5 py-3">Latest Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.progressView.map((row) => (
                <tr key={row.ProjectId}>
                  <td className="px-5 py-3 font-semibold text-slate-900">{row.ProjectTitle}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{row.ServiceName}</td>
                  <td className="px-4 py-3 text-xs text-slate-700">{row.CompanyName}</td>
                  <td className="px-4 py-3 text-xs text-slate-700">{row.FreelancerName || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={row.ProjectStatus} /></td>
                  <td className="px-4 py-3 font-mono text-xs">{row.ApprovedMilestones}/{row.TotalMilestones}</td>
                  <td className="px-5 py-3 text-xs text-slate-500">{formatDateTime(row.LatestActivityAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
