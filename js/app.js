/**
 * FitCheck Main Application Controller
 */
window.FitCheckApp = (() => {
  const U = window.FitCheckUnits;
  const Furniture = window.FitCheckFurniture;
  const Storage = window.FitCheckStorage;
  const Editor = window.FitCheckEditor;
  const Export = window.FitCheckExport;

  let projects = [];
  let currentProject = null;
  let activeCategory = 'All';
  let history = [];
  let historyIndex = -1;
  let authMode = 'login';

  const els = {};

  function cacheElements() {
    els.views = {
      auth: document.getElementById('authView'),
      dashboard: document.getElementById('dashboardView'),
      create: document.getElementById('createRoomView'),
      editor: document.getElementById('editorView'),
    };
    els.nav = {
      dashboard: document.getElementById('navDashboardBtn'),
      create: document.getElementById('navNewRoomBtn'),
      editor: document.getElementById('navEditorBtn'),
    };
    els.themeToggleBtn = document.getElementById('themeToggleBtn');
    els.authStatusArea = document.getElementById('authStatusArea');
    els.dashboardAccountBadge = document.getElementById('dashboardAccountBadge');
    els.tabLoginBtn = document.getElementById('tabLoginBtn');
    els.tabSignupBtn = document.getElementById('tabSignupBtn');
    els.authHeading = document.getElementById('authHeading');
    els.authSubheading = document.getElementById('authSubheading');
    els.authForm = document.getElementById('authForm');
    els.authNameGroup = document.getElementById('authNameGroup');
    els.authNameInput = document.getElementById('authNameInput');
    els.authEmailInput = document.getElementById('authEmailInput');
    els.authPasswordInput = document.getElementById('authPasswordInput');
    els.authError = document.getElementById('authError');
    els.authSubmitBtn = document.getElementById('authSubmitBtn');
    els.continueGuestBtn = document.getElementById('continueGuestBtn');

    els.projectsGrid = document.getElementById('projectsGrid');
    els.createForm = document.getElementById('createRoomForm');
    els.roomNameInput = document.getElementById('roomNameInput');
    els.roomTypeSelect = document.getElementById('roomTypeSelect');
    els.roomUnitSelect = document.getElementById('roomUnitSelect');
    els.roomLengthInput = document.getElementById('roomLengthInput');
    els.roomWidthInput = document.getElementById('roomWidthInput');
    els.floorColorSelect = document.getElementById('floorColorSelect');
    els.wallColorSelect = document.getElementById('wallColorSelect');
    els.createRoomError = document.getElementById('createRoomError');
    els.roomPreviewRect = document.getElementById('roomPreviewRect');
    els.roomPreviewLabel = document.getElementById('roomPreviewLabel');
    els.previewCmText = document.getElementById('previewCmText');
    els.previewAreaText = document.getElementById('previewAreaText');

    // Editor
    els.editorRoomTitle = document.getElementById('editorRoomTitle');
    els.editorUnitSelect = document.getElementById('editorUnitSelect');
    els.undoBtn = document.getElementById('undoBtn');
    els.redoBtn = document.getElementById('redoBtn');
    els.snapGridToggle = document.getElementById('snapGridToggle');
    els.zoomLevelLabel = document.getElementById('zoomLevelLabel');
    els.categoryTabs = document.getElementById('categoryTabs');
    els.furnitureSearchInput = document.getElementById('furnitureSearchInput');
    els.furnitureList = document.getElementById('furnitureList');

    els.selectedPropsEmpty = document.getElementById('selectedPropsEmpty');
    els.selectedPropsPanel = document.getElementById('selectedPropsPanel');
    els.propName = document.getElementById('propName');
    els.propStatusBadge = document.getElementById('propStatusBadge');
    els.propLengthInput = document.getElementById('propLengthInput');
    els.propWidthInput = document.getElementById('propWidthInput');
    els.propXInput = document.getElementById('propXInput');
    els.propYInput = document.getElementById('propYInput');

    els.clearanceSettingSelect = document.getElementById('clearanceSettingSelect');
    els.occupiedAreaText = document.getElementById('occupiedAreaText');
    els.occupiedAreaBar = document.getElementById('occupiedAreaBar');
    els.areaBreakdownText = document.getElementById('areaBreakdownText');
    els.fitIssuesList = document.getElementById('fitIssuesList');
    els.footerDimensions = document.getElementById('footerDimensions');
    els.footerFitSummary = document.getElementById('footerFitSummary');

    els.customFurnitureModal = document.getElementById('customFurnitureModal');
    els.resizeRoomModal = document.getElementById('resizeRoomModal');
    els.toast = document.getElementById('toast');
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      els.toast.hidden = true;
    }, 2400);
  }

  function switchView(name) {
    Object.entries(els.views).forEach(([k, el]) => {
      el.classList.toggle('active', k === name);
    });
    Object.entries(els.nav).forEach(([k, el]) => {
      el.classList.toggle('active', k === name);
    });
    if (name === 'editor' && currentProject) {
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 20);
    }
  }

  function syncUnitLabels(unit) {
    document.querySelectorAll('.unit-label').forEach((el) => {
      el.textContent = unit;
    });
  }

  function renderDashboard() {
    projects = Storage.loadProjects();
    els.projectsGrid.innerHTML = '';

    if (projects.length === 0) {
      els.projectsGrid.innerHTML = '<p class="empty-note">No saved rooms yet. Click "+ New Room" to start.</p>';
      return;
    }

    projects.forEach((proj) => {
      const card = document.createElement('article');
      card.className = 'project-card';
      const dims = `${U.formatLength(proj.lengthCm, proj.unit)} × ${U.formatLength(proj.widthCm, proj.unit)}`;
      const area = U.formatArea(proj.lengthCm * proj.widthCm, proj.unit);
      card.innerHTML = `
        <div class="project-card-top">
          <h3>${escapeHtml(proj.name)}</h3>
          <span class="badge">${escapeHtml(proj.roomType)}</span>
        </div>
        <div class="project-meta">
          <span>Size: <strong>${dims}</strong> (${area})</span>
          <span>Furniture items: ${proj.items.length}</span>
        </div>
        <div class="project-actions">
          <button class="btn btn-primary btn-sm" data-open="${proj.id}" type="button">Open</button>
          <button class="btn btn-secondary btn-sm" data-dup="${proj.id}" type="button">Duplicate</button>
          <button class="btn btn-danger btn-sm" data-del="${proj.id}" type="button">Delete</button>
        </div>
      `;
      els.projectsGrid.appendChild(card);
    });

    els.projectsGrid.querySelectorAll('[data-open]').forEach((btn) => {
      btn.addEventListener('click', () => openProjectById(btn.dataset.open));
    });
    els.projectsGrid.querySelectorAll('[data-dup]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Storage.duplicateProject(btn.dataset.dup);
        renderDashboard();
        showToast('Project duplicated');
      });
    });
    els.projectsGrid.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Storage.deleteProject(btn.dataset.del);
        renderDashboard();
        showToast('Project deleted');
      });
    });
  }

  function updateCreatePreview() {
    const unit = els.roomUnitSelect.value;
    syncUnitLabels(unit);
    const len = parseFloat(els.roomLengthInput.value) || 0;
    const wid = parseFloat(els.roomWidthInput.value) || 0;
    const lenCm = U.toCm(len, unit);
    const widCm = U.toCm(wid, unit);

    if (lenCm <= 0 || widCm <= 0) return;

    const maxPx = 190;
    const ratio = Math.min(maxPx / lenCm, maxPx / widCm);
    els.roomPreviewRect.style.width = `${Math.max(40, lenCm * ratio)}px`;
    els.roomPreviewRect.style.height = `${Math.max(40, widCm * ratio)}px`;
    els.roomPreviewRect.style.background = els.floorColorSelect.value;
    els.roomPreviewRect.style.borderColor = els.wallColorSelect.value;
    els.roomPreviewLabel.textContent = `${len} × ${wid} ${unit}`;
    els.previewCmText.textContent = `${Math.round(lenCm)} × ${Math.round(widCm)} cm`;
    els.previewAreaText.textContent = U.formatArea(lenCm * widCm, unit);
  }

  function pushHistory() {
    if (!currentProject) return;
    const snapshot = JSON.stringify(currentProject);
    history = history.slice(0, historyIndex + 1);
    history.push(snapshot);
    if (history.length > 30) {
      history.shift();
    }
    historyIndex = history.length - 1;
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    els.undoBtn.disabled = historyIndex <= 0;
    els.redoBtn.disabled = historyIndex >= history.length - 1;
  }

  function undo() {
    if (historyIndex <= 0) return;
    historyIndex--;
    currentProject = JSON.parse(history[historyIndex]);
    Editor.setProject(currentProject);
    updateHistoryButtons();
  }

  function redo() {
    if (historyIndex >= history.length - 1) return;
    historyIndex++;
    currentProject = JSON.parse(history[historyIndex]);
    Editor.setProject(currentProject);
    updateHistoryButtons();
  }

  function openProject(project) {
    currentProject = JSON.parse(JSON.stringify(project));
    history = [];
    historyIndex = -1;
    pushHistory();

    els.editorRoomTitle.textContent = currentProject.name;
    els.editorUnitSelect.value = currentProject.unit || 'ft';
    syncUnitLabels(currentProject.unit || 'ft');

    renderFurnitureSidebar();
    switchView('editor');
    Editor.setProject(currentProject);
  }

  function openProjectById(id) {
    const found = Storage.loadProjects().find((p) => p.id === id);
    if (found) openProject(found);
  }

  function renderFurnitureSidebar() {
    els.categoryTabs.innerHTML = '';
    Furniture.CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cat-tab ${cat === activeCategory ? 'active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        activeCategory = cat;
        renderFurnitureSidebar();
      });
      els.categoryTabs.appendChild(btn);
    });

    const query = (els.furnitureSearchInput.value || '').trim().toLowerCase();
    const unit = currentProject ? currentProject.unit : 'ft';

    const items = Furniture.CATALOG.filter((item) => {
      const catMatch = activeCategory === 'All' || item.category === activeCategory;
      const textMatch = !query || item.name.toLowerCase().includes(query);
      return catMatch && textMatch;
    });

    els.furnitureList.innerHTML = '';
    items.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'furn-item';
      row.draggable = true;
      row.innerHTML = `
        <div>
          <div class="furn-item-name">${escapeHtml(item.name)}</div>
          <div class="furn-item-dims">${U.formatLength(item.lengthCm, unit)} × ${U.formatLength(item.widthCm, unit)}</div>
        </div>
        <button class="btn btn-secondary btn-xs" type="button">+ Add</button>
      `;

      row.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('application/json', JSON.stringify(item));
      });
      row.querySelector('button').addEventListener('click', () => {
        const cx = Math.max(0, Math.round((currentProject.lengthCm - item.lengthCm) / 2 / 5) * 5);
        const cy = Math.max(0, Math.round((currentProject.widthCm - item.widthCm) / 2 / 5) * 5);
        addFurnitureInstance(item, cx, cy);
      });
      els.furnitureList.appendChild(row);
    });
  }

  function addFurnitureInstance(template, xCm, yCm) {
    if (!currentProject) return;
    const instance = {
      instanceId: `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      catalogId: template.id || 'custom',
      name: template.name,
      category: template.category || 'Other',
      lengthCm: template.lengthCm,
      widthCm: template.widthCm,
      xCm: xCm ?? 10,
      yCm: yCm ?? 10,
      rotation: 0,
      color: template.color || '#dce6dc',
      style: template.style || 'table',
    };
    currentProject.items.push(instance);
    pushHistory();
    Editor.selectItem(instance.instanceId);
    Editor.recomputeAndRender();
  }

  function handleEditorUpdate(editorState, meta = {}) {
    if (!currentProject) return;
    if (meta.commitHistory) {
      pushHistory();
    }

    const unit = currentProject.unit || 'ft';
    els.zoomLevelLabel.textContent = `${Math.round(editorState.zoom * 100)}%`;

    // Selected item inspector
    const sel = currentProject.items.find((i) => i.instanceId === editorState.selectedId);
    if (!sel) {
      els.selectedPropsEmpty.hidden = false;
      els.selectedPropsPanel.hidden = true;
    } else {
      els.selectedPropsEmpty.hidden = true;
      els.selectedPropsPanel.hidden = false;
      els.propName.textContent = sel.name;
      els.propLengthInput.value = Number(U.fromCm(sel.lengthCm, unit).toFixed(2));
      els.propWidthInput.value = Number(U.fromCm(sel.widthCm, unit).toFixed(2));
      els.propXInput.value = Number(U.fromCm(sel.xCm, unit).toFixed(2));
      els.propYInput.value = Number(U.fromCm(sel.yCm, unit).toFixed(2));

      const res = editorState.analysis.itemResults.get(sel.instanceId);
      const st = res ? res.status : 'fits';
      els.propStatusBadge.className = 'status-badge ' + (
        st === 'fits' ? 'status-fits' : st === 'clearance' ? 'status-clearance' : 'status-error'
      );
      els.propStatusBadge.textContent =
        st === 'fits' ? 'Fits' :
        st === 'clearance' ? 'Clearance' :
        st === 'overlap' ? 'Overlap' : 'Outside';
    }

    // Fit analysis summary
    const a = editorState.analysis;
    els.occupiedAreaText.textContent = `${a.occupiedPct.toFixed(1)}%`;
    els.occupiedAreaBar.style.width = `${a.occupiedPct}%`;
    els.areaBreakdownText.textContent = `${U.formatArea(a.freeAreaCm2, unit)} free of ${U.formatArea(a.roomAreaCm2, unit)}`;

    els.fitIssuesList.innerHTML = '';
    if (currentProject.items.length === 0) {
      els.fitIssuesList.innerHTML = '<div class="empty-note">Add furniture to check fit.</div>';
    } else {
      currentProject.items.forEach((item) => {
        const res = a.itemResults.get(item.instanceId);
        const div = document.createElement('div');
        div.className = `fit-issue-row ${res.status}`;
        const msg = res.issues.length > 0 ? res.issues.join(' • ') : 'Fits within room';
        div.innerHTML = `<strong>${escapeHtml(item.name)}</strong>: ${escapeHtml(msg)}`;
        div.addEventListener('click', () => Editor.selectItem(item.instanceId));
        els.fitIssuesList.appendChild(div);
      });
    }

    els.footerDimensions.textContent = `Room: ${U.formatLength(currentProject.lengthCm, unit)} × ${U.formatLength(currentProject.widthCm, unit)} (${Math.round(currentProject.lengthCm)} × ${Math.round(currentProject.widthCm)} cm)`;
    if (currentProject.items.length === 0) {
      els.footerFitSummary.textContent = 'No furniture placed yet';
    } else if (a.allFit) {
      els.footerFitSummary.textContent = 'All items fit cleanly';
    } else {
      els.footerFitSummary.textContent = `${a.outOfBoundsCount} outside • ${a.overlapCount} overlapping • ${a.clearanceCount} clearance warnings`;
    }
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.body.classList.toggle('dark-mode', isDark);
    els.themeToggleBtn.textContent = isDark ? 'Light Mode' : 'Dark Mode';
    Storage.setTheme(theme);
    if (currentProject) {
      Editor.render();
    }
  }

  function setAuthMode(mode) {
    authMode = mode;
    const isSignup = mode === 'signup';
    els.tabLoginBtn.classList.toggle('active', !isSignup);
    els.tabSignupBtn.classList.toggle('active', isSignup);
    els.authNameGroup.hidden = !isSignup;
    els.authHeading.textContent = isSignup ? 'Create your FitCheck account' : 'Welcome back to FitCheck';
    els.authSubheading.textContent = isSignup
      ? 'Save your room designs under your own profile.'
      : 'Sign in to access your saved room layouts.';
    els.authSubmitBtn.textContent = isSignup ? 'Create Account' : 'Login';
    els.authError.hidden = true;
  }

  function renderAuthStatus() {
    const user = Storage.getCurrentUser();
    if (user) {
      els.dashboardAccountBadge.textContent = user.name;
      els.authStatusArea.innerHTML = `
        <span class="user-pill">${escapeHtml(user.name)}</span>
        <button id="logoutBtn" class="btn btn-secondary btn-sm" type="button">Logout</button>
      `;
      document.getElementById('logoutBtn').addEventListener('click', () => {
        Storage.logout();
        currentProject = null;
        renderAuthStatus();
        renderDashboard();
        switchView('dashboard');
        showToast('Logged out (Guest mode)');
      });
    } else {
      els.dashboardAccountBadge.textContent = 'Guest';
      els.authStatusArea.innerHTML = `
        <button id="navAuthBtn" class="btn btn-primary btn-sm" type="button">Login / Sign Up</button>
      `;
      document.getElementById('navAuthBtn').addEventListener('click', () => {
        setAuthMode('login');
        switchView('auth');
      });
    }
  }

  function bindEvents() {
    els.themeToggleBtn.addEventListener('click', () => {
      const next = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
      applyTheme(next);
    });

    els.tabLoginBtn.addEventListener('click', () => setAuthMode('login'));
    els.tabSignupBtn.addEventListener('click', () => setAuthMode('signup'));
    els.continueGuestBtn.addEventListener('click', () => {
      renderDashboard();
      switchView('dashboard');
    });

    els.authForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = els.authEmailInput.value;
      const password = els.authPasswordInput.value;
      const res = authMode === 'signup'
        ? Storage.signUp(els.authNameInput.value, email, password)
        : Storage.login(email, password);

      if (!res.ok) {
        els.authError.textContent = res.error;
        els.authError.hidden = false;
        return;
      }
      els.authError.hidden = true;
      els.authForm.reset();
      currentProject = null;
      renderAuthStatus();
      renderDashboard();
      switchView('dashboard');
      showToast(`Signed in as ${res.user.name}`);
    });

    document.getElementById('brandBtn').addEventListener('click', () => {
      renderDashboard();
      switchView('dashboard');
    });
    els.nav.dashboard.addEventListener('click', () => {
      renderDashboard();
      switchView('dashboard');
    });
    els.nav.create.addEventListener('click', () => {
      updateCreatePreview();
      switchView('create');
    });
    els.nav.editor.addEventListener('click', () => {
      if (!currentProject) {
        const list = Storage.loadProjects();
        if (list.length > 0) openProject(list[0]);
        else switchView('create');
      } else {
        switchView('editor');
      }
    });

    document.getElementById('heroCreateBtn').addEventListener('click', () => {
      updateCreatePreview();
      switchView('create');
    });
    document.getElementById('dashboardNewBtn').addEventListener('click', () => {
      updateCreatePreview();
      switchView('create');
    });
    document.getElementById('heroDemoBtn').addEventListener('click', () => {
      const list = Storage.loadProjects();
      const demo = list.find((p) => p.id === 'demo-bedroom-12x10') || Storage.createDemoProject();
      openProject(demo);
    });
    document.getElementById('cancelCreateBtn').addEventListener('click', () => switchView('dashboard'));

    [els.roomUnitSelect, els.roomLengthInput, els.roomWidthInput, els.floorColorSelect, els.wallColorSelect].forEach((el) => {
      el.addEventListener('input', updateCreatePreview);
    });

    els.createForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = els.roomNameInput.value.trim();
      const unit = els.roomUnitSelect.value;
      const len = parseFloat(els.roomLengthInput.value);
      const wid = parseFloat(els.roomWidthInput.value);

      const lenCm = U.toCm(len, unit);
      const widCm = U.toCm(wid, unit);
      if (!name || isNaN(lenCm) || isNaN(widCm) || lenCm < 50 || widCm < 50) {
        els.createRoomError.textContent = 'Please enter a room name and dimensions of at least 50 cm.';
        els.createRoomError.hidden = false;
        return;
      }
      els.createRoomError.hidden = true;

      const project = Storage.upsertProject({
        id: `proj-${Date.now()}`,
        name,
        roomType: els.roomTypeSelect.value,
        unit,
        lengthCm: Number(lenCm.toFixed(2)),
        widthCm: Number(widCm.toFixed(2)),
        floorColor: els.floorColorSelect.value,
        wallColor: els.wallColorSelect.value,
        items: [],
      });
      openProject(project);
    });

    // Editor toolbar
    els.editorUnitSelect.addEventListener('change', () => {
      if (!currentProject) return;
      currentProject.unit = els.editorUnitSelect.value;
      syncUnitLabels(currentProject.unit);
      renderFurnitureSidebar();
      Editor.recomputeAndRender();
    });

    els.undoBtn.addEventListener('click', undo);
    els.redoBtn.addEventListener('click', redo);
    els.snapGridToggle.addEventListener('change', () => {
      Editor.setSnapGrid(els.snapGridToggle.checked);
    });
    document.getElementById('zoomInBtn').addEventListener('click', () => {
      Editor.setZoom(Editor.getState().zoom + 0.15);
      els.zoomLevelLabel.textContent = `${Math.round(Editor.getState().zoom * 100)}%`;
    });
    document.getElementById('zoomOutBtn').addEventListener('click', () => {
      Editor.setZoom(Editor.getState().zoom - 0.15);
      els.zoomLevelLabel.textContent = `${Math.round(Editor.getState().zoom * 100)}%`;
    });

    els.clearanceSettingSelect.addEventListener('change', () => {
      Editor.setClearanceCm(Number(els.clearanceSettingSelect.value));
    });

    els.furnitureSearchInput.addEventListener('input', renderFurnitureSidebar);

    // Selected item edits
    const applySelectedProp = () => {
      const selId = Editor.getState().selectedId;
      const sel = currentProject && currentProject.items.find((i) => i.instanceId === selId);
      if (!sel) return;
      const unit = currentProject.unit || 'ft';
      const l = U.toCm(parseFloat(els.propLengthInput.value) || 0, unit);
      const w = U.toCm(parseFloat(els.propWidthInput.value) || 0, unit);
      const x = U.toCm(parseFloat(els.propXInput.value) || 0, unit);
      const y = U.toCm(parseFloat(els.propYInput.value) || 0, unit);
      if (l >= 10) sel.lengthCm = Number(l.toFixed(1));
      if (w >= 10) sel.widthCm = Number(w.toFixed(1));
      sel.xCm = Number(x.toFixed(1));
      sel.yCm = Number(y.toFixed(1));
      pushHistory();
      Editor.recomputeAndRender();
    };
    [els.propLengthInput, els.propWidthInput, els.propXInput, els.propYInput].forEach((inp) => {
      inp.addEventListener('change', applySelectedProp);
    });

    const rotateSelected = () => {
      const selId = Editor.getState().selectedId;
      const sel = currentProject && currentProject.items.find((i) => i.instanceId === selId);
      if (!sel) return;
      sel.rotation = ((sel.rotation || 0) + 90) % 360;
      pushHistory();
      Editor.recomputeAndRender();
    };
    document.getElementById('rotateBtn').addEventListener('click', rotateSelected);

    document.getElementById('duplicateItemBtn').addEventListener('click', () => {
      const selId = Editor.getState().selectedId;
      const sel = currentProject && currentProject.items.find((i) => i.instanceId === selId);
      if (!sel) return;
      addFurnitureInstance(sel, sel.xCm + 20, sel.yCm + 20);
    });

    const deleteSelected = () => {
      const selId = Editor.getState().selectedId;
      if (!selId || !currentProject) return;
      currentProject.items = currentProject.items.filter((i) => i.instanceId !== selId);
      pushHistory();
      Editor.selectItem(null);
      Editor.recomputeAndRender();
    };
    document.getElementById('deleteItemBtn').addEventListener('click', deleteSelected);

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (!els.views.editor.classList.contains('active')) return;
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      if (e.key === 'r' || e.key === 'R') rotateSelected();
      if (e.key === 'Delete' || e.key === 'Backspace') deleteSelected();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    });

    // Save & Export
    document.getElementById('saveProjectBtn').addEventListener('click', () => {
      if (!currentProject) return;
      Storage.upsertProject(currentProject);
      showToast('Room layout saved locally');
    });
    document.getElementById('exportPngBtn').addEventListener('click', () => {
      if (!currentProject) return;
      Export.exportPng(document.getElementById('roomCanvas'), currentProject.name);
      showToast('PNG exported');
    });
    document.getElementById('printPlanBtn').addEventListener('click', () => window.print());
    document.getElementById('downloadSummaryBtn').addEventListener('click', () => {
      if (!currentProject) return;
      Export.downloadSummary(currentProject, Editor.getState().analysis);
    });

    // Custom furniture modal
    document.getElementById('openCustomFurnitureBtn').addEventListener('click', () => {
      syncUnitLabels(currentProject ? currentProject.unit : 'ft');
      els.customFurnitureModal.hidden = false;
    });
    document.getElementById('closeCustomFurnBtn').addEventListener('click', () => {
      els.customFurnitureModal.hidden = true;
    });
    document.getElementById('customFurnitureForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const unit = currentProject ? currentProject.unit : 'ft';
      const name = document.getElementById('customFurnName').value.trim();
      const lengthCm = U.toCm(parseFloat(document.getElementById('customFurnLength').value), unit);
      const widthCm = U.toCm(parseFloat(document.getElementById('customFurnWidth').value), unit);
      const category = document.getElementById('customFurnCategory').value;
      if (!name || lengthCm < 10 || widthCm < 10) return;

      addFurnitureInstance(
        { id: 'custom', name, category, lengthCm: Number(lengthCm.toFixed(1)), widthCm: Number(widthCm.toFixed(1)), color: '#dfe5e0', style: 'table' },
        20,
        20
      );
      els.customFurnitureModal.hidden = true;
      e.target.reset();
    });

    // Photo Measurement triggers
    document.getElementById('measureRoomPhotoBtn').addEventListener('click', () => {
      const unit = els.roomUnitSelect.value || 'ft';
      window.FitCheckPhotoMeasure.open('room', unit, ({ lengthCm, widthCm, unit: mUnit }) => {
        els.roomUnitSelect.value = mUnit;
        els.roomLengthInput.value = Number(U.fromCm(lengthCm, mUnit).toFixed(2));
        els.roomWidthInput.value = Number(U.fromCm(widthCm, mUnit).toFixed(2));
        updateCreatePreview();
        showToast('Room dimensions applied from photo!');
      });
    });

    document.getElementById('measureFurnPhotoBtn').addEventListener('click', () => {
      if (!currentProject) return;
      const unit = currentProject.unit || 'ft';
      window.FitCheckPhotoMeasure.open('furniture', unit, ({ lengthCm, widthCm, name, category }) => {
        addFurnitureInstance(
          {
            id: 'photo-measured',
            name,
            category,
            lengthCm,
            widthCm,
            color: '#f5dbe2',
            style: 'table',
          },
          20,
          20
        );
        showToast(`${name} added from photo!`);
      });
    });

    // Resize room modal
    document.getElementById('resizeRoomBtn').addEventListener('click', () => {
      if (!currentProject) return;
      const unit = currentProject.unit || 'ft';
      syncUnitLabels(unit);
      document.getElementById('resizeLengthInput').value = Number(U.fromCm(currentProject.lengthCm, unit).toFixed(2));
      document.getElementById('resizeWidthInput').value = Number(U.fromCm(currentProject.widthCm, unit).toFixed(2));
      els.resizeRoomModal.hidden = false;
    });
    document.getElementById('closeResizeModalBtn').addEventListener('click', () => {
      els.resizeRoomModal.hidden = true;
    });
    document.getElementById('resizeRoomForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!currentProject) return;
      const unit = currentProject.unit || 'ft';
      const lenCm = U.toCm(parseFloat(document.getElementById('resizeLengthInput').value), unit);
      const widCm = U.toCm(parseFloat(document.getElementById('resizeWidthInput').value), unit);
      if (lenCm >= 50 && widCm >= 50) {
        currentProject.lengthCm = Number(lenCm.toFixed(2));
        currentProject.widthCm = Number(widCm.toFixed(2));
        pushHistory();
        Editor.recomputeAndRender();
      }
      els.resizeRoomModal.hidden = true;
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function init() {
    cacheElements();
    applyTheme(Storage.getTheme());
    if (window.FitCheckPhotoMeasure) {
      window.FitCheckPhotoMeasure.init();
    }
    Editor.init(
      document.getElementById('roomCanvas'),
      document.getElementById('canvasContainer'),
      handleEditorUpdate
    );
    bindEvents();
    renderAuthStatus();
    renderDashboard();
    updateCreatePreview();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    addFurnitureInstance,
  };
})();
