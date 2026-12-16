// The smallest bundle: the core and one API class, no CopepodClient.
import { CopepodCore, RecordsApi } from '../../dist/index.js';
const core = new CopepodCore({ baseUrl: 'https://copepod.example' });
export const list = (c) => new RecordsApi(core).records('org1', 'app1', c).list();
