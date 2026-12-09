import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, FilePlus2, Plus, Trash2 } from 'lucide-react';
import { apiRequest, formatLKR } from '../api';
import { useAuth } from '../context/AuthContext';

export default function PostProject() {
  const { currentUser, currentUserId, users, switchUser } = useAuth();
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState({ skills: [], services: [] });
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [budgetLKR, setBudgetLKR] = useState('20000');
  const [deadlineDate, setDeadlineDate] = useState('2027-01-20');
  const [serviceId, setServiceId] = useState('');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [milestones, setMilestones] = useState([
    { title: 'Prototype', acceptanceCriterion: 'Display AI output on sample inputs', agreedAmountLKR: 5000 },
    { title: 'Testing', acceptanceCriterion: 'Pass evaluation threshold on 20 test cases', agreedAmountLKR: 8000 },
    { title: 'Handover', acceptanceCriterion: 'Deliver source files and setup guide', agreedAmountLKR: 7000 },
  ]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest('/catalog').then((res) => {
      setCatalog(res);
      if (res.services?.[0]) setServiceId(String(res.services[0].ServiceId));
    });
  }, []);

  const toggleSkill = (id) => {
    setSelectedSkills((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const handleMilestoneChange = (idx, field, val) => {
    setMilestones((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: val } : m)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest(
        '/projects',
        {
          method: 'POST',
          body: JSON.stringify({
            title,
            description,
            budgetLKR: Number(budgetLKR),
            deadlineDate,
            serviceId: Number(serviceId),
            skillIds: selectedSkills,
            plannedMilestones: milestones.map((m) => ({
              title: m.title,
              acceptanceCriterion: m.acceptanceCriterion,
              agreedAmountLKR: Number(m.agreedAmountLKR),
            })),
          }),
        },
        currentUserId
      );
      navigate(`/projects/${res.projectId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isClient = currentUser?.Role === 'Client';
  const demoClient = users.find((u) => u.Role === 'Client');
  const milestoneSum = milestones.reduce((acc, m) => acc + Number(m.agreedAmountLKR || 0), 0);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Post a Project</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Define requirements, AI service category, required skills, and upfront milestone acceptance criteria.
          </p>
        </div>
        {!isClient && demoClient && (
          <button
            type="button"
            onClick={() => switchUser(demoClient.UserId)}
            className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-xs font-semibold cursor-pointer"
          >
            Switch to {demoClient.FullName} (Client)
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
            Project Title *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Warehouse Product Counting from Photos"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
            Project Description & Goals *
          </label>
          <textarea
            required
            rows={4}
            placeholder="Describe the dataset, target accuracy, and operational constraints..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Service Category *
            </label>
            <select
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {catalog.services.map((s) => (
                <option key={s.ServiceId} value={s.ServiceId}>
                  {s.ServiceName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Budget (LKR) *
            </label>
            <input
              type="number"
              min="1"
              required
              value={budgetLKR}
              onChange={(e) => setBudgetLKR(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Deadline *
            </label>
            <input
              type="date"
              required
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
            Required Skills
          </label>
          <div className="flex flex-wrap gap-2">
            {catalog.skills.map((sk) => {
              const active = selectedSkills.includes(sk.SkillId);
              return (
                <button
                  key={sk.SkillId}
                  type="button"
                  onClick={() => toggleSkill(sk.SkillId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {sk.SkillName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Planned Milestones */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Upfront Milestone Plan</h2>
              <p className="text-xs text-slate-500">
                Total milestone split: <span className="font-mono font-bold">{formatLKR(milestoneSum)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setMilestones((prev) => [
                  ...prev,
                  { title: `Milestone ${prev.length + 1}`, acceptanceCriterion: '', agreedAmountLKR: 5000 },
                ])
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Milestone
            </button>
          </div>

          {milestones.map((m, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
              <input
                type="text"
                required
                placeholder="Milestone Title"
                value={m.title}
                onChange={(e) => handleMilestoneChange(idx, 'title', e.target.value)}
                className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
              />
              <input
                type="text"
                required
                placeholder="Acceptance Criterion"
                value={m.acceptanceCriterion}
                onChange={(e) => handleMilestoneChange(idx, 'acceptanceCriterion', e.target.value)}
                className="sm:col-span-6 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <input
                type="number"
                min="1"
                required
                value={m.agreedAmountLKR}
                onChange={(e) => handleMilestoneChange(idx, 'agreedAmountLKR', e.target.value)}
                className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono"
              />
              <button
                type="button"
                disabled={milestones.length <= 1}
                onClick={() => setMilestones((prev) => prev.filter((_, i) => i !== idx))}
                className="sm:col-span-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 flex justify-center cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={!isClient || submitting}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-45 cursor-pointer"
        >
          <FilePlus2 className="w-4 h-4" />
          Publish Project
        </button>
      </form>
    </div>
  );
}
