export type WorkshopStatus = 'open' | 'busy' | 'closed' | 'emergency_only';

export interface Workshop {
  id: string;
  nombre: string;
  direccion: string;
  barrio: string;
  ciudad: string;
  lat: number;
  lng: number;
  telefono: string | null;
  whatsapp: string | null;
  horario: string | null;
  especialidades: string[];
  servicios: string[];
  rating: number;
  num_reviews: number;
  is_active: boolean;
  current_status: WorkshopStatus;
  last_seen_at: string; // ISO timestamp
  notes: string | null;
  owner_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkshopUpdate {
  id: string;
  current_status?: WorkshopStatus;
  lat?: number;
  lng?: number;
  notes?: string | null;
  last_seen_at?: string;
}

export type ReportType = 'closed' | 'wrong_location' | 'wrong_info' | 'not_responding' | 'other';
