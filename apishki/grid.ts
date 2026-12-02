import fs from 'node:fs/promises';
import {
  polygonToCells,
  cellToLatLng,
  getHexagonAreaAvg,
  getHexagonEdgeLengthAvg,
  UNITS
} from 'h3-js';

import type { GridPoint, GridOptions } from './types/geotypes';

// Accepts a GeoJSON Feature or Geometry directly
export function generateGrid(
  featureOrGeometry: any,
  options: GridOptions
): GridPoint[] {
  const { resolution } = options;
  const geometry = featureOrGeometry.geometry ?? featureOrGeometry;

  if (!geometry || !geometry.coordinates) {
    throw new Error('Invalid GeoJSON geometry');
  }

  let cells: string[] = [];

  if (geometry.type === 'Polygon') {
    cells = polygonToCells(geometry.coordinates, resolution, true);
  } else if (geometry.type === 'MultiPolygon') {
    for (const polygonCoords of geometry.coordinates) {
      cells.push(...polygonToCells(polygonCoords, resolution, true));
    }
  } else {
    throw new Error(`Unsupported geometry type: ${geometry.type}`);
  }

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
const raw = await fs.readFile('MNE.geojson', 'utf-8');
const geojson = JSON.parse(raw);
const options: GridOptions = { resolution: 9 }; // ~920k cells at res 10; res 8 is ~18k cells

const features = geojson.type === 'FeatureCollection' ? geojson.features : [geojson];
const gridPoints: GridPoint[] = [];

for (const feature of features) {
  gridPoints.push(...generateGrid(feature, options));
}

console.log(`Generated ${gridPoints.length} cells`, gridPoints.slice(0, 5));
console.log(getGridInfo(9))

import { writeFile } from 'node:fs/promises';
try {
  await writeFile('coordinates.json', JSON.stringify(gridPoints));
  console.log('File saved!');
} catch (err) {
  console.error('Error writing file:', err);
}
