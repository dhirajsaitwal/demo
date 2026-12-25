import en from "@content/en.json";
import { withFacts } from "./facts";

const text = withFacts(en);

// Resolves a dotted key and fills in {vars}.
const t = (key, vars) => {
  let value = key.split(".").reduce((node, part) => node?.[part], text);
  if (value === undefined) return key;
  if (vars && typeof value === "string") {
    for (const [name, v] of Object.entries(vars)) {
      value = value.replace(new RegExp(`\\{\\s*${name}\\s*\\}`, "g"), String(v));
    }
  }
  return value;
};

const translation = { lang: "en", t };

export const useTranslation = () => translation;
