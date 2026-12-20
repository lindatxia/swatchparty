import {fetchAzazie} from './azazie.mjs';
import {azazie} from './swatch-data.js';
import {reconcile} from './reconcile-swatches.js';
const rows=await fetchAzazie();
const {pending}=reconcile('azazie',azazie,rows);
console.log(JSON.stringify({shades:Object.keys(rows).length,fabrics:new Set(Object.values(rows).flatMap(r=>r.fabrics)).size,pending:Object.keys(pending).length,added:Object.keys(rows).filter(n=>!azazie[n]),different:Object.keys(rows).filter(n=>rows[n].hex!==azazie[n]?.hex||rows[n].image!==azazie[n]?.image)}));
