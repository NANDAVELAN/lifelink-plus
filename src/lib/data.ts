// Firestore reads and writes shared by several pages.

import {
  addDoc, arrayRemove, arrayUnion, collection, doc, getDocs, orderBy, query, serverTimestamp, updateDoc, where,
} from 'firebase/firestore';
import { db } from './firebase';
import type { CaseDoc, CaseStatus, EventDoc } from './types';

export async function notify(userId: string, title: string, message: string, type: string, link?: string) {
  try {
    await addDoc(collection(db, 'notifications'), {
      userId, title, message, type, read: false, createdAt: serverTimestamp(), ...(link ? { link } : {}),
    });
  } catch (error) {
    // A missed notification should never block the action that caused it.
    console.error('Notification failed:', error);
  }
}

export async function acceptCase(c: CaseDoc, ngoUid: string, ngoName: string) {
  await updateDoc(doc(db, 'cases', c.id), { assignedNgo: ngoUid, status: 'assigned', updatedAt: serverTimestamp() });
  await notify(c.createdBy, 'Your report was taken on', `${ngoName} is now handling "${c.title}".`, 'case', '/cases');
}

export async function setCaseStatus(c: CaseDoc, status: CaseStatus) {
  await updateDoc(doc(db, 'cases', c.id), { status, updatedAt: serverTimestamp() });
  await notify(c.createdBy, 'Update on your report', `"${c.title}" is now ${status}.`, 'case', '/cases');
}

export async function joinEvent(eventId: string, uid: string) {
  await updateDoc(doc(db, 'events', eventId), { joinedUsers: arrayUnion(uid) });
}

export async function leaveEvent(eventId: string, uid: string) {
  await updateDoc(doc(db, 'events', eventId), { joinedUsers: arrayRemove(uid) });
}

export async function cancelEvent(event: EventDoc) {
  await updateDoc(doc(db, 'events', event.id), { status: 'cancelled' });
  await Promise.all(event.joinedUsers.map((uid) =>
    notify(uid, 'Event cancelled', `"${event.title}" on ${event.date} was cancelled.`, 'event', '/events')));
}

export async function eventsJoinedBy(uid: string): Promise<EventDoc[]> {
  const snap = await getDocs(query(collection(db, 'events'), where('joinedUsers', 'array-contains', uid), orderBy('date', 'asc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as EventDoc);
}

export async function upcomingEvents(fromDate: string): Promise<EventDoc[]> {
  const snap = await getDocs(query(collection(db, 'events'), where('date', '>=', fromDate), orderBy('date', 'asc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as EventDoc).filter((e) => e.status === 'upcoming');
}

export function friendlyError(error: unknown): string {
  const code = (error as { code?: string })?.code;
  if (code === 'permission-denied') return "You don't have permission to do that.";
  if (code === 'failed-precondition') return 'The database is still building an index. Try again in a few minutes.';
  if (code === 'unavailable') return 'No connection. Check your internet and try again.';
  return (error as Error)?.message || 'Something went wrong. Please try again.';
}
