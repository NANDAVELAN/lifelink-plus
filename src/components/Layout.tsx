import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { 
  LayoutDashboard, 
  ClipboardList, 
  Calendar, 
  User, 
  Settings, 
  LogOut, 
  Bell, 
  Menu, 
  X, 
  Heart,
  PlusCircle,
  Megaphone,
  Briefcase
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function Layout() {
  const { role, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut(auth);
    navigate('/');
  };

  const menuItems = [
    { 
      label: 'Dashboard', 
      icon: LayoutDashboard, 
      path: `/dashboard/${role}`,
      show: !!role 
    },
    { 
      label: 'Cases', 
      icon: ClipboardList, 
      path: '/cases',
      show: true 
    },
    { 
      label: 'Events', 
      icon: Calendar, 
      path: '/events',
      show: true 
    },
    { 
      label: 'My Impact', 
      icon: Briefcase, 
      path: '/impact',
      show: role === 'volunteer' 
    },
    { 
      label: 'Campaigns', 
      icon: Megaphone, 
      path: '/campaigns',
      show: role === 'ngo' 
    },
    { 
      label: 'Profile', 
      icon: User, 
      path: '/profile',
      show: true 
    },
  ];

  return (
    <div className="flex bg-slate-50 min-h-screen font-sans selection:bg-primary-100 selection:text-primary-700">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col w-72 bg-white border-r border-slate-200/60 font-medium">
        <div className="p-8 flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-600/20 rotate-3">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-display font-bold tracking-tight text-slate-900">LifeLink<span className="text-primary-600">+</span></span>
        </div>

        <nav className="flex-1 px-4 space-y-1.5 mt-2">
          {menuItems.filter(item => item.show).map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-5 py-3.5 rounded-2xl transition-all duration-200 group relative",
                location.pathname === item.path
                  ? "bg-primary-50 text-primary-600"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              {location.pathname === item.path && (
                <motion.div 
                  layoutId="activeSide"
                  className="absolute left-0 w-1 h-6 bg-primary-600 rounded-r-full"
                />
              )}
              <item.icon className={cn(
                "w-5 h-5 transition-transform group-hover:scale-110",
                location.pathname === item.path ? "text-primary-600" : "text-slate-400"
              )} />
              <span className="font-semibold tracking-tight">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-6">
          <div className="p-5 bg-slate-50 rounded-3xl border border-slate-100 mb-6">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Community Hub</p>
            <p className="text-sm text-slate-600 leading-relaxed font-medium">Join our global network of change makers.</p>
          </div>
          
          <button 
            onClick={handleSignOut}
            className="flex items-center gap-3 w-full px-5 py-4 rounded-2xl text-slate-500 hover:bg-accent-50 hover:text-accent-600 transition-all font-bold border border-transparent hover:border-accent-100"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white/70 backdrop-blur-xl border-b border-slate-200/60">
          <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
            <button 
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-xl"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="hidden lg:block">
              <h2 className="text-xl font-display font-bold text-slate-900 capitalize tracking-tight">
                {location.pathname.split('/').pop()?.replace('-', ' ') || 'Overview'}
              </h2>
            </div>

            <div className="flex items-center gap-5">
              <button className="p-2.5 text-slate-400 hover:text-slate-900 transition-all relative hover:bg-slate-100 rounded-xl group">
                <Bell className="w-6 h-6 group-hover:rotate-12" />
                <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-accent-600 rounded-full border-2 border-white" />
              </button>
              
              <div className="flex items-center gap-4 pl-5 border-l border-slate-200">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold text-slate-900 leading-none mb-1.5">{user?.displayName || 'User'}</p>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {role}
                  </span>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-primary-600 to-primary-400 flex items-center justify-center text-white font-bold border-2 border-white shadow-md transform hover:rotate-3 transition-transform cursor-pointer">
                  {user?.displayName ? user.displayName[0] : (user?.email ? user.email[0] : 'U').toUpperCase()}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-slate-50/50">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-10">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            >
              <Outlet />
            </motion.div>
          </div>
        </main>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setIsMobileMenuOpen(false)}
               className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden" 
            />
            <motion.aside 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-80 bg-white z-50 lg:hidden shadow-2xl flex flex-col"
            >
              <div className="p-8 flex items-center justify-between border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-600/20">
                    <Heart className="w-5 h-5" />
                  </div>
                  <span className="text-xl font-display font-bold tracking-tight text-slate-900">LifeLink<span className="text-primary-600">+</span></span>
                </div>
                <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-slate-400 hover:bg-slate-50 rounded-xl">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <nav className="flex-1 p-6 space-y-2">
                {menuItems.filter(item => item.show).map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-5 py-4 rounded-2xl transition-all",
                      location.pathname === item.path
                        ? "bg-primary-50 text-primary-600"
                        : "text-slate-500 hover:bg-slate-50"
                    )}
                  >
                    <item.icon className="w-6 h-6" />
                    <span className="font-bold tracking-tight">{item.label}</span>
                  </Link>
                ))}
              </nav>

              <div className="p-6 border-t border-slate-100">
                <button 
                  onClick={handleSignOut}
                  className="flex items-center gap-3 w-full px-5 py-4 rounded-2xl text-slate-500 hover:bg-accent-50 hover:text-accent-600 transition-all font-bold"
                >
                  <LogOut className="w-6 h-6" />
                  Sign Out
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
