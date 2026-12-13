// Safety check Wrangler runs before every deploy (see the [build] line in each
// wrangler-*.toml). It stops a deploy when the code on disk doesn't match the
// worker it's going to: for example staging code going to a production worker
// because the wrong branch is checked out. Usage:
//   node check-target.mjs chat|reports staging|production
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [kind, target] = process.argv.slice(2);
const here = dirname(fileURLToPath(import.meta.url));
const want = {
  chat: { file: "chat.js", staging: 'const SITE_URL = "https://staging.windlocal.ca/"', production: 'const SITE_URL = "https://windlocal.ca/"' },
  reports: { file: "index.js", staging: 'const REPO = "wind-guru-staging"', production: 'const REPO = "wind-guru";' },
}[kind];
if (!want || !want[target]) {
  console.error("check-target: expected 'chat' or 'reports', then 'staging' or 'production'.");
  process.exit(1);
}
const code = readFileSync(join(here, want.file), "utf8");
if (!code.includes(want[target])) {
  const branch = target === "staging" ? "now-staging" : "main";
  console.error(`\nSTOPPED: worker/${want.file} is not the ${target} version.`);
  console.error(`Check out the right branch first:  git checkout ${branch}\n`);
  process.exit(1);
}
console.log(`check-target: worker/${want.file} is the ${target} version, deploying.`);
