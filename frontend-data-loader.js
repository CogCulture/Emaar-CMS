const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'frontend', 'src', 'data');

function loadModule(name, deps = {}) {
  const file = path.join(DATA_DIR, `${name}.js`);
  if (!fs.existsSync(file)) return {};

  const code = fs
    .readFileSync(file, 'utf8')
    .replace(/^import\s+\{([^}]+)\}\s+from\s+["'][^"']+["'];?/gm, 'const {$1} = __deps;')
    .replace(/^import\s+([A-Za-z_$][\w$]*)\s+from\s+["'][^"']+["'];?/gm, 'const $1 = __deps.$1;')
    .replace(/^export\s+const\s+([A-Za-z_$][\w$]*)\s*=/gm, 'exports.$1 =');

  const exportsObj = {};
  new Function('exports', '__deps', code)(exportsObj, deps);
  return exportsObj;
}

function loadFrontendData() {
  const projects = loadModule('projects');
  const deps = { projects: projects.projects || [] };

  const data = { projects: projects.projects || [] };
  for (const name of [
    'home',
    'about',
    'contact',
    'faq',
    'properties',
    'blog',
    'pressReleases',
    'awards',
    'careers',
    'foundation',
    'environmentalPolicy',
    'investor',
    'compliance',
    'privacyPolicy',
    'terms',
  ]) {
    Object.assign(data, loadModule(name, deps));
  }

  const launches = loadModule('launches', deps);
  data.launchesPage = launches.launchesPage || null;

  return data;
}

module.exports = { loadFrontendData };
