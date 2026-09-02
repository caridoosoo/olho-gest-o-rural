export const FARM_AREA_TYPES = ['curral', 'lavoura', 'pastagem', 'reserva', 'sede', 'estrada', 'agua', 'outro'] as const;

export type FarmAreaType = (typeof FARM_AREA_TYPES)[number];
export type GeoPoint = [number, number];

export interface FarmAreaGeometry {
  type: 'Polygon';
  coordinates: [GeoPoint[]];
}

export interface FarmArea {
  id: string;
  farm_id: string;
  name: string;
  area_type: FarmAreaType;
  crop: string | null;
  notes: string | null;
  color: string;
  geometry: FarmAreaGeometry;
  created_by: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SaveFarmAreaDTO {
  id?: string;
  farmId: string;
  name: string;
  areaType: FarmAreaType;
  crop?: string | null;
  notes?: string | null;
  color: string;
  geometry: FarmAreaGeometry;
}
