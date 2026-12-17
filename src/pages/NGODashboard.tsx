import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Megaphone, 
  Inbox, 
  Users, 
  BarChart3, 
  Plus, 
  MapPin, 
  Calendar,
  Sparkles,
  ArrowUpRight,
  Clock,
  MoreVertical,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, orderBy, serverTimestamp, addDoc, updateDoc, doc } from 'firebase/firestore';
import { cn, formatDate } from '../lib/utils';
import ReactMarkdown from 'react-markdown';

export default function NGODashboard() {
  const { user } = useAuth();
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'campaigns' | 'cases'>('campaigns');
  const [cases, setCases] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      // Fetch cases assigned to this NGO or non-assigned
      const qCases = query(collection(db, 'cases'), orderBy('createdAt', 'desc'));
      getDocs(qCases).then(snap => {
        setCases(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });

      // Fetch NGO's campaigns
      const qCampaigns = query(collection(db, 'events'), where('ngoId', '==', user.uid), orderBy('date', 'desc'));
      getDocs(qCampaigns).then(snap => {
        setCampaigns(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
    }
  }, [user]);

  const handleAcceptCase = async (caseId: string) => {
     await updateDoc(doc(db, 'cases', caseId), {
       assignedNgo: user?.uid,
       status: 'assigned',
       updatedAt: serverTimestamp()
     });
     // Refresh lists
  };

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-16">
      {/* NGO Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 bg-white p-10 rounded-[3rem] border border-slate-200/60 shadow-sm relative overflow-hidden group">
        <div className="relative z-10 flex items-start gap-8">
           <div className="w-24 h-24 bg-primary-100/50 rounded-[2rem] flex items-center justify-center text-primary-600 font-display font-bold text-3xl shadow-inner ring-8 ring-primary-50/50">
             {user?.displayName ? user.displayName[0] : 'N'}
           </div>
           <div className="pt-2">
             <div className="flex items-center gap-3 mb-3">
               <span className="bg-primary-50 text-primary-600 text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-lg">Verified Partner</span>
               <h1 className="text-3xl font-display font-bold text-slate-900 tracking-tight">{user?.displayName || 'Organization'}</h1>
             </div>
             <p className="text-slate-500 font-medium max-w-lg leading-relaxed">Dedicated to systematic social welfare and community empowerment through data-driven initiatives.</p>
           </div>
        </div>
        <div className="flex items-center gap-4 relative z-10">
          <button 
            onClick={() => setIsCampaignModalOpen(true)}
            className="bg-primary-600 text-white px-8 py-5 rounded-2xl font-bold hover:bg-primary-700 transition-all flex items-center gap-3 shadow-xl shadow-primary-600/20 group hover:scale-105 active:scale-95"
          >
            <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform" /> Launch Campaign
          </button>
        </div>
        {/* Background Accent */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-50 rounded-full -mr-32 -mt-32 blur-3xl opacity-40 group-hover:opacity-60 transition-opacity" />
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <NGOStatCard label="Total Impact" value="1.2k" icon={<BarChart3 className="w-6 h-6 text-primary-600" />} trend="+12% this month" />
        <NGOStatCard label="Active Drives" value={campaigns.length.toString()} icon={<Megaphone className="w-6 h-6 text-accent-500" />} trend="2 starting soon" />
        <NGOStatCard label="Volunteer Base" value="850+" icon={<Users className="w-6 h-6 text-indigo-500" />} trend="Active pool" />
        <NGOStatCard label="Unassigned Cases" value={cases.filter(c => !c.assignedNgo).length.toString()} icon={<Inbox className="w-6 h-6 text-emerald-500" />} trend="Action required" />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 bg-slate-100/50 w-fit rounded-2xl">
        <button 
          onClick={() => setActiveTab('campaigns')}
          className={cn(
            "px-8 py-3.5 font-black text-[10px] uppercase tracking-widest transition-all rounded-xl",
            activeTab === 'campaigns' ? "bg-white text-primary-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
          )}
        >
          Active Campaigns
        </button>
        <button 
          onClick={() => setActiveTab('cases')}
          className={cn(
            "px-8 py-3.5 font-black text-[10px] uppercase tracking-widest transition-all rounded-xl",
            activeTab === 'cases' ? "bg-white text-primary-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
          )}
        >
          Case Inbox
        </button>
      </div>

      {/* Content Area */}
      <AnimatePresence mode="wait">
        {activeTab === 'campaigns' ? (
          <motion.div 
            key="campaigns"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {campaigns.map(campaign => (
              <CampaignCard key={campaign.id} {...campaign} />
            ))}
            {campaigns.length === 0 && (
              <div className="col-span-full py-32 text-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-200">
                 <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No active campaigns</p>
                 <button onClick={() => setIsCampaignModalOpen(true)} className="mt-4 text-primary-600 font-black text-sm hover:underline underline-offset-8">Spark a new initiative →</button>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div 
            key="cases"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {cases.map(item => (
              <CaseInboxItem key={item.id} {...item} onAccept={handleAcceptCase} />
            ))}
            {cases.length === 0 && (
              <div className="py-32 text-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-200">
                 <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Inbox is clear</p>
                 <p className="text-slate-300 text-sm mt-2 font-medium">Reports will appear here once identified by AI.</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <CreateCampaignModal 
        isOpen={isCampaignModalOpen} 
        onClose={() => setIsCampaignModalOpen(false)}
        onSuccess={() => {
          setIsCampaignModalOpen(false);
        }}
      />
    </div>
  );
}

function NGOStatCard({ label, value, icon, trend }: any) {
  return (
    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200/60 shadow-sm flex flex-col gap-6 hover:shadow-xl transition-all group">
      <div className="flex items-center justify-between">
        <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:bg-primary-50 transition-colors">
          {icon}
        </div>
        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{label}</span>
      </div>
      <div>
        <div className="text-4xl font-display font-bold text-slate-900 mb-2 leading-none">{value}</div>
        <div className="text-[11px] font-bold text-slate-400 flex items-center gap-2">
           <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
           {trend}
        </div>
      </div>
    </div>
  );
}

function CampaignCard({ title, date, location, requiredVolunteers, joinedUsers, status }: any) {
  const progress = Math.min(100, (joinedUsers?.length || 0) / requiredVolunteers * 100);
  return (
    <div className="bg-white rounded-[2.5rem] border border-slate-200/60 p-8 hover:shadow-2xl transition-all group relative overflow-hidden">
       <div className="flex justify-between items-start mb-8">
          <div className={cn(
            "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2",
            status === 'upcoming' ? "bg-primary-50 text-primary-600 shadow-sm" : "bg-emerald-50 text-emerald-600 shadow-sm"
          )}>
            <div className={cn("w-1.5 h-1.5 rounded-full", status === 'upcoming' ? "bg-primary-500 animate-pulse" : "bg-emerald-500")} />
            {status}
          </div>
          <button className="text-slate-300 hover:text-slate-900 transition-colors p-1"><MoreVertical className="w-5 h-5" /></button>
       </div>
       <h3 className="text-xl font-display font-bold text-slate-900 mb-6 h-14 overflow-hidden group-hover:text-primary-600 transition-colors leading-tight">{title}</h3>
       
       <div className="space-y-4 mb-10">
          <div className="flex items-center gap-3 text-xs text-slate-500 font-bold uppercase tracking-wider">
             <Calendar className="w-4 h-4 text-slate-300" /> {formatDate(date)}
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 font-bold uppercase tracking-wider">
             <MapPin className="w-4 h-4 text-slate-300" /> Bengaluru
          </div>
       </div>

       <div className="space-y-3">
          <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-2">
             <span className="text-slate-400">Campaign Capacity</span>
             <span className="text-slate-900">{joinedUsers?.length || 0} / {requiredVolunteers}</span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden shadow-inner">
             <motion.div 
               initial={{ width: 0 }} 
               animate={{ width: `${progress}%` }} 
               transition={{ duration: 1, ease: "easeOut" }}
               className="h-full bg-primary-600 shadow-[0_0_10px_rgba(14,165,233,0.3)]" 
             />
          </div>
       </div>
       <div className="absolute top-0 right-0 w-24 h-24 bg-primary-50 rounded-bl-full -mr-12 -mt-12 opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}

function CaseInboxItem({ id, title, urgency, category, summary, assignedNgo, onAccept }: any) {
  return (
    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200/60 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-8 hover:border-primary-200 hover:shadow-xl transition-all group">
       <div className="flex-1">
          <div className="flex items-center gap-3 mb-4">
             <span className="text-[10px] font-black uppercase tracking-widest text-primary-600 bg-primary-50 px-3 py-1 rounded-lg shadow-sm border border-primary-100/50">{category}</span>
             <span className={cn(
               "px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center gap-2",
               urgency === 'critical' ? "bg-accent-50 text-accent-600 shadow-sm border border-accent-100/50" : "bg-blue-50 text-blue-600 shadow-sm border border-blue-100/50"
             )}>
               <div className={cn("w-1.5 h-1.5 rounded-full", urgency === 'critical' ? "bg-accent-500 animate-pulse" : "bg-blue-500")} />
               {urgency}
             </span>
          </div>
          <h4 className="text-xl font-display font-bold text-slate-900 mb-3 group-hover:text-primary-600 transition-colors">{title}</h4>
          <p className="text-sm text-slate-500 font-medium leading-relaxed line-clamp-2 max-w-2xl">{summary}</p>
       </div>
       <div className="flex items-center gap-4">
          {assignedNgo ? (
            <div className="flex items-center gap-3 text-emerald-600 font-bold text-xs uppercase tracking-widest bg-emerald-50 px-6 py-4 rounded-2xl shadow-sm border border-emerald-100">
               <CheckCircle2 className="w-5 h-5" /> In Progress
            </div>
          ) : (
            <button 
              onClick={() => onAccept(id)}
              className="bg-slate-50 text-slate-900 border border-transparent px-8 py-4 rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-primary-600 hover:text-white transition-all flex items-center gap-3 shadow-md hover:shadow-primary-600/20 group/btn"
            >
               Accept Mission <ArrowUpRight className="w-4 h-4 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
            </button>
          )}
       </div>
    </div>
  );
}

function CreateCampaignModal({ isOpen, onClose, onSuccess }: any) {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    location: '',
    requiredVolunteers: 10
  });
  const [loading, setLoading] = useState(false);
  const [aiCard, setAiCard] = useState<any>(null);

  const handleGenerateAI = async () => {
    if (!formData.title || !formData.description) return;
    setLoading(true);
    try {
      const res = await fetch('/api/generate-campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ details: formData })
      });
      const data = await res.json();
      setAiCard(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleLaunch = async () => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'events'), {
        ...formData,
        ngoId: user.uid,
        status: 'upcoming',
        joinedUsers: [],
        generatedCard: aiCard,
        createdAt: serverTimestamp()
      });
      onSuccess();
    } catch (e) { console.error(e); }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl p-8 my-8 border border-gray-100"
          >
            {!aiCard ? (
              <>
                <div className="mb-8">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Launch New Drive</h3>
                  <p className="text-gray-500 text-sm">Tell us what you're planning, and our AI will help you craft the perfect campaign.</p>
                </div>

                <div className="space-y-4">
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input 
                        type="text" 
                        placeholder="Title of Drive"
                        value={formData.title}
                        onChange={e => setFormData({...formData, title: e.target.value})}
                        className="p-4 bg-gray-50 rounded-xl outline-none focus:ring-2 ring-blue-100 transition-all font-medium border border-transparent focus:border-blue-300"
                      />
                      <input 
                        type="date" 
                        value={formData.date}
                        onChange={e => setFormData({...formData, date: e.target.value})}
                        className="p-4 bg-gray-50 rounded-xl outline-none focus:ring-2 ring-blue-100 transition-all font-medium border border-transparent focus:border-blue-300"
                      />
                   </div>
                   <input 
                    type="text" 
                    placeholder="Location"
                    value={formData.location}
                    onChange={e => setFormData({...formData, location: e.target.value})}
                    className="w-full p-4 bg-gray-50 rounded-xl outline-none focus:ring-2 ring-blue-100 transition-all font-medium border border-transparent focus:border-blue-300"
                  />
                   <textarea 
                    placeholder="Brief description of the cause..."
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                    className="w-full h-32 p-4 bg-gray-50 rounded-xl outline-none focus:ring-2 ring-blue-100 transition-all font-medium resize-none border border-transparent focus:border-blue-300"
                  />
                   <div className="flex items-center gap-4">
                      <span className="text-sm font-bold text-gray-400 uppercase tracking-widest">Required Volunteers:</span>
                      <input 
                        type="number" 
                        value={formData.requiredVolunteers}
                        onChange={e => setFormData({...formData, requiredVolunteers: parseInt(e.target.value)})}
                        className="w-24 p-3 bg-gray-50 rounded-xl outline-none focus:ring-2 ring-blue-100 transition-all font-bold text-center border border-transparent focus:border-blue-300"
                      />
                   </div>
                </div>

                <div className="mt-8 flex items-center justify-between gap-4">
                  <button onClick={onClose} className="px-6 py-3 font-semibold text-gray-500 hover:text-gray-900 transition-colors">Cancel</button>
                  <button 
                    onClick={handleGenerateAI}
                    disabled={loading || !formData.title || !formData.description}
                    className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 disabled:opacity-50 transition-all"
                  >
                    {loading ? 'AI Crafting...' : <><Sparkles className="w-5 h-5" /> Enhance with AI</>}
                  </button>
                </div>
              </>
            ) : (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                <div className="mb-6 flex items-center gap-3">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Sparkles className="w-6 h-6" /></div>
                  <h3 className="text-2xl font-bold text-gray-900">AI Campaign Card</h3>
                </div>

                <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[2rem] p-8 text-white mb-8 shadow-xl shadow-blue-100 relative overflow-hidden">
                   <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-xl" />
                   <h2 className="text-2xl font-bold mb-4">{aiCard.title}</h2>
                   <p className="text-blue-50 text-sm leading-relaxed mb-6 opacity-90">{aiCard.summary}</p>
                   
                   <div className="space-y-3 mb-6">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-200">
                         <Calendar className="w-4 h-4" /> {formatDate(formData.date)}
                      </div>
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-200">
                         <MapPin className="w-4 h-4" /> {formData.location}
                      </div>
                   </div>

                   <div className="flex flex-wrap gap-2 mb-8">
                     {aiCard.hashtags?.map((tag: string) => (
                       <span key={tag} className="text-[10px] font-bold bg-white/20 px-3 py-1 rounded-full">{tag}</span>
                     ))}
                   </div>

                   <button className="w-full bg-white text-blue-600 py-4 rounded-2xl font-bold text-lg pointer-events-none">
                      {aiCard.cta}
                   </button>
                </div>

                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 mb-8">
                   <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Copy-to-Go Social Content</p>
                   <p className="text-sm text-gray-600 leading-relaxed italic">"{aiCard.socialCaption}"</p>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <button onClick={() => setAiCard(null)} className="px-6 py-3 font-semibold text-gray-500 hover:text-gray-900 transition-colors">Start Over</button>
                  <button 
                    onClick={handleLaunch}
                    className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all"
                  >
                    Launch Campaign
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
