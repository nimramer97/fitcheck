/**
 * Interactive 2D Scaled Room Canvas Editor
 */
window.FitCheckEditor = (() => {
  const U = window.FitCheckUnits;
  const Analysis = window.FitCheckAnalysis;

  let canvas = null;
  let ctx = null;
  let container = null;

  let state = {
    project: null,
    selectedId: null,
    zoom: 1,
    snapGrid: true,
    clearanceCm: 60,
    analysis: null,
    onUpdate: null,
  };

  let dragState = null;
  let metrics = { scale: 1, offsetX: 40, offsetY: 40 };
  let rafPending = false;

  function init(canvasEl, containerEl, onUpdateCallback) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    container = containerEl;
    state.onUpdate = onUpdateCallback;

    resizeCanvas();
    window.addEventListener('resize', () => {
      resizeCanvas();
      render();
    });

    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    // Support HTML5 drag-and-drop from the furniture sidebar
    canvas.addEventListener('dragover', (e) => e.preventDefault());
    canvas.addEventListener('drop', handleCanvasDrop);
  }

  function resizeCanvas() {
    if (!container || !canvas) return;
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, rect.width);
    const h = Math.max(300, rect.height);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setProject(project) {
    state.project = project;
    state.selectedId = null;
    state.zoom = 1;
    recomputeAndRender();
  }

  function setZoom(nextZoom) {
    state.zoom = Math.max(0.5, Math.min(2.2, nextZoom));
    render();
  }

  function setSnapGrid(enabled) {
    state.snapGrid = enabled;
  }

  function setClearanceCm(cm) {
    state.clearanceCm = cm;
    recomputeAndRender();
  }

  function selectItem(instanceId) {
    state.selectedId = instanceId;
    render();
    if (state.onUpdate) state.onUpdate(state);
  }

  function recomputeAndRender() {
    if (!state.project) return;
    state.analysis = Analysis.analyzeRoom(
      state.project,
      state.project.items,
      state.clearanceCm
    );
    render();
    if (state.onUpdate) state.onUpdate(state);
  }

  function computeMetrics() {
    const viewW = parseFloat(canvas.style.width) || 600;
    const viewH = parseFloat(canvas.style.height) || 400;
    const padding = 68;
    const availW = Math.max(120, viewW - padding * 2);
    const availH = Math.max(120, viewH - padding * 2);

    const baseScale = Math.min(
      availW / state.project.lengthCm,
      availH / state.project.widthCm
    );
    const scale = baseScale * state.zoom;
    const roomPxW = state.project.lengthCm * scale;
    const roomPxH = state.project.widthCm * scale;

    metrics = {
      scale,
      offsetX: (viewW - roomPxW) / 2,
      offsetY: (viewH - roomPxH) / 2,
      roomPxW,
      roomPxH,
      viewW,
      viewH,
    };
  }

  function screenToCm(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      xCm: (sx - metrics.offsetX) / metrics.scale,
      yCm: (sy - metrics.offsetY) / metrics.scale,
    };
  }

  function findItemAt(xCm, yCm) {
    if (!state.project) return null;
    const hitPadCm = Math.max(2, 6 / (metrics.scale || 1));
    for (let i = state.project.items.length - 1; i >= 0; i--) {
      const item = state.project.items[i];
      const box = Analysis.getEffectiveBox(item);
      if (
        xCm >= box.x - hitPadCm &&
        xCm <= box.right + hitPadCm &&
        yCm >= box.y - hitPadCm &&
        yCm <= box.bottom + hitPadCm
      ) {
        return item;
      }
    }
    return null;
  }

  function handlePointerDown(e) {
    if (!state.project) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    const pt = screenToCm(e.clientX, e.clientY);
    const hit = findItemAt(pt.xCm, pt.yCm);

    if (hit) {
      state.selectedId = hit.instanceId;
      dragState = {
        item: hit,
        pointerId: e.pointerId,
        startMouseCm: pt,
        origXCm: hit.xCm,
        origYCm: hit.yCm,
        moved: false,
      };
      if (canvas.setPointerCapture && e.pointerId !== undefined) {
        try { canvas.setPointerCapture(e.pointerId); } catch {}
      }
      canvas.style.cursor = 'grabbing';
    } else {
      state.selectedId = null;
      dragState = null;
    }
    render();
    if (state.onUpdate) state.onUpdate(state);
  }

  function handlePointerMove(e) {
    if (!state.project) return;
    const pt = screenToCm(e.clientX, e.clientY);

    if (!dragState) {
      const hover = findItemAt(pt.xCm, pt.yCm);
      canvas.style.cursor = hover ? 'grab' : 'default';
      return;
    }

    const dx = pt.xCm - dragState.startMouseCm.xCm;
    const dy = pt.yCm - dragState.startMouseCm.yCm;

    let nextX = dragState.origXCm + dx;
    let nextY = dragState.origYCm + dy;

    if (state.snapGrid) {
      const step = 5; // 5 cm snap
      nextX = Math.round(nextX / step) * step;
      nextY = Math.round(nextY / step) * step;
    }

    dragState.item.xCm = Number(nextX.toFixed(1));
    dragState.item.yCm = Number(nextY.toFixed(1));
    dragState.moved = true;
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        recomputeAndRender();
      });
    }
  }

  function handlePointerUp(e) {
    if (!dragState) return;
    if (canvas.releasePointerCapture && dragState.pointerId !== undefined) {
      try { canvas.releasePointerCapture(dragState.pointerId); } catch {}
    }
    if (dragState.moved && state.onUpdate) {
      state.onUpdate(state, { commitHistory: true });
    }
    dragState = null;
    if (canvas) canvas.style.cursor = 'default';
  }

  function handleCanvasDrop(e) {
    e.preventDefault();
    if (!state.project) return;
    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    const template = JSON.parse(raw);
    const pt = screenToCm(e.clientX, e.clientY);
    const xCm = Math.max(0, Math.round((pt.xCm - template.lengthCm / 2) / 5) * 5);
    const yCm = Math.max(0, Math.round((pt.yCm - template.widthCm / 2) / 5) * 5);

    if (window.FitCheckApp && window.FitCheckApp.addFurnitureInstance) {
      window.FitCheckApp.addFurnitureInstance(template, xCm, yCm);
    }
  }

  function drawGrid(roomX, roomY, roomW, roomH, scale) {
    const gridCm = 50; // 50 cm grid
    const stepPx = gridCm * scale;
    if (stepPx < 10) return;

    ctx.save();
    ctx.strokeStyle = 'rgba(31, 36, 33, 0.07)';
    ctx.lineWidth = 1;

    for (let cm = gridCm; cm < state.project.lengthCm; cm += gridCm) {
      const x = roomX + cm * scale;
      ctx.beginPath();
      ctx.moveTo(x, roomY);
      ctx.lineTo(x, roomY + roomH);
      ctx.stroke();
    }

    for (let cm = gridCm; cm < state.project.widthCm; cm += gridCm) {
      const y = roomY + cm * scale;
      ctx.beginPath();
      ctx.moveTo(roomX, y);
      ctx.lineTo(roomX + roomW, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFurnitureDetail(item, x, y, w, h) {
    ctx.save();
    ctx.strokeStyle = 'rgba(31, 36, 33, 0.22)';
    ctx.lineWidth = 1;

    if (item.style === 'bed') {
      // Pillows near top edge
      const pillowH = Math.min(h * 0.22, 18);
      const pillowW = (w - 14) / 2;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      if (w > 40 && h > 30) {
        ctx.fillRect(x + 5, y + 5, pillowW, pillowH);
        ctx.strokeRect(x + 5, y + 5, pillowW, pillowH);
        ctx.fillRect(x + 9 + pillowW, y + 5, pillowW, pillowH);
        ctx.strokeRect(x + 9 + pillowW, y + 5, pillowW, pillowH);
      }
    } else if (item.style === 'sofa') {
      const backH = Math.min(h * 0.25, 14);
      ctx.fillStyle = 'rgba(31, 36, 33, 0.08)';
      ctx.fillRect(x + 2, y + 2, w - 4, backH);
    }
    ctx.restore();
  }

  function render() {
    if (!ctx || !state.project) return;
    computeMetrics();

    const { scale, offsetX, offsetY, roomPxW, roomPxH, viewW, viewH } = metrics;
    ctx.clearRect(0, 0, viewW, viewH);

    // Room floor (fast flat fill without expensive mobile shadowBlur)
    ctx.save();
    ctx.fillStyle = state.project.floorColor || '#FAF3EC';
    ctx.fillRect(offsetX, offsetY, roomPxW, roomPxH);
    ctx.restore();

    // Grid
    drawGrid(offsetX, offsetY, roomPxW, roomPxH, scale);

    // Room walls
    ctx.save();
    ctx.strokeStyle = state.project.wallColor || '#4A322D';
    ctx.lineWidth = 4;
    ctx.strokeRect(offsetX, offsetY, roomPxW, roomPxH);
    ctx.restore();

    // Outer dimension labels
    const isDark = document.body.classList.contains('dark-mode');
    const unit = state.project.unit || 'ft';
    ctx.save();
    ctx.fillStyle = isDark ? '#e9d8ce' : '#5b433d';
    ctx.font = '600 12px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      U.formatLength(state.project.lengthCm, unit),
      offsetX + roomPxW / 2,
      offsetY - 12
    );

    ctx.translate(offsetX - 14, offsetY + roomPxH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(U.formatLength(state.project.widthCm, unit), 0, 0);
    ctx.restore();

    // Placed furniture
    for (const item of state.project.items) {
      const box = Analysis.getEffectiveBox(item);
      const res = state.analysis ? state.analysis.itemResults.get(item.instanceId) : null;
      const status = res ? res.status : 'fits';
      const isSelected = item.instanceId === state.selectedId;

      const x = offsetX + box.x * scale;
      const y = offsetY + box.y * scale;
      const w = box.w * scale;
      const h = box.h * scale;

      let fill = item.color || '#f5dbe2';
      let border = '#b0566c';
      if (status === 'out_of_bounds' || status === 'overlap') {
        fill = 'rgba(254, 226, 226, 0.9)';
        border = '#b42318';
      } else if (status === 'clearance') {
        fill = 'rgba(254, 243, 199, 0.9)';
        border = '#b26b00';
      }

      ctx.save();
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);

      drawFurnitureDetail(item, x, y, w, h);

      ctx.strokeStyle = isSelected ? '#3a2622' : border;
      ctx.lineWidth = isSelected ? 2.5 : 1.5;
      if (status === 'out_of_bounds' || status === 'overlap') {
        ctx.setLineDash([6, 4]);
      }
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);

      // Selection corner handles
      if (isSelected) {
        ctx.fillStyle = '#1f2421';
        const hs = 6;
        ctx.fillRect(x - hs / 2, y - hs / 2, hs, hs);
        ctx.fillRect(x + w - hs / 2, y - hs / 2, hs, hs);
        ctx.fillRect(x - hs / 2, y + h - hs / 2, hs, hs);
        ctx.fillRect(x + w - hs / 2, y + h - hs / 2, hs, hs);
      }

      // Label
      ctx.fillStyle = '#1f2421';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 11px Inter, Segoe UI, sans-serif';
      const dimText = `${U.formatLength(box.w, unit, 1)} × ${U.formatLength(box.h, unit, 1)}`;
      if (w > 46 && h > 30) {
        ctx.fillText(item.name, x + w / 2, y + h / 2 - 7, w - 8);
        ctx.font = '400 10px Inter, Segoe UI, sans-serif';
        ctx.fillStyle = '#4b524d';
        ctx.fillText(dimText, x + w / 2, y + h / 2 + 8, w - 8);
      } else if (w > 24 && h > 16) {
        ctx.fillText(item.name, x + w / 2, y + h / 2, w - 6);
      }
      ctx.restore();
    }
  }

  return {
    init,
    setProject,
    setZoom,
    setSnapGrid,
    setClearanceCm,
    selectItem,
    recomputeAndRender,
    render,
    getState: () => state,
  };
})();
