import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { GoogleGenAI } from '@google/genai';
import { buildSystemPrompt } from './voya-prompt.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Local layout: ../data (sibling of server/). On VPS we set DATA_DIR explicitly.
const DATA_DIR = process.env.DATA_DIR || join(__dirname, '..', 'data');

const PLACES = JSON.parse(readFileSync(join(DATA_DIR, 'japan-places.json'), 'utf8'));
const CULTURAL = JSON.parse(readFileSync(join(DATA_DIR, 'japan-cultural.json'), 'utf8'));
const PLACES_BY_ID = Object.fromEntries(PLACES.map(p => [p.id, p]));

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });
const MODEL = 'gemini-3-flash-preview';
const FALLBACK_MODEL = 'gemini-2.5-flash';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// ---------- Read endpoints ----------

// Image URL helper. Picsum gives a deterministic random photo per seed —
// not topical, but fills the layout cleanly. Swap for Unsplash/Wikipedia later.
function imageFor(id) {
  return `https://picsum.photos/seed/${encodeURIComponent(id)}/900/600`;
}

function withImage(p) { return { ...p, imageUrl: p.imageUrl || imageFor(p.id) }; }

app.get('/health', (req, res) => res.json({ ok: true, model: MODEL, places: PLACES.length }));

app.get('/places', (req, res) => {
  const { city, mode, category } = req.query;
  let result = PLACES;
  if (city) result = result.filter(p => p.city.toLowerCase() === String(city).toLowerCase());
  if (mode) result = result.filter(p => p.modes.includes(String(mode)));
  if (category) result = result.filter(p => p.category === String(category));
  res.json(result.map(withImage));
});

app.get('/places/:id', (req, res) => {
  const place = PLACES_BY_ID[req.params.id] || DISCOVERY_PLACE_INDEX[req.params.id];
  if (!place) return res.status(404).json({ error: 'not found' });
  res.json(withImage(place));
});

app.get('/cultural/:destination', (req, res) => {
  const d = req.params.destination.toLowerCase();
  if (CULTURAL.destination.toLowerCase() === d) return res.json(CULTURAL);
  res.status(404).json({ error: 'not found' });
});

// ---------- LLM-generated discovery feed ----------
// In-memory cache keyed by `${city}:${primaryMode}`. TTL 1 hour.
const DISCOVERY_CACHE = new Map();
const DISCOVERY_PLACE_INDEX = {}; // place id -> place (so /places/:id resolves generated places)
const DISCOVERY_TTL_MS = 60 * 60 * 1000;

const DISCOVERY_SCHEMA = {
  type: 'object',
  properties: {
    places: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          slug: { type: 'string' },
          name: { type: 'string' },
          neighbourhood: { type: 'string' },
          category: { type: 'string', enum: ['food', 'culture', 'nature', 'nightlife', 'shopping', 'daytrip', 'hotel'] },
          modes: { type: 'array', items: { type: 'string', enum: ['unwind', 'explore', 'move', 'luxe', 'social', 'family'] } },
          editorialBlurb: { type: 'string' },
          caveat: { type: 'string' },
          attribution: { type: 'string' },
          bestTime: { type: 'string' },
          approxDurationMin: { type: 'integer' },
          realTalk: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string', enum: ['best_time', 'what_locals_do', 'what_to_order', 'skip_if', 'one_tip'] },
                content: { type: 'string' },
              },
              required: ['field', 'content'],
            },
          },
        },
        required: ['slug', 'name', 'neighbourhood', 'category', 'modes', 'editorialBlurb', 'realTalk'],
      },
    },
  },
  required: ['places'],
};

// Pick 3 seed places across categories as few-shot voice anchors.
const FEW_SHOT_IDS = ['tk-yanaka', 'tk-komagata', 'kt-daisenin'];
function fewShotExamples() {
  return FEW_SHOT_IDS
    .map(id => PLACES_BY_ID[id])
    .filter(Boolean)
    .map(p => ({
      name: p.name,
      neighbourhood: p.neighbourhood,
      category: p.category,
      modes: p.modes,
      editorialBlurb: p.editorialBlurb,
      caveat: p.caveat,
      attribution: p.attribution,
      bestTime: p.bestTime,
      approxDurationMin: p.approxDurationMin,
      realTalk: p.realTalk.slice(0, 2).map(t => ({ field: t.field, content: t.content })),
    }));
}

app.post('/discovery', async (req, res) => {
  try {
    const { city, country = 'Japan', mode, category } = req.body;
    if (!city || !mode?.primary) return res.status(400).json({ error: 'city and mode.primary required' });

    const cacheKey = `${city.toLowerCase()}:${mode.primary}${category ? ':' + category : ''}`;
    const hit = DISCOVERY_CACHE.get(cacheKey);
    if (hit && Date.now() - hit.at < DISCOVERY_TTL_MS) {
      return res.json({ places: hit.places.map(withImage), cached: true });
    }

    const system = buildSystemPrompt(mode);
    const examples = fewShotExamples();

    const categoryClause = category
      ? `Focus on the ${category} category specifically.`
      : `Mix categories — food, culture, nightlife, shopping. Lean toward food and culture.`;

    const user = `Generate 10 places in ${city}, ${country} that a discerning ${mode.primary}-mode traveller would care about.

${categoryClause}

VOICE CALIBRATION — these are 3 examples in the exact voice you must match. Study them. Match their specificity, their honest caveats, their structured Real Talk:

${JSON.stringify(examples, null, 2)}

NOW — produce 10 places for ${city} in this same voice. Rules:

1. Only real, well-known places that exist. Do not invent. If unsure, skip.
2. Each blurb 2–3 sentences, specific (named dishes, streets, owners, hours), no banned phrases.
3. Each place gets 2–3 Real Talk tips using the structured fields (best_time / what_locals_do / what_to_order / skip_if / one_tip).
4. Include one honest caveat per place where it applies.
5. Attribution only if real (e.g. "Michelin Bib Gourmand 2024" only if you are confident).
6. Slug = kebab-case shortname (e.g. "kichi-kichi-omurice").
7. Respect the trip mode in your selections — for ${mode.primary}, favour places that fit that energy.

Return the JSON array.`;

    const data = await callGemini({ system, user, schema: DISCOVERY_SCHEMA });

    const cityPrefix = city.toLowerCase().replace(/[^a-z]/g, '').slice(0, 3);
    const places = (data.places || []).map(p => {
      const id = `${cityPrefix}-${p.slug}`.replace(/[^a-z0-9-]/g, '');
      const place = {
        id,
        name: p.name,
        city,
        country,
        neighbourhood: p.neighbourhood,
        category: p.category,
        modes: p.modes,
        editorialBlurb: p.editorialBlurb,
        caveat: p.caveat,
        attribution: p.attribution,
        bestTime: p.bestTime,
        approxDurationMin: p.approxDurationMin,
        realTalk: p.realTalk || [],
      };
      DISCOVERY_PLACE_INDEX[id] = place;
      return place;
    });

    DISCOVERY_CACHE.set(cacheKey, { at: Date.now(), places });
    res.json({ places: places.map(withImage), cached: false });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- Itinerary generation ----------

const ITINERARY_SCHEMA = {
  type: 'object',
  properties: {
    days: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          dayNumber: { type: 'integer' },
          date: { type: 'string' },
          destination: { type: 'string' },
          theme: { type: 'string' },
          opening: { type: 'string' },
          activities: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                slot: { type: 'string', enum: ['morning', 'midday', 'afternoon', 'evening', 'night'] },
                placeId: { type: 'string' },
                title: { type: 'string' },
                narrative: { type: 'string' },
                practicalNote: { type: 'string' },
              },
              required: ['slot', 'title', 'narrative'],
            },
          },
        },
        required: ['dayNumber', 'date', 'destination', 'theme', 'opening', 'activities'],
      },
    },
  },
  required: ['days'],
};

async function callGemini({ system, user, schema }) {
  const config = {
    systemInstruction: system,
    responseMimeType: 'application/json',
    responseSchema: schema,
  };
  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      config,
      contents: user,
    });
    return JSON.parse(response.text);
  } catch (err) {
    console.warn(`Primary model ${MODEL} failed: ${err.message}. Falling back to ${FALLBACK_MODEL}.`);
    const response = await ai.models.generateContent({
      model: FALLBACK_MODEL,
      config,
      contents: user,
    });
    return JSON.parse(response.text);
  }
}

function placeBrief(p) {
  return {
    id: p.id,
    name: p.name,
    city: p.city,
    neighbourhood: p.neighbourhood,
    category: p.category,
    blurb: p.editorialBlurb,
    caveat: p.caveat,
    bestTime: p.bestTime,
    durationMin: p.approxDurationMin,
  };
}

function daysBetween(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  const ms = e.getTime() - s.getTime();
  return Math.max(1, Math.round(ms / 86400000) + 1);
}

function dateAtOffset(start, offset) {
  const d = new Date(start);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

// POST /itinerary — generate from a shortlist (with optional vote summary)
app.post('/itinerary', async (req, res) => {
  try {
    const { destination, startDate, endDate, mode, groupType, groupSize, shortlistIds = [] } = req.body;
    if (!destination || !startDate || !endDate || !mode) {
      return res.status(400).json({ error: 'destination, startDate, endDate, mode required' });
    }
    const numDays = daysBetween(startDate, endDate);
    const shortlist = shortlistIds
      .map(id => PLACES_BY_ID[id] || DISCOVERY_PLACE_INDEX[id])
      .filter(Boolean)
      .map(placeBrief);

    const system = buildSystemPrompt(mode);

    const user = `Plan a ${numDays}-day trip to ${destination} for a ${groupType || 'solo'} group of ${groupSize || 1}.

Travel dates: ${startDate} to ${endDate}.

The traveller's shortlist (use these as the spine of the trip — every place must appear at least once across the days):

${JSON.stringify(shortlist, null, 2)}

Build day by day. Cluster geographically. Weave in meals. Build in unstructured time. For each activity, write a one-paragraph narrative in the Voya voice — specific, with a real reason for now in the day, and one practical detail.

If a day has fewer than 3 activities of substance, that's fine — slow days are good. Do not invent places that aren't in the shortlist; if a meal slot is open, write about a kind of place ('a coffee somewhere quiet') rather than naming a fake restaurant.

Respect the date for each day (day 1 = ${startDate}).`;

    const itinerary = await callGemini({ system, user, schema: ITINERARY_SCHEMA });

    // Stamp dates in case the model missed them.
    itinerary.days = (itinerary.days || []).map((d, i) => ({
      ...d,
      date: d.date || dateAtOffset(startDate, i),
    }));

    res.json({ generatedAt: new Date().toISOString(), ...itinerary });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// POST /itinerary/startoff — generate v0 with no shortlist, from editorial alone.
// This is the "I just opened the app for Tokyo, what should I even do" path.
app.post('/itinerary/startoff', async (req, res) => {
  try {
    const { destination, startDate, endDate, mode, groupType, groupSize } = req.body;
    if (!destination || !startDate || !endDate || !mode) {
      return res.status(400).json({ error: 'destination, startDate, endDate, mode required' });
    }
    const numDays = daysBetween(startDate, endDate);

    // Pull from both seeded and discovery-generated places for this city.
    const seedForCity = PLACES.filter(p => p.city.toLowerCase() === destination.toLowerCase());
    const discoveredForCity = Object.values(DISCOVERY_PLACE_INDEX).filter(p => p.city.toLowerCase() === destination.toLowerCase());
    const candidates = [...seedForCity, ...discoveredForCity]
      .filter(p => p.modes.includes(mode.primary))
      .map(placeBrief);

    const system = buildSystemPrompt(mode);
    const user = `The traveller just opened the app for ${destination}. They have not shortlisted anything yet — your job is to propose a strong v0 itinerary they can react to (swap, drop, keep).

${numDays}-day trip for a ${groupType || 'solo'} group of ${groupSize || 1}, ${startDate} to ${endDate}.

Available curated places for ${destination} (you must only use places from this list — using their exact id in placeId is required):

${JSON.stringify(candidates, null, 2)}

Build a day plan that uses 2–3 of these places per day, geographically clustered, with meals woven in. For meal slots without a named place from the list, describe the kind of place rather than inventing a name.

Day 1 = ${startDate}.`;

    const itinerary = await callGemini({ system, user, schema: ITINERARY_SCHEMA });
    itinerary.days = (itinerary.days || []).map((d, i) => ({
      ...d,
      date: d.date || dateAtOffset(startDate, i),
    }));

    res.json({ generatedAt: new Date().toISOString(), ...itinerary });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log(`Voya server listening on ${HOST}:${PORT}`);
  console.log(`Loaded ${PLACES.length} places, ${MODEL} primary / ${FALLBACK_MODEL} fallback.`);
});
