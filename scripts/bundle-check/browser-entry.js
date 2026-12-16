// What a static Analog.js page might ship: app-user sign-in plus one collection.
import { CopepodClient, WebStorageTokenStore, Filter } from '../../dist/index.js';
const client = new CopepodClient({
  baseUrl: 'https://copepod.example',
  orgId: 'org1',
  appId: 'app1',
  tokenStore: new WebStorageTokenStore(globalThis.localStorage),
});
export async function latest() {
  return client.collection('posts').list({ filter: Filter.eq('published', true), sort: ['-created'] });
}
export const signIn = (e, p) => client.auth.loginWithPassword(e, p);
