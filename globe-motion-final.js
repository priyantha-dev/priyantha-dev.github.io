(() => {
  'use strict';

  const TWO_PI = Math.PI * 2;
  const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /* Universal 2D canvas sphere renderer. It creates genuine horizontal Earth
     rotation from an equirectangular world texture without external libraries. */
  function createGlobeRenderer(stage, canvas) {
    if (!canvas) return null;
    const context = canvas.getContext('2d', { alpha: true, willReadFrequently: false });
    if (!context) return null;

    const textureCanvas = document.createElement('canvas');
    const textureContext = textureCanvas.getContext('2d', { willReadFrequently: true });
    if (!textureContext) return null;

    let texturePixels = null;
    let textureWidth = 0;
    let textureHeight = 0;
    let mapSize = 0;
    let outputImage = null;
    let destinationPixels = null;
    let destinationIndex = null;
    let sourceU = null;
    let sourceV = null;
    let shade = null;
    let rimBlue = null;
    let highlight = null;
    let ready = false;

    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      textureWidth = image.naturalWidth || image.width;
      textureHeight = image.naturalHeight || image.height;
      textureCanvas.width = textureWidth;
      textureCanvas.height = textureHeight;
      textureContext.drawImage(image, 0, 0);
      try {
        texturePixels = textureContext.getImageData(0, 0, textureWidth, textureHeight).data;
      } catch (error) {
        console.warn('Earth texture could not be prepared; using image fallback.', error);
        return;
      }
      ready = true;
      stage.classList.add('canvas-globe-ready');
    };
    image.onerror = () => console.warn('Earth texture could not be loaded; using image fallback.');
    image.src = 'earth-texture.png';

    function buildSphereMap(size) {
      mapSize = size;
      canvas.width = size;
      canvas.height = size;
      context.clearRect(0, 0, size, size);
      outputImage = context.createImageData(size, size);
      destinationPixels = outputImage.data;

      const pixelIndices = [];
      const uValues = [];
      const vValues = [];
      const shadeValues = [];
      const rimValues = [];
      const highlightValues = [];
      const radius = size * 0.485;
      const centre = size / 2;
      const light = { x: -0.48, y: -0.54, z: 0.78 };
      const lightLength = Math.hypot(light.x, light.y, light.z);
      light.x /= lightLength; light.y /= lightLength; light.z /= lightLength;

      for (let y = 0; y < size; y += 1) {
        const ny = (y + 0.5 - centre) / radius;
        for (let x = 0; x < size; x += 1) {
          const nx = (x + 0.5 - centre) / radius;
          const squared = nx * nx + ny * ny;
          if (squared > 1) continue;
          const nz = Math.sqrt(Math.max(0, 1 - squared));
          const longitude = Math.atan2(nx, nz);
          const latitude = Math.asin(clamp(-ny, -1, 1));
          const u = ((longitude / TWO_PI) + 0.5) * textureWidth;
          const v = (0.5 - latitude / Math.PI) * (textureHeight - 1);
          const diffuse = Math.max(0, nx * light.x + ny * light.y + nz * light.z);
          const edge = Math.pow(1 - nz, 2.35);
          const specular = Math.pow(Math.max(0, nx * -0.28 + ny * -0.34 + nz * 0.90), 24);

          pixelIndices.push(y * size + x);
          uValues.push(Math.floor(u));
          vValues.push(Math.floor(v));
          shadeValues.push(Math.round((0.64 + diffuse * 0.36) * 255));
          rimValues.push(Math.round(edge * 46));
          highlightValues.push(Math.round(specular * 46));
        }
      }

      destinationIndex = new Uint32Array(pixelIndices);
      sourceU = new Uint16Array(uValues);
      sourceV = new Uint16Array(vValues);
      shade = new Uint8Array(shadeValues);
      rimBlue = new Uint8Array(rimValues);
      highlight = new Uint8Array(highlightValues);
    }

    function resize() {
      const cssSize = Math.max(90, canvas.getBoundingClientRect().width || 300);
      const density = Math.min(window.devicePixelRatio || 1, 1.28);
      const wanted = Math.round(clamp(cssSize * density, 170, 360));
      if (wanted !== mapSize && texturePixels) buildSphereMap(wanted);
    }

    function draw(spinAngle) {
      if (!ready || !texturePixels) return;
      resize();
      const data = destinationPixels;
      data.fill(0);
      const rotationOffset = Math.floor((((spinAngle + 22 * Math.PI / 180) % TWO_PI + TWO_PI) % TWO_PI) / TWO_PI * textureWidth);

      for (let i = 0; i < destinationIndex.length; i += 1) {
        const u = (sourceU[i] + rotationOffset) % textureWidth;
        const source = (sourceV[i] * textureWidth + u) * 4;
        const destination = destinationIndex[i] * 4;
        const lightScale = shade[i] / 255;
        const rim = rimBlue[i];
        const shine = highlight[i];
        data[destination] = Math.min(255, texturePixels[source] * lightScale + shine * 0.72);
        data[destination + 1] = Math.min(255, texturePixels[source + 1] * lightScale + rim * 0.36 + shine * 0.88);
        data[destination + 2] = Math.min(255, texturePixels[source + 2] * lightScale + rim + shine);
        data[destination + 3] = 255;
      }
      context.putImageData(outputImage, 0, 0);
    }

    return { draw, canvas, get ready() { return ready; } };
  }

  function initialiseSolarOrbit(stage) {
    if (!stage || stage.dataset.motionOrbitReady === 'true') return;

    const countryItems = qsa('.geo-orbit .geo-node', stage);
    const socialItems = qsa('.global-social-orbit .orbit-logo', stage);
    const toolItems = qsa('.ai-tools-orbit .ai-tool', stage);
    const outerItems = [];
    const outerCount = Math.max(socialItems.length, toolItems.length);
    for (let index = 0; index < outerCount; index += 1) {
      if (socialItems[index]) outerItems.push(socialItems[index]);
      if (toolItems[index]) outerItems.push(toolItems[index]);
    }
    const fallbackGlobe = stage.querySelector('.globe-picture-clear');
    const canvas = stage.querySelector('.globe-canvas');
    const rings = qsa('.globe-ring', stage);
    if (!countryItems.length || !socialItems.length || !fallbackGlobe) return;

    const globeRenderer = createGlobeRenderer(stage, canvas);

    stage.dataset.motionOrbitReady = 'true';
    stage.classList.remove('orbit-static', 'orbit-active', 'orbit-paused', 'orbit-reduced-motion');
    stage.classList.add('motion-orbit-ready');

    let frameId = 0;
    let resizeObserver = null;
    let intersectionObserver = null;
    let lastFrame = performance.now();
    let motionSeconds = 0;
    let lastRenderAt = 0;
    let pageVisible = !document.hidden;
    let stageVisible = true;
    const pauseSources = new Set();
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
    const speedFactor = reduceMotion ? 0.22 : 1;
    const allMovingItems = [...countryItems, ...outerItems];

    function setPaused(source, paused) {
      if (paused) pauseSources.add(source);
      else pauseSources.delete(source);
      stage.classList.toggle('motion-orbit-paused', pauseSources.size > 0);
      if (paused) render(true);
    }

    allMovingItems.forEach((item, index) => {
      const key = `item-${index}`;
      item.addEventListener('pointerenter', () => setPaused(key, true));
      item.addEventListener('pointerleave', () => setPaused(key, false));
      item.addEventListener('focus', () => setPaused(key, true));
      item.addEventListener('blur', () => setPaused(key, false));
    });

    function visibleItems(items) {
      return items.filter((item) => item.offsetParent !== null && getComputedStyle(item).display !== 'none');
    }

    function maxSize(items) {
      return items.reduce((result, item) => ({
        width: Math.max(result.width, item.offsetWidth || 0),
        height: Math.max(result.height, item.offsetHeight || 0)
      }), { width: 0, height: 0 });
    }

    function placeOnOrbit(item, x, y, depth, extraScale = 1) {
      const width = item.offsetWidth || 40;
      const height = item.offsetHeight || 40;
      const scale = (0.88 + depth * 0.16) * extraScale;
      const opacity = 0.80 + depth * 0.20;
      const z = -18 + depth * 36;

      item.style.setProperty('--motion-x', `${(x - width / 2).toFixed(2)}px`);
      item.style.setProperty('--motion-y', `${(y - height / 2).toFixed(2)}px`);
      item.style.setProperty('--motion-z', `${z.toFixed(2)}px`);
      item.style.setProperty('--motion-depth-scale', scale.toFixed(4));
      item.style.setProperty('--motion-opacity', opacity.toFixed(3));
      item.style.setProperty('z-index', String(42 + Math.round(depth * 48)), 'important');
    }

    function orbitGroup(items, centreX, centreY, rx, ry, angleBase, direction, period, phase) {
      const visible = visibleItems(items);
      if (!visible.length) return;
      const movingAngle = direction * (motionSeconds / period) * TWO_PI;
      visible.forEach((item, index) => {
        const angle = movingAngle + phase + angleBase + index * TWO_PI / visible.length;
        const sin = Math.sin(angle);
        const depth = (sin + 1) / 2;
        const x = centreX + rx * Math.cos(angle);
        const y = centreY + ry * sin;
        placeOnOrbit(item, x, y, depth, 0.99 + depth * 0.015);
      });
    }

    function safeRadius(requested, maximum) {
      return Math.max(12, Math.min(requested, maximum));
    }

    function render(force = false) {
      const rect = stage.getBoundingClientRect();
      if (rect.width < 80 || rect.height < 80) return;

      const compact = rect.width <= 620;
      const veryCompact = rect.width <= 390;
      const centreX = rect.width / 2;
      const centreY = rect.height * 0.49;
      const globeElement = globeRenderer?.canvas || fallbackGlobe;
      const globeWidth = globeElement.offsetWidth || rect.width * (compact ? 0.45 : 0.43);
      const countryVisible = visibleItems(countryItems);
      const outerVisible = visibleItems(outerItems);
      const countrySize = maxSize(countryVisible);
      const outerSize = maxSize(outerVisible);
      const edgeInset = compact ? 4 : 3;

      const countryMaxRx = rect.width / 2 - countrySize.width / 2 - edgeInset;
      const countryMaxRy = Math.min(centreY - countrySize.height / 2 - edgeInset, rect.height - centreY - countrySize.height / 2 - edgeInset);
      const outerMaxRx = rect.width / 2 - outerSize.width / 2 - edgeInset;
      const outerMaxRy = Math.min(centreY - outerSize.height / 2 - edgeInset, rect.height - centreY - outerSize.height / 2 - edgeInset);

      const countryRx = safeRadius(Math.max(rect.width * (compact ? 0.285 : 0.295), globeWidth / 2 + countrySize.width / 2 + (compact ? 2 : 8)), countryMaxRx);
      const countryRy = safeRadius(Math.max(rect.height * (compact ? 0.255 : 0.268), globeWidth / 2 + countrySize.height / 2 + (compact ? 2 : 6)), countryMaxRy);
      const outerRx = safeRadius(Math.max(rect.width * (compact ? 0.472 : 0.487), countryRx + countrySize.width / 2 + outerSize.width / 2 + (compact ? 12 : 20)), outerMaxRx);
      const outerRy = safeRadius(Math.max(rect.height * (compact ? 0.425 : 0.452), countryRy + countrySize.height / 2 + outerSize.height / 2 + (compact ? 10 : 18)), outerMaxRy);
      const middleRx = (countryRx + outerRx) / 2;
      const middleRy = (countryRy + outerRy) / 2;

      stage.style.setProperty('--country-orbit-width', `${(countryRx * 2).toFixed(2)}px`);
      stage.style.setProperty('--country-orbit-height', `${(countryRy * 2).toFixed(2)}px`);
      stage.style.setProperty('--middle-orbit-width', `${(middleRx * 2).toFixed(2)}px`);
      stage.style.setProperty('--middle-orbit-height', `${(middleRy * 2).toFixed(2)}px`);
      stage.style.setProperty('--social-orbit-width', `${(outerRx * 2).toFixed(2)}px`);
      stage.style.setProperty('--social-orbit-height', `${(outerRy * 2).toFixed(2)}px`);

      /* Earth rotates on its own vertical axis; no flat-disc rotation. */
      const globePeriod = veryCompact ? 48 : compact ? 42 : 36;
      const globeSpin = (motionSeconds / globePeriod) * TWO_PI;
      const globeWave = reduceMotion ? 0 : Math.sin(motionSeconds * TWO_PI / (compact ? 10.5 : 9));
      stage.style.setProperty('--motion-globe-y', `${(globeWave * (compact ? 3 : 5.5)).toFixed(2)}px`);
      stage.style.setProperty('--motion-globe-scale', `${(1 + globeWave * 0.0035).toFixed(4)}`);
      globeRenderer?.draw(globeSpin);

      /* Two stable planetary systems: country labels inside, all digital icons outside. */
      orbitGroup(countryItems, centreX, centreY, countryRx, countryRy, -Math.PI / 2, 1, veryCompact ? 54 : compact ? 50 : 46, 0);
      orbitGroup(outerItems, centreX, centreY, outerRx, outerRy, 0, -1, veryCompact ? 84 : compact ? 78 : 72, -0.16);

      const ringPeriods = compact ? [34, 49, 76] : [31, 47, 73];
      const ringDirections = [1, -1, 1];
      rings.forEach((ring, index) => {
        const degrees = (motionSeconds / ringPeriods[index]) * 360 * ringDirections[index];
        ring.style.setProperty('--motion-ring-rotation', `${degrees.toFixed(3)}deg`);
      });
    }

    function animationLoop(now) {
      const delta = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now;
      const active = pageVisible && stageVisible;
      if (active && pauseSources.size === 0) {
        motionSeconds += delta * speedFactor;
        if (now - lastRenderAt >= 32) {
          render();
          lastRenderAt = now;
        }
      }
      frameId = requestAnimationFrame(animationLoop);
    }

    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(() => render(true));
      resizeObserver.observe(stage);
    } else {
      window.addEventListener('resize', render, { passive: true });
    }

    if ('IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver((entries) => {
        stageVisible = entries.some((entry) => entry.isIntersecting);
        lastFrame = performance.now();
        if (stageVisible) render(true);
      }, { rootMargin: '120px' });
      intersectionObserver.observe(stage);
    }

    stage.addEventListener('solar-orbit-seek', (event) => {
      const requested = Number(event.detail);
      if (Number.isFinite(requested)) {
        motionSeconds = Math.max(0, requested);
        render(true);
      }
    });

    document.addEventListener('visibilitychange', () => {
      pageVisible = !document.hidden;
      lastFrame = performance.now();
      if (pageVisible) render(true);
    });

    window.addEventListener('pagehide', () => {
      cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
    }, { once: true });

    render(true);
    frameId = requestAnimationFrame(animationLoop);
  }

  function boot() {
    qsa('.globe-stage-global').forEach(initialiseSolarOrbit);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
