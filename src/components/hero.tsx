import Image from "next/image";
import Link from "next/link";

import { site } from "@/lib/site";

function InkPrint() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 420"
      className="pointer-events-none absolute right-0 top-1/2 w-[36%] -translate-y-1/2 max-md:relative max-md:top-auto max-md:h-28 max-md:w-full max-md:translate-y-0"
      preserveAspectRatio="xMidYMid slice"
    >
      <circle cx="246" cy="170" r="94" fill="var(--color-accent)" />
      {/* Offset the origin of successive impressions like ink spreading on water. */}
      {Array.from({ length: 42 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${128 + i * 1.2} ${244 - i * 0.8}) rotate(${i * 0.9}) scale(${0.12 + i * 0.023})`}
          d="M 0 -180 C 96 -200 168 -119 139 -34 S 178 122 48 164 S -170 103 -148 7 S -122 -155 0 -180 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth={i % 11 === 0 ? 3 : 1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

export function Hero() {
  const [opening, ...rest] = site.tagline.split(" ");

  return (
    <section id="top" className="flex min-h-[88svh] flex-col justify-center pb-12 pt-28">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-current pb-3">
        <div className="flex items-center gap-3">
          <Image
            src="/yhakamay.webp"
            alt=""
            width={64}
            height={64}
            unoptimized
            className="size-10 rounded-full border border-(--rule) object-cover"
          />
          <span className="text-xl font-medium tracking-tight">{site.name}</span>
        </div>
        <span className="eyebrow">Tokyo · 2027</span>
      </div>

      <div className="relative my-6 md:my-12 md:py-8">
        <InkPrint />
        <h1 className="mt-7 text-balance text-[clamp(2.75rem,12vw,5rem)] leading-[1.02] tracking-[-0.045em] md:mt-0 md:w-[62%] md:text-[clamp(4rem,8.5vw,5.75rem)]">
          <em className="text-(--color-accent)">{opening}</em>{" "}
          {rest.join(" ")}
        </h1>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-(--rule) pt-4">
        <p className="text-lg text-(--muted)">{site.role}</p>
        <nav aria-label="Social profiles" className="flex flex-wrap gap-x-5">
          {site.socials.map((s) => (
            <Link
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rule-link inline-flex min-h-11 min-w-6 items-center justify-center"
            >
              {s.label}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
