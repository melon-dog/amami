import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const TEMPLATE_PATH = path.join("public", "social-providers.json");
const OUTPUT_PATH = path.join("build", "social-providers.json");
const REQUIRE_CONFIG = process.env.REQUIRE_SOCIAL_CONFIG === "true";

// Load the local .env if present. It is gitignored, so real credentials stay
// out of the repository while the build output still gets them.
try {
  process.loadEnvFile();
} catch {
  // No local .env: local builds use the placeholders from the template.
}

const readTemplate = () => {
  if (!existsSync(TEMPLATE_PATH)) {
    throw new Error(`Missing social provider template: ${TEMPLATE_PATH}`);
  }
  return JSON.parse(readFileSync(TEMPLATE_PATH, "utf8"));
};

const applyEnv = (config, providerId, field, envName, { optional = false } = {}) => {
  const value = process.env[envName];

  if (value) {
    config[providerId][field] = value;
    return;
  }

  if (REQUIRE_CONFIG && !optional) {
    throw new Error(`Missing required environment variable: ${envName}`);
  }
};

const config = readTemplate();

applyEnv(config, "google", "clientId", "GOOGLE_CLIENT_ID");
applyEnv(config, "google", "clientSecret", "GOOGLE_CLIENT_SECRET");
applyEnv(config, "twitter", "clientId", "TWITTER_CLIENT_ID");

mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
writeFileSync(OUTPUT_PATH, `${JSON.stringify(config, null, 2)}\n`);

const injected = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "TWITTER_CLIENT_ID"].filter(
  name => !!process.env[name]
);
console.log(
  injected.length > 0
    ? `Social provider config written to ${OUTPUT_PATH} (env: ${injected.join(", ")}).`
    : `Social provider config written to ${OUTPUT_PATH} using template placeholders.`
);
