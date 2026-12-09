import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, ExternalLink, MapPin, Star } from 'lucide-react';
import { apiRequest, formatDate, formatLKR } from '../api';

export default function FreelancerProfile() {
  const { freelancerId } = useParams();
  const [freelancers, setFreelancers] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest('/freelancers').then((list) => {
      if (!active) return;
      setFreelancers(list);
      const targetId = freelancerId ? Number(freelancerId) : list[0]?.FreelancerId;
      if (targetId) {
        apiRequest(`/freelancers/${targetId}`).then((p) => {
          if (active) {
            setProfile(p);
            setLoading(false);
          }
        });
      } else {
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [freelancerId]);

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading Freelancer Profile...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Freelancer Profile</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            AI specialist directory, skills, services offered, and verified client ratings.
          </p>
        </div>
      </div>

      {/* Freelancer Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {freelancers.map((f) => {
          const isSelected = profile?.FreelancerId === f.FreelancerId;
          return (
            <Link
              key={f.FreelancerId}
              to={`/freelancers/${f.FreelancerId}`}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                isSelected
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {f.FullName} (★ {Number(f.AverageRating || 0).toFixed(1)})
            </Link>
          );
        })}
      </div>

      {profile && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Bio & Stats */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">{profile.FullName}</h2>
                <p className="text-sm font-medium text-indigo-700 mt-0.5">{profile.Headline}</p>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {profile.City}
                  </span>
                  <span>{profile.YearsExperience} years experience</span>
                  <span className="font-mono font-semibold text-slate-700">
                    {formatLKR(profile.HourlyRateLKR)} / hr
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 shrink-0">
                <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                <div>
                  <div className="text-lg font-extrabold font-mono text-amber-900 leading-none">
                    {Number(profile.AverageRating || 0).toFixed(2)}
                  </div>
                  <div className="text-[10px] font-semibold uppercase text-amber-700">Avg Rating</div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Bio</h3>
              <p className="text-sm text-slate-700 leading-relaxed mt-1.5">{profile.Bio}</p>
              {profile.PortfolioUrl && (
                <a
                  href={profile.PortfolioUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline mt-2"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> {profile.PortfolioUrl}
                </a>
              )}
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Skills</h3>
              <div className="flex flex-wrap gap-2">
                {profile.Skills?.map((sk) => (
                  <span
                    key={sk.SkillId}
                    className="px-3 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800"
                  >
                    {sk.SkillName} · <span className="text-indigo-600">{sk.ProficiencyLevel}</span>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                AI Services Offered
              </h3>
              <div className="space-y-2">
                {profile.Services?.map((sv) => (
                  <div
                    key={sv.ServiceId}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">{sv.ServiceName}</div>
                      <div className="text-xs text-slate-500">{sv.Description}</div>
                    </div>
                    <span className="font-mono text-sm font-bold text-indigo-700 shrink-0">
                      {formatLKR(sv.CustomRateLKR)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Client Reviews Received */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500" />
                Verified Project Reviews ({profile.Reviews?.length || 0})
              </h3>
              <span className="text-xs font-mono text-slate-500">{profile.CompletedCount} completed</span>
            </div>

            {(!profile.Reviews || profile.Reviews.length === 0) ? (
              <p className="text-xs text-slate-500">No completed project reviews recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {profile.Reviews.map((rv) => (
                  <div key={rv.ReviewId} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{rv.ProjectTitle}</span>
                      <span className="text-xs font-bold text-amber-600">★ {rv.Rating}/5</span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">“{rv.Comment}”</p>
                    <div className="text-[11px] text-slate-400">
                      By {rv.ReviewerName} {rv.CompanyName ? `(${rv.CompanyName})` : ''} · {formatDate(rv.CreatedAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
