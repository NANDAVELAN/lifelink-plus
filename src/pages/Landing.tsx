import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Heart, Users, Shield, ArrowRight, Zap, MessageSquare, ClipboardList } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-white selection:bg-primary-100 selection:text-primary-900">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-xl border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-600/20 rotate-3">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-display font-bold tracking-tight text-slate-900">LifeLink<span className="text-primary-600">+</span></span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/login" className="text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors">Login</Link>
            <Link to="/register" className="bg-primary-600 text-white px-6 py-3 rounded-2xl text-sm font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-600/20 hover:scale-105 active:scale-95">
              Join the Mission
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-40 pb-24 px-6 sm:px-10">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 text-primary-700 mb-8 font-bold text-xs uppercase tracking-widest border border-primary-100 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-500"></span>
              </span>
              AI-Powered Community Impact
            </div>
            <h1 className="text-5xl sm:text-8xl font-display font-bold tracking-tighter text-slate-900 mb-8 leading-[0.95]">
              Connecting Hearts, <br />
              <span className="text-primary-600">Empowering Communities.</span>
            </h1>
            <p className="max-w-2xl mx-auto text-xl text-slate-500 mb-12 leading-relaxed font-medium">
              Report a community need in plain words. Gemini AI sorts it by category and urgency, verified NGOs take it on, and volunteers join the drives that fit their skills.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
              <Link to="/register" className="w-full sm:w-auto bg-slate-900 text-white px-10 py-5 rounded-2xl text-lg font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2 group shadow-2xl shadow-slate-200 hover:scale-105 active:scale-95">
                Get Started <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/register?role=ngo" className="w-full sm:w-auto bg-white text-slate-700 border-2 border-slate-100 px-10 py-5 rounded-2xl text-lg font-bold hover:bg-slate-50 transition-all hover:border-slate-200">
                Partner with LifeLink
              </Link>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4, duration: 1, ease: [0.23, 1, 0.32, 1] }}
            className="mt-20 relative"
          >
            <div className="absolute -inset-10 bg-gradient-to-r from-primary-100/50 to-accent-100/30 rounded-[3rem] blur-[80px] opacity-40 -z-10" />
            <div className="bg-white/80 backdrop-blur-xl rounded-[3rem] border border-slate-200/60 shadow-2xl p-6 sm:p-12 overflow-hidden">
               <div className="grid grid-cols-1 md:grid-cols-3 gap-12 sm:gap-6 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                  <StatCard label="Volunteers" value="Report & join" icon={<Users className="text-primary-600" />} />
                  <StatCard label="NGOs" value="Act & organise" icon={<Shield className="text-sky-600" />} />
                  <StatCard label="Admins" value="Verify & guide" icon={<Zap className="text-accent-600" />} />
               </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-32 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-6 sm:px-10">
          <div className="max-w-3xl mx-auto text-center mb-20">
            <h2 className="text-4xl sm:text-5xl font-display font-bold text-slate-900 mb-6 tracking-tight">How it works</h2>
            <p className="text-xl text-slate-500 font-medium leading-relaxed">From a single report to a finished drive, every step is tracked.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={<MessageSquare className="w-7 h-7 text-primary-600" />}
              title="AI triage"
              desc="Gemini turns a plain-language report into a title, category, urgency and the kind of NGO best placed to help. You check it before it is published."
            />
            <FeatureCard 
              icon={<Zap className="w-7 h-7 text-accent-600" />}
              title="Matched volunteering"
              desc="Volunteers list their skills and interests, and see the events that fit them best, with a match score that shows why."
            />
             <FeatureCard 
              icon={<ClipboardList className="w-7 h-7 text-sky-600" />}
              title="Tracked to the end"
              desc="Each case moves from reported to resolved, and the reporter is notified at every step. NGOs are verified by admins before they earn the badge."
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string, value: string, icon: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center p-6 text-center">
      <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center mb-4">
        {icon}
      </div>
      <div className="text-2xl font-bold text-gray-900 mb-1">{value}</div>
      <div className="text-sm font-medium text-gray-500 uppercase tracking-wider">{label}</div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="bg-white p-8 rounded-[1.5rem] border border-gray-100 hover:shadow-xl hover:shadow-gray-200/50 transition-all">
      <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-gray-900 mb-3">{title}</h3>
      <p className="text-gray-600 leading-relaxed">{desc}</p>
    </div>
  );
}
