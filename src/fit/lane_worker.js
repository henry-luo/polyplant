// A fitter lane (see lanes.js): runs fit queries posted by the thread that
// owns the pool, in lockstep with it. Works as a browser module worker and
// as a Node worker thread.
import { lane } from './mesh_fit.js';

const node = globalThis.process?.versions?.node ? await import('node:worker_threads') : null;
const port = node ? node.parentPort : self;
const receive = (data) => { if (data === 'ping') port.postMessage('pong'); else lane(data); };
if (node) node.parentPort.on('message', receive);
else self.onmessage = (event) => receive(event.data);
port.postMessage('ready');
