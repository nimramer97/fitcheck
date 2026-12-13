/**
 * FitCheck Photo Measurement Tool (1-Step Direct Mode)
 * Upload a photo -> Drag ONE box over the room or furniture -> Apply directly to 2D.
 */
window.FitCheckPhotoMeasure = (() => {
  const U = window.FitCheckUnits;

  let canvas = null;
  let ctx = null;
  let img = null;
  let drawing = false;
  let mode = 'room'; // 'room' | 'furniture'
  let onApplyCallback = null;

  // Single selection box in natural image pixels: { x1, y1, x2, y2 }
  let box = null;
  let drawRect = { x: 0, y: 0, w: 1, h: 1, scale: 1 };

  const els = {};

  function cacheElements() {
    els.modal = document.getElementById('photoMeasureModal');
    els.title = document.getElementById('photoMeasureTitle');
    els.fileInput = document.getElementById('photoFileInput');
    els.cameraInput = document.getElementById('pmCameraInput');
    els.libraryInput = document.getElementById('pmLibraryInput');
    els.takePhotoBtn = document.getElementById('pmTakePhotoBtn');
    els.photoLibraryBtn = document.getElementById('pmPhotoLibraryBtn');
    els.chooseFileBtn = document.getElementById('pmChooseFileBtn');
    els.canvas = document.getElementById('photoMeasureCanvas');
    els.placeholder = document.getElementById('photoCanvasPlaceholder');
    els.framingSelect = document.getElementById('pmFramingSelect');
    els.unitSelect = document.getElementById('pmRefUnitSelect');
    els.furnitureFields = document.getElementById('pmFurnitureFields');
    els.furnName = document.getElementById('pmFurnNameInput');
    els.furnCategory = document.getElementById('pmFurnCategorySelect');
    els.resultLength = document.getElementById('pmResultLength');
    els.resultWidth = document.getElementById('pmResultWidth');
    els.applyBtn = document.getElementById('pmApplyBtn');
    els.closeBtn = document.getElementById('pmCloseBtn');
    els.clearBtn = document.getElementById('pmClearLinesBtn');
  }

  /**
   * Estimates cm per pixel from the full photo framing preset (no manual calibration step needed).
   */
  function getCmPerPixel() {
    if (!img) return null;
    const presetWidthCm = Number(els.framingSelect.value) || 300;
    return presetWidthCm / img.width;
  }

  function getMeasuredDimensionsCm() {
    const cmPerPx = getCmPerPixel();
    if (!cmPerPx || !box) return { lengthCm: null, widthCm: null };
    const pxW = Math.abs(box.x2 - box.x1);
    const pxH = Math.abs(box.y2 - box.y1);
    if (pxW < 8 || pxH < 8) return { lengthCm: null, widthCm: null };
    return {
      lengthCm: Number(Math.max(15, pxW * cmPerPx).toFixed(1)),
      widthCm: Number(Math.max(15, pxH * cmPerPx).toFixed(1)),
    };
  }

  function updateReadout() {
    const unit = els.unitSelect.value;
    const { lengthCm, widthCm } = getMeasuredDimensionsCm();
    els.resultLength.textContent = lengthCm
      ? `${U.formatLength(lengthCm, unit)} (${Math.round(lengthCm)} cm)`
      : '—';
    els.resultWidth.textContent = widthCm
      ? `${U.formatLength(widthCm, unit)} (${Math.round(widthCm)} cm)`
      : '—';
    els.applyBtn.disabled = !(lengthCm && widthCm);
  }

  function computeDrawRect() {
    if (!img) return;
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.min(cw / img.width, ch / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    drawRect = {
      x: (cw - w) / 2,
      y: (ch - h) / 2,
      w,
      h,
      scale,
    };
  }

  function clientToImagePt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = ((clientX - rect.left) / rect.width) * canvas.width;
    const sy = ((clientY - rect.top) / rect.height) * canvas.height;
    return {
      x: Math.max(0, Math.min(img.width, (sx - drawRect.x) / drawRect.scale)),
      y: Math.max(0, Math.min(img.height, (sy - drawRect.y) / drawRect.scale)),
    };
  }

  function imageToCanvasPt(ix, iy) {
    return {
      x: drawRect.x + ix * drawRect.scale,
      y: drawRect.y + iy * drawRect.scale,
    };
  }

  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!img) return;
    computeDrawRect();
    ctx.drawImage(img, drawRect.x, drawRect.y, drawRect.w, drawRect.h);

    if (!box) return;
    const p1 = imageToCanvasPt(Math.min(box.x1, box.x2), Math.min(box.y1, box.y2));
    const p2 = imageToCanvasPt(Math.max(box.x1, box.x2), Math.max(box.y1, box.y2));
    const w = p2.x - p1.x;
    const h = p2.y - p1.y;

    ctx.save();
    ctx.fillStyle = 'rgba(201, 110, 132, 0.22)';
    ctx.fillRect(p1.x, p1.y, w, h);
    ctx.strokeStyle = '#c96e84';
    ctx.lineWidth = 3;
    ctx.strokeRect(p1.x, p1.y, w, h);

    // Corner handles
    ctx.fillStyle = '#fff';
    [
      [p1.x, p1.y],
      [p2.x, p1.y],
      [p1.x, p2.y],
      [p2.x, p2.y],
    ].forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    const { lengthCm, widthCm } = getMeasuredDimensionsCm();
    if (lengthCm && widthCm) {
      const unit = els.unitSelect.value;
      const label = `${U.formatLength(lengthCm, unit)} × ${U.formatLength(widthCm, unit)}`;
      ctx.font = '600 12px Inter, Segoe UI, sans-serif';
      const tw = ctx.measureText(label).width + 14;
      const lx = p1.x + w / 2;
      const ly = Math.max(14, p1.y - 14);
      ctx.fillStyle = 'rgba(58, 38, 34, 0.9)';
      ctx.fillRect(lx - tw / 2, ly - 11, tw, 22);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, lx, ly);
    }
    ctx.restore();
  }

  function handlePointerDown(e) {
    if (!img) return;
    const pt = clientToImagePt(e.clientX, e.clientY);
    drawing = true;
    box = { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
    if (canvas.setPointerCapture && e.pointerId !== undefined) {
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    }
    render();
    updateReadout();
  }

  function handlePointerMove(e) {
    if (!drawing || !img || !box) return;
    const pt = clientToImagePt(e.clientX, e.clientY);
    box.x2 = pt.x;
    box.y2 = pt.y;
    render();
    updateReadout();
  }

  function handlePointerUp() {
    drawing = false;
  }

  function open(openMode, defaultUnit, callback) {
    mode = openMode;
    onApplyCallback = callback;
    els.unitSelect.value = defaultUnit || 'ft';
    els.framingSelect.value = mode === 'room' ? '400' : '220';
    els.title.textContent =
      mode === 'room' ? 'Measure Room from Photo' : 'Measure Furniture from Photo';
    els.furnitureFields.hidden = mode !== 'furniture';
    els.applyBtn.textContent =
      mode === 'room' ? 'Use Room Dimensions' : 'Add to 2D Room';
    updateReadout();
    els.modal.hidden = false;
    render();
  }

  function close() {
    els.modal.hidden = true;
    img = null;
    box = null;
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (els.placeholder) {
      els.placeholder.hidden = false;
    }
  }

  function handleImageFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const loaded = new Image();
    loaded.onload = () => {
      // Downscale large phone photos to max 1000px to keep memory & rendering fast
      const maxDim = 1000;
      const scale = Math.min(1, maxDim / Math.max(loaded.width, loaded.height));
      const targetW = Math.max(1, Math.round(loaded.width * scale));
      const targetH = Math.max(1, Math.round(loaded.height * scale));
      const off = document.createElement('canvas');
      off.width = targetW;
      off.height = targetH;
      off.getContext('2d').drawImage(loaded, 0, 0, targetW, targetH);
      URL.revokeObjectURL(objectUrl);

      img = off;
      // Auto-place an initial box covering 60% of the photo so user gets instant dimensions
      box = {
        x1: img.width * 0.2,
        y1: img.height * 0.2,
        x2: img.width * 0.8,
        y2: img.height * 0.8,
      };
      els.placeholder.hidden = true;
      render();
      updateReadout();
    };
    loaded.src = objectUrl;
    e.target.value = '';
  }

  function init() {
    cacheElements();
    canvas = els.canvas;
    ctx = canvas.getContext('2d');

    els.takePhotoBtn.addEventListener('click', () => els.cameraInput.click());
    els.photoLibraryBtn.addEventListener('click', () => els.libraryInput.click());
    els.chooseFileBtn.addEventListener('click', () => els.fileInput.click());

    els.cameraInput.addEventListener('change', handleImageFile);
    els.libraryInput.addEventListener('change', handleImageFile);
    els.fileInput.addEventListener('change', handleImageFile);

    els.framingSelect.addEventListener('change', () => {
      render();
      updateReadout();
    });

    els.unitSelect.addEventListener('change', () => {
      render();
      updateReadout();
    });

    els.clearBtn.addEventListener('click', () => {
      box = null;
      render();
      updateReadout();
    });

    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    els.closeBtn.addEventListener('click', close);

    els.applyBtn.addEventListener('click', () => {
      const { lengthCm, widthCm } = getMeasuredDimensionsCm();
      if (!lengthCm || !widthCm) return;
      const payload = {
        lengthCm,
        widthCm,
        unit: els.unitSelect.value,
        name: (els.furnName.value || '').trim() || 'Measured Item',
        category: els.furnCategory.value || 'Other',
      };
      const cb = onApplyCallback;
      close();
      if (cb) {
        try {
          cb(payload);
        } catch (err) {
          console.error('Photo measure apply error:', err);
        }
      }
    });
  }

  return {
    init,
    open,
  };
})();
