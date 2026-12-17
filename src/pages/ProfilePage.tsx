import React, { useEffect, useState } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { CheckCircle } from 'lucide-react';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { parseList } from '../lib/logic';
import { friendlyError } from '../lib/data';
import { ErrorBanner } from './VolunteerDashboard';
import type { NgoProfile } from '../lib/types';

export default function ProfilePage() {
  const { user, profile, role } = useAuth();
  const [form, setForm] = useState({ name: '', phone: '', location: '', skills: '', interests: '', availability: '' });
  const [ngo, setNgo] = useState<NgoProfile | null>(null);
  const [ngoForm, setNgoForm] = useState({ about: '', contact: '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile) return;
    setForm({
      name: profile.name ?? '',
      phone: profile.phone ?? '',
      location: profile.location ?? '',
      skills: (profile.skills ?? []).join(', '),
      interests: (profile.interests ?? []).join(', '),
      availability: profile.availability ?? '',
    });
  }, [profile]);

  useEffect(() => {
    if (role !== 'ngo' || !user) return;
    getDoc(doc(db, 'ngos', user.uid)).then((snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as NgoProfile;
      setNgo(data);
      setNgoForm({ about: data.about ?? '', contact: data.contact ?? '' });
    }).catch((e) => setError(friendlyError(e)));
  }, [role, user]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaved(false);
    if (!form.name.trim()) return setError('Your name cannot be empty.');
    if (form.phone && !/^\+?[\d\s-]{7,20}$/.test(form.phone)) return setError('Enter a valid phone number.');
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user!.uid), {
        name: form.name.trim(),
        phone: form.phone.trim(),
        location: form.location.trim(),
        skills: parseList(form.skills),
        interests: parseList(form.interests),
        availability: form.availability.trim(),
      });
      if (role === 'ngo') {
        await updateDoc(doc(db, 'ngos', user!.uid), {
          orgName: form.name.trim(),
          about: ngoForm.about.trim(),
          contact: ngoForm.contact.trim(),
        });
      }
      setSaved(true);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full p-4 bg-slate-50 rounded-2xl outline-none border-2 border-transparent focus:border-primary-600 focus:bg-white transition-all font-medium text-slate-900';

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      <div>
        <h1 className="text-4xl font-display font-bold text-slate-900 tracking-tight mb-2">Your profile</h1>
        <p className="text-slate-500 font-medium">{profile?.email} · <span className="capitalize">{role === 'ngo' ? 'NGO' : role}</span>
          {role === 'ngo' && ngo && <> · {ngo.verified ? 'Verified' : ngo.rejected ? 'Not approved' : 'Awaiting verification'}</>}
        </p>
      </div>

      {error && <ErrorBanner message={error} onClose={() => setError('')} />}

      <form onSubmit={save} className="bg-white rounded-[2.5rem] border border-slate-200/60 p-8 sm:p-10 space-y-6 shadow-sm">
        <Field label={role === 'ngo' ? 'Organisation name' : 'Full name'}>
          <input className={input} maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-6">
          <Field label="Phone"><input className={input} type="tel" maxLength={20} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Location"><input className={input} maxLength={120} placeholder="City or area" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
        </div>
        {role === 'ngo' ? (
          <>
            <Field label="About your organisation"><textarea className={`${input} h-28 resize-none`} maxLength={400} value={ngoForm.about} onChange={(e) => setNgoForm({ ...ngoForm, about: e.target.value })} /></Field>
            <Field label="Public contact (email or phone)"><input className={input} maxLength={120} value={ngoForm.contact} onChange={(e) => setNgoForm({ ...ngoForm, contact: e.target.value })} /></Field>
          </>
        ) : (
          <>
            <Field label="Skills" hint="Comma separated, for example: first aid, teaching, driving. Used to recommend events.">
              <input className={input} maxLength={300} value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
            </Field>
            <Field label="Interests" hint="Comma separated, for example: animals, environment, elderly care.">
              <input className={input} maxLength={300} value={form.interests} onChange={(e) => setForm({ ...form, interests: e.target.value })} />
            </Field>
            <Field label="Availability"><input className={input} maxLength={100} placeholder="For example: weekends" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} /></Field>
          </>
        )}
        <div className="flex items-center gap-4 pt-2">
          <button type="submit" disabled={saving} className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-bold hover:bg-slate-800 disabled:opacity-50 transition-all">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          {saved && <span className="text-emerald-600 font-bold text-sm flex items-center gap-2"><CheckCircle className="w-4 h-4" /> Saved</span>}
        </div>
      </form>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">{label}</span>
      {children}
      {hint && <span className="block text-xs text-slate-400 mt-2">{hint}</span>}
    </label>
  );
}
