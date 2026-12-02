import { fetchWeatherApi } from "openmeteo";

const params = {
	latitude: 52.52,
	longitude: 13.41,
	start_date: "1990-01-01",
	end_date: "1991-01-01",
	daily: ["sunshine_duration", "weather_code"],
	hourly: ["temperature_2m", "relative_humidity_2m", "dew_point_2m", "precipitation", "rain", "snowfall", "cloud_cover", "cloud_cover_low", "cloud_cover_mid", "cloud_cover_high", "wind_speed_10m", "wind_direction_10m", "wind_gusts_10m", "vapour_pressure_deficit", "soil_temperature_0_to_7cm", "soil_moisture_0_to_7cm", "is_day", "weather_code", "temperature_2m_spread", "precipitation_spread", "snowfall_spread", "wind_speed_10m_spread", "wind_direction_10m_spread", "soil_temperature_0_to_7cm_spread", "cloud_cover_low_spread", "cloud_cover_mid_spread", "cloud_cover_high_spread", "soil_moisture_0_to_7cm_spread", "surface_pressure", "et0_fao_evapotranspiration", "snow_depth", "dew_point_2m_spread"],
};
const url = "https://archive-api.open-meteo.com/v1/archive";
const responses = await fetchWeatherApi(url, params);

// Process first location. Add a for-loop for multiple locations or weather models
const response = responses[0];

// Attributes for timezone and location
const latitude = response.latitude();
const longitude = response.longitude();
const elevation = response.elevation();
const utcOffsetSeconds = response.utcOffsetSeconds();

console.log(
	`\nCoordinates: ${Math.abs(latitude)}°${latitude < 0 ? 'S' : 'N'} ${Math.abs(longitude)}°${longitude < 0 ? 'W' : 'E'}`,
	`\nElevation: ${elevation}m asl`,
	`\nTimezone difference to GMT+0: ${utcOffsetSeconds}s`,
);

const hourly = response.hourly()!;
const daily = response.daily()!;

// Note: The order of weather variables in the URL query and the indices below need to match!
const weatherData = {
	hourly: {
		time: Array.from(
			{ length: (Number(hourly.timeEnd()) - Number(hourly.time())) / hourly.interval() }, 
			(_ , i) => new Date((Number(hourly.time()) + i * hourly.interval() + utcOffsetSeconds) * 1000)
		),
		temperature_2m: hourly.variables(0)!.valuesArray(),
		relative_humidity_2m: hourly.variables(1)!.valuesArray(),
		dew_point_2m: hourly.variables(2)!.valuesArray(),
		precipitation: hourly.variables(3)!.valuesArray(),
		rain: hourly.variables(4)!.valuesArray(),
		snowfall: hourly.variables(5)!.valuesArray(),
		cloud_cover: hourly.variables(6)!.valuesArray(),
		cloud_cover_low: hourly.variables(7)!.valuesArray(),
		cloud_cover_mid: hourly.variables(8)!.valuesArray(),
		cloud_cover_high: hourly.variables(9)!.valuesArray(),
		wind_speed_10m: hourly.variables(10)!.valuesArray(),
		wind_direction_10m: hourly.variables(11)!.valuesArray(),
		wind_gusts_10m: hourly.variables(12)!.valuesArray(),
		vapour_pressure_deficit: hourly.variables(13)!.valuesArray(),
		soil_temperature_0_to_7cm: hourly.variables(14)!.valuesArray(),
		soil_moisture_0_to_7cm: hourly.variables(15)!.valuesArray(),
		is_day: hourly.variables(16)!.valuesArray(),
		weather_code: hourly.variables(17)!.valuesArray(),
		temperature_2m_spread: hourly.variables(18)!.valuesArray(),
		precipitation_spread: hourly.variables(19)!.valuesArray(),
		snowfall_spread: hourly.variables(20)!.valuesArray(),
		wind_speed_10m_spread: hourly.variables(21)!.valuesArray(),
		wind_direction_10m_spread: hourly.variables(22)!.valuesArray(),
		soil_temperature_0_to_7cm_spread: hourly.variables(23)!.valuesArray(),
		cloud_cover_low_spread: hourly.variables(24)!.valuesArray(),
		cloud_cover_mid_spread: hourly.variables(25)!.valuesArray(),
		cloud_cover_high_spread: hourly.variables(26)!.valuesArray(),
		soil_moisture_0_to_7cm_spread: hourly.variables(27)!.valuesArray(),
		surface_pressure: hourly.variables(28)!.valuesArray(),
		et0_fao_evapotranspiration: hourly.variables(29)!.valuesArray(),
		snow_depth: hourly.variables(30)!.valuesArray(),
		dew_point_2m_spread: hourly.variables(31)!.valuesArray(),
	},
	daily: {
		time: Array.from(
			{ length: (Number(daily.timeEnd()) - Number(daily.time())) / daily.interval() }, 
			(_ , i) => new Date((Number(daily.time()) + i * daily.interval() + utcOffsetSeconds) * 1000)
		),
		sunshine_duration: daily.variables(0)!.valuesArray(),
		weather_code: daily.variables(1)!.valuesArray(),
	},
};

// The 'weatherData' object now contains a simple structure, with arrays of datetimes and weather information
import fs from 'node:fs';
fs.writeFile('datasets/openmeteo_historical.json', JSON.stringify(weatherData.hourly), err => {
  if (err) {
    console.error(err);
  } else {
    // file written successfully
  }
});
