// Run once from the project folder: node remove-german.mjs
import fs from "node:fs";

const files = new Map();
const missed = [];
const read = (f) => files.get(f) ?? fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const edit = (f, from, to) => {
  const code = read(f);
  const next = code.replace(from, () => to);
  if (next === code) missed.push(`${f}: ${from}`);
  files.set(f, next);
};

if (!fs.existsSync("content/de.json")) {
  console.error("content/de.json not found. Run this from the project folder (only once).");
  process.exit(1);
}

files.set(
  "src/lib/i18n.jsx",
  `import en from "@content/en.json";
import { withFacts } from "./facts";

const text = withFacts(en);

// Resolves a dotted key and fills in {vars}.
const t = (key, vars) => {
  let value = key.split(".").reduce((node, part) => node?.[part], text);
  if (value === undefined) return key;
  if (vars && typeof value === "string") {
    for (const [name, v] of Object.entries(vars)) {
      value = value.replace(new RegExp(\`\\\\{\\\\s*\${name}\\\\s*\\\\}\`, "g"), String(v));
    }
  }
  return value;
};

const translation = { lang: "en", t };

export const useTranslation = () => translation;
`,
);

const main = "src/main.jsx";
edit(main, 'import { TranslationProvider, getInitialLang, loadLocale } from "./lib/i18n";\n', "");
edit(main, "const preferred = getInitialLang();\n", "");
edit(
  main,
  /const app = \(initialLang, preferredLang\)[\s\S]*?\n(?=\/\/ Section ids)/,
  `const app = (
  <StrictMode>
    <App route={route} />
  </StrictMode>
);

// The production HTML is pre-rendered; the dev server starts empty.
if (container.hasChildNodes()) hydrateRoot(container, app);
else createRoot(container).render(app);

`,
);

const server = "src/entry-server.jsx";
edit(server, 'import { TranslationProvider } from "./lib/i18n";\n', "");
edit(server, "one English page", "one page");
edit(server, /      <TranslationProvider initialLang="en">\n.*\n      <\/TranslationProvider>\n/, "      <App route={getRoute(pathname)} />\n");

const nav = "src/components/Nav.jsx";
edit(nav, 'import LanguageSwitcher from "./LanguageSwitcher";\n', "");
edit(nav, /[ \t]*<LanguageSwitcher className="hidden sm:flex" \/>\n/, "");
edit(nav, /[ \t]*<LanguageSwitcher \/>\n/, "");

const cmd = "src/components/CommandPalette.jsx";
edit(cmd, "const { t, lang, setLang } = ", "const { t, lang } = ");
edit(cmd, /[ \t]*\{ id: "lang",.*\n/, "");
edit(cmd, "[t, lang, setLang, ", "[t, lang, ");

const contact = "src/components/Contact.jsx";
edit(contact, /\/\/ Locale-aware strings that drive/, "// Strings that drive");
edit(contact, "(isDE, name) => ({", "(name) => ({");
files.set(contact, read(contact).replace(/isDE\s*\?\s*(`[^`]*`|"[^"]*")\s*:\s*/g, ""));
edit(contact, /[ \t]*const isDE = lang === "de";\n/, "");
edit(contact, "buildEmailStrings(isDE, name)", "buildEmailStrings(name)");

for (const name of ["Footer", "About"]) {
  edit(`src/components/${name}.jsx`, 'lang === "de" ? "de-DE" : "en-GB"', '"en-GB"');
  edit(`src/components/${name}.jsx`, "const { t, lang } = ", "const { t } = ");
}
const work = "src/components/WorkExperience.jsx";
edit(
  work,
  /\(\) =>\s*new Intl\.DateTimeFormat\(lang ===[^\n]*\n\s*\[lang\],/,
  '() => new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" }),\n    [],',
);
edit(work, "const { t, lang } = ", "const { t } = ");
const activity = "src/components/Activity.jsx";
edit(activity, 'lang === "de" ? "de-DE" : "en-GB"', '"en-GB"');
if (!/\blang\b/.test(read(activity).replace("const { t, lang } = ", ""))) edit(activity, "const { t, lang } = ", "const { t } = ");

edit("index.html", /[ \t]*\/\/ The pre-rendered HTML is English\.[\s\S]*?\n(?=    \}\)\(\);)/, "");
edit("src/index.css", /[ \t]*\/\* Set by index\.html while a non-English[\s\S]*?\}\n\n/, "");
edit("scripts/build.mjs", /[ \t]*<p lang="de">.*\n/, "");

const check = "scripts/check-content.mjs";
edit(check, 'const de = readContent("de.json");\n', "");
edit(check, /\/\/ Both languages must have[\s\S]*?(?=\/\/ Every translation key)/, "");
edit(check, "${enLeaves.size} translated values", "${leaves(en).length} text values");

const smoke = "tests/smoke.mjs";
edit(smoke, 'const de = readContent("de.json");\n', "");
edit(smoke, /  await check\("German language and title load"[\s\S]*?\n  \}\);\n\n/, "");
edit(smoke, /  await check\("the German headline fits[\s\S]*?\n  \}\);\n\n/, "");

edit("src/App.jsx", /[ \t]*\/\/ Long German titles.*\n/, "  // The tab title is plain text, without soft hyphens.\n");
edit("src/lib/site.js", "en.json and de.json", "en.json");
edit("src/lib/site.js", /\/\*\* The resume in the visitor.*\n/, "/** The resume file. */\n");
edit("index.html", /[ \t]*<meta property="og:locale:alternate"[^\n]*\n/, "");
const privacy = "content/public/privacy/index.html";
edit(privacy, /[ \t]*<a href="#de" lang="de">Deutsch<\/a>\n/, "");
edit(privacy, /\n[ \t]*<hr \/>\s*<div lang="de">[\s\S]*?<\/div>\n/, "");
edit(privacy, "your theme and language in", "your theme in");
edit(privacy, "(<code>theme</code>, <code>lang</code>)", "(<code>theme</code>)");

// If any edit did not match, nothing is written.
if (missed.length) {
  console.error("Nothing was changed. These did not match:\n" + missed.join("\n"));
  process.exit(1);
}
for (const [file, code] of files) fs.writeFileSync(file, code);
fs.rmSync("content/de.json");
fs.rmSync("src/components/LanguageSwitcher.jsx");
console.log("German removed. Now run: npm run check:content");