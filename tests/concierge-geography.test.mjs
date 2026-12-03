import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { retrieveAndSynthesize } from "../lib/concierge/response.ts";
import {
  distanceToStockholmShorelineKm,
  findLandmarkAnchor,
  parseGeoExtreme,
  parseGeoQuadrant,
  parseGeoRadiusKm,
} from "../lib/concierge/geography.ts";
import { scorePlace } from "../lib/scoring.ts";
import { passesMapPublicationGate } from "../lib/stockholm-boundary-gate.ts";

const rawSlice = JSON.parse(await readFile(new URL("../data/places_slice.json", import.meta.url), "utf8"));
const slicePlaces = rawSlice.places ?? rawSlice;

test("geography helpers parse Stockholm landmarks, radii, extremes, quadrants, and shoreline distance", () => {
  assert.equal(findLandmarkAnchor("kaffe nära Odenplan")?.name, "Odenplan");
  assert.equal(parseGeoRadiusKm("ölbar inom 500 m från Slussen"), 0.5);
  assert.equal(parseGeoRadiusKm("within 1.5 km of T-Centralen"), 1.5);
  assert.equal(parseGeoRadiusKm("gångavstånd från Mariatorget"), 0.8);
  assert.equal(parseGeoExtreme("nordligaste kaféet i Stockholm"), "northernmost");
  assert.equal(parseGeoExtreme("mest centrala bageriet"), "most_central");
  assert.equal(parseGeoQuadrant("restaurang i norra Stockholm"), "north");
  assert.ok(distanceToStockholmShorelineKm(59.32757, 18.03417) < 0.1);
  assert.ok(distanceToStockholmShorelineKm(59.3428, 18.0500) > 0.5);
});

test("RAG handles landmark proximity, waterfront (sjöutsikt), and geographic extremes over the venue slice", () => {
  const odenplan = retrieveAndSynthesize("kaffe nära Odenplan", slicePlaces, { language: "sv" });
  assert.equal(odenplan.status, "ok");
  assert.ok(odenplan.cards.length >= 1);
  assert.match(odenplan.cards[0].whyItMatches, /från Odenplan/i);

  const waterfront = retrieveAndSynthesize("Jag vill ha sjöutsikt", slicePlaces, { language: "sv" });
  assert.equal(waterfront.status, "ok");
  assert.ok(waterfront.cards.length >= 1);

  const north = retrieveAndSynthesize("nordligaste restaurangen i Stockholm", slicePlaces, { language: "sv" });
  assert.equal(north.status, "ok");
  assert.ok(north.cards.length >= 2);
  assert.ok((north.cards[0].latitude ?? 0) >= (north.cards[1].latitude ?? 0));
});

test("transparent-scorer-v1.2 normalizes 0-1 vs 0-100 evidence scales and rewards curated sources over uncurated outer suburbs", () => {
  const baseCurated = {
    id: 9001,
    name: "Scale Parity Bistro",
    kind: "Restaurant",
    area: "Södermalm",
    note: "",
    tags: ["White Guide"],
    evidenceLabel: "White Guide",
    ratingAverage: 0,
    reliableRatingCount: 0,
    reviewCount: 0,
    categoryMeanRating: 4.1,
    categoryPopularityRaw: 0,
    localPopularityPercentile: 0,
    priceLevel: 0,
    mainstreamExposure: 30,
    ageDays: 365,
    daysSinceFreshEvidence: 15,
    evidence: { specialistGuide: 0.95, independentEditorial: 0.9, inspectionStatus: 100, verifiedAttributes: 60, dataFreshness: 95, confidence: "High" },
  };
  const unitScale = scorePlace(baseCurated);
  const hundredScale = scorePlace({
    ...baseCurated,
    evidence: { ...baseCurated.evidence, specialistGuide: 95, independentEditorial: 90 },
  });
  assert.equal(Math.round(unitScale.scores.quality * 10), Math.round(hundredScale.scores.quality * 10));

  const uncuratedSuburb = scorePlace({
    ...baseCurated,
    id: 9002,
    name: "Uncurated Suburb Pizza",
    area: "Söderort",
    latitude: 59.245,
    longitude: 18.06,
    tags: ["OpenStreetMap", "Pizza"],
    evidenceLabel: "OpenStreetMap",
    evidence: { specialistGuide: 0, independentEditorial: 0, inspectionStatus: 100, verifiedAttributes: 40, dataFreshness: 95, confidence: "Low" },
  });
  assert.ok(unitScale.scores.recommendation > uncuratedSuburb.scores.recommendation + 20);
});

test("Stockholms stad polygon publication gate blocks uncurated exurban outliers while keeping curated metro gems", () => {
  assert.equal(
    passesMapPublicationGate({
      latitude: 59.2369,
      longitude: 18.1922,
      area: "Söderort",
      address: "Söderort, Stockholm",
      sourceFacts: [],
      cuisine: "",
      tags: [],
    }),
    false,
  );
  assert.equal(
    passesMapPublicationGate({
      latitude: 59.3652,
      longitude: 18.1225,
      area: "Lidingö",
      tags: ["White Guide"],
    }),
    true,
  );
});
