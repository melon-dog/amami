// Vitest cannot load the ESM-only htmlparser2 chain that sanitize-html pulls in.
// This minimal stand-in strips tags, which is all the error-context tests need.
const sanitizeHtml = (html: string) => html.replace(/<[^>]*>/g, "");

export default sanitizeHtml;
