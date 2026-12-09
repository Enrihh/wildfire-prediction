import {
  polygonToCells,
  cellToLatLng,
  getHexagonAreaAvg,
  getHexagonEdgeLengthAvg,
  UNITS
} from 'h3-js';

import type { GridPoint, GridOptions, CountryGeoJSON } from './types/geotypes';

// Accepts a GeoJSON Feature or Geometry directly
export function generateGrid(
  feature: CountryGeoJSON,
  options: GridOptions
): GridPoint[] {
  const { resolution } = options;
  const geometry = feature.geometry ?? feature;

  if (!geometry?.coordinates) {
    throw new Error('Invalid GeoJSON geometry');
  }

  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const cells = polygons.flatMap((polygon) => polygonToCells(polygon, resolution, true));

  return cells.map((cell) => {
    const [lat, lng] = cellToLatLng(cell);
    return { id: cell, lat, lng };
  });
}

export function getGridInfo(resolution: number) {
  return {
    resolution,
    averageAreaKm2: getHexagonAreaAvg(resolution, UNITS.km2),
    averageEdgeLengthMeters: getHexagonEdgeLengthAvg(resolution, UNITS.m)
  };
}

// --- Execution ---

import { writeFile, readFile } from 'node:fs/promises';

const raw = await readFile('MNE.geojson', 'utf-8');
const geojson = JSON.parse(raw);
const options: GridOptions = { resolution: 9 }; // ~920k cells at res 10; res 8 is ~18k cells

const features = geojson.type === 'FeatureCollection' ? geojson.features : [geojson];

const gridPoints = features.flatMap((feature) => generateGrid(feature, options));


console.log(`Generated ${gridPoints.length} cells`, gridPoints.slice(0, 5));
console.log(getGridInfo(9))

try {
  await writeFile('coordinates.json', JSON.stringify(gridPoints));
  console.log('File saved!');
} catch (err) {
  console.error('Error writing file:', err);
}
