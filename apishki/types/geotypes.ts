import type {
  Feature,
  Polygon,
  MultiPolygon
} from 'geojson';

// Входная геометрия страны
export type CountryGeoJSON = Feature<Polygon | MultiPolygon>;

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
