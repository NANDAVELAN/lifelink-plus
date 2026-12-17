import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { collection, doc, limit, onSnapshot, orderBy, query, where, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { cn, formatDate } from '../lib/utils';
import type { NotificationDoc } from '../lib/types';

export default function NotificationBell() {
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationDoc[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'notifications'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'), limit(15));
    return onSnapshot(q, (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as NotificationDoc)),
      (error) => console.error('Could not load notifications:', error));
  }, [user]);

  useEffect(() => {
    const close = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const unread = items.filter((n) => !n.read);

  const toggle = async () => {
    setOpen(!open);
    if (!open && unread.length) {
      const batch = writeBatch(db);
      unread.forEach((n) => batch.update(doc(db, 'notifications', n.id), { read: true }));
      await batch.commit().catch((e) => console.error(e));
    }
  };

  return (
    <div className="relative" ref={box}>
      <button
        onClick={toggle}
        aria-label={unread.length ? `${unread.length} unread notifications` : 'Notifications'}
        className="p-2.5 text-slate-400 hover:text-slate-900 transition-all relative hover:bg-slate-100 rounded-xl group"
      >
        <Bell className="w-6 h-6 group-hover:rotate-12" />
        {unread.length > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 bg-accent-600 text-white text-[10px] font-bold rounded-full border-2 border-white flex items-center justify-center">
            {unread.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-3xl shadow-2xl border border-slate-100 z-50 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 font-display font-bold text-slate-900">Notifications</div>
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-50">
            {items.length === 0 && <p className="p-8 text-center text-sm text-slate-400">You're all caught up.</p>}
            {items.map((n) => {
              const body = (
                <div className={cn('px-6 py-4 hover:bg-slate-50 transition-colors', !n.read && 'bg-primary-50/40')}>
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <p className="text-sm text-slate-500 mt-0.5">{n.message}</p>
                  {n.createdAt && <p className="text-[11px] text-slate-400 mt-1">{formatDate(n.createdAt.toDate())}</p>}
                </div>
              );
              return n.link ? <Link key={n.id} to={n.link} onClick={() => setOpen(false)} className="block">{body}</Link> : <div key={n.id}>{body}</div>;
            })}
          </div>
        </div>
      )}
    </div>
  );
}
