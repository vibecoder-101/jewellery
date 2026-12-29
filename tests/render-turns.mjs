import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { suites } from '../src/components/pairings.js';
const previewsOnly = process.argv.includes('--previews-only');
// Bake a lightweight, draggable fallback for devices without WebGL from the same models.
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const p = await browser.newPage();
  await p.goto('http://localhost:5180/admin');
  const bounds = {};
  for (const { main, pair } of suites)
    for (const id of [main, pair]) {
      const { size, url, preview } = await p.evaluate(
        async ({ id, paired, previewsOnly }) => {
          const module = '/src/components/pieces.js';
          const src = await (await fetch(module)).text();
          const T = await import(
            src.match(/from ["']([^"']+three\.js[^"']*)["']/)[1]
          );
          const { makePiece, ready } = await import(module);
          if (!(await ready)) throw Error('Missing jewellery reference');
          const { studio } = await import('/src/components/studio.js');
          const model = makePiece(id, paired);
          const { x, y } = model.size;
          const d = paired ? 296 : 544;
          const width = Math.max(x, y, model.size.z) * 1.12;
          const canvas = document.createElement('canvas');
          canvas.width = previewsOnly ? d : d * 6;
          canvas.height = previewsOnly ? d : d * 4;
          const ctx = canvas.getContext('2d');
          const renderer = new T.WebGLRenderer({
            alpha: true,
            antialias: true,
          });
          renderer.setSize(d, d);
          renderer.toneMapping = T.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 0.78;
          const scene = new T.Scene();
          scene.environment = studio();
          const key = new T.DirectionalLight(0xfff1dd, 1.54);
          const edge = new T.DirectionalLight(0xffce87, 2.4);
          key.position.set(1.6, 3, 4);
          edge.position.set(-4, 2, -2);
          scene.add(
            key,
            edge,
            new T.HemisphereLight(0xfff5e2, 0x945731, 0.34),
            model.pivot,
          );
          const w = width / 2;
          const camera = new T.OrthographicCamera(-w, w, w, -w, 0.1, 50);
          camera.position.z = 1100;
          camera.far = 2400;
          camera.updateProjectionMatrix();
          let preview;
          for (let i = 0; i < (previewsOnly ? 1 : 24); i++) {
            const a = (i * Math.PI) / 12;
            if (paired) model.spread(0, a);
            else model.pivot.rotation.y = a;
            model.update(0, 0, 0);
            renderer.render(scene, camera);
            if (i === 0)
              preview = renderer.domElement
                .toDataURL('image/webp', 0.92)
                .split(',')[1];
            ctx.drawImage(
              renderer.domElement,
              d * (i % 6),
              d * Math.floor(i / 6),
            );
          }
          model.dispose();
          scene.environment.dispose();
          renderer.dispose();
          return {
            size: [x, y, width].map((n) => +n.toFixed(4)),
            preview,
            url: previewsOnly
              ? null
              : canvas.toDataURL('image/webp', 0.93).split(',')[1],
          };
        },
        { id, paired: id === pair, previewsOnly },
      );
      writeFileSync(
        'public/turns/' + id + '-front.webp',
        Buffer.from(preview, 'base64'),
      );
      bounds[id] = size;
      if (!previewsOnly)
        writeFileSync(
          'public/turns/' + id + '.webp',
          Buffer.from(url, 'base64'),
        );
      console.log(id, size);
    }
  if (!previewsOnly)
    writeFileSync(
      'src/components/bounds.json',
      JSON.stringify(bounds, null, 2) + '\n',
    );
} finally {
  await browser.close();
}
