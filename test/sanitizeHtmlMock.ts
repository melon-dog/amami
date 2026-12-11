// Vitest cannot load the ESM-only htmlparser2 chain that sanitize-html pulls in.
// This minimal stand-in strips tags, which is all the error-context tests need.
// Repeat until stable so stripped tags cannot re-form after a single pass.
const sanitizeHtml = (html: string) => {
    let previous;

    do {
        previous = html;
        html = html.replace(/<[^>]*>/g, "");
    } while (html !== previous);

    return html;
};

export default sanitizeHtml;
