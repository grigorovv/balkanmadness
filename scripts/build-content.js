// Combines content/events/*.json and content/venues/*.json (one file each, edited in /admin) into
// content/events.json and content/venues.json for the site. The file name becomes the "id".
// Runs on every Netlify deploy (see netlify.toml). Locally: `node scripts/build-content.js --watch`.
const fs = require('fs');
const path = require('path');
const content = path.join(__dirname, '..', 'content');

function build(name) {
  const dir = path.join(content, name);
  const items = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().reverse()
    .map((f) => {
      try { return { ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), id: f.slice(0, -5) }; }
      catch (e) { console.warn(`Skipping ${name}/${f}: ${e.message}`); return null; }
    })
    .filter(Boolean);
  fs.writeFileSync(path.join(content, `${name}.json`), JSON.stringify({ [name]: items }, null, 2) + '\n');
  console.log(`content/${name}.json: ${items.length} ${name}`);
}

for (const name of ['events', 'venues']) {
  build(name);
  if (process.argv.includes('--watch')) {
    let t;
    fs.watch(path.join(content, name), () => { clearTimeout(t); t = setTimeout(() => build(name), 150); });
    console.log(`Watching content/${name}/ for changes…`);
  }
}
