import * as cheerio from "cheerio";
import { absoluteElCinemaUrl, cleanText } from "./helpers.js";

function parseOptions(html, selector, pattern) {
  const $ = cheerio.load(html);
  return $(`${selector} option[value]`)
    .map((_, option) => {
      const value = $(option).attr("value") || "";
      const match = value.match(pattern);
      if (!match) return null;
      return {
        id: match[1],
        name: cleanText($(option).text()),
        sourceUrl: absoluteElCinemaUrl(value),
      };
    })
    .get()
    .filter(Boolean);
}

export function parseCities(html) {
  return parseOptions(html, "#static-city-selector", /\/theater\/(?:EG|1)\/(\d+)\/?$/i);
}

export function parseAreas(html, cityId) {
  return parseOptions(
    html,
    "#static-district-selector",
    new RegExp(`/theater/(?:EG|1)/${cityId}/(\\d+)/?$`, "i"),
  );
}

export function mergeLocalizedLocations(arabic, english) {
  const arabicById = new Map(arabic.map((item) => [item.id, item]));
  const englishById = new Map(english.map((item) => [item.id, item]));
  const ids = new Set([...arabicById.keys(), ...englishById.keys()]);
  return [...ids].map((id) => {
    const ar = arabicById.get(id);
    const en = englishById.get(id);
    return {
      id,
      nameAr: ar?.name || null,
      nameEn: en?.name || ar?.name || null,
      sourceUrl: en?.sourceUrl || ar?.sourceUrl,
    };
  });
}

