import area from "@turf/area";
import bboxPolygon from "@turf/bbox-polygon";
import destination from "@turf/destination";
import { afterEach, describe, expect, it, vi } from "vitest";
import { categories, landuses } from "../stores.js";
import getLanduseSizes from "./getLanduseSizes.js";
import getTileBounds from "./getTileBounds.js";

const TILE = { x: 4400, y: 2687, z: 13 };
const [west, south, east, north] = getTileBounds(TILE.x, TILE.y, TILE.z);
const width = east - west;
const TILE_BUFFER = width * 0.05;

function createCircle(center, radius) {
  const points = Array.from(
    { length: 30 },
    (_, i) =>
      destination(center, radius, i * 12, { units: "meters" }).geometry
        .coordinates,
  );
  return { type: "Polygon", coordinates: [[...points, points[0]]] };
}

function createFeature(bezeich, bbox, x = TILE.x) {
  return {
    _x: x,
    _y: TILE.y,
    _z: TILE.z,
    properties: { bezeich },
    geometry: bboxPolygon(bbox).geometry,
  };
}

const middle = (south + north) / 2;

describe("getLanduseSizes", () => {
  afterEach(() => vi.restoreAllMocks());

  it("counts overlapping tile edges only once", () => {
    const circle = createCircle([east, middle], 500);
    const features = [
      createFeature("AX_Wald", [west, south, east + TILE_BUFFER, north]),
      createFeature(
        "AX_Wohnbauflaeche",
        [east - TILE_BUFFER, south, east + width, north],
        TILE.x + 1,
      ),
    ];

    const { sizes, sumSizes } = getLanduseSizes(features, circle, landuses);

    expect(sumSizes / area(circle)).toBeCloseTo(1, 3);
    expect(sizes.nature.p).toBeCloseTo(50, 1);
    expect(sizes.living.p).toBeCloseTo(50, 1);
  });

  it("adds up landuses of the same category", () => {
    const center = [(west + east) / 2, middle];
    const features = [
      createFeature("AX_Wald", [west, south, center[0], north]),
      createFeature("AX_Heide", [center[0], south, east, north]),
    ];

    const { sizes } = getLanduseSizes(
      features,
      createCircle(center, 500),
      landuses,
    );

    expect(Object.keys(sizes)).toEqual(["nature"]);
    expect(sizes.nature.p).toBeCloseTo(100);
  });

  it("counts an unknown landuse as other and warns about it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const circle = createCircle([(west + east) / 2, middle], 500);

    const { sizes } = getLanduseSizes(
      [createFeature("AX_Bergbaubetrieb", [west, south, east, north])],
      circle,
      landuses,
    );

    expect(categories).toHaveProperty("other");
    expect(sizes.other.p).toBeCloseTo(100);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("AX_Bergbaubetrieb"),
    );
  });

  it("returns no sizes when there is no landuse in the circle", () => {
    const circle = createCircle([(west + east) / 2, middle], 500);

    expect(getLanduseSizes([], circle, landuses)).toEqual({
      sizes: {},
      sumSizes: 0,
    });
  });
});
