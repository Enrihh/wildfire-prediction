import type {
  Feature,
} from 'geojson';

// Входная геометрия страны
export type CountryGeoJSON = Feature;

// Координаты центра ячейки
export interface GridPoint {
  id: string;
  lat: number;
  lng: number;
}

// Настройки генерации сетки
export interface GridOptions {
  resolution: number;
}
