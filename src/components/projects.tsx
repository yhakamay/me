import { CardGrid } from "@/components/card-grid";
import { formatDate } from "@/lib/format";
import type { Repo } from "@/types/repo";

export function Projects({ repos }: { repos: Repo[] }) {
  return (
    <CardGrid
      source="GitHub"
      empty="No repositories to display right now."
      entries={repos.map((repo) => ({
        id: repo.id,
        href: repo.html_url,
        title: repo.name,
        summary: repo.description,
        metadata: [
          repo.language,
          repo.recent && "Recently updated",
          formatDate(repo.updated_at),
        ]
          .filter(Boolean)
          .join(" · "),
        topics: repo.topics?.slice(0, 3),
      }))}
    />
  );
}
