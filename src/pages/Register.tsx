import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, type User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { authMessage } from './Login';
import { motion } from 'motion/react';
import { Heart, Mail, Lock, User, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';

// Admins are not self-registered: promote a user in the Firebase console (see README).
type Role = 'volunteer' | 'ngo';

export default function Register() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, role: existingRole } = useAuth();
  const [role, setRole] = useState<Role>(params.get('role') === 'ngo' ? 'ngo' : 'volunteer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Signed in (with Google) but no profile yet: only the name and role are needed.
  const finishing = !!user && !existingRole;

  useEffect(() => {
    if (user && existingRole) navigate(`/dashboard/${existingRole}`, { replace: true });
  }, [user, existingRole, navigate]);

  const createProfile = async (account: FirebaseUser, displayName: string) => {
    await setDoc(doc(db, 'users', account.uid), {
      uid: account.uid,
      name: displayName,
      email: account.email,
      role,
      skills: [],
      interests: [],
      createdAt: serverTimestamp(),
    });
    if (role === 'ngo') {
      await setDoc(doc(db, 'ngos', account.uid), {
        uid: account.uid,
        orgName: displayName,
        about: '',
        contact: account.email,
        verified: false,
        createdAt: serverTimestamp(),
      });
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    try {
      setLoading(true);
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      const existing = await getDoc(doc(db, 'users', result.user.uid));
      if (existing.exists()) {
        // Already registered: keep their role.
        navigate(`/dashboard/${existing.data().role}`);
        return;
      }
      await createProfile(result.user, result.user.displayName || name || 'New member');
      navigate(`/dashboard/${role}`);
    } catch (err: any) {
      setError(authMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!finishing && password.length < 6) return setError('Use a password of at least 6 characters.');
    setLoading(true);
    try {
      const account = finishing ? user! : (await createUserWithEmailAndPassword(auth, email, password)).user;
      await createProfile(account, name.trim());
      navigate(`/dashboard/${role}`);
    } catch (err: any) {
      setError(authMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 selection:bg-primary-100 selection:text-primary-900">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
        className="max-w-md w-full bg-white rounded-[3rem] shadow-2xl shadow-slate-200/50 p-10 border border-slate-100 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary-50 rounded-bl-[5rem] -mr-16 -mt-16" />
        
        <div className="text-center mb-10 relative">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary-50 rounded-2xl mb-6 text-primary-600 shadow-inner">
            <Heart className="w-8 h-8 rotate-3" />
          </div>
          <h2 className="text-3xl font-display font-bold text-slate-900 tracking-tight">Join LifeLink+</h2>
          <p className="text-slate-500 mt-2 font-medium">Empower your community today.</p>
        </div>

        {/* Role Selection */}
        <div className="grid grid-cols-2 gap-3 mb-10 relative">
          {(['volunteer', 'ngo'] as Role[]).map((r) => (
            <button
              type="button"
              key={r}
              onClick={() => setRole(r)}
              className={cn(
                "py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.15em] transition-all border",
                role === r 
                  ? "bg-slate-900 text-white border-slate-900 shadow-lg shadow-slate-200 scale-105" 
                  : "bg-white text-slate-500 border-slate-100 hover:border-primary-200 hover:bg-primary-50/30"
              )}
            >
              {r === 'ngo' ? 'NGO' : 'Volunteer'}
            </button>
          ))}
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="mb-8 p-4 bg-accent-50 border border-accent-100 text-accent-600 text-xs font-bold uppercase tracking-widest rounded-2xl flex items-center gap-3"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" /> {error}
          </motion.div>
        )}

        <form onSubmit={handleRegister} className="space-y-4 relative">
          <div className="relative group">
            <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-primary-500 transition-colors" />
            <input
              type="text"
              required
              placeholder={role === 'ngo' ? "Organization Name" : "Full Name"}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full pl-14 pr-6 py-4.5 bg-slate-50 border-2 border-transparent focus:border-primary-600 focus:bg-white rounded-[1.25rem] outline-none transition-all text-slate-900 font-bold"
            />
          </div>
          {!finishing && (
            <>
          <div className="relative group">
            <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-primary-500 transition-colors" />
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-14 pr-6 py-4.5 bg-slate-50 border-2 border-transparent focus:border-primary-600 focus:bg-white rounded-[1.25rem] outline-none transition-all text-slate-900 font-bold"
            />
          </div>
          <div className="relative group">
            <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-primary-500 transition-colors" />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-14 pr-6 py-4.5 bg-slate-50 border-2 border-transparent focus:border-primary-600 focus:bg-white rounded-[1.25rem] outline-none transition-all text-slate-900 font-bold"
            />
          </div>
          
            </>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 text-white py-5 rounded-[1.5rem] font-bold text-lg hover:bg-slate-800 disabled:opacity-50 transition-all shadow-xl shadow-slate-200 mt-6 hover:scale-[1.02] active:scale-[0.98]"
          >
            {loading ? 'Saving…' : finishing ? 'Finish sign-up' : 'Create account'}
          </button>
        </form>

        <div className="relative my-10">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
          <div className="relative flex justify-center text-xs uppercase tracking-widest font-black italic"><span className="px-4 bg-white text-slate-400">Secure Protocol</span></div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="w-full border-2 border-slate-100 rounded-[1.5rem] py-5 font-bold flex items-center justify-center gap-4 hover:bg-slate-50 transition-all text-slate-700 hover:border-slate-200 shadow-sm"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6" />
          Google Account
        </button>

        <p className="text-center mt-10 text-slate-500 text-sm font-bold">
          Already a partner? <Link to="/login" className="text-primary-600 hover:text-primary-700 underline decoration-2 underline-offset-4">Sign in here</Link>
        </p>
      </motion.div>
    </div>
  );
}
