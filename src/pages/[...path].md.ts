import type { APIRoute } from "astro";
import { getCollection, type CollectionEntry } from "astro:content";
import { profile, SITE_TITLE } from "@/consts";
import { experience } from "@/experience";
import { projects } from "@/projects";

function articleMarkdown({ data, body }: CollectionEntry<"blog">) {
  if (!body) {
    throw new Error(`Missing article body for ${data.title}`);
  }
  const markdown = body
    .replace(/^\s*import MermaidDiagram from [^\n]+\n/, "")
    .replace(
      /<MermaidDiagram\s+figureNumber=\{(\d+)\}\s+description="([^"]+)"[^>]*>\s*\{`\n([\s\S]+?)\n`\}\s*<\/MermaidDiagram>/g,
      "```mermaid\n$3\n```\n\n**Figure $1:** $2",
    )
    .replace(/<details>\s*<summary>([^<]+)<\/summary>/g, "**$1**")
    .replace(/^<\/details>$/gm, "")
    .replace(/\]\(\/blog\/([\w-]+)\/\)/g, "](/blog/$1.md)");

  return `# ${data.title}\n\n${data.pubDate.toISOString().slice(0, 10)}\n\n${markdown.trim()}`;
}

export async function getStaticPaths() {
  const posts = (await getCollection("blog")).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );
  const home = `# ${SITE_TITLE}

${profile.bio}

- [Projects](/projects.md)
- [Writing](/blog.md)
- [About](/about.md)
- [Résumé](/resume.md)`;
  const about = `# ${profile.greeting}

${profile.bio}

[GitHub](${profile.github}) · [X](${profile.x}) · [Email](${profile.email})

[Résumé](/resume.md)

Room effects based on [Open-Meteo](https://open-meteo.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))`;
  const links = posts.map(
    (post) => `- [${post.data.title}](/blog/${post.id}.md)`,
  );
  const writing = `# Writing\n\n${links.join("\n")}`;
  const portfolio = projects.map((project) => {
    const link = `[${project.destination}](${project.url})`;
    const source = project.source ? ` · [GitHub](${project.source})` : "";
    return `## ${project.name}\n\n${project.description}\n\n${link}${source}`;
  });
  const resume = experience.map((job) => {
    const paragraphs = [
      `## ${job.company} · ${job.role}`,
      job.period,
      ...job.paragraphs,
    ];
    if (job.githubUrl) {
      paragraphs.push(`[${job.githubName}](${job.githubUrl})`);
    }
    return paragraphs.join("\n\n");
  });

  function page(path: string | undefined, markdown: string) {
    return { params: { path }, props: { markdown } };
  }

  return [
    page(undefined, home),
    page("index", home),
    page("about", about),
    page("projects", `# Projects\n\n${portfolio.join("\n\n")}`),
    page("resume", `# Résumé\n\n${resume.join("\n\n")}`),
    page("blog", writing),
    page("rss.xml", writing),
    ...posts.map((post) => page(`blog/${post.id}`, articleMarkdown(post))),
  ];
}

export const GET: APIRoute<{ markdown: string }> = ({ props }) =>
  new Response(props.markdown + "\n", {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
