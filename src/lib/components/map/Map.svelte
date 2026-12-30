<script>
  import "maplibre-gl/dist/maplibre-gl.css";
  import * as maplibregl from "maplibre-gl";
  import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
  import { onMount } from "svelte";
  import mapStyle from "./mapStyle.js";
  import MapKey from "$lib/components/map/MapKey.svelte";

  import drawCanvasCirlce from "$lib/assets/drawCanvasCirlce";
  import getMaxCircleRadius from "$lib/assets/getMaxCircleRadius";
  import getLanduseSizes from "$lib/assets/getLanduseSizes";
  import getCircleGeom from "$lib/assets/getCircleGeom";
  import checkCirleFits from "$lib/assets/checkCirleFits";

  import {
    areaSizes,
    landuses,
    circleRadius,
    totalSize,
    mapCenter,
    showBasemap,
    locationText,
    useLocationAsText,
    textVis,
    newBounds,
    isMobile,
  } from "$lib/stores.js";

  maplibregl.setWorkerUrl(workerUrl);

  let map;
  let basemapIsShow = false;
  let countPending = false;

  function setShowBasemap(show) {
    if (!map) return;
    map.setLayoutProperty("osm", "visibility", !show ? "none" : "visible");
  }

  function setBounds(b) {
    if (!b || !map) return;
    map.setCenter(b);
  }

  function setScrollZoom(mobile) {
    if (!map) return;
    if (mobile) {
      map.scrollZoom.disable();
    } else {
      map.scrollZoom.enable();
    }
  }

  $: setShowBasemap($showBasemap);

  $: drawAndCount(map, $useLocationAsText);

  $: setBounds($newBounds);

  $: setScrollZoom($isMobile);

  function getVisibleCircle() {
    if (map.getZoom() < 10) return null;
    const circleGeom = getCircleGeom(map, {
      radius: $circleRadius,
      steps: 30,
    });
    return checkCirleFits(map, circleGeom) ? circleGeom : null;
  }

  function drawCircle() {
    const canvas = document.getElementById("myCanvas");
    $circleRadius = getMaxCircleRadius(map);

    if (getVisibleCircle()) {
      drawCanvasCirlce(map, canvas, $circleRadius);
    } else {
      const { width, height } = map.getContainer().getBoundingClientRect();
      canvas.width = width;
      canvas.height = height;
    }
  }

  function countLanduse() {
    const circleGeom = getVisibleCircle();
    if (!circleGeom) return;

    const [lng, lat] = map.getCenter().toArray();
    $mapCenter = [lng.toFixed(3), lat.toFixed(3)];

    const { sizes, sumSizes } = getLanduseSizes(
      map.queryRenderedFeatures({ layers: ["landuse"] }),
      circleGeom,
      landuses,
    );
    $areaSizes = sizes;
    $totalSize = sumSizes;
    $locationText = "Lat " + $mapCenter[1] + " N, Lng " + $mapCenter[0] + " E";
    if ($useLocationAsText) {
      $textVis = $locationText;
    }
  }

  function drawAndCount(map) {
    if (!map || !map.getLayer("landuse")) return;
    drawCircle();
    countPending = true;
    map.triggerRepaint();
  }

  onMount(() => {
    map = new maplibregl.Map({
      container: "map",
      style: mapStyle(window.location.origin + window.location.pathname),
      maxBounds: [
        [13.046434258466917, 52.30190843622876],
        [13.820874468731887, 52.69894396430871],
      ],
      dragRotate: false,
      attributionControl: false,
      hash: true,
      minZoom: 10,
      maxZoom: 14,
      center: [13.3915, 52.49899],
      zoom: 13,
    });

    map.on("load", function () {
      drawAndCount(map);

      // The landuse can only be counted once all visible tiles are loaded.
      map.on("idle", function () {
        if (!countPending) return;
        countPending = false;
        countLanduse();
      });

      map.on("movestart", function () {
        basemapIsShow = $showBasemap;
      });

      map.on("move", function () {
        setTimeout(() => {
          $showBasemap = true;
        }, 100);
      });

      map.on("moveend", function () {
        setTimeout(() => {
          drawAndCount(map);
          if (!basemapIsShow) {
            $showBasemap = false;
          }
        }, 100);
      });

      map.on("zoomend", function () {
        setTimeout(() => {
          drawAndCount(map);
        }, 100);
      });
    });
  });
</script>

<div id="map" class="w-full h-1/2 lg:h-screen !absolute left-0 z-0">
  <canvas id="myCanvas" class="absolute" />
</div>

<div class="relative w-full h-full pointer-events-none">
  {#if !$isMobile}
    <MapKey />
  {/if}
  <button
    class="btn btn-primary drop-shadow-xl text-2xl btn-circle absolute left-4 top-4 leading-7 z-40 pointer-events-auto"
    on:click={() => map.zoomIn()}
    on:keypress={() => map.zoomIn()}
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="26"
      height="26"
      fill="currentColor"
      class="bi bi-plus"
      viewBox="0 0 16 16"
    >
      <path
        d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z"
      />
    </svg>
  </button>
  <button
    class="btn btn-primary drop-shadow-xl text-2xl btn-circle absolute left-4 top-10 mt-8 leading-7 z-40 pointer-events-auto"
    on:click={() => map.zoomOut()}
    on:keypress={() => map.zoomOut()}
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="26"
      height="26"
      fill="currentColor"
      class="bi bi-dash"
      viewBox="0 0 16 16"
    >
      <path d="M4 8a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7A.5.5 0 0 1 4 8z" />
    </svg>
  </button>

  <div class="absolute right-2 bottom-8 z-50 text-md">
    Radius: {$circleRadius}m
  </div>

  <div class="absolute right-2 bottom-2 z-50 text-md">
    {#if $showBasemap}
      &copy;
      <a
        target="_blank"
        rel="noreferrer"
        href="https://www.openstreetmap.org/copyright"
      >
        OpenStreetMap
      </a>
      contributors &copy; |
    {/if}

    Geoportal Berlin / ALKIS Berlin 2026
  </div>

  <div
    class="absolute right-0 bottom-12 z-50 form-control w-fit pointer-events-auto"
  >
    <label class="cursor-pointer label">
      <span class="mx-2 text-md">Basemap</span>
      <input
        type="checkbox"
        bind:checked={$showBasemap}
        class="toggle toggle-primary"
      />
    </label>
  </div>
</div>

<style>
  #myCanvas {
    z-index: 10;
    pointer-events: none;
  }
</style>
