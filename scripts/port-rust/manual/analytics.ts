// @imports
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { validateAppScope, validateResourceId } from '../core/validate.js';
import type { AnalyticsEvent, TrackEventsResponse } from '../models/index.js';
// @top
const MAX_BATCH_EVENTS = 100;
const MAX_PROPS_KEYS = 10;

const isValidCustomName = (name: string): boolean => /^[a-z][a-z0-9_]{0,47}$/.test(name);

/**
 * The canonical event names an app may send. Every other app-visible name
 * must be `custom:<name>`; the names Copepod emits itself (for example
 * `signup_completed`) are refused.
 */
export const eventNames = {
  /** A page was viewed. */
  PAGE_VIEW: 'page_view',
  /** A visitor reached the signup form for the first time in a session. */
  SIGNUP_STARTED: 'signup_started',
  /** A signed-up user reached the app's activation moment. */
  ACTIVATED: 'activated',
  /** A checkout was started. */
  CHECKOUT_STARTED: 'checkout_started',
  /** The four names an app may send without the `custom:` prefix. */
  APP_EVENT_NAMES: ['page_view', 'signup_started', 'activated', 'checkout_started'] as readonly string[],
  /** The names only Copepod emits; an app that sends one is refused with `reserved_event`. */
  COPEPOD_EVENT_NAMES: [
    'signup_completed',
    'trial_started',
    'lead_created',
    'lead_confirmed',
    'subscription_started',
    'subscription_renewed',
    'subscription_cancelled',
    'subscription_expired',
    'payment_failed',
  ] as readonly string[],
  /** Build a `custom:<name>` event name; `name` must match `^[a-z][a-z0-9_]{0,47}$`. */
  custom(name: string): string {
    if (!isValidCustomName(name)) {
      throw CopepodError.invalidArgument(`custom event name \`${name}\` must match ^[a-z][a-z0-9_]{0,47}$`);
    }
    return `custom:${name}`;
  },
};

function validateEventName(index: number, name: string): void {
  if (eventNames.APP_EVENT_NAMES.includes(name) || (name.startsWith('custom:') && isValidCustomName(name.slice(7)))) return;
  if (eventNames.COPEPOD_EVENT_NAMES.includes(name)) {
    throw CopepodError.invalidArgument(
      `events[${index}]: \`${name}\` is emitted by Copepod itself and cannot be sent by an app; send one of ${eventNames.APP_EVENT_NAMES.join(', ')} or \`custom:<name>\``,
    );
  }
  throw CopepodError.invalidArgument(
    `events[${index}]: \`${name}\` is not an app event name; use one of ${eventNames.APP_EVENT_NAMES.join(', ')} or \`custom:<name>\` with a name matching ^[a-z][a-z0-9_]{0,47}$`,
  );
}

function validateEvents(events: readonly AnalyticsEvent[]): void {
  if (events.length === 0 || events.length > MAX_BATCH_EVENTS) {
    throw CopepodError.invalidArgument(`a batch carries 1–${MAX_BATCH_EVENTS} events, not ${events.length}`);
  }
  events.forEach((event, index) => {
    validateEventName(index, event.name);
    if (event.user_id != null) validateResourceId(`events[${index}].user_id`, event.user_id);
    if (event.props != null) {
      const keys = Object.keys(event.props);
      if (keys.length > MAX_PROPS_KEYS) {
        throw CopepodError.invalidArgument(`events[${index}].props carries ${keys.length} keys; at most ${MAX_PROPS_KEYS} are allowed`);
      }
      for (const key of keys) {
        const v = event.props[key];
        if (!(typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')) {
          throw CopepodError.invalidArgument(`events[${index}].props.${key} must be a string, number or bool`);
        }
      }
    }
  });
}
// @method trackEvents
  async trackEvents(orgId: string, appId: string, events: readonly AnalyticsEvent[]): Promise<TrackEventsResponse> {
    validateAppScope(orgId, appId);
    validateEvents(events);
    return this.c.json({
      method: 'POST',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/analytics/events`,
      auth: 'apiKey',
      json: { events },
    });
  }
