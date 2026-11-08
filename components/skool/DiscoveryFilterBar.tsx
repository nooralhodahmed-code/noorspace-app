"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Flame, SlidersHorizontal, Sparkles, X } from "lucide-react";

type Props = {
  categories: string[];
  activeCategory: string;
  sort: string;
  price: string;
  q: string;
};

function buildHref({
  q,
  category,
  sort,
  price,
}: {
  q: string;
  category: string;
  sort: string;
  price: string;
}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category && category !== "all") params.set("category", category);
  if (sort && sort !== "trending") params.set("sort", sort);
  if (price && price !== "all") params.set("price", price);
  return `/discovery${params.toString() ? `?${params.toString()}` : ""}`;
}

export default function DiscoveryFilterBar({ categories, activeCategory, sort, price, q }: Props) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

  const visibleCategories = expanded ? categories : categories.slice(0, 6);

  const setParam = (key: "category" | "sort" | "price", value: string) => {
    const next = {
      q,
      category: activeCategory,
      sort,
      price,
      [key]: value,
    };
    router.push(buildHref(next));
  };

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setParam("sort", "trending")}
          className="sk-pill"
          data-active={sort === "trending" && !activeCategory}
        >
          <Flame size={15} />
          Trending
        </button>
        <button
          type="button"
          onClick={() => setParam("sort", "new")}
          className="sk-pill"
          data-active={sort === "new"}
        >
          <Sparkles size={15} />
          New
        </button>

        {visibleCategories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setParam("category", activeCategory === category ? "all" : category)}
            className="sk-pill"
            data-active={activeCategory === category}
          >
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </button>
        ))}

        {categories.length > 6 && (
          <button type="button" onClick={() => setExpanded((value) => !value)} className="sk-pill">
            {expanded ? "Less..." : "More..."}
          </button>
        )}

        <div className="relative ml-auto">
          <button
            type="button"
            onClick={() => setFilterOpen((value) => !value)}
            className="sk-pill gap-2"
            data-active={filterOpen || price !== "all"}
          >
            <SlidersHorizontal size={14} />
            Filter
          </button>

          {filterOpen && (
            <div className="absolute right-0 top-full z-40 mt-2 w-64 rounded-xl border border-white/10 bg-surface-2 p-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-dim">Price</p>
                <button type="button" onClick={() => setFilterOpen(false)} aria-label="Close">
                  <X size={14} className="text-dim" />
                </button>
              </div>
              <div className="mt-2 space-y-1">
                {[
                  { key: "all", label: "All" },
                  { key: "free", label: "Free" },
                  { key: "paid", label: "Paid" },
                ].map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setParam("price", option.key)}
                    className={`block w-full rounded-md px-2 py-2 text-left text-[14px] ${
                      price === option.key ? "bg-white/10 text-white" : "text-mut hover:bg-white/5"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {(activeCategory !== "all" || price !== "all" || sort !== "trending") && (
        <button
          type="button"
          onClick={() => router.push(`/discovery${q ? `?q=${encodeURIComponent(q)}` : ""}`)}
          className="mt-3 text-[12px] text-link hover:underline"
        >
          Reset filters
        </button>
      )}
    </div>
  );
}
