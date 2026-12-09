import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, CreditCard, Star } from 'lucide-react';
import { apiRequest, formatDate, formatLKR } from '../api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function PaymentsReviews() {
  const { currentUser, currentUserId } = useAuth();
  const [data, setData] = useState(null);
  const [reviewForms, setReviewForms] = useState({});
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const res = await apiRequest('/payments-reviews');
    setData(res);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleReviewSubmit = async (assignmentId, e) => {
    e.preventDefault();
    const form = reviewForms[assignmentId] || { rating: 5, comment: '' };
    setError('');
    setMsg('');
    try {
      await apiRequest(
        `/assignments/${assignmentId}/reviews`,
        {
          method: 'POST',
          body: JSON.stringify({
            rating: Number(form.rating || 5),
            comment: form.comment,
          }),
        },
        currentUserId
      );
      setMsg('Review submitted successfully.');
      setReviewForms((prev) => ({ ...prev, [assignmentId]: {} }));
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!data) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading Payments & Reviews...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Payments & Reviews</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Milestone payment ledger, project balances due, and mutual two-way reviews for completed projects.
        </p>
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

      {/* Balance Due Summary by Project (vw_ClientPaymentSummary) */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Balance Due by Project (SQL View: vw_ClientPaymentSummary)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Project</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Agreed</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-5 py-3 text-right">Balance Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.projectSummaries.map((ps) => (
                <tr key={ps.ProjectId} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-semibold text-slate-900">
                    <Link to={`/projects/${ps.ProjectId}/workspace`} className="hover:text-indigo-600">
                      {ps.ProjectTitle}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{ps.CompanyName}</td>
                  <td className="px-4 py-3"><StatusBadge status={ps.ProjectStatus} /></td>
                  <td className="px-4 py-3 text-right font-mono">{formatLKR(ps.AgreedAmountLKR)}</td>
                  <td className="px-4 py-3 text-right font-mono text-emerald-700 font-semibold">{formatLKR(ps.AmountPaidLKR)}</td>
                  <td className="px-5 py-3 text-right font-mono font-bold text-amber-700">{formatLKR(ps.BalanceDueLKR)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recorded Payments Ledger */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">Recorded Milestone Payments ({data.payments.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Project & Milestone</th>
                <th className="px-4 py-3">Freelancer</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.payments.map((pay) => (
                <tr key={pay.PaymentId} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 text-xs text-slate-600">{formatDate(pay.PaymentDate)}</td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">{pay.PaymentReference}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{pay.ProjectTitle}</div>
                    <div className="text-xs text-slate-500">{pay.MilestoneTitle}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{pay.FreelancerName}</td>
                  <td className="px-4 py-3"><StatusBadge status={pay.PaymentStatus} /></td>
                  <td className="px-5 py-3 text-right font-mono font-bold text-emerald-700">{formatLKR(pay.AmountLKR)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-Way Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500" />
            Submit Two-Way Project Reviews
          </h2>
          <p className="text-xs text-slate-500">
            Both the Client and Freelancer can leave one review (rating 1–5) once all milestones are approved.
          </p>

          {data.assignmentsForReview.map((a) => {
            const allApproved = a.TotalMilestones > 0 && a.ApprovedMilestones === a.TotalMilestones;
            const isParticipant =
              currentUser && (currentUser.UserId === a.ClientId || currentUser.UserId === a.FreelancerId);
            const alreadyReviewed =
              (currentUser?.UserId === a.ClientId && a.ClientReviewed > 0) ||
              (currentUser?.UserId === a.FreelancerId && a.FreelancerReviewed > 0);
            const form = reviewForms[a.AssignmentId] || { rating: 5, comment: '' };

            return (
              <div key={a.AssignmentId} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{a.ProjectTitle}</div>
                    <div className="text-xs text-slate-500">
                      Client: {a.ClientName} · Freelancer: {a.FreelancerName}
                    </div>
                  </div>
                  <StatusBadge status={allApproved ? 'Completed' : a.ProjectStatus} />
                </div>

                <div className="flex gap-3 text-[11px] font-medium text-slate-600">
                  <span>Client review: {a.ClientReviewed ? '✓ Submitted' : 'Pending'}</span>
                  <span>Freelancer review: {a.FreelancerReviewed ? '✓ Submitted' : 'Pending'}</span>
                </div>

                {allApproved && isParticipant && !alreadyReviewed && (
                  <form onSubmit={(e) => handleReviewSubmit(a.AssignmentId, e)} className="pt-2 border-t border-slate-200 space-y-2">
                    <div className="flex items-center gap-3">
                      <label className="text-xs font-semibold text-slate-700">Rating (1–5):</label>
                      <select
                        value={form.rating || 5}
                        onChange={(e) =>
                          setReviewForms((prev) => ({
                            ...prev,
                            [a.AssignmentId]: { ...form, rating: e.target.value },
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold"
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>★ {n}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        placeholder={`Review as ${currentUser.Role}...`}
                        value={form.comment || ''}
                        onChange={(e) =>
                          setReviewForms((prev) => ({
                            ...prev,
                            [a.AssignmentId]: { ...form, comment: e.target.value },
                          }))
                        }
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Post Review
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Recorded Reviews ({data.reviews.length})</h2>
          <div className="space-y-3">
            {data.reviews.map((rv) => (
              <div key={rv.ReviewId} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{rv.ProjectTitle}</span>
                  <span className="text-xs font-bold text-amber-600">★ {rv.Rating}/5</span>
                </div>
                <p className="text-xs text-slate-700">“{rv.Comment}”</p>
                <div className="text-[11px] text-slate-500">
                  <strong>{rv.ReviewerName}</strong> ({rv.ReviewerRole}) → <strong>{rv.RevieweeName}</strong> · {formatDate(rv.CreatedAt)}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
