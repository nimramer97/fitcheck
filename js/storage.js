/**
 * Local browser persistence for FitCheck accounts, projects, and theme preference.
 * Includes a pre-built 12 x 10 ft Bedroom demo project for instant testing.
 */
window.FitCheckStorage = (() => {
  const PROJECTS_PREFIX = 'fitcheck_projects_v1_';
  const INIT_PREFIX = 'fitcheck_init_v1_';
  const USERS_KEY = 'fitcheck_users_v1';
  const SESSION_KEY = 'fitcheck_session_v1';
  const THEME_KEY = 'fitcheck_theme_v1';

  function getActiveOwnerKey() {
    const user = getCurrentUser();
    return user ? user.email.toLowerCase() : 'guest';
  }

  function getProjectsStorageKey() {
    return `${PROJECTS_PREFIX}${getActiveOwnerKey()}`;
  }

  function createDemoProject() {
    return {
      id: 'demo-bedroom-12x10',
      name: '12 × 10 ft Bedroom Demo',
      roomType: 'bedroom',
      unit: 'ft',
      lengthCm: 365.76, // 12 ft
      widthCm: 304.8,   // 10 ft
      floorColor: '#FAF3EC',
      wallColor: '#4A322D',
      updatedAt: new Date().toISOString(),
      items: [
        {
          instanceId: 'demo-bed-1',
          catalogId: 'double-bed',
          name: 'Double Bed',
          category: 'Bedroom',
          lengthCm: 190,
          widthCm: 135,
          xCm: 15,
          yCm: 15,
          rotation: 0,
          color: '#f5dbe2',
          style: 'bed',
        },
        {
          instanceId: 'demo-nightstand-1',
          catalogId: 'bedside-table',
          name: 'Bedside Table',
          category: 'Bedroom',
          lengthCm: 50,
          widthCm: 45,
          xCm: 15,
          yCm: 160,
          rotation: 0,
          color: '#efe0d2',
          style: 'table',
        },
        {
          instanceId: 'demo-wardrobe-1',
          catalogId: 'wardrobe',
          name: 'Wardrobe',
          category: 'Bedroom',
          lengthCm: 120,
          widthCm: 60,
          xCm: 230,
          yCm: 15,
          rotation: 0,
          color: '#ead7cb',
          style: 'cabinet',
        },
        {
          instanceId: 'demo-desk-1',
          catalogId: 'desk',
          name: 'Study / Work Desk',
          category: 'Office',
          lengthCm: 140,
          widthCm: 70,
          xCm: 210,
          yCm: 220,
          rotation: 0,
          color: '#f2e3d8',
          style: 'table',
        },
      ],
    };
  }

  function loadProjects() {
    try {
      const owner = getActiveOwnerKey();
      const raw = localStorage.getItem(getProjectsStorageKey());
      const wasInitialized = localStorage.getItem(`${INIT_PREFIX}${owner}`) === '1';

      if (raw === null) {
        if (wasInitialized) return [];
        const initial = [createDemoProject()];
        localStorage.setItem(`${INIT_PREFIX}${owner}`, '1');
        saveProjects(initial);
        return initial;
      }

      localStorage.setItem(`${INIT_PREFIX}${owner}`, '1');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveProjects(projects) {
    localStorage.setItem(getProjectsStorageKey(), JSON.stringify(projects));
  }

  function upsertProject(project) {
    const projects = loadProjects();
    const copy = {
      ...project,
      updatedAt: new Date().toISOString(),
    };
    const idx = projects.findIndex((p) => p.id === copy.id);
    if (idx >= 0) {
      projects[idx] = copy;
    } else {
      projects.unshift(copy);
    }
    saveProjects(projects);
    return copy;
  }

  function deleteProject(id) {
    const projects = loadProjects().filter((p) => p.id !== id);
    saveProjects(projects);
    return projects;
  }

  function duplicateProject(id) {
    const projects = loadProjects();
    const orig = projects.find((p) => p.id === id);
    if (!orig) return null;
    const dup = JSON.parse(JSON.stringify(orig));
    dup.id = `proj-${Date.now()}`;
    dup.name = `${orig.name} (Copy)`;
    dup.updatedAt = new Date().toISOString();
    projects.unshift(dup);
    saveProjects(projects);
    return dup;
  }

  // Account & Auth helpers (localStorage-backed)
  function loadUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function signUp(name, email, password) {
    const cleanEmail = email.trim().toLowerCase();
    const users = loadUsers();
    if (users.some((u) => u.email === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const user = {
      name: name.trim() || cleanEmail.split('@')[0],
      email: cleanEmail,
      password,
    };
    users.push(user);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    const session = { name: user.name, email: user.email };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, user: session };
  }

  function login(email, password) {
    const cleanEmail = email.trim().toLowerCase();
    const users = loadUsers();
    const match = users.find((u) => u.email === cleanEmail && u.password === password);
    if (!match) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    const session = { name: match.name, email: match.email };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, user: session };
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
  }

  function getTheme() {
    return localStorage.getItem(THEME_KEY) || 'light';
  }

  function setTheme(theme) {
    localStorage.setItem(THEME_KEY, theme);
  }

  return {
    createDemoProject,
    loadProjects,
    saveProjects,
    upsertProject,
    deleteProject,
    duplicateProject,
    getCurrentUser,
    signUp,
    login,
    logout,
    getTheme,
    setTheme,
  };
})();
