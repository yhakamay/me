import { site } from "@/lib/site";

type Entry = {
  id: string | number;
  href: string;
  title: string;
  summary?: string | null;
  metadata: string;
  topics?: string[];
};

type CardGridProps = {
  source: "GitHub" | "Zenn";
  entries: Entry[];
  empty: string;
};

// Two plates for the opening spread: folded squares and a fan of pages.
function Plate({ work }: { work: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 180"
      preserveAspectRatio="xMidYMid slice"
      className="h-28 w-full bg-(--color-accent) text-(--bg) sm:h-full sm:min-h-52 sm:absolute sm:inset-0"
      fill="none"
      stroke="currentColor"
    >
      {Array.from({ length: 30 }, (_, i) =>
        work ? (
          <rect
            key={i}
            x={10 + i * 3}
            y={-20 + i * 3}
            width={220 - i * 6}
            height={220 - i * 6}
            transform={`rotate(${i * 3} 120 90)`}
          />
        ) : (
          <path
            key={i}
            d={`M-5 ${60 + i * 4} Q60 ${-60 + i * 7} 120 ${90 + i * 2} T245 ${40 + i * 4}`}
          />
        ),
      )}
    </svg>
  );
}

export function CardGrid({ source, entries, empty }: CardGridProps) {
  const work = source === "GitHub";
  const profile = site.socials.find(({ label }) => label === source);
  const archive = profile && (
    <a
      href={work ? `${profile.href}?tab=repositories` : profile.href}
      className="flex min-h-12 items-center justify-between gap-3 py-4 text-lg italic text-(--color-accent) underline-offset-4 hover:underline focus-visible:outline-2"
    >
      {work ? "All repositories on GitHub" : "More writing on Zenn"}
      <span aria-hidden>↗</span>
    </a>
  );

  if (!entries.length) {
    return (
      <div className="border-y py-3">
        <p className="text-(--muted)">{empty}</p>
        {archive}
      </div>
    );
  }

  return (
    <ul role="list" className="grid gap-x-10 sm:grid-cols-2">
      {entries.map((entry, index) => {
        const lead = index === 0;
        return (
          <li
            key={entry.id}
            className={lead ? "mb-4 sm:col-span-2" : "border-t"}
          >
            <a
              href={entry.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`group block h-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-accent) ${lead ? "border bg-(--card) sm:grid sm:grid-cols-[32%_1fr]" : ""}`}
            >
              {lead && (
                <div className="relative overflow-hidden sm:min-h-52">
                  <Plate work={work} />
                </div>
              )}
              <div
                className={`min-w-0 [overflow-wrap:anywhere] ${lead ? "p-5 sm:p-8" : "py-5"}`}
              >
                <div className="flex items-baseline gap-3 font-mono text-xs text-(--muted)">
                  <span className="text-(--color-accent)" aria-hidden>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {entry.metadata}
                  <span className="ml-auto text-(--color-accent)">
                    {lead && source} <span aria-hidden>↗</span>
                  </span>
                  <span className="sr-only">Opens in a new tab</span>
                </div>
                <div lang={work ? undefined : "ja"}>
                  <h3
                    className={`mt-3 font-medium leading-snug underline-offset-4 group-hover:underline group-focus-visible:underline ${lead ? "text-2xl sm:text-3xl" : "text-xl"}`}
                  >
                    {entry.title}
                  </h3>
                  {entry.summary && (
                    <p
                      className={`mt-2 leading-relaxed text-(--muted) ${lead ? "line-clamp-3" : "line-clamp-2"}`}
                    >
                      {entry.summary}
                    </p>
                  )}
                </div>
                {!!entry.topics?.length && (
                  <p className="mt-3 font-mono text-xs leading-relaxed text-(--color-accent)">
                    {entry.topics.map((topic) => "#" + topic).join("  ")}
                  </p>
                )}
              </div>
            </a>
          </li>
        );
      })}
      <li className="self-stretch border-t">{archive}</li>
    </ul>
  );
}
