import { useState } from 'react';
import { Vote as VoteIcon, Plus, ThumbsUp, ThumbsDown, Clock, CheckCircle2, XCircle, BarChart3 } from 'lucide-react';
import { Card, PageHeader, EmptyState, DemoBadge } from '@/components/ui';
import { useStore, useApartmentData } from '@/lib/store';
import { inr, kwh, num, dateLabel } from '@/lib/format';
import { useToast } from '@/components/Toast';
import { Label } from '@/components/auth';
import type { Proposal } from '@/lib/types';

export default function Voting() {
  const { state, user, updateState } = useStore();
  const { apartment } = useApartmentData();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [days, setDays] = useState('7');

  if (!apartment || !user) return null;

  const proposals = state.proposals
    .filter((p) => p.apartmentId === apartment.id)
    .sort((a, b) => (a.status === 'open' ? -1 : 1) - (b.status === 'open' ? -1 : 1) || b.createdAt.localeCompare(a.createdAt));

  const voterCount = state.users.filter((u) => u.apartmentId === apartment.id && u.role === 'resident').length;

  const createProposal = () => {
    if (title.trim().length < 5) { toast('Title must be at least 5 characters.', 'error'); return; }
    if (description.trim().length < 10) { toast('Please describe the proposal (at least 10 characters).', 'error'); return; }
    const d = Number(days);
    if (!Number.isFinite(d) || d < 1 || d > 90) { toast('Voting period must be between 1 and 90 days.', 'error'); return; }
    const closesAt = new Date(Date.now() + d * 24 * 60 * 60 * 1000).toISOString();
    const proposal: Proposal = {
      id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      apartmentId: apartment.id,
      title: title.trim(),
      description: description.trim(),
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      closesAt,
      status: 'open',
      votes: {},
    };
    updateState((s) => ({ ...s, proposals: [proposal, ...s.proposals] }));
    setTitle('');
    setDescription('');
    setShowForm(false);
    toast('Proposal created — residents can now vote.');
  };

  const castVote = (proposalId: string, support: boolean) => {
    updateState((s) => ({
      ...s,
      proposals: s.proposals.map((p) =>
        p.id === proposalId ? { ...p, votes: { ...p.votes, [user.id]: support } } : p,
      ),
    }));
    toast(support ? 'Vote recorded: For.' : 'Vote recorded: Against.');
  };

  const closeProposal = (p: Proposal) => {
    const forCount = Object.values(p.votes).filter(Boolean).length;
    const againstCount = Object.values(p.votes).filter((v) => !v).length;
    const status = forCount > againstCount && forCount > 0 ? 'passed' : 'rejected';
    updateState((s) => ({ ...s, proposals: s.proposals.map((x) => (x.id === p.id ? { ...x, status } : x)) }));
    toast(`Voting closed — proposal ${status === 'passed' ? 'passed' : 'rejected'}.`);
  };

  return (
    <div>
      <PageHeader
        title="Community voting"
        subtitle={`${voterCount} eligible resident voter(s) · ${proposals.filter((p) => p.status === 'open').length} open proposal(s)`}
        action={isAdmin ? (
          <button onClick={() => setShowForm((s) => !s)} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
            <Plus className="h-4 w-4" /> {showForm ? 'Cancel' : 'New proposal'}
          </button>
        ) : undefined}
      />

      {isAdmin && showForm && (
        <Card className="mb-6 p-6">
          <h2 className="text-lg font-semibold text-stone-900">Create a proposal</h2>
          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="prop-title">Title</Label>
              <input id="prop-title" className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" placeholder="e.g. Approve panel cleaning contract for ₹8,000/month" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="prop-desc">Description</Label>
              <textarea id="prop-desc" rows={3} className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" placeholder="Explain what is being decided, the cost and the impact on residents." value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="max-w-xs">
              <Label htmlFor="prop-days">Voting period (days)</Label>
              <input id="prop-days" type="number" min={1} max={90} className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" value={days} onChange={(e) => setDays(e.target.value)} />
            </div>
            <button onClick={createProposal} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
              Publish proposal
            </button>
          </div>
        </Card>
      )}

      {proposals.length === 0 ? (
        <EmptyState icon={<VoteIcon className="h-8 w-8" />} title="No proposals yet" body={isAdmin ? 'Create the first proposal to start a community vote.' : 'Your admin has not created any proposals yet.'} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {proposals.map((p) => {
            const votes = Object.values(p.votes);
            const forCount = votes.filter(Boolean).length;
            const againstCount = votes.filter((v) => !v).length;
            const myVote = p.votes[user.id];
            const total = forCount + againstCount;
            const forPct = total > 0 ? (forCount / total) * 100 : 0;
            const turnoutPct = voterCount > 0 ? (total / voterCount) * 100 : 0;
            const closed = p.status !== 'open';

            return (
              <Card key={p.id} className="p-6">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-stone-900">{p.title}</h3>
                  {p.status === 'open' ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"><Clock className="h-3 w-3" /> Open</span>
                  ) : p.status === 'passed' ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white"><CheckCircle2 className="h-3 w-3" /> Passed</span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700"><XCircle className="h-3 w-3" /> Rejected</span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{p.description}</p>
                <p className="mt-2 text-xs text-stone-500">
                  Created {dateLabel(p.createdAt)} · {p.status === 'open' ? `closes ${dateLabel(p.closesAt)}` : `closed`}
                </p>

                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs font-medium text-stone-600">
                    <span className="inline-flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5 text-emerald-600" /> {forCount} for</span>
                    <span className="inline-flex items-center gap-1"><ThumbsDown className="h-3.5 w-3.5 text-red-500" /> {againstCount} against</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${forPct}%` }} />
                  </div>
                  <p className="mt-1.5 text-xs text-stone-500">{num(turnoutPct, 0)}% of {voterCount} residents have voted</p>
                </div>

                {p.status === 'open' && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
                    {myVote === undefined ? (
                      <>
                        <button onClick={() => castVote(p.id, true)} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700">
                          <ThumbsUp className="h-4 w-4" /> Vote for
                        </button>
                        <button onClick={() => castVote(p.id, false)} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-stone-700 ring-1 ring-inset ring-stone-300 transition hover:bg-stone-50">
                          <ThumbsDown className="h-4 w-4" /> Vote against
                        </button>
                      </>
                    ) : (
                      <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" /> You voted {myVote ? 'for' : 'against'} this proposal.
                      </p>
                    )}
                    {isAdmin && (
                      <button onClick={() => closeProposal(p)} className="ml-auto rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-200">
                        Close voting
                      </button>
                    )}
                  </div>
                )}

                {closed && (
                  <p className="mt-4 inline-flex items-center gap-1.5 border-t border-stone-100 pt-4 text-sm font-medium text-stone-600">
                    <BarChart3 className="h-4 w-4 text-emerald-600" /> Final result: {forCount} for · {againstCount} against
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
