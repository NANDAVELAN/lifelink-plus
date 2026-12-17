import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, getDocs, orderBy, where, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { 
  Search, 
  Filter, 
  MapPin, 
  AlertCircle, 
  ChevronRight, 
  LayoutGrid, 
  List as ListIcon,
  Plus
} from 'lucide-react';
import { cn, formatDate } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function CasesPage() {
  const { user, role } = useAuth();
  const [cases, setCases] = useState<any[]>([]);
  const [view, setView] = useState<'grid' | 'list'>('list');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const fetchCases = async () => {
      let q = query(collection(db, 'cases'), orderBy('createdAt', 'desc'));
      if (filter !== 'all') {
        q = query(collection(db, 'cases'), where('status', '==', filter), orderBy('createdAt', 'desc'));
      }
      const snap = await getDocs(q);
      setCases(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchCases();
  }, [filter]);

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-16">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div>
          <h1 className="text-4xl font-display font-bold text-slate-900 tracking-tight mb-2">Active Cases</h1>
          <p className="text-slate-500 font-medium text-lg leading-relaxed">Intelligence-categorized reports from the community.</p>
        </div>
        
        <div className="flex items-center gap-4">
           <div className="flex items-center bg-white border border-slate-200/60 rounded-2xl p-1.5 shadow-sm">
              <button 
                onClick={() => setView('grid')} 
                className={cn("p-2.5 rounded-xl transition-all", view === 'grid' ? "bg-primary-50 text-primary-600 shadow-sm" : "text-slate-400 hover:text-slate-600")}
              >
                <LayoutGrid className="w-5 h-5" />
              </button>
              <button 
                onClick={() => setView('list')} 
                className={cn("p-2.5 rounded-xl transition-all", view === 'list' ? "bg-primary-50 text-primary-600 shadow-sm" : "text-slate-400 hover:text-slate-600")}
              >
                <ListIcon className="w-5 h-5" />
              </button>
           </div>
           <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-primary-500 transition-colors" />
              <input type="text" placeholder="Search by event or NGO..." className="pl-12 pr-6 py-4 bg-white border border-slate-200/60 rounded-2xl outline-none focus:ring-4 ring-primary-100 transition-all font-bold text-sm w-72 shadow-sm" />
           </div>
        </div>
      </div>

       <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide">
          {['all', 'reported', 'assigned', 'ongoing', 'resolved'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all border shrink-0 shadow-sm",
                filter === f ? "bg-slate-900 text-white border-slate-900 scale-105" : "bg-white text-slate-500 border-slate-200/60 hover:border-slate-400"
              )}
            >
              {f}
            </button>
          ))}
       </div>

       <AnimatePresence mode="wait">
          <motion.div 
            layout
            className={cn(
              "gap-8",
              view === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "flex flex-col"
            )}
           >
             {cases.map((c) => (
               <CaseCard key={c.id} data={c} view={view} role={role} uid={user?.uid} />
             ))}
           </motion.div>
       </AnimatePresence>
    </div>
  );
}

function CaseCard({ data, view, role, uid }: any) {
  const isNGO = role === 'ngo';
  
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className={cn(
        "bg-white border text-left border-slate-200/60 shadow-sm transition-all hover:shadow-2xl hover:border-primary-100 group",
        view === 'grid' ? "rounded-[2.5rem] p-8 flex flex-col" : "rounded-[2.5rem] p-8 flex items-center justify-between gap-8"
      )}
    >
      <div className="flex-1">
         <div className="flex items-center gap-3 mb-5">
            <span className="text-[10px] font-black uppercase tracking-widest text-primary-600 px-3 py-1 bg-primary-50 rounded-lg">
              {data.category}
            </span>
            <span className={cn(
              "text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-lg flex items-center gap-1.5",
              data.urgency === 'critical' ? "bg-accent-50 text-accent-600" : "bg-blue-50 text-blue-600"
            )}>
              <div className={cn("w-1.5 h-1.5 rounded-full", data.urgency === 'critical' ? "bg-accent-500 animate-pulse" : "bg-blue-500")} />
              {data.urgency}
            </span>
         </div>
         <h3 className={cn("font-display font-bold text-slate-900 mb-4 group-hover:text-primary-600 transition-colors leading-tight", view === 'grid' ? "text-xl h-14 overflow-hidden" : "text-2xl")}>
           {data.title}
         </h3>
         <p className={cn("text-slate-500 text-sm font-medium leading-relaxed mb-6", view === 'grid' ? "line-clamp-2" : "line-clamp-1 max-w-2xl")}>
           {data.summary}
         </p>
         
         <div className="flex items-center gap-5 text-xs font-black uppercase tracking-widest text-slate-400">
            <div className="flex items-center gap-2 font-black"><MapPin className="w-4 h-4 text-slate-300" /> Bengaluru, KA</div>
            <div className="flex items-center gap-2 group-hover:text-primary-600 transition-colors">
               <div className="w-2 h-2 rounded-full bg-primary-500 group-hover:scale-125 transition-transform" />
               {data.status}
            </div>
         </div>
      </div>

      <div className={cn(
        "flex items-center gap-6",
        view === 'grid' ? "mt-8 pt-8 border-t border-slate-100 w-full justify-between" : "pl-8 border-l border-slate-100"
      )}>
         <span className="text-[10px] text-slate-300 font-black uppercase tracking-widest">{formatDate(data.createdAt?.toDate() || new Date())}</span>
         <button className="bg-slate-50 text-slate-900 hover:bg-primary-600 hover:text-white px-7 py-4 rounded-2xl font-bold text-xs transition-all flex items-center gap-2 group/btn shadow-sm hover:shadow-xl hover:shadow-primary-600/20 active:scale-95">
            View Analysis <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
         </button>
      </div>
    </motion.div>
  );
}
