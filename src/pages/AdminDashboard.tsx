import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ShieldCheck, Users, Flag, TrendingUp, Search, CheckCircle, XCircle, Sparkles, BarChart2 } from 'lucide-react';
import { collection, doc, getCountFromServer, getDocs, limit, orderBy, query, updateDoc, where } from 'firebase/firestore';
import { apiPost, db } from '../lib/firebase';
import { cn, formatDate } from '../lib/utils';
import { countBy, resolutionRate } from '../lib/logic';
import { friendlyError, notify, setCaseStatus } from '../lib/data';
import { ErrorBanner, UrgencyBadge } from './VolunteerDashboard';
import type { CaseDoc, CaseStatus, NgoProfile } from '../lib/types';

interface Stats {
  volunteers: number;
  ngos: number;
  verifiedNgos: number;
  totalCases: number;
  openCases: number;
  resolvedCases: number;
}

const STATUSES: CaseStatus[] = ['reported', 'assigned', 'ongoing', 'resolved', 'closed'];

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [cases, setCases] = useState<CaseDoc[]>([]);
  const [pending, setPending] = useState<NgoProfile[]>([]);
  const [search, setSearch] = useState('');
  const [aiInsights, setAiInsights] = useState<string[] | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const count = async (q: Parameters<typeof getCountFromServer>[0]) => (await getCountFromServer(q)).data().count;
      const users = collection(db, 'users');
      const casesRef = collection(db, 'cases');
      const ngosRef = collection(db, 'ngos');
      const [volunteers, ngos, verifiedNgos, totalCases, resolvedCases, closedCases, recent, unverified] = await Promise.all([
        count(query(users, where('role', '==', 'volunteer'))),
        count(query(users, where('role', '==', 'ngo'))),
        count(query(ngosRef, where('verified', '==', true))),
        count(casesRef),
        count(query(casesRef, where('status', '==', 'resolved'))),
        count(query(casesRef, where('status', '==', 'closed'))),
        getDocs(query(casesRef, orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(ngosRef, where('verified', '==', false))),
      ]);
      setStats({ volunteers, ngos, verifiedNgos, totalCases, resolvedCases, openCases: totalCases - resolvedCases - closedCases });
      setCases(recent.docs.map((d) => ({ id: d.id, ...d.data() }) as CaseDoc));
      setPending(unverified.docs.map((d) => d.data() as NgoProfile).filter((n) => !n.rejected));
    } catch (e) {
      setError(friendlyError(e));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = term ? cases.filter((c) => [c.title, c.category, c.id, c.location?.label].some((v) => v?.toLowerCase().includes(term))) : cases;
    return list.slice(0, 25);
  }, [cases, search]);

  const run = async (action: () => Promise<void>) => {
    setError('');
    try { await action(); await load(); } catch (e) { setError(friendlyError(e)); }
  };

  const review = (ngo: NgoProfile, approve: boolean) => run(async () => {
    await updateDoc(doc(db, 'ngos', ngo.uid), approve ? { verified: true, rejected: false } : { rejected: true });
    await notify(ngo.uid,
      approve ? 'Your organisation is verified' : 'Verification not approved',
      approve ? 'Volunteers will now see you as a verified partner.' : 'Contact the LifeLink+ team to learn more.',
      'verification', '/dashboard/ngo');
  });

  const getInsights = async () => {
    if (!stats) return;
    setLoadingInsights(true);
    setError('');
    try {
      const data = await apiPost<{ insights: string[] }>('/api/admin-insights', {
        stats: {
          ...stats,
          pendingVerifications: pending.length,
          recentCasesByCategory: countBy(cases, (c) => c.category),
          recentCasesByUrgency: countBy(cases, (c) => c.urgency),
          recentCasesByStatus: countBy(cases, (c) => c.status),
        },
      });
      setAiInsights(data.insights);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoadingInsights(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Platform overview</h1>
          <p className="text-gray-500 font-medium">Live numbers from the database.</p>
        </div>
        <button onClick={getInsights} disabled={loadingInsights || !stats}
          className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50">
          {loadingInsights ? 'Thinking…' : <><Sparkles className="w-5 h-5" /> Get AI insights</>}
        </button>
      </div>

      {error && <ErrorBanner message={error} onClose={() => setError('')} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatItem label="Volunteers" value={stats?.volunteers} icon={<Users className="text-indigo-600" />} color="bg-indigo-50" />
        <StatItem label={`Verified NGOs of ${stats?.ngos ?? '…'}`} value={stats?.verifiedNgos} icon={<ShieldCheck className="text-emerald-600" />} color="bg-emerald-50" />
        <StatItem label="Open cases" value={stats?.openCases} icon={<Flag className="text-rose-600" />} color="bg-rose-50" />
        <StatItem label="Resolution rate" value={stats ? resolutionRate(stats.resolvedCases, stats.totalCases) : undefined} icon={<TrendingUp className="text-blue-600" />} color="bg-blue-50" />
      </div>

      {aiInsights && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[2rem] p-8 text-white shadow-xl shadow-indigo-100">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2"><BarChart2 className="w-6 h-6" /> AI insights</h3>
          <ul className="space-y-3 list-disc pl-5 text-indigo-50 leading-relaxed font-medium">
            {aiInsights.map((i) => <li key={i}>{i}</li>)}
          </ul>
          <p className="text-indigo-200 text-xs mt-6">Generated from the numbers above and the last {cases.length} cases. Check before acting on them.</p>
          <button onClick={() => setAiInsights(null)} className="mt-4 text-indigo-200 text-sm font-bold hover:text-white transition-colors">Dismiss</button>
        </motion.div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="text-lg font-bold text-gray-900">Recent reports</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="search" aria-label="Search cases" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search cases…"
                className="pl-9 pr-4 py-2 bg-gray-50 rounded-lg outline-none text-sm font-medium w-full sm:w-56" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-50">
                  {['Case', 'Title', 'Urgency', 'Status'].map((h) => <th key={h} className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {shown.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 text-sm font-bold text-gray-400 whitespace-nowrap">#{c.id.slice(-4).toUpperCase()}</td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-gray-900 mb-1">{c.title}</p>
                      <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">{c.category} · {c.createdAt ? formatDate(c.createdAt.toDate()) : ''}</p>
                    </td>
                    <td className="px-6 py-4"><UrgencyBadge urgency={c.urgency} /></td>
                    <td className="px-6 py-4">
                      <select aria-label={`Status of ${c.title}`} value={c.status} onChange={(e) => run(() => setCaseStatus(c, e.target.value as CaseStatus))}
                        className="px-3 py-2 rounded-lg bg-gray-50 text-xs font-bold outline-none border border-gray-100">
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td colSpan={4} className="px-6 py-12 text-center text-sm text-gray-400">No cases found.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-gray-50 text-right">
            <Link to="/cases" className="text-sm font-bold text-indigo-600 hover:underline">Open the full case list →</Link>
          </div>
        </div>

        <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm p-8 flex flex-col">
          <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center justify-between">
            NGO verification
            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">{pending.length} pending</span>
          </h3>
          <div className="space-y-6 flex-1">
            {pending.map((ngo) => (
              <div key={ngo.uid} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 shrink-0 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold">{(ngo.orgName[0] || '?').toUpperCase()}</div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-gray-900 truncate">{ngo.orgName}</h4>
                    <p className="text-[11px] text-gray-400 truncate">{ngo.contact || 'No contact'}{ngo.createdAt ? ` · ${formatDate(ngo.createdAt.toDate())}` : ''}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button aria-label={`Approve ${ngo.orgName}`} onClick={() => review(ngo, true)} className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg"><CheckCircle className="w-5 h-5" /></button>
                  <button aria-label={`Reject ${ngo.orgName}`} onClick={() => window.confirm(`Reject ${ngo.orgName}?`) && review(ngo, false)} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"><XCircle className="w-5 h-5" /></button>
                </div>
              </div>
            ))}
            {pending.length === 0 && <p className="text-sm text-gray-400">No NGOs waiting for verification.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatItem({ label, value, icon, color }: { label: string; value?: number | string; icon: React.ReactNode; color: string }) {
  return (
    <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
      <div className={cn('w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center', color)}>{icon}</div>
      <div>
        <div className="text-2xl font-bold text-gray-900 leading-none mb-1">{value ?? '…'}</div>
        <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{label}</div>
      </div>
    </div>
  );
}
