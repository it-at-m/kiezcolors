import area from "@turf/area";
import bboxPolygon from "@turf/bbox-polygon";
import intersect from "@turf/intersect";
import getTileBounds from "./getTileBounds.js";

export default function (features, circleGeom, landuses) {
  const circleByTile = {};
  const sizes = {};
  let sumSizes = 0;

  features.forEach(function (feature) {
    // Tiles overlap at their edges, so each feature only counts within its own tile.
    const { _x: x, _y: y, _z: z } = feature;
    const tile = `${z}/${x}/${y}`;
    if (!(tile in circleByTile)) {
      circleByTile[tile] = intersect(
        circleGeom,
        bboxPolygon(getTileBounds(x, y, z)),
      );
    }
    if (!circleByTile[tile]) return;

    const intersection = intersect(circleByTile[tile], feature.geometry);
    if (!intersection) return;

    const { bezeich } = feature.properties;
    if (!landuses[bezeich]) {
      console.warn(`Unknown landuse "${bezeich}" is counted as "other"`);
    }
    const category = landuses[bezeich]?.category ?? "other";
    const size = area(intersection);
    sizes[category] ??= { m: 0 };
    sizes[category].m += size;
    sumSizes += size;
  });

  Object.values(sizes).forEach(function (size) {
    size.p = (size.m / sumSizes) * 100;
  });

  return { sizes, sumSizes };
}
