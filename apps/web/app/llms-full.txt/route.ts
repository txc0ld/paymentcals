import { renderMarkdownForPath } from "../../lib/agent-markdown";
import { SITE_NAME, SITE_URL } from "../../lib/site";
import { allSitePaths } from "../../lib/site-paths";

/**
 * llms-full.txt: the whole site as one markdown document, built from the
 * same renderer that serves each page's markdown twin, so it can never
 * disagree with the pages. Static: registry, packs and authored copy only.
 */
export const dynamic = "force-static";

export async function GET() {
  const pages = await Promise.all(
    allSitePaths().map(async (path) => ({ path, markdown: await renderMarkdownForPath(path) })),
  );
  const sections = pages.flatMap(({ path, markdown }) =>
    markdown ? [`<!-- ${SITE_URL}${path === "/" ? "" : path} -->\n\n${markdown.trimEnd()}`] : [],
  );
  const body = [
    `# ${SITE_NAME}: full site text`,
    "",
    `Every page of ${SITE_URL} as markdown, in sitemap order. Each section starts with a comment naming its canonical URL. The short map is at ${SITE_URL}/llms.txt.`,
    "",
    ...sections.flatMap((section) => ["---", "", section, ""]),
  ];
  return new Response(body.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
