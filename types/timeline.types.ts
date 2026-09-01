/**
 * OLHO Gestão Rural — Operational Timeline & Audit Feed Domain Types
 */

export type TimelineEventType =
  | 'financial_entry'
  | 'animal_registered'
  | 'animal_status_changed'
  | 'document_created'
  | 'document_expiring'
  | 'weather_alert'
  | 'system_action';

export interface TimelineEvent {
  id: string;
  farm_id: string;
  event_type: TimelineEventType;
  title: string;
  description: string;
  timestamp: string;
  actor_name?: string;
  actor_id?: string;
  entity_id?: string;
  entity_type?: 'financial_entry' | 'animal' | 'document' | 'farm';
  amount?: number;
  metadata?: Record<string, unknown>;
  icon_name?: string;
  badge_color?: string;
}

export interface TimelineFilter {
  eventType?: TimelineEventType | 'all';
  startDate?: string;
  endDate?: string;
  searchTerm?: string;
}
