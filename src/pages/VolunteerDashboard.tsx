import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  MapPin, 
  Clock, 
  Users, 
  Zap, 
  Send, 
  CheckCircle, 
  AlertCircle,
  Sparkles,
  Search,
  Filter,
  Calendar,
  Briefcase
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/firebase';
import { collection, addDoc, query, where, getDocs, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { cn, formatDate } from '../lib/utils';

export default function VolunteerDashboard() {
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reports, setReports] = useState<any[]>([]);

  useEffect(() => {
    // Fetch recent reports from this user
    if (user) {
      const q = query(
        collection(db, 'cases'),
        where('createdBy', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(5)
      );
      getDocs(q).then(snapshot => {
        setReports(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
    }
  }, [user]);

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-16">
      {/* Welcome Section */}
      <section className="bg-primary-600 rounded-[3rem] p-10 sm:p-14 text-white relative overflow-hidden shadow-2xl shadow-primary-600/20">
        <div className="relative z-10 max-w-2xl">
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-4xl sm:text-5xl font-display font-bold mb-6 tracking-tight"
          >
            Hello, {user?.displayName?.split(' ')[0] || 'Changer'}! 🌟
          </motion.h1>
          <p className="text-primary-50 text-xl mb-10 leading-relaxed font-medium opacity-90">
            Ready to make a difference today? Explore local events or report a community need using our AI-powered tool.
          </p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-white text-primary-600 px-10 py-5 rounded-2xl font-bold hover:bg-primary-50 transition-all flex items-center gap-2 shadow-xl hover:scale-105 active:scale-95"
          >
            <Plus className="w-6 h-6" /> Report a Need
          </button>
        </div>
        
        {/* Abstract shapes for design */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full -mr-20 -mt-20 blur-[100px]" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-accent-400/20 rounded-full -ml-16 -mb-16 blur-[80px]" />
      </section>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Hours Volunteered" value="24" icon={<Clock className="text-primary-600" />} trend="+4 this week" />
        <StatCard label="Cases Solved" value="7" icon={<CheckCircle className="text-emerald-600" />} trend="+2 this month" />
        <StatCard label="Points Earned" value="1,250" icon={<Zap className="text-accent-600" />} trend="Level 4" />
        <StatCard label="Community Rank" value="#42" icon={<Users className="text-sky-600" />} trend="Top 5%" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Main Feed */}
        <div className="lg:col-span-2 space-y-10">
           <div className="flex items-center justify-between">
              <h2 className="text-2xl font-display font-bold text-slate-900 flex items-center gap-3">
                <MapPin className="text-primary-600 w-6 h-6" /> Nearby Events
              </h2>
              <button className="text-primary-600 font-bold text-sm hover:underline tracking-tight">View All</button>
           </div>
           
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <EventCard 
                title="Beach Cleanup Drive"
                ngo="Save The Blue"
                date="Oct 28, 2023"
                role="General Volunteer"
                spots={12}
                image="https://images.unsplash.com/photo-1595278069441-2cf29f8005a4?auto=format&fit=crop&q=80&w=400"
              />
              <EventCard 
                title="Food Distribution"
                ngo="Meals for All"
                date="Oct 30, 2023"
                role="Driver"
                spots={3}
                image="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&q=80&w=400"
              />
           </div>

           <div className="space-y-6">
              <h2 className="text-2xl font-display font-bold text-slate-900">Your Recent Reports</h2>
              <div className="bg-white border border-slate-200/60 rounded-[2rem] overflow-hidden divide-y divide-slate-50 shadow-sm">
                {reports.length > 0 ? reports.map(report => (
                  <div key={report.id} className="p-8 flex items-start justify-between hover:bg-slate-50 transition-colors group">
                    <div className="space-y-2">
                      <h4 className="font-bold text-slate-900 text-lg group-hover:text-primary-600 transition-colors">{report.title}</h4>
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          "px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest",
                          report.urgency === 'critical' ? "bg-accent-100 text-accent-600" : "bg-primary-100 text-primary-600"
                        )}>
                          {report.urgency}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-xs font-bold text-slate-400 capitalize">{formatDate(report.createdAt?.toDate() || new Date())}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Current Status</span>
                      <span className="inline-flex items-center px-4 py-1.5 rounded-xl bg-slate-100 text-sm font-bold text-slate-700 capitalize">
                        {report.status}
                      </span>
                    </div>
                  </div>
                )) : (
                  <div className="p-16 text-center text-slate-400 italic font-medium">No reports yet. Be the first to shout for help!</div>
                )}
              </div>
           </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-10">
           <div className="bg-white p-8 rounded-[2rem] border border-slate-200/60 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary-50 rounded-bl-[4rem] -mr-8 -mt-8 transition-transform group-hover:scale-110" />
              <h3 className="text-xl font-display font-bold text-slate-900 mb-5 relative">AI Matchmaking</h3>
              <p className="text-sm text-slate-500 mb-8 leading-relaxed font-medium">
                Based on your skills in <span className="text-primary-600 font-bold">Teaching</span> and <span className="text-primary-600 font-bold">Art</span>, we found these matches:
              </p>
              <div className="space-y-4">
                 <MatchItem title="Art Class for Elders" ngo="Bright Hope" match={98} />
                 <MatchItem title="School Wall Painting" ngo="City Colors" match={85} />
              </div>
           </div>

           <div className="bg-slate-900 rounded-[2rem] p-8 text-white shadow-2xl shadow-slate-200 relative overflow-hidden group">
              <Sparkles className="w-10 h-10 mb-6 text-primary-400 group-hover:rotate-12 transition-transform" />
              <h3 className="text-xl font-display font-bold mb-3">Impact Milestones</h3>
              <p className="text-slate-400 text-sm mb-8 leading-relaxed font-medium">
                You are just 2 events away from the <span className="text-white font-bold">Community Hero</span> badge.
              </p>
              <div className="w-full bg-slate-800 h-2 rounded-full mb-8">
                <div className="w-[80%] h-full bg-primary-500 rounded-full shadow-[0_0_10px_rgba(14,165,233,0.5)]" />
              </div>
              <button className="w-full py-4 bg-white/10 hover:bg-white/20 rounded-2xl font-bold text-sm transition-all border border-white/10">
                View Impact History
              </button>
           </div>
        </div>
      </div>

      {/* Report Issue Modal */}
      <ReportIssueModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={() => {
          setIsModalOpen(false);
          // Refresh reports
        }}
      />
    </div>
  );
}

function StatCard({ label, value, icon, trend }: { label: string, value: string, icon: React.ReactNode, trend: string }) {
  return (
    <div className="bg-white p-7 rounded-[2rem] border border-slate-200/60 shadow-sm hover:shadow-md transition-all hover:-translate-y-1">
      <div className="flex items-center justify-between mb-5">
        <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center">
          {icon}
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</span>
      </div>
      <div className="text-3xl font-display font-bold text-slate-900 mb-2 leading-none">{value}</div>
      <div className="text-[11px] font-bold text-emerald-600 flex items-center gap-1.5 uppercase tracking-tight">
        <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
        {trend}
      </div>
    </div>
  );
}

function EventCard({ title, ngo, date, role, spots, image }: any) {
  return (
    <div className="bg-white rounded-[2.5rem] overflow-hidden border border-slate-200/60 hover:shadow-2xl transition-all group cursor-pointer">
      <div className="h-48 overflow-hidden relative">
        <img src={image} alt={title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
        <div className="absolute top-5 left-5">
          <span className="bg-white/80 backdrop-blur-md text-[10px] font-bold px-4 py-1.5 rounded-full uppercase text-slate-900 tracking-widest shadow-sm">
            {spots} spots left
          </span>
        </div>
      </div>
      <div className="p-8">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-bold text-primary-600 uppercase tracking-widest bg-primary-50 px-2.5 py-1 rounded-lg">{ngo}</span>
        </div>
        <h3 className="text-xl font-display font-bold text-slate-900 mb-5 group-hover:text-primary-600 transition-colors leading-tight">{title}</h3>
        <div className="flex items-center justify-between text-xs text-slate-400 font-bold uppercase tracking-wider">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-300" /> {date}
          </div>
          <div className="flex items-center gap-2">
             <Briefcase className="w-4 h-4 text-slate-300" /> {role}
          </div>
        </div>
      </div>
    </div>
  );
}

function MatchItem({ title, ngo, match }: { title: string, ngo: string, match: number }) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100 cursor-pointer group">
      <div className="w-12 h-12 rounded-xl bg-primary-100/50 flex items-center justify-center text-primary-600 font-bold text-sm ring-4 ring-transparent group-hover:ring-primary-100 transition-all">
        {match}%
      </div>
      <div>
        <h4 className="text-base font-bold text-slate-900 leading-tight mb-1">{title}</h4>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{ngo}</p>
      </div>
    </div>
  );
}

import { Heart as HeartIcon } from 'lucide-react';

function ReportIssueModal({ isOpen, onClose, onSuccess }: any) {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);

  const handleClassify = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/classify-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      setAiResult(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!aiResult || !user) return;
    try {
      await addDoc(collection(db, 'cases'), {
        ...aiResult,
        createdBy: user.uid,
        status: 'reported',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        location: { label: 'Extracted from context' } // In real map, would be cords
      });
      onSuccess();
    } catch (error) {
       console.error(error);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-xl bg-white rounded-[3rem] shadow-2xl p-10 overflow-hidden"
          >
            <div className="h-2 bg-primary-600 absolute top-0 left-0 right-0 shadow-[0_0_15px_rgba(14,165,233,0.5)]" />
            
            {!aiResult ? (
              <>
                <div className="mb-8">
                  <h3 className="text-3xl font-display font-bold text-slate-900 mb-3 tracking-tight">Report a Need</h3>
                  <p className="text-slate-500 font-medium leading-relaxed">Intelligence-assisted reporting. Just describe the situation and we'll handle the logistics.</p>
                </div>
                
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Example: 'I found an injured stray cat near the central park, it seems to have a broken leg and needs medical attention urgently.'"
                  className="w-full h-48 p-8 bg-slate-50 border-2 border-transparent focus:border-primary-600 focus:bg-white rounded-[2rem] outline-none transition-all text-slate-900 resize-none mb-10 font-medium leading-relaxed shadow-inner"
                />
                
                <div className="flex items-center justify-between gap-6">
                  <button onClick={onClose} className="px-8 py-4 font-bold text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest text-xs">Cancel</button>
                  <button 
                    onClick={handleClassify}
                    disabled={loading || !prompt.trim()}
                    className="flex-1 bg-primary-600 text-white py-5 rounded-[1.5rem] font-bold flex items-center justify-center gap-3 hover:bg-primary-700 disabled:opacity-50 transition-all shadow-xl shadow-primary-600/20 group hover:scale-105 active:scale-95"
                  >
                    {loading ? (
                      <span className="flex items-center gap-3">
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        AI Analysis...
                      </span>
                    ) : <><Sparkles className="w-6 h-6 group-hover:rotate-12 transition-transform" /> Analyze with AI</>}
                  </button>
                </div>
              </>
            ) : (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-14 h-14 bg-emerald-50 rounded-2xl text-emerald-600 flex items-center justify-center shadow-inner">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-display font-bold text-slate-900 tracking-tight">Analysis Complete</h3>
                    <p className="text-slate-400 text-[10px] uppercase tracking-widest font-black italic">Verification Required</p>
                  </div>
                </div>

                <div className="space-y-6 bg-slate-50/80 p-8 rounded-[2.5rem] border border-slate-100 mb-10 max-h-[40vh] overflow-auto scrollbar-hide">
                   <div className="grid grid-cols-2 gap-6">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Category</p>
                        <p className="font-bold text-slate-900 text-lg">{aiResult.category}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Urgency</p>
                        <div className="flex items-center gap-2">
                           <div className={cn("w-2 h-2 rounded-full", aiResult.urgency === 'critical' ? "bg-accent-500 animate-pulse" : "bg-primary-500")} />
                           <p className={cn("font-bold capitalize", aiResult.urgency === 'critical' ? "text-accent-600" : "text-primary-600")}>{aiResult.urgency}</p>
                        </div>
                      </div>
                   </div>
                   <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Title Extraction</p>
                      <p className="font-bold text-slate-900 text-lg leading-tight">{aiResult.title}</p>
                   </div>
                   <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Context Summary</p>
                      <p className="text-slate-600 leading-relaxed font-medium">{aiResult.summary}</p>
                   </div>
                   <div className="flex flex-wrap gap-2 pt-2">
                      {aiResult.tags?.map((tag: string) => (
                        <span key={tag} className="text-[10px] font-bold bg-white text-slate-500 px-3 py-1.5 border border-slate-100 rounded-xl shadow-sm">#{tag}</span>
                      ))}
                   </div>
                </div>

                <div className="flex items-center justify-between gap-6">
                  <button onClick={() => setAiResult(null)} className="px-8 py-4 font-bold text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest text-xs">Edit Details</button>
                  <button 
                    onClick={handleConfirm}
                    className="flex-1 bg-emerald-600 text-white py-5 rounded-[1.5rem] font-bold flex items-center justify-center gap-3 hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-600/10 hover:scale-105 active:scale-95"
                  >
                    Confirm & Publish
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
