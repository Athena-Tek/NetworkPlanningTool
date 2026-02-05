import { AIError } from './errors';
import type { AINode, AILink, ActiveDesign } from '../../state/scenario';

// Re-export for backward compatibility
export type { AINode, AILink };

export type AIDesignResponse = ActiveDesign;

/* ---------- JSON cleaning ---------- */

/**
 * Cleans common AI JSON issues that smaller/local models produce:
 * trailing commas, comments, Python booleans, single quotes, unquoted keys.
 */
function cleanJSON(text: string): string {
  let cleaned = text;
  // Remove single-line comments (// ...) outside of strings
  cleaned = cleaned.replace(/\/\/[^\n]*/g, '');
  // Remove multi-line comments
  cleaned = cleaned.replace(/\/\*[\s\S]*?\*\//g, '');
  // Replace Python-style booleans and None
  cleaned = cleaned.replace(/\bTrue\b/g, 'true');
  cleaned = cleaned.replace(/\bFalse\b/g, 'false');
  cleaned = cleaned.replace(/\bNone\b/g, 'null');
  // Replace single-quoted strings with double-quoted (simple cases)
  cleaned = cleaned.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, '"$1"');
  // Remove trailing commas before } or ]
  cleaned = cleaned.replace(/,\s*([\]}])/g, '$1');
  // Quote unquoted keys: word followed by colon at start of line or after { or ,
  cleaned = cleaned.replace(/(?<=[{,]\s*)([a-zA-Z_]\w*)\s*:/g, '"$1":');
  return cleaned.trim();
}

/** Try JSON.parse, first raw then with cleaning */
function tryParse(text: string): unknown | undefined {
  try {
    return JSON.parse(text);
  } catch {
    try {
      return JSON.parse(cleanJSON(text));
    } catch {
      return undefined;
    }
  }
}

/* ---------- JSON extraction ---------- */

/**
 * Attempts to extract a JSON object from an AI response string.
 * Tries multiple strategies, prioritizing the LAST match (most likely the design JSON):
 * 1. All markdown code fences (last first) — find one containing "nodes"
 * 2. Brace-matching walker — all balanced {} blocks (last first)
 * 3. Full-content JSON.parse fallback
 */
export function extractJSON(raw: string): unknown {
  if (!raw || !raw.trim()) {
    throw new AIError('parse', 'AI returned an empty response');
  }

  // Strategy 1: find ALL code fences, try last first (design JSON is at end)
  const fenceRegex = /```(?:json)?\s*\n?([\s\S]*?)```/g;
  const fences: string[] = [];
  let match;
  while ((match = fenceRegex.exec(raw)) !== null) {
    fences.push(match[1].trim());
  }
  // Try fences from last to first — prefer ones containing "nodes"
  for (let i = fences.length - 1; i >= 0; i--) {
    const parsed = tryParse(fences[i]);
    if (parsed && typeof parsed === 'object' && parsed !== null && 'nodes' in (parsed as Record<string, unknown>)) {
      return parsed;
    }
  }
  // If no fence had "nodes", try any fence that parses as JSON (last first)
  for (let i = fences.length - 1; i >= 0; i--) {
    const parsed = tryParse(fences[i]);
    if (parsed && typeof parsed === 'object') return parsed;
  }

  // Strategy 2: brace-matching walker — all balanced {} blocks, last first
  const braceResults = extractAllBalancedBraces(raw);
  // Prefer the one containing "nodes"
  for (let i = braceResults.length - 1; i >= 0; i--) {
    const parsed = tryParse(braceResults[i]);
    if (parsed && typeof parsed === 'object' && parsed !== null && 'nodes' in (parsed as Record<string, unknown>)) {
      return parsed;
    }
  }
  // Fallback: any parseable brace block (last first)
  for (let i = braceResults.length - 1; i >= 0; i--) {
    const parsed = tryParse(braceResults[i]);
    if (parsed && typeof parsed === 'object') return parsed;
  }

  // Strategy 3: full-content parse
  const fullParsed = tryParse(raw.trim());
  if (fullParsed) return fullParsed;

  // Log for debugging
  console.error('[parseResponse] Failed to extract JSON from AI response. Raw length:', raw.length, 'First 500 chars:', raw.slice(0, 500));

  throw new AIError('parse', raw);
}

/** Finds all balanced `{}` substrings, handling string literals. Returns all of them
 *  so callers can prioritize which one to use. */
function extractAllBalancedBraces(text: string): string[] {
  const results: string[] = [];
  let start = -1;
  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (escape) {
      escape = false;
      continue;
    }

    if (ch === '\\' && inString) {
      escape = true;
      continue;
    }

    if (ch === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start !== -1) {
        results.push(text.slice(start, i + 1));
        start = -1;
      }
    }
  }

  return results;
}

/* ---------- schema validation ---------- */

function isString(v: unknown): v is string {
  return typeof v === 'string';
}

function isNumber(v: unknown): v is number {
  return typeof v === 'number' && !Number.isNaN(v);
}

function validateNode(n: unknown, index: number): AINode {
  if (typeof n !== 'object' || n === null) {
    throw new AIError('validation', `nodes[${index}] is not an object`);
  }
  const obj = n as Record<string, unknown>;

  if (!isString(obj.id)) {
    throw new AIError('validation', `nodes[${index}].id must be a string`);
  }
  if (!isNumber(obj.lat)) {
    throw new AIError('validation', `nodes[${index}].lat must be a number`);
  }
  if (!isNumber(obj.lng)) {
    throw new AIError('validation', `nodes[${index}].lng must be a number`);
  }

  const node: AINode = { id: obj.id, lat: obj.lat, lng: obj.lng };

  if (obj.mgrs !== undefined) {
    if (!isString(obj.mgrs)) throw new AIError('validation', `nodes[${index}].mgrs must be a string`);
    node.mgrs = obj.mgrs;
  }
  if (obj.height_m !== undefined) {
    if (!isNumber(obj.height_m)) throw new AIError('validation', `nodes[${index}].height_m must be a number`);
    node.height_m = obj.height_m;
  }
  if (obj.antenna !== undefined) {
    if (!isString(obj.antenna)) throw new AIError('validation', `nodes[${index}].antenna must be a string`);
    node.antenna = obj.antenna;
  }

  return node;
}

function validateLink(l: unknown, index: number): AILink {
  if (typeof l !== 'object' || l === null) {
    throw new AIError('validation', `links[${index}] is not an object`);
  }
  const obj = l as Record<string, unknown>;

  if (!isString(obj.a)) {
    throw new AIError('validation', `links[${index}].a must be a string`);
  }
  if (!isString(obj.b)) {
    throw new AIError('validation', `links[${index}].b must be a string`);
  }

  const link: AILink = { a: obj.a, b: obj.b };

  if (obj.expected_Pr_dBm !== undefined) {
    if (!isNumber(obj.expected_Pr_dBm)) throw new AIError('validation', `links[${index}].expected_Pr_dBm must be a number`);
    link.expected_Pr_dBm = obj.expected_Pr_dBm;
  }
  if (obj.margin_dB !== undefined) {
    if (!isNumber(obj.margin_dB)) throw new AIError('validation', `links[${index}].margin_dB must be a number`);
    link.margin_dB = obj.margin_dB;
  }

  return link;
}

export function validateDesignResponse(obj: unknown): { nodes: AINode[]; links: AILink[] } {
  if (typeof obj !== 'object' || obj === null) {
    throw new AIError('validation', 'Response is not an object');
  }
  const data = obj as Record<string, unknown>;

  if (!Array.isArray(data.nodes)) {
    throw new AIError('validation', 'Response must contain a "nodes" array');
  }
  if (!Array.isArray(data.links)) {
    throw new AIError('validation', 'Response must contain a "links" array');
  }

  const nodes = data.nodes.map((n, i) => validateNode(n, i));
  const links = data.links.map((l, i) => validateLink(l, i));

  return { nodes, links };
}

/* ---------- public entry ---------- */

/**
 * Parses a raw AI response string into a validated AIDesignResponse.
 * Extracts rationale from text before OR after the JSON block.
 */
export function parseAIDesignResponse(raw: string): AIDesignResponse {
  const parsed = extractJSON(raw);
  const { nodes, links } = validateDesignResponse(parsed);

  // Find the JSON block boundaries in the raw response
  // Look for the block that contains "nodes" — walk to find its start/end
  let jsonStart = 0;
  let jsonEnd = raw.length;

  const nodesIdx = raw.indexOf('"nodes"');
  if (nodesIdx >= 0) {
    // Walk backwards to find opening {
    let depth = 0;
    for (let i = nodesIdx; i >= 0; i--) {
      if (raw[i] === '}') depth++;
      if (raw[i] === '{') {
        if (depth === 0) { jsonStart = i; break; }
        depth--;
      }
    }
    // Walk forwards from jsonStart to find matching closing }
    depth = 0;
    for (let i = jsonStart; i < raw.length; i++) {
      if (raw[i] === '{') depth++;
      if (raw[i] === '}') {
        depth--;
        if (depth === 0) { jsonEnd = i + 1; break; }
      }
    }
  }

  // Rationale = text before JSON + text after JSON
  const before = raw.slice(0, jsonStart).trim();
  const after = raw.slice(jsonEnd).trim();
  let rationale = [before, after].filter(Boolean).join('\n\n');
  // Clean up markdown fences
  rationale = rationale.replace(/```(?:json)?\s*/g, '').replace(/```/g, '').trim();

  return { nodes, links, rationale };
}
