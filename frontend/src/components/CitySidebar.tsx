import { useState } from "react";
import { formatPrice, PARTIAL_TOOLTIP } from "../lib/format";
import type { CitySort } from "../lib/urlState";
import type { GroupWeek } from "../lib/types";
import { Spinner } from "./Spinner";

interface Props {
  groups: GroupWeek[];
  selected: string | null;
  sort: CitySort;
  onSort: (s: CitySort) => void;
  onSelect: (groupId: string) => void;
}

export function sortGroups(groups: GroupWeek[], sort: CitySort): GroupWeek[] {
  const copy = [...groups];
  if (sort === "alpha") return copy.sort((a, b) => a.name.localeCompare(b.name));
  return copy.sort((a, b) => {
    if (a.cheapest_price == null && b.cheapest_price == null) return a.name.localeCompare(b.name);
    if (a.cheapest_price == null) return 1;
    if (b.cheapest_price == null) return -1;
    return a.cheapest_price - b.cheapest_price;
  });
}

function GroupPrice({ g }: { g: GroupWeek }) {
  const loading = g.days.some((d) => d.loading);
  const partial = g.days.some((d) => d.is_partial && d.cheapest_price === g.cheapest_price);
  if (g.cheapest_price != null) {
    return (
      <span className="flex items-center gap-1.5" title={partial ? PARTIAL_TOOLTIP : undefined}>
        {loading && <Spinner />}
        <span className="font-semibold tabular-nums">{formatPrice(g.cheapest_price, partial)}</span>
      </span>
    );
  }
  if (loading || g.status === "pending") return <Spinner />;
  if (g.status === "error") {
    const err = g.days.find((d) => d.error)?.error ?? "Fetch failed";
    return (
      <span className="text-amber-600" title={err}>
        ⚠
      </span>
    );
  }
  return <span className="text-slate-400">—</span>;
}

const GAMEPLAY_KEY = "sidebar-gameplay";

function readGameplay(): boolean {
  try {
    return localStorage.getItem(GAMEPLAY_KEY) !== "0";
  } catch {
    return true;
  }
}

function Gameplay() {
  return (
    <div className="relative mx-auto mt-4 mb-2 aspect-[9/16] w-44 overflow-hidden rounded bg-black md:mx-3 md:w-auto">
      {/* Landscape clip cropped to a portrait strip by object-cover. */}
      <video
        aria-label="Subway Surfers gameplay"
        src="/gameplay.mp4"
        autoPlay
        muted
        loop
        playsInline
        disablePictureInPicture
        // Start somewhere random so it isn't the same run every visit.
        onLoadedMetadata={(e) => {
          e.currentTarget.currentTime = Math.random() * e.currentTarget.duration;
        }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
}

export function CitySidebar({ groups, selected, sort, onSort, onSelect }: Props) {
  const [gameplay, setGameplay] = useState(readGameplay);
  const pickGameplay = (on: boolean) => {
    setGameplay(on);
    try {
      localStorage.setItem(GAMEPLAY_KEY, on ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
  };
  const sorted = sortGroups(groups, sort);
  const priced = groups.filter((g) => g.cheapest_price != null);
  const cheapest = priced.length
    ? Math.min(...priced.map((g) => g.cheapest_price as number))
    : null;

  return (
    <aside className="border-b border-slate-200 bg-white md:w-60 md:shrink-0 md:overflow-auto md:border-r md:border-b-0">
      <div className="flex items-center justify-between px-3 py-2">
        <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">UK cities</h2>
        <div role="group" aria-label="Sort cities" className="flex text-xs">
          {(["price", "alpha"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sort === s}
              onClick={() => onSort(s)}
              className={`rounded px-1.5 py-0.5 ${sort === s ? "bg-slate-200 font-medium" : "text-slate-500 hover:bg-slate-100"}`}
            >
              {s === "price" ? "£" : "A–Z"}
            </button>
          ))}
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-px pb-2 sm:grid-cols-4 md:grid-cols-1">
        {sorted.map((g) => {
          const isCheapest = cheapest != null && g.cheapest_price === cheapest;
          const isSelected = g.group_id === selected;
          return (
            <li key={g.group_id}>
              <button
                type="button"
                aria-current={isSelected ? "true" : undefined}
                onClick={() => onSelect(g.group_id)}
                title={g.airports.join(", ")}
                className={`flex w-full items-center justify-between gap-2 border-l-4 px-3 py-1.5 text-left text-sm ${
                  isSelected
                    ? "border-sky-600 bg-sky-50 font-medium"
                    : "border-transparent hover:bg-slate-50"
                } ${isCheapest && !isSelected ? "bg-emerald-50" : ""}`}
              >
                <span className="truncate">{g.name}</span>
                <GroupPrice g={g} />
              </button>
            </li>
          );
        })}
      </ul>
      <div role="group" aria-label="Sidebar filler" className="flex justify-center gap-1 px-3 pb-2 text-xs">
        {([true, false] as const).map((on) => (
          <button
            key={String(on)}
            type="button"
            aria-pressed={gameplay === on}
            onClick={() => pickGameplay(on)}
            className={`rounded px-1.5 py-0.5 ${gameplay === on ? "bg-slate-200 font-medium" : "text-slate-500 hover:bg-slate-100"}`}
          >
            {on ? "Gameplay" : "Blank"}
          </button>
        ))}
      </div>
      {gameplay && <Gameplay />}
    </aside>
  );
}
