function getLatitude(y, tileCount) {
  const radians = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / tileCount)));
  return (radians * 180) / Math.PI;
}

export default function (x, y, z) {
  const tileCount = 2 ** z;
  const west = (x / tileCount) * 360 - 180;
  const east = ((x + 1) / tileCount) * 360 - 180;
  return [west, getLatitude(y + 1, tileCount), east, getLatitude(y, tileCount)];
}
