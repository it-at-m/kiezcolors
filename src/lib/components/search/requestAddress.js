export default async function getAddress(filterText) {
  const query = filterText.trim().toLowerCase();
  if (!query) return [];

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?viewbox=13.0648,52.7554,13.7796,52.33449&bounded=1&q=${encodeURIComponent(query)}&countrycodes=de&format=json`,
  );
  if (!response.ok) {
    throw new Error(`Address search failed with status ${response.status}`);
  }
  return response.json();
}
