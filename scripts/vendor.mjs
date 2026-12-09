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
