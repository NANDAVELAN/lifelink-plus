// Pure helpers with no Firebase or React, so they can be unit tested (logic.test.ts).

import type { CaseStatus, EventDoc, NgoProfile, Urgency } from './types';

export const URGENCIES: Urgency[] = ['low', 'medium', 'high', 'critical'];
export const CATEGORIES = [
  'Animal Rescue', 'Medical', 'Disaster', 'Environment', 'Infrastructure', 'Social Support', 'Other',
] as const;

/** Statuses an NGO may move an assigned case to, in order. */
export const NGO_STATUS_FLOW: CaseStatus[] = ['assigned', 'ongoing', 'resolved'];

/** Only NGOs an admin has approved may take cases or launch events. firestore.rules enforces the same check. */
export function isApprovedNgo(ngo: Pick<NgoProfile, 'verified' | 'rejected'> | null): boolean {
  return ngo?.verified === true && !ngo.rejected;
}

export function todayISO(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function parseList(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()));
}

function words(text: string): Set<string> {
  return new Set(text.toLowerCase().match(/[a-z0-9]+/g)?.filter((w) => w.length > 2) ?? []);
}

/**
 * How well an event fits a volunteer: the share of their skills and interests that appear in the
 * event's text, from 0 to 100. Multi-word skills count when all their words appear.
 */
export function matchScore(event: Pick<EventDoc, 'title' | 'description' | 'generatedCard'>, keywords: string[]): number {
  const terms = keywords.map((k) => [...words(k)]).filter((t) => t.length > 0);
  if (terms.length === 0) return 0;
  const text = words(
    [event.title, event.description, event.generatedCard?.summary ?? '', ...(event.generatedCard?.hashtags ?? [])].join(' '),
  );
  const hits = terms.filter((t) => t.every((w) => text.has(w) || text.has(w.replace(/s$/, '')))).length;
  return Math.round((hits / terms.length) * 100);
}

export function spotsLeft(event: Pick<EventDoc, 'requiredVolunteers' | 'joinedUsers'>): number {
  return Math.max(0, event.requiredVolunteers - (event.joinedUsers?.length ?? 0));
}

export function isPast(event: Pick<EventDoc, 'date'>, today = todayISO()): boolean {
  return event.date < today;
}

/** Badges for events joined. Returns the next badge and progress toward it. */
export const BADGES = [
  { name: 'First Step', events: 1 },
  { name: 'Helping Hand', events: 5 },
  { name: 'Community Hero', events: 10 },
  { name: 'Changemaker', events: 25 },
];

export function badgeProgress(eventsJoined: number) {
  const earned = BADGES.filter((b) => eventsJoined >= b.events);
  const next = BADGES.find((b) => eventsJoined < b.events) ?? null;
  const prev = earned.at(-1)?.events ?? 0;
  const percent = next ? Math.round(((eventsJoined - prev) / (next.events - prev)) * 100) : 100;
  return { earned: earned.map((b) => b.name), next, remaining: next ? next.events - eventsJoined : 0, percent };
}

export function resolutionRate(resolved: number, total: number): string {
  return total === 0 ? '—' : `${Math.round((resolved / total) * 100)}%`;
}

export function countBy<T>(items: T[], key: (item: T) => string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const item of items) out[key(item)] = (out[key(item)] ?? 0) + 1;
  return out;
}

/** Validates a new event before it is saved. Returns an error message or null. */
export function validateEvent(form: { title: string; description: string; date: string; location: string; requiredVolunteers: number }, today = todayISO()): string | null {
  if (!form.title.trim()) return 'Give the drive a title.';
  if (!form.description.trim()) return 'Describe the drive.';
  if (!form.location.trim()) return 'Add a location.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) return 'Pick a date.';
  if (form.date < today) return 'The date cannot be in the past.';
  if (!Number.isInteger(form.requiredVolunteers) || form.requiredVolunteers < 1 || form.requiredVolunteers > 1000)
    return 'Volunteers needed must be between 1 and 1000.';
  return null;
}
