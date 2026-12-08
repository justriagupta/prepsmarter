/**
 * Defensive JSON extraction for LLM output.
 *
 * Models sometimes wrap JSON in code fences, add prose around it, use smart
 * quotes, leave trailing commas, or put literal newlines inside strings. They
 * also get truncated. Recover everything that can be recovered and let the
 * caller decide what to do when the output is genuinely incomplete.
 */
export class JsonExtractionError extends Error {}

const PARSE_FAILED = Symbol("parse_failed");

function stripCodeFences(raw: string): string {
  let text = raw.trim();
  text = text.replace(/^```[a-zA-Z0-9_-]*[ \t]*\r?\n?/, "");
  text = text.replace(/\r?\n?```\s*$/, "");
  return text.trim();
}

/** Find every top-level balanced {...} block, in order. */
function balancedObjects(text: string): string[] {
  const found: string[] = [];
  let cursor = 0;

  while (cursor < text.length && found.length < 5) {
    const start = text.indexOf("{", cursor);
    if (start === -1) break;

    let depth = 0;
    let inString = false;
    let escaped = false;
    let end = -1;

    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === "{") depth += 1;
      else if (ch === "}") {
        depth -= 1;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }

    if (end === -1) break; // truncated / unbalanced
    found.push(text.slice(start, end + 1));
    cursor = end + 1;
  }

  return found;
}

/** Turn literal newlines/tabs inside strings into their escaped forms. */
function escapeNewlinesInStrings(text: string): string {
  let out = "";
  let inString = false;
  let escaped = false;

  for (const ch of text) {
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        out += ch;
        inString = false;
        continue;
      }
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      if (ch === "\r") {
        out += "\\r";
        continue;
      }
      if (ch === "\t") {
        out += "\\t";
        continue;
      }
      out += ch;
      continue;
    }
    if (ch === '"') inString = true;
    out += ch;
  }

  return out;
}

/** Repair small, common model mistakes that break JSON.parse. */
function repairJson(candidate: string): string {
  return escapeNewlinesInStrings(
    candidate
      .replace(/,\s*([}\]])/g, "$1") // trailing commas
      .replace(/[\u201C\u201D]/g, '"'), // smart quotes
  );
}

function parseCandidate(candidate: string): unknown | typeof PARSE_FAILED {
  for (const variant of [candidate, repairJson(candidate)]) {
    try {
      return JSON.parse(variant);
    } catch {
      // Try the next repair variant.
    }
  }
  return PARSE_FAILED;
}

/** True when the text contains a `{` that is never closed (i.e. truncated). */
export function looksTruncated(raw: string): boolean {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (const ch of raw) {
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
  }

  return depth > 0;
}

export function extractJson(raw: string): unknown {
  const cleaned = stripCodeFences(raw);
  const candidates = [cleaned, ...balancedObjects(cleaned)];

  for (const candidate of candidates) {
    const parsed = parseCandidate(candidate);
    if (parsed === PARSE_FAILED) continue;
    // Be forgiving if the model returns the cards array on its own.
    if (Array.isArray(parsed)) return { cards: parsed };
    return parsed;
  }

  throw new JsonExtractionError("Could not parse JSON from the model response.");
}
