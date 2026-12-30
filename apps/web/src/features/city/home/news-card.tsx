"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, HEADING } from "./parts";

/** Invented news: the demo has no news of its own. */
const NEWS = [
  {
    category: "События",
    tint: "#1fa9e8",
    image: "/news/street.webp",
    title: "Команды MyLink переехали на одну улицу в MyCity",
    ago: "15 мин",
  },
  {
    category: "Обучение",
    tint: "#f28a1e",
    image: "/news/office.webp",
    title: "Команда HR закончила курс для наставников",
    ago: "2 ч",
  },
  {
    category: "Мероприятия",
    tint: "#7a5bd0",
    image: "/news/plaza.webp",
    title: "Новогодняя встреча пройдёт на главной площади",
    ago: "5 ч",
  },
];

const ALL = "Все";

export function NewsCard() {
  const [category, setCategory] = useState(ALL);
  const shown = NEWS.filter(
    (item) => category === ALL || item.category === category,
  );
  return (
    <section aria-labelledby="news" className={cn(CARD, "p-4")}>
      <h2 id="news" className={cn(HEADING, "text-lg")}>
        Новости
      </h2>
      <div className="my-3 flex flex-wrap gap-2">
        {[ALL, ...NEWS.map((item) => item.category)].map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={category === name}
            onClick={() => setCategory(name)}
            className="h-9 rounded-xl border border-[#ebebeb] px-3.5 text-[#555] outline-none hover:bg-[#fafafa] focus-visible:ring-3 focus-visible:ring-brand/40 aria-pressed:border-[#b9ddff] aria-pressed:bg-[#ebf5ff] aria-pressed:font-medium aria-pressed:text-[#0072cc]"
          >
            {name}
          </button>
        ))}
      </div>
      <ul className="divide-y divide-[#ebebeb]">
        {shown.map((item) => (
          <li key={item.title} className="flex gap-4 py-3.5 last:pb-0">
            <div className="relative h-[92px] w-[150px] shrink-0 overflow-hidden rounded-xl max-sm:h-[76px] max-sm:w-[112px]">
              {/* biome-ignore lint/performance/noImgElement: a small local picture */}
              <img src={item.image} alt="" className="size-full object-cover" />
              <span
                className="absolute bottom-1.5 left-1.5 rounded-md px-2 py-0.5 text-[11px] leading-4 font-medium text-white"
                style={{
                  background: `color-mix(in srgb, ${item.tint} 80%, black)`,
                }}
              >
                {item.category}
              </span>
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[13px] text-[#757575]">
                <span
                  className="grid size-5 place-items-center rounded-full bg-black text-[7px] font-bold text-white"
                  aria-hidden
                >
                  MS
                </span>
                My Startups, {item.ago}
              </p>
              <h3 className="mt-1.5 text-[15px] leading-5 font-semibold text-balance">
                {item.title}
              </h3>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
