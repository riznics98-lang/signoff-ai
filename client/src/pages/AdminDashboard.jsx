import React, { useEffect, useState, useCallback } from 'react';
import { AlertCircle, CheckCircle2, Plus, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboard() {
  const { currentUser, currentUserId, users, switchUser, loadUsers } = useAuth();
  const [data, setData] = useState(null);
  const [skillName, setSkillName] = useState('');
  const [skillCategory, setSkillCategory] = useState('AI Domain');
  const [serviceName, setServiceName] = useState('');
  const [serviceDesc, setServiceDesc] = useState('');
  const [serviceDays, setServiceDays] = useState('14');
  const [complaintEdits, setComplaintEdits] = useState({});
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const res = await apiRequest('/admin/overview');
    setData(res);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const isAdmin = currentUser?.Role === 'Admin';
  const adminUser = users.find((u) => u.Role === 'Admin');

  const runAdminAction = async (fn, successMsg) => {
    setError('');
    setMsg('');
    try {
      await fn();
      setMsg(successMsg);
      await Promise.all([load(), loadUsers()]);
    } catch (err) {
      setError(err.message);
    }
  };

  if (!data) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading Admin Dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-indigo-600" />
            Admin Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage user accounts, AI skills taxonomy, service catalogue, and platform complaints.
          </p>
        </div>

        {!isAdmin && adminUser && (
          <button
            type="button"
            onClick={() => switchUser(adminUser.UserId)}
            className="px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-xs font-semibold cursor-pointer"
          >
            Switch to {adminUser.FullName} (Admin) to Edit
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {msg && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {/* Manage Accounts */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Manage Accounts ({data.accounts.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.accounts.map((acc) => (
                <tr key={acc.UserId}>
                  <td className="px-5 py-2.5 font-semibold text-slate-900">{acc.FullName}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-600 font-mono">{acc.Email}</td>
                  <td className="px-4 py-2.5 text-xs font-semibold text-indigo-700">{acc.Role}</td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={acc.IsActive ? 'Approved' : 'Cancelled'} />
                  </td>
                  <td className="px-5 py-2.5 text-right">
                    <button
                      type="button"
                      disabled={!isAdmin || acc.UserId === currentUserId}
                      onClick={() =>
                        runAdminAction(
                          () => apiRequest(`/admin/users/${acc.UserId}/toggle`, { method: 'PATCH' }, currentUserId),
                          `Updated account status for ${acc.FullName}.`
                        )
                      }
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    >
                      {acc.IsActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* AI Skills & Service Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">AI Skills ({data.skills.length})</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAdminAction(
                () =>
                  apiRequest(
                    '/admin/skills',
                    { method: 'POST', body: JSON.stringify({ skillName, category: skillCategory }) },
                    currentUserId
                  ),
                `Added skill '${skillName}'.`
              ).then(() => setSkillName(''));
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              required
              disabled={!isAdmin}
              placeholder="New skill name..."
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
            />
            <input
              type="text"
              required
              disabled={!isAdmin}
              placeholder="Category"
              value={skillCategory}
              onChange={(e) => setSkillCategory(e.target.value)}
              className="w-32 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
            />
            <button
              type="submit"
              disabled={!isAdmin}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {data.skills.map((sk) => (
              <button
                key={sk.SkillId}
                type="button"
                disabled={!isAdmin}
                onClick={() =>
                  runAdminAction(
                    () => apiRequest(`/admin/skills/${sk.SkillId}/toggle`, { method: 'PATCH' }, currentUserId),
                    `Toggled skill '${sk.SkillName}'.`
                  )
                }
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                  sk.IsActive
                    ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                    : 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                }`}
              >
                {sk.SkillName} ({sk.Category})
              </button>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Service Categories ({data.services.length})</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAdminAction(
                () =>
                  apiRequest(
                    '/admin/services',
                    {
                      method: 'POST',
                      body: JSON.stringify({
                        serviceName,
                        description: serviceDesc,
                        baseTimelineDays: Number(serviceDays),
                      }),
                    },
                    currentUserId
                  ),
                `Added AI service '${serviceName}'.`
              ).then(() => {
                setServiceName('');
                setServiceDesc('');
              });
            }}
            className="space-y-2"
          >
            <div className="flex gap-2">
              <input
                type="text"
                required
                disabled={!isAdmin}
                placeholder="New AI service name..."
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
              />
              <input
                type="number"
                min="1"
                required
                disabled={!isAdmin}
                value={serviceDays}
                onChange={(e) => setServiceDays(e.target.value)}
                className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                required
                disabled={!isAdmin}
                placeholder="Short service description..."
                value={serviceDesc}
                onChange={(e) => setServiceDesc(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
              />
              <button
                type="submit"
                disabled={!isAdmin}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold disabled:opacity-45 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </form>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {data.services.map((sv) => (
              <div key={sv.ServiceId} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-900">{sv.ServiceName}</div>
                  <div className="text-[11px] text-slate-500">{sv.BaseTimelineDays} days baseline</div>
                </div>
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() =>
                    runAdminAction(
                      () => apiRequest(`/admin/services/${sv.ServiceId}/toggle`, { method: 'PATCH' }, currentUserId),
                      `Toggled service '${sv.ServiceName}'.`
                    )
                  }
                  className="px-2 py-1 rounded-md border border-slate-200 bg-white text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                >
                  {sv.IsActive ? 'Active' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Complaints Moderation */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Complaints & Resolution ({data.complaints.length})</h2>
        <div className="space-y-3">
          {data.complaints.map((c) => {
            const edit = complaintEdits[c.ComplaintId] || { status: c.Status, adminNotes: c.AdminNotes || '' };
            return (
              <div key={c.ComplaintId} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-bold text-slate-900">{c.Subject}</span>
                    <div className="text-xs text-slate-500">
                      Reporter: {c.ReporterName} ({c.ReporterRole})
                      {c.AgainstName && ` · Against: ${c.AgainstName}`}
                      {c.ProjectTitle && ` · Project: ${c.ProjectTitle}`}
                    </div>
                  </div>
                  <StatusBadge status={c.Status} />
                </div>
                <p className="text-xs text-slate-700">{c.Description}</p>
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <select
                    disabled={!isAdmin}
                    value={edit.status}
                    onChange={(e) =>
                      setComplaintEdits((prev) => ({
                        ...prev,
                        [c.ComplaintId]: { ...edit, status: e.target.value },
                      }))
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                  >
                    {['Open', 'Under Review', 'Resolved', 'Dismissed'].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    placeholder="Admin resolution notes..."
                    value={edit.adminNotes}
                    onChange={(e) =>
                      setComplaintEdits((prev) => ({
                        ...prev,
                        [c.ComplaintId]: { ...edit, adminNotes: e.target.value },
                      }))
                    }
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() =>
                      runAdminAction(
                        () =>
                          apiRequest(
                            `/admin/complaints/${c.ComplaintId}`,
                            { method: 'PATCH', body: JSON.stringify(edit) },
                            currentUserId
                          ),
                        `Updated complaint #${c.ComplaintId}.`
                      )
                    }
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-45 cursor-pointer"
                  >
                    Save Decision
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
