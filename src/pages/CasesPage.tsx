import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, doc, getDoc, getDocs, orderBy, query, where } from 'firebase/firestore';
import { Search, MapPin, ChevronDown, LayoutGrid, List as ListIcon, Tag } from 'lucide-react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { cn, formatDate } from '../lib/utils';
import { NGO_STATUS_FLOW, isApprovedNgo } from '../lib/logic';
import { acceptCase, friendlyError, setCaseStatus } from '../lib/data';
import { ErrorBanner, UrgencyBadge } from './VolunteerDashboard';
import type { CaseDoc, CaseStatus, NgoProfile } from '../lib/types';

const FILTERS = ['all', 'reported', 'assigned', 'ongoing', 'resolved', 'closed'] as const;
const ALL_STATUSES: CaseStatus[] = ['reported', 'assigned', 'ongoing', 'resolved', 'closed'];

export default function CasesPage() {
  const { user, role, displayName } = useAuth();
  const [cases, setCases] = useState<CaseDoc[]>([]);
  const [ngo, setNgo] = useState<NgoProfile | null>(null);
  const [view, setView] = useState<'grid' | 'list'>('list');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const base = collection(db, 'cases');
      const q = filter === 'all'
        ? query(base, orderBy('createdAt', 'desc'))
        : query(base, where('status', '==', filter), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      setCases(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as CaseDoc));
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (role !== 'ngo' || !user) return;
    getDoc(doc(db, 'ngos', user.uid))
      .then((snap) => setNgo(snap.exists() ? (snap.data() as NgoProfile) : null))
      .catch((e) => setError(friendlyError(e)));
  }, [role, user]);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return cases;
    return cases.filter((c) =>
      [c.title, c.summary, c.category, c.location?.label, ...(c.tags ?? [])].some((v) => v?.toLowerCase().includes(term)));
  }, [cases, search]);

  const run = async (action: () => Promise<void>) => {
    setError('');
    try {
      await action();
      await load();
    } catch (e) {
      setError(friendlyError(e));
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-16">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div>
          <h1 className="text-4xl font-display font-bold text-slate-900 tracking-tight mb-2">Community cases</h1>
          <p className="text-slate-500 font-medium text-lg leading-relaxed">Needs reported by volunteers, sorted by AI and handled by NGOs.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center bg-white border border-slate-200/60 rounded-2xl p-1.5 shadow-sm">
            <button aria-label="Grid view" onClick={() => setView('grid')} className={cn('p-2.5 rounded-xl transition-all', view === 'grid' ? 'bg-primary-50 text-primary-600' : 'text-slate-400 hover:text-slate-600')}><LayoutGrid className="w-5 h-5" /></button>
            <button aria-label="List view" onClick={() => setView('list')} className={cn('p-2.5 rounded-xl transition-all', view === 'list' ? 'bg-primary-50 text-primary-600' : 'text-slate-400 hover:text-slate-600')}><ListIcon className="w-5 h-5" /></button>
          </div>
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
            <input
              type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search cases"
              placeholder="Search title, place or tag"
              className="pl-12 pr-6 py-4 bg-white border border-slate-200/60 rounded-2xl outline-none focus:ring-4 ring-primary-100 transition-all font-bold text-sm w-full sm:w-72 shadow-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={cn('px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all border shrink-0 shadow-sm',
              filter === f ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200/60 hover:border-slate-400')}>
            {f}
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} onClose={() => setError('')} />}

      <div className={cn('gap-8', view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'flex flex-col')}>
        {shown.map((c) => (
          <CaseCard
            key={c.id} data={c} view={view} role={role} uid={user?.uid} ngo={ngo}
            onAccept={() => run(() => acceptCase(c, user!.uid, displayName))}
            onStatus={(s) => run(() => setCaseStatus(c, s))}
          />
        ))}
      </div>
      {!loading && shown.length === 0 && (
        <div className="py-24 text-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-200 text-slate-400 font-medium">
          {search ? 'No cases match your search.' : 'No cases here yet.'}
        </div>
      )}
    </div>
  );
}

function CaseCard({ data, view, role, uid, ngo, onAccept, onStatus }: {
  data: CaseDoc; view: 'grid' | 'list'; role: string | null; uid?: string; ngo: NgoProfile | null;
  onAccept: () => void; onStatus: (s: CaseStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const mine = data.createdBy === uid;
  const openToNgo = role === 'ngo' && !data.assignedNgo;
  const ngoOwns = role === 'ngo' && data.assignedNgo === uid;
  const nextStatus = ngoOwns ? NGO_STATUS_FLOW[NGO_STATUS_FLOW.indexOf(data.status) + 1] : undefined;

  return (
    <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="bg-white border border-slate-200/60 shadow-sm transition-all hover:shadow-xl rounded-[2.5rem] p-8 flex flex-col">
      <div className={cn('flex gap-8', view === 'list' ? 'flex-col md:flex-row md:items-center justify-between' : 'flex-col')}>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-primary-600 px-3 py-1 bg-primary-50 rounded-lg">{data.category}</span>
            <UrgencyBadge urgency={data.urgency} />
            {mine && <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 px-3 py-1 bg-emerald-50 rounded-lg">Your report</span>}
          </div>
          <h3 className="font-display font-bold text-slate-900 mb-3 leading-tight text-xl">{data.title}</h3>
          <p className={cn('text-slate-500 text-sm font-medium leading-relaxed mb-5', !open && 'line-clamp-2')}>{data.summary}</p>
          <div className="flex flex-wrap items-center gap-5 text-xs font-black uppercase tracking-widest text-slate-400">
            <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-300" /> {data.location?.label || 'No location'}</span>
            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-primary-500" />{data.status}</span>
            <span>{data.createdAt ? formatDate(data.createdAt.toDate()) : ''}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {openToNgo && (isApprovedNgo(ngo)
            ? <ActionButton primary onClick={onAccept}>Take this case</ActionButton>
            : <span className="bg-amber-50 text-amber-700 font-bold text-xs uppercase tracking-widest px-5 py-3 rounded-2xl">{ngo?.rejected ? 'Not approved' : 'Awaiting verification'}</span>)}
          {nextStatus && <ActionButton primary onClick={() => onStatus(nextStatus)}>Mark {nextStatus}</ActionButton>}
          {role === 'admin' && (
            <select aria-label="Change status" value={data.status} onChange={(e) => onStatus(e.target.value as CaseStatus)}
              className="px-4 py-3 rounded-2xl bg-slate-50 font-bold text-xs uppercase tracking-widest outline-none border border-slate-200">
              {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
          <button onClick={() => setOpen(!open)} aria-expanded={open}
            className="bg-slate-50 text-slate-900 hover:bg-slate-100 px-5 py-3 rounded-2xl font-bold text-xs transition-all flex items-center gap-2">
            {open ? 'Hide details' : 'View details'} <ChevronDown className={cn('w-4 h-4 transition-transform', open && 'rotate-180')} />
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-8 pt-8 border-t border-slate-100 grid gap-6 sm:grid-cols-2">
          {data.description && (
            <div className="sm:col-span-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Original report</p>
              <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{data.description}</p>
            </div>
          )}
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Best handled by</p>
            <p className="text-slate-700 font-medium">{data.suggestedNgoType || '—'}</p>
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Handled by</p>
            <p className="text-slate-700 font-medium">{data.assignedNgo ? (data.assignedNgo === uid ? 'Your organisation' : 'An NGO partner') : 'Not taken yet'}</p>
          </div>
          {!!data.tags?.length && (
            <div className="sm:col-span-2 flex flex-wrap gap-2">
              {data.tags.map((t) => <span key={t} className="text-[11px] font-bold bg-slate-50 text-slate-500 px-3 py-1.5 rounded-xl flex items-center gap-1"><Tag className="w-3 h-3" />{t}</span>)}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

function ActionButton({ children, onClick, primary }: { children: React.ReactNode; onClick: () => void; primary?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <button disabled={busy} onClick={async () => { setBusy(true); await onClick(); setBusy(false); }}
      className={cn('px-5 py-3 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all disabled:opacity-50',
        primary ? 'bg-primary-600 text-white hover:bg-primary-700' : 'bg-slate-50 text-slate-900 hover:bg-slate-100')}>
      {busy ? '…' : children}
    </button>
  );
}
