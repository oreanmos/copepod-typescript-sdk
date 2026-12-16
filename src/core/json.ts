/** Any JSON value, as `serde_json::Value` in the Rust SDK. */
export type JsonValue = null | boolean | number | string | JsonValue[] | JsonObject;

/** A JSON object. `undefined` members are left out when it is sent. */
export type JsonObject = { [key: string]: JsonValue | undefined };

/** True for a plain JSON object (not an array, not null). */
export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
