const SVG = 'http://www.w3.org/2000/svg';

/** Width of the curved glass edge, and how far it bends what is behind, in px. */
const BEVEL = 14;
const BEND = 36;

/**
 * Displacement map of a rounded glass slab: flat in the middle, and near the
 * edge bent inward along the edge normal. Red is the x shift and green the y
 * shift; mid-gray means none.
 */
function displacementMap(width: number, height: number, radius: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(width, height);
  const bevel = Math.min(BEVEL, width / 2, height / 2);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - width / 2;
      const dy = y + 0.5 - height / 2;
      // Position relative to the centers of the corner circles.
      const qx = Math.abs(dx) - (width / 2 - radius);
      const qy = Math.abs(dy) - (height / 2 - radius);

      let nx = 0;
      let ny = 0;
      let depth: number;
      if (qx > 0 && qy > 0) {
        const length = Math.hypot(qx, qy);
        nx = qx / length;
        ny = qy / length;
        depth = radius - length;
      } else if (qx > qy) {
        nx = 1;
        depth = radius - qx;
      } else {
        ny = 1;
        depth = radius - qy;
      }

      const slope = Math.min(Math.max(1 - depth / bevel, 0), 1) ** 2;
      const i = (y * width + x) * 4;
      image.data[i] = 128 - Math.sign(dx) * nx * slope * 127;
      image.data[i + 1] = 128 - Math.sign(dy) * ny * slope * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

let nextId = 0;

/**
 * Makes an element refract what is behind it, following its size. Returns the
 * cleanup. Only Chromium (WebView2) bends backdrops; elsewhere the plain blur
 * from App.css stays.
 */
export function refract(element: HTMLElement): () => void {
  if (!('chrome' in window)) return () => {};

  const id = `refraction-${nextId++}`;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  const filter = document.createElementNS(SVG, 'filter');
  filter.id = id;
  filter.setAttribute('filterUnits', 'userSpaceOnUse');
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  const map = document.createElementNS(SVG, 'feImage');
  map.setAttribute('result', 'map');
  const displace = document.createElementNS(SVG, 'feDisplacementMap');
  displace.setAttribute('in', 'SourceGraphic');
  displace.setAttribute('in2', 'map');
  displace.setAttribute('scale', String(BEND));
  displace.setAttribute('xChannelSelector', 'R');
  displace.setAttribute('yChannelSelector', 'G');
  filter.append(map, displace);
  svg.append(filter);
  document.body.append(svg);

  let latest = '';
  const update = async () => {
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    if (width === 0 || height === 0) return;
    const radius = Math.min(
      parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0,
      width / 2,
      height / 2,
    );
    for (const node of [filter, map]) {
      node.setAttribute('width', String(width));
      node.setAttribute('height', String(height));
    }

    // An element whose filter has no map yet isn't painted at all. Until the
    // map has loaded, fall back to the plain blur from App.css.
    element.style.backdropFilter = '';
    const href = displacementMap(width, height, radius);
    latest = href;
    map.setAttribute('href', href);
    await new Promise<void>(resolve => {
      const image = new Image();
      image.onload = () => requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      image.src = href;
    });
    if (latest === href) element.style.backdropFilter = `blur(var(--glass-blur)) url(#${id}) saturate(1.5)`;
  };

  const observer = new ResizeObserver(() => void update());
  observer.observe(element, { box: 'border-box' });
  return () => {
    observer.disconnect();
    latest = '';
    element.style.backdropFilter = '';
    svg.remove();
  };
}
