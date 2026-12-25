import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchWeatherApi } from 'openmeteo';

interface CoordinatePoint {
  id: string;
  lat: number;
  lng: number;
}

type VariableSeries = {
  valuesArray: () => Float32Array | null;
};

type SeriesContainer = {
  time: () => bigint | number;
  timeEnd: () => bigint | number;
  interval: () => number;
  variables: (index: number) => VariableSeries | null;
};

// Сколько координат/запросов берём за один запуск (для теста ставим 5)
const MAX_POINTS_PER_RUN = 5;
// Небольшая задержка между запросами (мс), чтобы беречь лимиты API
const DELAY_BETWEEN_REQUESTS_MS = 300;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function parseSeries(
  container: SeriesContainer,
  utcOffsetSeconds: number,
  names: readonly string[],
) {
  const startSec = Number(container.time());
  const endSec = Number(container.timeEnd());
  const intervalSec = container.interval();
  const count = Math.max(0, Math.floor((endSec - startSec) / intervalSec));

  const time = Array.from(
    { length: count },
    (_, i) => new Date((startSec + i * intervalSec + utcOffsetSeconds) * 1000),
  );

  const result: Record<string, Date[] | number[]> = { time };

  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    const raw = container.variables(i)?.valuesArray() ?? null;
    result[name] = raw ? Array.from(raw) : [];
  }

  return result;
}

const coordinatesPath = path.join(projectRoot, 'coordinates.json');
const rawCoordinates = await fs.readFile(coordinatesPath, 'utf-8');
const allCoordinates: CoordinatePoint[] = JSON.parse(rawCoordinates);

// Берём только тестовую порцию точек
const batch = allCoordinates.slice(0, MAX_POINTS_PER_RUN);

const url = 'https://archive-api.open-meteo.com/v1/archive';
const hourlyVars = [
  'temperature_2m',
  'relative_humidity_2m',
  'dew_point_2m',
  'precipitation',
  'rain',
  'snowfall',
  'cloud_cover',
  'cloud_cover_low',
  'cloud_cover_mid',
  'cloud_cover_high',
  'wind_speed_10m',
  'wind_direction_10m',
  'wind_gusts_10m',
  'vapour_pressure_deficit',
  'soil_temperature_0_to_7cm',
  'soil_moisture_0_to_7cm',
  'is_day',
  'weather_code',
  'temperature_2m_spread',
  'precipitation_spread',
  'snowfall_spread',
  'wind_speed_10m_spread',
  'wind_direction_10m_spread',
  'soil_temperature_0_to_7cm_spread',
  'cloud_cover_low_spread',
  'cloud_cover_mid_spread',
  'cloud_cover_high_spread',
  'soil_moisture_0_to_7cm_spread',
  'surface_pressure',
  'et0_fao_evapotranspiration',
  'snow_depth',
  'dew_point_2m_spread',
] as const;

const dailyVars = ['sunshine_duration', 'weather_code'] as const;

const results = [];

for (const [index, point] of batch.entries()) {
  const params = {
    latitude: point.lat,
    longitude: point.lng,
    start_date: '1990-01-01',
    end_date: '1991-01-01',
    daily: [...dailyVars],
    hourly: [...hourlyVars],
  };

  const responses = await fetchWeatherApi(url, params);
  const response = responses[0];

  const latitude = response.latitude();
  const longitude = response.longitude();
  const elevation = response.elevation();
  const utcOffsetSeconds = response.utcOffsetSeconds();

  console.log(
    `\n[${index + 1}/${batch.length}] H3 id: ${point.id}`,
    `\nCoordinates: ${Math.abs(latitude)}°${latitude < 0 ? 'S' : 'N'} ${Math.abs(longitude)}°${longitude < 0 ? 'W' : 'E'}`,
    `\nElevation: ${elevation}m asl`,
    `\nTimezone difference to GMT+0: ${utcOffsetSeconds}s`,
  );

  const hourly = response.hourly();
  const daily = response.daily();

  const weatherData = {
    h3Id: point.id,
    requestedCoords: { lat: point.lat, lng: point.lng },
    resolvedCoords: { lat: latitude, lng: longitude },
    elevation,
    utcOffsetSeconds,
    hourly: hourly ? parseSeries(hourly, utcOffsetSeconds, hourlyVars) : null,
    daily: daily ? parseSeries(daily, utcOffsetSeconds, dailyVars) : null,
  };

  results.push(weatherData);

  if (index < batch.length - 1) {
    await sleep(DELAY_BETWEEN_REQUESTS_MS);
  }
}

const outDir = path.join(projectRoot, 'datasets');
await fs.mkdir(outDir, { recursive: true });
const outFile = path.join(outDir, 'openmeteo_historical_test.json');
await fs.writeFile(outFile, JSON.stringify(results, null, 2), 'utf-8');
console.log(`\nSaved ${results.length} points to ${outFile}`);
