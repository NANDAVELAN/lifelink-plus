import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ShieldCheck, 
  Users, 
  Flag, 
  TrendingUp, 
  MoreHorizontal, 
  Search, 
  Filter,
  CheckCircle,
  XCircle,
  Eye,
  Settings,
  Sparkles,
  BarChart2
} from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, query, getDocs, orderBy, updateDoc, doc, limit } from 'firebase/firestore';
import { cn, formatDate } from '../lib/utils';

export default function AdminDashboard() {
  const [cases, setCases] = useState<any[]>([]);
  const [stats, setStats] = useState({
    volunteers: 1240,
    ngos: 84,
    activeCases: 125,
    resolvedRate: '92%'
  });
  const [aiInsights, setAiInsights] = useState<string | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  useEffect(() => {
    const fetchCases = async () => {
      const q = query(collection(db, 'cases'), orderBy('createdAt', 'desc'), limit(10));
      const snap = await getDocs(q);
      setCases(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchCases();
  }, []);

  const getInsights = async () => {
    setLoadingInsights(true);
    try {
      const res = await fetch('/api/admin-insights');
      const data = await res.json();
      setAiInsights(data.insights);
    } catch (e) { console.error(e); }
    finally { setLoadingInsights(false); }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Admin Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">System Overview</h1>
          <p className="text-gray-500 font-medium">Monitoring community pulse and platform health.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="p-3 bg-white border border-gray-100 rounded-xl text-gray-500 hover:text-gray-900 transition-all shadow-sm">
             <Settings className="w-5 h-5" />
          </button>
          <button 
            onClick={getInsights}
            disabled={loadingInsights}
            className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
          >
            {loadingInsights ? 'Generating...' : <><Sparkles className="w-5 h-5" /> Get AI Insights</>}
          </button>
        </div>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatItem label="Total Volunteers" value={stats.volunteers.toString()} icon={<Users className="text-indigo-600" />} color="bg-indigo-50" />
        <StatItem label="Verified NGOs" value={stats.ngos.toString()} icon={<ShieldCheck className="text-emerald-600" />} color="bg-emerald-50" />
        <StatItem label="Active Reports" value={stats.activeCases.toString()} icon={<Flag className="text-rose-600" />} color="bg-rose-50" />
        <StatItem label="Resolution Rate" value={stats.resolvedRate} icon={<TrendingUp className="text-blue-600" />} color="bg-blue-50" />
      </div>

      {/* AI Insights Board */}
      {aiInsights && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }} 
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[2rem] p-8 text-white shadow-xl shadow-indigo-100 relative overflow-hidden"
        >
           <Sparkles className="absolute top-8 right-8 w-12 h-12 text-indigo-300 opacity-30" />
           <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
             <BarChart2 className="w-6 h-6" /> Platform Intelligence
           </h3>
           <div className="prose prose-invert max-w-none">
              <p className="text-indigo-50 leading-relaxed font-medium whitespace-pre-wrap">{aiInsights}</p>
           </div>
           <button onClick={() => setAiInsights(null)} className="mt-8 text-indigo-200 text-sm font-bold hover:text-white transition-colors">Dismiss Report</button>
        </motion.div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Recent Cases Table */}
        <div className="xl:col-span-2 bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
           <div className="p-6 border-b border-gray-50 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">Recent Community Reports</h3>
              <div className="flex items-center gap-2">
                 <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input type="text" placeholder="Search cases..." className="pl-9 pr-4 py-2 bg-gray-50 border-none rounded-lg outline-none text-sm font-medium w-48" />
                 </div>
                 <button className="p-2 border border-gray-50 bg-gray-50 rounded-lg text-gray-500 hover:text-gray-900"><Filter className="w-5 h-5" /></button>
              </div>
           </div>
           <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                 <thead>
                    <tr className="border-b border-gray-50">
                       <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Case ID</th>
                       <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Title</th>
                       <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Urgency</th>
                       <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Status</th>
                       <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest text-right">Actions</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-gray-50">
                    {cases.map((c) => (
                      <tr key={c.id} className="hover:bg-gray-50/50 transition-colors group">
                        <td className="px-6 py-4 text-sm font-bold text-gray-400 leading-none">#{c.id.slice(-4).toUpperCase()}</td>
                        <td className="px-6 py-4">
                           <p className="text-sm font-bold text-gray-900 mb-1">{c.title}</p>
                           <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">{c.category}</p>
                        </td>
                        <td className="px-6 py-4">
                           <span className={cn(
                             "px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider",
                             c.urgency === 'critical' ? "bg-rose-50 text-rose-600" : "bg-orange-50 text-orange-600"
                           )}>
                             {c.urgency}
                           </span>
                        </td>
                        <td className="px-6 py-4">
                           <span className="flex items-center gap-1.5 text-xs font-bold text-gray-600">
                              <div className={cn("w-1.5 h-1.5 rounded-full", c.status === 'resolved' ? "bg-emerald-500" : "bg-orange-500")} />
                              {c.status}
                           </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                           <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Eye className="w-4 h-4" /></button>
                              <button className="p-2 text-gray-400 hover:text-gray-900"><MoreHorizontal className="w-4 h-4" /></button>
                           </div>
                        </td>
                      </tr>
                    ))}
                 </tbody>
              </table>
           </div>
        </div>

        {/* NGO Verification Quick List */}
        <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm p-8 flex flex-col">
           <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center justify-between">
              Partner Verification
              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">3 Pending</span>
           </h3>
           <div className="space-y-6 flex-1">
              <VettingItem name="Global Aid Network" email="vetting@gan.org" date="2h ago" />
              <VettingItem name="Rural Care Fund" email="admin@ruralcare.in" date="5h ago" />
              <VettingItem name="Animal Rescue Intl" email="verify@animals.com" date="1d ago" />
           </div>
           <button className="mt-8 w-full py-4 bg-gray-50 text-gray-600 rounded-2xl font-bold text-sm hover:bg-gray-100 transition-all border border-gray-100">
             View All Partners
           </button>
        </div>
      </div>
    </div>
  );
}

function StatItem({ label, value, icon, color }: any) {
  return (
    <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
      <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center", color)}>
        {icon}
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900 leading-none mb-1">{value}</div>
        <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{label}</div>
      </div>
    </div>
  );
}

function VettingItem({ name, email, date }: any) {
  return (
    <div className="flex items-center justify-between group">
       <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 font-bold">
            {name[0]}
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-900">{name}</h4>
            <div className="flex items-center gap-2">
               <span className="text-[10px] text-gray-400 font-medium">{email}</span>
               <span className="text-[10px] text-gray-400 font-medium">• {date}</span>
            </div>
          </div>
       </div>
       <div className="flex items-center gap-1">
          <button className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg"><CheckCircle className="w-4 h-4" /></button>
          <button className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"><XCircle className="w-4 h-4" /></button>
       </div>
    </div>
  );
}
