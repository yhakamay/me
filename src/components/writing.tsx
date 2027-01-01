import { CardGrid } from "@/components/card-grid";
import { formatDate } from "@/lib/format";
import type { Article } from "@/types/article";

export function Writing({ articles }: { articles: Article[] }) {
  return (
    <CardGrid
      source="Zenn"
      empty="No articles to display right now."
      entries={articles
        .filter((article) => article.link.trim())
        .map((article) => ({
          id: article.guid || article.link,
          href: article.link,
          title: article.title,
          summary: article.description,
          metadata: formatDate(article.pubDate, {
            year: "numeric",
            month: "short",
            day: "numeric",
          }),
        }))}
    />
  );
}
