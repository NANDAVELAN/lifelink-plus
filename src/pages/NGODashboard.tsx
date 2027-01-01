import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Megaphone, Inbox, Users, Plus, MapPin, Calendar, Sparkles, CheckCircle2, ShieldCheck, Clock } from 'lucide-react';
import { addDoc, collection, doc, getDoc, getDocs, orderBy, query, serverTimestamp, where } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { apiPost, db } from '../lib/firebase';
import { cn, formatDate } from '../lib/utils';
import { NGO_STATUS_FLOW, isApprovedNgo, isPast, spotsLeft, todayISO, validateEvent } from '../lib/logic';
import { acceptCase, cancelEvent, friendlyError, setCaseStatus } from '../lib/data';
import { ErrorBanner, UrgencyBadge } from './VolunteerDashboard';
import type { CampaignCard as CampaignCardType, CaseDoc, EventDoc, NgoProfile } from '../lib/types';

export default function NGODashboard() {
  const { user, displayName } = useAuth();
  const [ngo, setNgo] = useState<NgoProfile | null>(null);
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'campaigns' | 'inbox' | 'mine'>('campaigns');
  const [cases, setCases] = useState<CaseDoc[]>([]);
  const [campaigns, setCampaigns] = useState<EventDoc[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [ngoSnap, caseSnap, eventSnap] = await Promise.all([
        getDoc(doc(db, 'ngos', user.uid)),
        getDocs(query(collection(db, 'cases'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(db, 'events'), where('ngoId', '==', user.uid), orderBy('date', 'desc'))),
      ]);
      setNgo(ngoSnap.exists() ? (ngoSnap.data() as NgoProfile) : null);
      setCases(caseSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as CaseDoc));
      setCampaigns(eventSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as EventDoc));
    } catch (e) {
      setError(friendlyError(e));
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const run = async (action: () => Promise<void>) => {
    setError('');
    try { await action(); await load(); } catch (e) { setError(friendlyError(e)); }
  };

  const unassigned = cases.filter((c) => !c.assignedNgo && c.status === 'reported');
  const mine = cases.filter((c) => c.assignedNgo === user?.uid);
  const active = campaigns.filter((c) => c.status === 'upcoming' && !isPast(c));
  const volunteers = campaigns.reduce((n, c) => n + (c.joinedUsers?.length ?? 0), 0);
  const orgName = ngo?.orgName || displayName;

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 bg-white p-8 sm:p-10 rounded-[3rem] border border-slate-200/60 shadow-sm">
        <div className="flex items-start gap-6 sm:gap-8">
          <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 bg-primary-100/50 rounded-[2rem] flex items-center justify-center text-primary-600 font-display font-bold text-3xl">
            {(orgName[0] || 'N').toUpperCase()}
          </div>
          <div className="pt-1">
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <h1 className="text-3xl font-display font-bold text-slate-900 tracking-tight">{orgName}</h1>
              {ngo?.verified ? (
                <span className="bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-lg flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> Verified</span>
              ) : (
                <span className="bg-amber-50 text-amber-700 text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-lg flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {ngo?.rejected ? 'Not approved' : 'Awaiting verification'}</span>
              )}
            </div>
            <p className="text-slate-500 font-medium max-w-lg leading-relaxed">
              {ngo?.about || <>Tell volunteers who you are: add an "about" line on your <Link to="/profile" className="text-primary-600 font-bold hover:underline">profile</Link>.</>}
            </p>
          </div>
        </div>
        <button onClick={() => setIsCampaignModalOpen(true)} disabled={!isApprovedNgo(ngo)}
          title={isApprovedNgo(ngo) ? undefined : 'Available once an admin approves your organisation'}
          className="bg-primary-600 text-white px-8 py-5 rounded-2xl font-bold hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-3 shadow-xl shadow-primary-600/20">
          <Plus className="w-6 h-6" /> Launch campaign
        </button>
      </div>

      {error && <ErrorBanner message={error} onClose={() => setError('')} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <NGOStatCard label="Active campaigns" value={active.length} icon={<Megaphone className="w-6 h-6 text-accent-600" />} note={`${campaigns.length} in total`} />
        <NGOStatCard label="Volunteer sign-ups" value={volunteers} icon={<Users className="w-6 h-6 text-indigo-500" />} note="Across your campaigns" />
        <NGOStatCard label="Open cases" value={unassigned.length} icon={<Inbox className="w-6 h-6 text-emerald-500" />} note="Waiting for an NGO" />
        <NGOStatCard label="Your cases" value={mine.filter((c) => c.status !== 'resolved').length} icon={<CheckCircle2 className="w-6 h-6 text-primary-600" />} note={`${mine.filter((c) => c.status === 'resolved').length} resolved`} />
      </div>

      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100/50 w-fit rounded-2xl">
        {([['campaigns', 'Your campaigns'], ['inbox', `Case inbox (${unassigned.length})`], ['mine', `Your cases (${mine.length})`]] as const).map(([key, label]) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={cn('px-6 py-3.5 font-black text-[10px] uppercase tracking-widest transition-all rounded-xl',
              activeTab === key ? 'bg-white text-primary-600 shadow-sm' : 'text-slate-400 hover:text-slate-600')}>
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'campaigns' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {campaigns.map((c) => <CampaignCard key={c.id} event={c} onCancel={() => run(() => cancelEvent(c))} />)}
          {campaigns.length === 0 && (
            <Empty text="No campaigns yet.">
              {isApprovedNgo(ngo)
                ? <button onClick={() => setIsCampaignModalOpen(true)} className="mt-4 text-primary-600 font-black text-sm hover:underline">Launch your first drive →</button>
                : <p className="mt-4 text-amber-700 font-bold text-sm">You can launch drives once an admin approves your organisation.</p>}
            </Empty>
          )}
        </div>
      )}

      {activeTab === 'inbox' && (
        <div className="space-y-6">
          {unassigned.map((c) => (
            <CaseInboxItem key={c.id} item={c}>
              {isApprovedNgo(ngo)
                ? <ActionButton onClick={() => run(() => acceptCase(c, user!.uid, orgName))}>Take this case</ActionButton>
                : <span className="bg-amber-50 text-amber-700 font-bold text-xs uppercase tracking-widest px-5 py-3 rounded-2xl">{ngo?.rejected ? 'Not approved' : 'Awaiting verification'}</span>}
            </CaseInboxItem>
          ))}
          {unassigned.length === 0 && <Empty text="No open cases. New reports appear here." />}
        </div>
      )}

      {activeTab === 'mine' && (
        <div className="space-y-6">
          {mine.map((c) => {
            const next = NGO_STATUS_FLOW[NGO_STATUS_FLOW.indexOf(c.status) + 1];
            return (
              <CaseInboxItem key={c.id} item={c}>
                {next
                  ? <ActionButton onClick={() => run(() => setCaseStatus(c, next))}>Mark {next}</ActionButton>
                  : <span className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-widest bg-emerald-50 px-5 py-3 rounded-2xl"><CheckCircle2 className="w-4 h-4" /> {c.status}</span>}
              </CaseInboxItem>
            );
          })}
          {mine.length === 0 && <Empty text="You haven't taken any cases yet." />}
        </div>
      )}

      <CreateCampaignModal
        isOpen={isCampaignModalOpen}
        orgName={orgName}
        onClose={() => setIsCampaignModalOpen(false)}
        onSuccess={() => { setIsCampaignModalOpen(false); load(); }}
      />
    </div>
  );
}

function Empty({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div className="col-span-full py-24 text-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-200">
      <p className="text-slate-400 font-bold text-sm">{text}</p>
      {children}
    </div>
  );
}

function NGOStatCard({ label, value, icon, note }: { label: string; value: number; icon: React.ReactNode; note: string }) {
  return (
    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200/60 shadow-sm flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center">{icon}</div>
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">{label}</span>
      </div>
      <div>
        <div className="text-4xl font-display font-bold text-slate-900 mb-2 leading-none">{value}</div>
        <div className="text-[11px] font-bold text-slate-400">{note}</div>
      </div>
    </div>
  );
}

function CampaignCard({ event, onCancel }: { event: EventDoc; onCancel: () => void }) {
  const joined = event.joinedUsers?.length ?? 0;
  const progress = Math.min(100, (joined / event.requiredVolunteers) * 100);
  const past = isPast(event);
  const status = event.status === 'cancelled' ? 'cancelled' : past ? 'finished' : 'upcoming';
  return (
    <div className="bg-white rounded-[2.5rem] border border-slate-200/60 p-8 hover:shadow-xl transition-all flex flex-col">
      <div className="flex justify-between items-start mb-6">
        <span className={cn('px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest',
          status === 'upcoming' ? 'bg-primary-50 text-primary-600' : status === 'cancelled' ? 'bg-accent-50 text-accent-600' : 'bg-slate-100 text-slate-500')}>
          {status}
        </span>
        {status === 'upcoming' && (
          <button onClick={() => window.confirm(`Cancel "${event.title}"? Everyone who joined will be notified.`) && onCancel()}
            className="text-xs font-bold text-slate-400 hover:text-accent-600 transition-colors">Cancel</button>
        )}
      </div>
      <h3 className="text-xl font-display font-bold text-slate-900 mb-4 leading-tight">{event.generatedCard?.title || event.title}</h3>
      <div className="space-y-3 mb-8 text-xs text-slate-500 font-bold uppercase tracking-wider">
        <div className="flex items-center gap-3"><Calendar className="w-4 h-4 text-slate-300" /> {formatDate(event.date)}</div>
        <div className="flex items-center gap-3"><MapPin className="w-4 h-4 text-slate-300" /> {event.location}</div>
      </div>
      <div className="mt-auto">
        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-2">
          <span className="text-slate-400">Volunteers</span>
          <span className="text-slate-900">{joined} / {event.requiredVolunteers}</span>
        </div>
        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-primary-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
        {status === 'upcoming' && <p className="text-[11px] text-slate-400 mt-2">{spotsLeft(event)} spots left</p>}
      </div>
    </div>
  );
}

function CaseInboxItem({ item, children }: { item: CaseDoc; children: React.ReactNode }) {
  return (
    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200/60 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-8 hover:shadow-xl transition-all">
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className="text-[10px] font-black uppercase tracking-widest text-primary-600 bg-primary-50 px-3 py-1 rounded-lg">{item.category}</span>
          <UrgencyBadge urgency={item.urgency} />
          <span className="text-xs font-bold text-slate-400 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {item.location?.label || 'No location'}</span>
        </div>
        <h4 className="text-xl font-display font-bold text-slate-900 mb-2">{item.title}</h4>
        <p className="text-sm text-slate-500 font-medium leading-relaxed line-clamp-2 max-w-2xl">{item.summary}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function ActionButton({ children, onClick }: { children: React.ReactNode; onClick: () => Promise<void> | void }) {
  const [busy, setBusy] = useState(false);
  return (
    <button disabled={busy} onClick={async () => { setBusy(true); await onClick(); setBusy(false); }}
      className="bg-slate-900 text-white px-6 py-4 rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-primary-600 disabled:opacity-50 transition-all">
      {busy ? 'Saving…' : children}
    </button>
  );
}

const emptyForm = { title: '', description: '', date: '', location: '', requiredVolunteers: 10 };

function CreateCampaignModal({ isOpen, orgName, onClose, onSuccess }: { isOpen: boolean; orgName: string; onClose: () => void; onSuccess: () => void }) {
  const { user } = useAuth();
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [aiCard, setAiCard] = useState<CampaignCardType | null>(null);
  const [reviewing, setReviewing] = useState(false);

  const reset = () => { setFormData(emptyForm); setAiCard(null); setReviewing(false); setError(''); };
  const close = () => { reset(); onClose(); };

  const check = () => {
    const problem = validateEvent(formData);
    if (problem) setError(problem);
    return !problem;
  };

  const handleGenerateAI = async () => {
    setError('');
    if (!check()) return;
    setLoading(true);
    try {
      setAiCard(await apiPost<CampaignCardType>('/api/generate-campaign', { details: formData }));
      setReviewing(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  const handleLaunch = async () => {
    setError('');
    if (!user || !check()) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'events'), {
        title: formData.title.trim(),
        description: formData.description.trim(),
        date: formData.date,
        location: formData.location.trim(),
        requiredVolunteers: formData.requiredVolunteers,
        ngoId: user.uid,
        ngoName: orgName,
        status: 'upcoming',
        joinedUsers: [],
        generatedCard: aiCard,
        createdAt: serverTimestamp(),
      });
      reset();
      onSuccess();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  const input = 'w-full p-4 bg-gray-50 rounded-xl outline-none focus:ring-2 ring-primary-100 transition-all font-medium border border-transparent focus:border-primary-300';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm" />
          <motion.div role="dialog" aria-modal="true" aria-label="Launch a campaign"
            initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl p-6 sm:p-8 my-8 border border-gray-100">
            {error && <div className="mb-6"><ErrorBanner message={error} /></div>}
            {!reviewing ? (
              <>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Launch a new drive</h3>
                <p className="text-gray-500 text-sm mb-8">Fill in the details. You can let AI write the campaign card, or launch it as it is.</p>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input aria-label="Title" placeholder="Title of the drive" maxLength={100} value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className={input} />
                    <input aria-label="Date" type="date" min={todayISO()} value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className={input} />
                  </div>
                  <input aria-label="Location" placeholder="Location" maxLength={120} value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} className={input} />
                  <textarea aria-label="Description" placeholder="What will volunteers do, and why does it matter?" maxLength={1000} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className={cn(input, 'h-32 resize-none')} />
                  <label className="flex items-center gap-4">
                    <span className="text-sm font-bold text-gray-400 uppercase tracking-widest">Volunteers needed</span>
                    <input type="number" min={1} max={1000} value={formData.requiredVolunteers}
                      onChange={(e) => setFormData({ ...formData, requiredVolunteers: parseInt(e.target.value, 10) || 0 })}
                      className="w-24 p-3 bg-gray-50 rounded-xl outline-none font-bold text-center border border-transparent focus:border-primary-300" />
                  </label>
                </div>
                <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <button onClick={close} className="px-6 py-3 font-semibold text-gray-500 hover:text-gray-900 transition-colors">Cancel</button>
                  <button onClick={handleLaunch} disabled={loading} className="px-6 py-4 rounded-2xl font-bold border-2 border-gray-100 hover:bg-gray-50 disabled:opacity-50 transition-all">Launch without AI</button>
                  <button onClick={handleGenerateAI} disabled={loading}
                    className="sm:flex-1 bg-primary-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-primary-700 disabled:opacity-50 transition-all">
                    {loading ? 'Writing…' : <><Sparkles className="w-5 h-5" /> Write it with AI</>}
                  </button>
                </div>
              </>
            ) : aiCard && (
              <>
                <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3"><Sparkles className="w-6 h-6 text-primary-600" /> Your campaign card</h3>
                <div className="bg-gradient-to-br from-primary-600 to-indigo-700 rounded-[2rem] p-8 text-white mb-6 shadow-xl">
                  <h2 className="text-2xl font-bold mb-4">{aiCard.title}</h2>
                  <p className="text-primary-50 text-sm leading-relaxed mb-6">{aiCard.summary}</p>
                  <div className="space-y-2 mb-6 text-xs font-bold uppercase tracking-widest text-primary-100">
                    <div className="flex items-center gap-2"><Calendar className="w-4 h-4" /> {formatDate(formData.date)}</div>
                    <div className="flex items-center gap-2"><MapPin className="w-4 h-4" /> {formData.location}</div>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-6">
                    {aiCard.hashtags.map((tag) => <span key={tag} className="text-[10px] font-bold bg-white/20 px-3 py-1 rounded-full">{tag}</span>)}
                  </div>
                  <div className="w-full bg-white text-primary-700 py-4 rounded-2xl font-bold text-lg text-center">{aiCard.cta}</div>
                </div>
                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 mb-8">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Social media caption</p>
                    <button onClick={() => navigator.clipboard?.writeText(aiCard.socialCaption)} className="text-xs font-bold text-primary-600 hover:underline">Copy</button>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">{aiCard.socialCaption}</p>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <button onClick={() => { setAiCard(null); setReviewing(false); }} className="px-6 py-3 font-semibold text-gray-500 hover:text-gray-900 transition-colors">Back</button>
                  <button onClick={handleLaunch} disabled={loading} className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-bold hover:bg-emerald-700 disabled:opacity-50 transition-all">
                    {loading ? 'Launching…' : 'Launch campaign'}
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
