import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore';
import { Calendar, MapPin, Search, Users } from 'lucide-react';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { cn, formatDate } from '../lib/utils';
import { matchScore, spotsLeft, todayISO } from '../lib/logic';
import { cancelEvent, friendlyError, joinEvent, leaveEvent } from '../lib/data';
import { ErrorBanner } from './VolunteerDashboard';
import type { EventDoc } from '../lib/types';

export default function EventsPage() {
  const { user, role, profile } = useAuth();
  const [events, setEvents] = useState<EventDoc[]>([]);
  const [tab, setTab] = useState<'upcoming' | 'joined' | 'past'>('upcoming');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const today = todayISO();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const base = collection(db, 'events');
      const q = tab === 'past'
        ? query(base, where('date', '<', today), orderBy('date', 'desc'))
        : query(base, where('date', '>=', today), orderBy('date', 'asc'));
      const snap = await getDocs(q);
      setEvents(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as EventDoc));
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }, [tab, today]);

  useEffect(() => { load(); }, [load]);

  const keywords = [...(profile?.skills ?? []), ...(profile?.interests ?? [])];
  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return events
      .filter((e) => tab !== 'joined' || e.joinedUsers.includes(user!.uid))
      .filter((e) => tab === 'past' || e.status !== 'cancelled' || e.joinedUsers.includes(user!.uid) || e.ngoId === user!.uid)
      .filter((e) => !term || [e.title, e.description, e.location, e.ngoName].some((v) => v?.toLowerCase().includes(term)));
  }, [events, tab, search, user]);

  const run = async (action: () => Promise<void>) => {
    setError('');
    try { await action(); await load(); } catch (e) { setError(friendlyError(e)); }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-16">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-display font-bold text-slate-900 tracking-tight mb-2">Events</h1>
          <p className="text-slate-500 font-medium text-lg">Volunteer drives organised by NGOs on LifeLink+.</p>
        </div>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
          <input type="search" aria-label="Search events" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search events"
            className="pl-12 pr-6 py-4 bg-white border border-slate-200/60 rounded-2xl outline-none focus:ring-4 ring-primary-100 font-bold text-sm w-full sm:w-72 shadow-sm" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100/50 w-fit rounded-2xl">
        {(['upcoming', 'joined', 'past'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={cn('px-6 py-3 font-black text-[10px] uppercase tracking-widest rounded-xl transition-all',
              tab === t ? 'bg-white text-primary-600 shadow-sm' : 'text-slate-400 hover:text-slate-600')}>
            {t === 'joined' ? 'Joined by you' : t}
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} onClose={() => setError('')} />}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {shown.map((e) => {
          const joined = e.joinedUsers.includes(user!.uid);
          const owner = e.ngoId === user!.uid;
          const open = e.status === 'upcoming' && e.date >= today;
          const score = role === 'volunteer' ? matchScore(e, keywords) : 0;
          return (
            <article key={e.id} className="bg-white rounded-[2.5rem] border border-slate-200/60 p-8 flex flex-col hover:shadow-xl transition-all">
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="text-xs font-bold text-primary-600 uppercase tracking-widest bg-primary-50 px-2.5 py-1 rounded-lg truncate">{e.ngoName || 'NGO'}</span>
                {e.status === 'cancelled'
                  ? <span className="text-[10px] font-black uppercase tracking-widest text-accent-600">Cancelled</span>
                  : score > 0 && <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">{score}% match</span>}
              </div>
              <h3 className="text-xl font-display font-bold text-slate-900 mb-3 leading-tight">{e.generatedCard?.title || e.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed mb-5">{e.generatedCard?.summary || e.description}</p>
              {!!e.generatedCard?.hashtags?.length && (
                <div className="flex flex-wrap gap-2 mb-5">
                  {e.generatedCard.hashtags.map((h) => <span key={h} className="text-[10px] font-bold bg-slate-50 text-slate-500 px-2.5 py-1 rounded-lg">{h}</span>)}
                </div>
              )}
              <div className="space-y-2 text-xs text-slate-500 font-bold uppercase tracking-wider mb-6">
                <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-slate-300" /> {formatDate(e.date)}</div>
                <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-300" /> {e.location}</div>
                <div className="flex items-center gap-2"><Users className="w-4 h-4 text-slate-300" /> {e.joinedUsers.length} / {e.requiredVolunteers} volunteers</div>
              </div>
              <div className="mt-auto">
                {open && owner && (
                  <button onClick={() => window.confirm(`Cancel "${e.title}"? Everyone who joined will be notified.`) && run(() => cancelEvent(e))}
                    className="w-full py-3 rounded-2xl border-2 border-accent-100 text-accent-600 font-bold text-sm hover:bg-accent-50 transition-all">Cancel event</button>
                )}
                {open && !owner && joined && (
                  <button onClick={() => run(() => leaveEvent(e.id, user!.uid))}
                    className="w-full py-3 rounded-2xl border-2 border-slate-100 font-bold text-sm text-slate-600 hover:bg-slate-50 transition-all">You're going · Leave</button>
                )}
                {open && !owner && !joined && (
                  <button disabled={spotsLeft(e) === 0} onClick={() => run(() => joinEvent(e.id, user!.uid))}
                    className="w-full py-3 rounded-2xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 disabled:opacity-40 transition-all">
                    {spotsLeft(e) === 0 ? 'Full' : e.generatedCard?.cta || 'Join'}
                  </button>
                )}
                {!open && joined && <p className="text-sm font-bold text-emerald-600">You took part</p>}
              </div>
            </article>
          );
        })}
      </div>
      {!loading && shown.length === 0 && (
        <div className="py-24 text-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-200 text-slate-400 font-medium">
          {search ? 'No events match your search.' : tab === 'joined' ? "You haven't joined any upcoming events." : 'No events here yet.'}
        </div>
      )}
    </div>
  );
}
