import type { Timestamp } from 'firebase/firestore';

export type Role = 'volunteer' | 'ngo' | 'admin';
export type Urgency = 'low' | 'medium' | 'high' | 'critical';
export type CaseStatus = 'reported' | 'assigned' | 'ongoing' | 'resolved' | 'closed';
export type EventStatus = 'upcoming' | 'cancelled' | 'completed';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  location?: string;
  skills?: string[];
  interests?: string[];
  availability?: string;
  createdAt?: Timestamp;
}

export interface NgoProfile {
  uid: string;
  orgName: string;
  about?: string;
  contact?: string;
  verified: boolean;
  rejected?: boolean;
  createdAt?: Timestamp;
}

export interface CaseDoc {
  id: string;
  title: string;
  description?: string;
  category: string;
  urgency: Urgency;
  summary: string;
  suggestedNgoType?: string;
  tags?: string[];
  location?: { label: string };
  status: CaseStatus;
  createdBy: string;
  assignedNgo?: string | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CampaignCard {
  title: string;
  summary: string;
  cta: string;
  hashtags: string[];
  posterCopy: string;
  socialCaption: string;
}

export interface EventDoc {
  id: string;
  ngoId: string;
  ngoName?: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  location: string;
  requiredVolunteers: number;
  joinedUsers: string[];
  generatedCard?: CampaignCard | null;
  status: EventStatus;
  createdAt?: Timestamp;
}

export interface NotificationDoc {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  link?: string;
  read: boolean;
  createdAt?: Timestamp;
}

export interface CaseClassification {
  title: string;
  category: string;
  urgency: Urgency;
  summary: string;
  suggestedNgoType: string;
  tags: string[];
}
