/**
 * FitCheck Photo Measurement Tool
 * Upload a photo -> Calibrate using a known reference length -> Measure Length & Width in 2D.
 */
window.FitCheckPhotoMeasure = (() => {
  const U = window.FitCheckUnits;

  let canvas = null;
  let ctx = null;
  let img = null;
  let activeStep = 'calib'; // 'calib' | 'length' | 'width'
  let drawing = false;
  let mode = 'room'; // 'room' | 'furniture'
  let onApplyCallback = null;

  const lines = {
    calib: null,  // { x1, y1, x2, y2 } in image-natural pixels
    length: null,
    width: null,
  };

  let drawRect = { x: 0, y: 0, w: 1, h: 1, scale: 1 };

  const els = {};

  function cacheElements() {
    els.modal = document.getElementById('photoMeasureModal');
    els.title = document.getElementById('photoMeasureTitle');
    els.fileInput = document.getElementById('photoFileInput');
    els.canvas = document.getElementById('photoMeasureCanvas');
    els.placeholder = document.getElementById('photoCanvasPlaceholder');
    els.stepBtns = {
      calib: document.getElementById('pmStepCalibBtn'),
      length: document.getElementById('pmStepLengthBtn'),
      width: document.getElementById('pmStepWidthBtn'),
    };
    els.stepHint = document.getElementById('pmStepHint');
    els.refValue = document.getElementById('pmRefValueInput');
    els.refUnit = document.getElementById('pmRefUnitSelect');
    els.furnitureFields = document.getElementById('pmFurnitureFields');
    els.furnName = document.getElementById('pmFurnNameInput');
    els.furnCategory = document.getElementById('pmFurnCategorySelect');
    els.resultLength = document.getElementById('pmResultLength');
    els.resultWidth = document.getElementById('pmResultWidth');
    els.applyBtn = document.getElementById('pmApplyBtn');
    els.closeBtn = document.getElementById('pmCloseBtn');
    els.clearLinesBtn = document.getElementById('pmClearLinesBtn');
  }

  function linePxLength(line) {
    if (!line) return 0;
    return Math.hypot(line.x2 - line.x1, line.y2 - line.y1);
  }

  function getCmPerPixel() {
    const px = linePxLength(lines.calib);
    const refVal = parseFloat(els.refValue.value);
    if (!px || !refVal || refVal <= 0) return null;
    const refCm = U.toCm(refVal, els.refUnit.value);
    return refCm / px;
  }

  function getMeasuredDimensionsCm() {
    const cmPerPx = getCmPerPixel();
    if (!cmPerPx) return { lengthCm: null, widthCm: null };
    const lPx = linePxLength(lines.length);
    const wPx = linePxLength(lines.width);
    return {
      lengthCm: lPx > 0 ? Number((lPx * cmPerPx).toFixed(1)) : null,
      widthCm: wPx > 0 ? Number((wPx * cmPerPx).toFixed(1)) : null,
    };
  }

  function setStep(step) {
    activeStep = step;
    Object.entries(els.stepBtns).forEach(([k, btn]) => {
      btn.classList.toggle('active', k === step);
    });
    const hints = {
      calib: 'Step 1: Drag a line across a known object in the photo (e.g., a door = 90 cm or 3 ft) and enter its size below.',
      length: 'Step 2: Drag a line across the Length you want to measure.',
      width: 'Step 3: Drag a line across the Width you want to measure.',
    };
    els.stepHint.textContent = hints[step];
  }

  function updateReadout() {
    const unit = els.refUnit.value;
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
    const cw = canvas.width;
    const ch = canvas.height;
    if (!img) return;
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

  function drawLineOverlay(line, color, label) {
    if (!line) return;
    const p1 = imageToCanvasPt(line.x1, line.y1);
    const p2 = imageToCanvasPt(line.x2, line.y2);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    [p1, p2].forEach((p) => {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    if (label) {
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      ctx.font = '600 12px Inter, Segoe UI, sans-serif';
      const tw = ctx.measureText(label).width + 12;
      ctx.fillStyle = 'rgba(58, 38, 34, 0.88)';
      ctx.fillRect(mx - tw / 2, my - 22, tw, 20);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, mx, my - 12);
    }
    ctx.restore();
  }

  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!img) return;
    computeDrawRect();
    ctx.drawImage(img, drawRect.x, drawRect.y, drawRect.w, drawRect.h);

    const unit = els.refUnit.value;
    const cmPerPx = getCmPerPixel();

    if (lines.calib) {
      const refVal = parseFloat(els.refValue.value);
      const lbl = refVal > 0 ? `Ref: ${refVal} ${unit}` : 'Ref';
      drawLineOverlay(lines.calib, '#d97706', lbl);
    }
    if (lines.length) {
      const lenCm = cmPerPx ? linePxLength(lines.length) * cmPerPx : null;
      const lbl = lenCm ? `L: ${U.formatLength(lenCm, unit)}` : 'Length';
      drawLineOverlay(lines.length, '#c96e84', lbl);
    }
    if (lines.width) {
      const widCm = cmPerPx ? linePxLength(lines.width) * cmPerPx : null;
      const lbl = widCm ? `W: ${U.formatLength(widCm, unit)}` : 'Width';
      drawLineOverlay(lines.width, '#2e6f40', lbl);
    }
  }

  function handlePointerDown(e) {
    if (!img) return;
    const pt = clientToImagePt(e.clientX, e.clientY);
    drawing = true;
    lines[activeStep] = { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
    if (canvas.setPointerCapture && e.pointerId !== undefined) {
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    }
    render();
    updateReadout();
  }

  function handlePointerMove(e) {
    if (!drawing || !img) return;
    const pt = clientToImagePt(e.clientX, e.clientY);
    lines[activeStep].x2 = pt.x;
    lines[activeStep].y2 = pt.y;
    render();
    updateReadout();
  }

  function handlePointerUp() {
    if (!drawing) return;
    drawing = false;
    // Auto-advance to the next step for smooth UX
    if (activeStep === 'calib' && linePxLength(lines.calib) > 8 && !lines.length) {
      setStep('length');
    } else if (activeStep === 'length' && linePxLength(lines.length) > 8 && !lines.width) {
      setStep('width');
    }
  }

  function open(openMode, defaultUnit, callback) {
    mode = openMode;
    onApplyCallback = callback;
    els.refUnit.value = defaultUnit || 'ft';
    els.title.textContent =
      mode === 'room' ? 'Measure Room from Photograph' : 'Measure Furniture from Photograph';
    els.furnitureFields.hidden = mode !== 'furniture';
    els.applyBtn.textContent =
      mode === 'room' ? 'Use Room Dimensions' : 'Add to 2D Room';
    setStep('calib');
    updateReadout();
    els.modal.hidden = false;
    render();
  }

  function close() {
    els.modal.hidden = true;
  }

  function init() {
    cacheElements();
    canvas = els.canvas;
    ctx = canvas.getContext('2d');

    els.fileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const loaded = new Image();
        loaded.onload = () => {
          img = loaded;
          lines.calib = null;
          lines.length = null;
          lines.width = null;
          els.placeholder.hidden = true;
          setStep('calib');
          render();
          updateReadout();
        };
        loaded.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

    Object.entries(els.stepBtns).forEach(([k, btn]) => {
      btn.addEventListener('click', () => setStep(k));
    });

    els.refValue.addEventListener('input', () => {
      render();
      updateReadout();
    });
    els.refUnit.addEventListener('change', () => {
      render();
      updateReadout();
    });

    els.clearLinesBtn.addEventListener('click', () => {
      lines.calib = null;
      lines.length = null;
      lines.width = null;
      setStep('calib');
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
      if (onApplyCallback) {
        onApplyCallback({
          lengthCm,
          widthCm,
          unit: els.refUnit.value,
          name: (els.furnName.value || '').trim() || 'Measured Item',
          category: els.furnCategory.value || 'Other',
        });
      }
      close();
    });
  }

  return {
    init,
    open,
  };
})();
