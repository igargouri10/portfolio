// Copies the pinned three.js build and Inter (latin 400/600/700) from node_modules into vendor/.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const copy = (from, to) => {
  const dest = path.join(root, 'vendor', to);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(root, 'node_modules', from), dest);
  console.log('vendor/' + to);
};

copy('three/build/three.module.min.js', 'three.module.min.js');
for (const w of [400, 600, 700]) {
  copy(`@fontsource/inter/files/inter-latin-${w}-normal.woff2`, `inter/inter-latin-${w}-normal.woff2`);
}
copy('@fontsource/inter/LICENSE', 'inter/LICENSE');
for (const w of [300, 400]) copy(`@fontsource/geist-sans/files/geist-sans-latin-${w}-normal.woff2`, `geist/geist-sans-latin-${w}-normal.woff2`);
copy('@fontsource/geist-mono/files/geist-mono-latin-400-normal.woff2', 'geist/geist-mono-latin-400-normal.woff2');
copy('@fontsource/geist-sans/LICENSE', 'geist/LICENSE');

// RoundedBoxGeometry addon, re-pointed at the vendored build (no import map needed).
const addon = path.join(root, 'vendor', 'three-rounded-box.js');
const src = fs.readFileSync(path.join(root, 'node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'), 'utf8');
fs.writeFileSync(addon, src.replace("from 'three';", "from './three.module.min.js';"));
console.log('vendor/three-rounded-box.js');

// GLTFLoader and its one dependency, re-pointed at the vendored build (no import map needed).
const examples = (rel) => fs.readFileSync(path.join(root, 'node_modules/three/examples/jsm', rel), 'utf8');
fs.writeFileSync(path.join(root, 'vendor', 'three-buffer-geometry-utils.js'),
  examples('utils/BufferGeometryUtils.js').replace("from 'three';", "from './three.module.min.js';"));
fs.writeFileSync(path.join(root, 'vendor', 'three-gltf-loader.js'),
  examples('loaders/GLTFLoader.js').replace("from 'three';", "from './three.module.min.js';").replace("'../utils/BufferGeometryUtils.js'", "'./three-buffer-geometry-utils.js'"));
console.log('vendor/three-gltf-loader.js, vendor/three-buffer-geometry-utils.js');
// vendor/models/RobotExpressive.glb (CC0) is committed as is; it is not in the npm package.
