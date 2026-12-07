import { z } from "zod";

// Electron ships a strict CSP. Zod's JIT probe uses `new Function`, which
// triggers a CSP violation even though Zod catches the error and falls back.
// Disable the JIT so validation stays CSP-safe.
z.config({ jitless: true });
