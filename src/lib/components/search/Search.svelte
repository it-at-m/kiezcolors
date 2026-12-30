<script>
  // https://github.com/rob-balfre/svelte-select/tree/feature/v5
  import Select from "svelte-select";

  import loadOptions from "./requestAddress.js";
  import { newBounds, lang } from "$lib/stores.js";

  let selectedSearchResult;

  function handleSelect(place) {
    const placeCoordinates = [place.lon, place.lat];
    $newBounds = placeCoordinates;

    selectedSearchResult = place;
  }

  function handelClear() {
    selectedSearchResult = null;
  }
</script>

<div class="mb-5 pt-5">
  <Select
    {loadOptions}
    placeholder={$lang === "de"
      ? "nach einem Ort suchen"
      : "search for a place"}
    onselect={handleSelect}
    onclear={handelClear}
    label="display_name"
    value={selectedSearchResult}
  />
</div>
