import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, MapPin, Users, CheckCircle, Sparkles, Calendar, ClipboardList, AlertCircle, Award } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiPost, db } from '../lib/firebase';
import { collection, addDoc, query, where, getDocs, orderBy, serverTimestamp } from 'firebase/firestore';
import { cn, formatDate } from '../lib/utils';
import { badgeProgress, matchScore, spotsLeft, todayISO } from '../lib/logic';
import { eventsJoinedBy, friendlyError, joinEvent, upcomingEvents } from '../lib/data';
import type { CaseClassification, CaseDoc, EventDoc } from '../lib/types';

export default function VolunteerDashboard() {
  const { user, profile, displayName } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reports, setReports] = useState<CaseDoc[]>([]);
  const [joined, setJoined] = useState<EventDoc[]>([]);
  const [upcoming, setUpcoming] = useState<EventDoc[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [mine, joinedEvents, next] = await Promise.all([
        getDocs(query(collection(db, 'cases'), where('createdBy', '==', user.uid), orderBy('createdAt', 'desc'))),
        eventsJoinedBy(user.uid),
        upcomingEvents(todayISO()),
      ]);
      setReports(mine.docs.map((d) => ({ id: d.id, ...d.data() }) as CaseDoc));
      setJoined(joinedEvents);
      setUpcoming(next);
    } catch (e) {
      setError(friendlyError(e));
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const keywords = [...(profile?.skills ?? []), ...(profile?.interests ?? [])];
  const openEvents = upcoming.filter((e) => !e.joinedUsers.includes(user!.uid) && spotsLeft(e) > 0);
  const recommended = useMemo(
    () => openEvents.map((e) => ({ event: e, score: matchScore(e, keywords) })).filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score).slice(0, 3),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [upcoming, profile],
  );
  const today = todayISO();
  const badges = badgeProgress(joined.filter((e) => e.status !== 'cancelled').length);

  const join = async (eventId: string) => {
    try {
      await joinEvent(eventId, user!.uid);
      await load();
    } catch (e) {
      setError(friendlyError(e));
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-16">
      <section className="bg-primary-600 rounded-[3rem] p-10 sm:p-14 text-white relative overflow-hidden shadow-2xl shadow-primary-600/20">
        <div className="relative z-10 max-w-2xl">
          <motion.h1 initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="text-4xl sm:text-5xl font-display font-bold mb-6 tracking-tight">
            Hello, {displayName.split(' ')[0]}!
          </motion.h1>
          <p className="text-primary-50 text-xl mb-10 leading-relaxed font-medium opacity-90">
            Spot something your community needs? Describe it in your own words and AI will sort it for the right NGO.
          </p>
          <button onClick={() => setIsModalOpen(true)} className="bg-white text-primary-600 px-10 py-5 rounded-2xl font-bold hover:bg-primary-50 transition-all flex items-center gap-2 shadow-xl hover:scale-105 active:scale-95">
            <Plus className="w-6 h-6" /> Report a need
          </button>
        </div>
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full -mr-20 -mt-20 blur-[100px]" />
      </section>

      {error && <ErrorBanner message={error} onClose={() => setError('')} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Reports filed" value={reports.length} icon={<ClipboardList className="text-primary-600" />} note="Needs you reported" />
        <StatCard label="Reports resolved" value={reports.filter((r) => r.status === 'resolved').length} icon={<CheckCircle className="text-emerald-600" />} note="Closed by NGOs" />
        <StatCard label="Events joined" value={joined.length} icon={<Users className="text-sky-600" />} note="All time" />
        <StatCard label="Coming up" value={joined.filter((e) => e.date >= today && e.status === 'upcoming').length} icon={<Calendar className="text-accent-600" />} note="Events you signed up for" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-10">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-bold text-slate-900 flex items-center gap-3">
              <MapPin className="text-primary-600 w-6 h-6" /> Upcoming events
            </h2>
            <Link to="/events" className="text-primary-600 font-bold text-sm hover:underline tracking-tight">View all</Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {openEvents.slice(0, 4).map((e) => <EventCard key={e.id} event={e} onJoin={() => join(e.id)} />)}
            {openEvents.length === 0 && (
              <div className="sm:col-span-2 p-12 text-center text-slate-400 bg-white rounded-[2rem] border border-dashed border-slate-200">
                No open events right now. NGOs post new drives here.
              </div>
            )}
          </div>

          <div className="space-y-6">
            <h2 className="text-2xl font-display font-bold text-slate-900">Your recent reports</h2>
            <div className="bg-white border border-slate-200/60 rounded-[2rem] overflow-hidden divide-y divide-slate-50 shadow-sm">
              {reports.slice(0, 5).map((report) => (
                <div key={report.id} className="p-8 flex items-start justify-between gap-6 hover:bg-slate-50 transition-colors">
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900 text-lg">{report.title}</h4>
                    <div className="flex items-center gap-3">
                      <UrgencyBadge urgency={report.urgency} />
                      <span className="text-xs font-bold text-slate-400">{report.createdAt ? formatDate(report.createdAt.toDate()) : 'Just now'}</span>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-4 py-1.5 rounded-xl bg-slate-100 text-sm font-bold text-slate-700 capitalize shrink-0">{report.status}</span>
                </div>
              ))}
              {reports.length === 0 && <div className="p-16 text-center text-slate-400 font-medium">No reports yet.</div>}
            </div>
          </div>
        </div>

        <div className="space-y-10">
          <div className="bg-white p-8 rounded-[2rem] border border-slate-200/60 shadow-sm">
            <h3 className="text-xl font-display font-bold text-slate-900 mb-3">Recommended for you</h3>
            {keywords.length === 0 ? (
              <p className="text-sm text-slate-500 leading-relaxed">
                Add your skills and interests to your <Link to="/profile" className="text-primary-600 font-bold hover:underline">profile</Link> to see events that fit you.
              </p>
            ) : recommended.length === 0 ? (
              <p className="text-sm text-slate-500 leading-relaxed">No upcoming events match {keywords.slice(0, 3).join(', ')} yet.</p>
            ) : (
              <div className="space-y-4 mt-6">
                {recommended.map(({ event, score }) => (
                  <Link to="/events" key={event.id} className="flex items-center gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100">
                    <div className="w-12 h-12 shrink-0 rounded-xl bg-primary-100/50 flex items-center justify-center text-primary-600 font-bold text-sm">{score}%</div>
                    <div className="min-w-0">
                      <h4 className="text-base font-bold text-slate-900 leading-tight mb-1 truncate">{event.title}</h4>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest truncate">{event.ngoName || 'NGO'} · {formatDate(event.date)}</p>
                    </div>
                  </Link>
                ))}
                <p className="text-[11px] text-slate-400">Match = share of your skills and interests found in the event.</p>
              </div>
            )}
          </div>

          <div className="bg-slate-900 rounded-[2rem] p-8 text-white shadow-2xl shadow-slate-200">
            <Award className="w-10 h-10 mb-6 text-primary-400" />
            <h3 className="text-xl font-display font-bold mb-3">Badges</h3>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed font-medium">
              {badges.next
                ? <>Join {badges.remaining} more event{badges.remaining === 1 ? '' : 's'} to earn <span className="text-white font-bold">{badges.next.name}</span>.</>
                : 'You have earned every badge. Thank you!'}
            </p>
            <div className="w-full bg-slate-800 h-2 rounded-full mb-6">
              <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${badges.percent}%` }} />
            </div>
            <div className="flex flex-wrap gap-2">
              {badges.earned.length === 0 && <span className="text-xs text-slate-500">No badges yet.</span>}
              {badges.earned.map((b) => <span key={b} className="text-xs font-bold bg-white/10 px-3 py-1.5 rounded-full">{b}</span>)}
            </div>
          </div>
        </div>
      </div>

      <ReportIssueModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSuccess={() => { setIsModalOpen(false); load(); }} />
    </div>
  );
}

export function ErrorBanner({ message, onClose }: { message: string; onClose?: () => void }) {
  return (
    <div role="alert" className="p-4 bg-accent-50 border border-accent-100 text-accent-700 text-sm font-bold rounded-2xl flex items-center gap-3">
      <AlertCircle className="w-5 h-5 flex-shrink-0" />
      <span className="flex-1">{message}</span>
      {onClose && <button onClick={onClose} className="text-accent-600 hover:underline">Dismiss</button>}
    </div>
  );
}

export function UrgencyBadge({ urgency }: { urgency: string }) {
  const styles: Record<string, string> = {
    critical: 'bg-accent-100 text-accent-700',
    high: 'bg-orange-50 text-orange-600',
    medium: 'bg-primary-100 text-primary-700',
    low: 'bg-slate-100 text-slate-600',
  };
  return <span className={cn('px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest', styles[urgency] ?? styles.low)}>{urgency}</span>;
}

function StatCard({ label, value, icon, note }: { label: string; value: number; icon: React.ReactNode; note: string }) {
  return (
    <div className="bg-white p-7 rounded-[2rem] border border-slate-200/60 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-center justify-between mb-5">
        <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center">{icon}</div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">{label}</span>
      </div>
      <div className="text-3xl font-display font-bold text-slate-900 mb-2 leading-none">{value}</div>
      <div className="text-[11px] font-bold text-slate-400">{note}</div>
    </div>
  );
}

function EventCard({ event, onJoin }: { event: EventDoc; onJoin: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="bg-white rounded-[2.5rem] border border-slate-200/60 hover:shadow-xl transition-all p-8 flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-4">
        <span className="text-xs font-bold text-primary-600 uppercase tracking-widest bg-primary-50 px-2.5 py-1 rounded-lg truncate">{event.ngoName || 'NGO'}</span>
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 shrink-0">{spotsLeft(event)} spots left</span>
      </div>
      <h3 className="text-xl font-display font-bold text-slate-900 mb-3 leading-tight">{event.generatedCard?.title || event.title}</h3>
      <p className="text-sm text-slate-500 line-clamp-2 mb-5">{event.generatedCard?.summary || event.description}</p>
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 font-bold uppercase tracking-wider mb-6">
        <span className="flex items-center gap-2"><Calendar className="w-4 h-4 text-slate-300" /> {formatDate(event.date)}</span>
        <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-300" /> {event.location}</span>
      </div>
      <button
        disabled={busy}
        onClick={async () => { setBusy(true); await onJoin(); setBusy(false); }}
        className="mt-auto w-full py-3 rounded-2xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 disabled:opacity-50 transition-all"
      >
        {busy ? 'Joining…' : event.generatedCard?.cta || 'Join'}
      </button>
    </div>
  );
}

function ReportIssueModal({ isOpen, onClose, onSuccess }: { isOpen: boolean; onClose: () => void; onSuccess: () => void }) {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [aiResult, setAiResult] = useState<CaseClassification | null>(null);

  const reset = () => { setPrompt(''); setLocation(''); setAiResult(null); setError(''); };
  const close = () => { reset(); onClose(); };

  const handleClassify = async () => {
    setError('');
    if (prompt.trim().length < 10) return setError('Describe the situation in a sentence or two.');
    if (!location.trim()) return setError('Add where this is, so NGOs can find it.');
    setLoading(true);
    try {
      setAiResult(await apiPost<CaseClassification>('/api/classify-issue', { prompt }));
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!aiResult || !user) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'cases'), {
        ...aiResult,
        description: prompt.trim(),
        location: { label: location.trim() },
        createdBy: user.uid,
        status: 'reported',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      reset();
      onSuccess();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  const input = 'w-full p-5 bg-slate-50 border-2 border-transparent focus:border-primary-600 focus:bg-white rounded-[1.5rem] outline-none transition-all text-slate-900 font-medium';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" />
          <motion.div
            role="dialog" aria-modal="true" aria-label="Report a need"
            initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-xl bg-white rounded-[3rem] shadow-2xl p-8 sm:p-10 overflow-y-auto max-h-[90vh]"
          >
            {error && <div className="mb-6"><ErrorBanner message={error} /></div>}
            {!aiResult ? (
              <>
                <h3 className="text-3xl font-display font-bold text-slate-900 mb-3 tracking-tight">Report a need</h3>
                <p className="text-slate-500 font-medium leading-relaxed mb-8">Describe what is happening. AI suggests a title, category and urgency for you to check.</p>
                <textarea
                  value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={2000}
                  placeholder="Example: An injured stray dog near the bus stand on Anna Salai can't walk and needs a vet."
                  className={cn(input, 'h-40 resize-none mb-4')}
                />
                <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={120} placeholder="Location (area, street or landmark)" className={cn(input, 'mb-8')} />
                <div className="flex items-center justify-between gap-6">
                  <button onClick={close} className="px-6 py-4 font-bold text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest text-xs">Cancel</button>
                  <button onClick={handleClassify} disabled={loading}
                    className="flex-1 bg-primary-600 text-white py-5 rounded-[1.5rem] font-bold flex items-center justify-center gap-3 hover:bg-primary-700 disabled:opacity-50 transition-all shadow-xl shadow-primary-600/20">
                    {loading ? 'Analysing…' : <><Sparkles className="w-6 h-6" /> Analyse with AI</>}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-2xl font-display font-bold text-slate-900 tracking-tight mb-6">Check before you publish</h3>
                <div className="space-y-5 bg-slate-50/80 p-8 rounded-[2rem] border border-slate-100 mb-8">
                  <Field label="Title">{aiResult.title}</Field>
                  <div className="grid grid-cols-2 gap-6">
                    <Field label="Category">{aiResult.category}</Field>
                    <Field label="Urgency"><UrgencyBadge urgency={aiResult.urgency} /></Field>
                  </div>
                  <Field label="Summary">{aiResult.summary}</Field>
                  <Field label="Location">{location}</Field>
                  {aiResult.suggestedNgoType && <Field label="Best handled by">{aiResult.suggestedNgoType}</Field>}
                  <div className="flex flex-wrap gap-2">
                    {aiResult.tags.map((tag) => <span key={tag} className="text-[10px] font-bold bg-white text-slate-500 px-3 py-1.5 border border-slate-100 rounded-xl">#{tag}</span>)}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-6">
                  <button onClick={() => setAiResult(null)} className="px-6 py-4 font-bold text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest text-xs">Edit</button>
                  <button onClick={handleConfirm} disabled={loading}
                    className="flex-1 bg-emerald-600 text-white py-5 rounded-[1.5rem] font-bold hover:bg-emerald-700 disabled:opacity-50 transition-all">
                    {loading ? 'Publishing…' : 'Publish report'}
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{label}</p>
      <div className="font-bold text-slate-900 leading-snug">{children}</div>
    </div>
  );
}
