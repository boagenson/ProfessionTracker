"use client";

import { useState } from "react";
import { formatCopper, parseMoney } from "@/lib/money";
import type { Item, PriceMap } from "@/lib/types";

interface Props {
  items: Item[];
  prices: PriceMap;
  onSetPrice: (itemId: string, copper: number | null) => void;
  /** True once prices have been read from localStorage. */
  loaded: boolean;
}

function PriceRow({
  item,
  value,
  onCommit,
}: {
  item: Item;
  value: number | undefined;
  onCommit: (copper: number | null) => void;
}) {
  const [text, setText] = useState(value != null ? formatCopper(value) : "");
  const [invalid, setInvalid] = useState(false);

  const commit = () => {
    const trimmed = text.trim();
    if (trimmed === "") {
      setInvalid(false);
      onCommit(null);
      return;
    }
    const parsed = parseMoney(trimmed);
    if (parsed == null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setText(formatCopper(parsed));
    onCommit(parsed);
  };

  const placeholder =
    item.vendorPriceCopper != null
      ? `${formatCopper(item.vendorPriceCopper)} (vendor)`
      : "e.g. 1g 20s 50c";

  return (
    <li className="flex items-center justify-between gap-3 p-3">
      <span className="text-sm">
        <span className="font-medium">{item.name}</span>
        <span className="block text-xs text-slate-500">{item.source}</span>
      </span>
      <input
        type="text"
        inputMode="text"
        value={text}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        className={
          "w-36 rounded-lg border bg-slate-950 px-2 py-1.5 text-right text-sm focus:outline-none " +
          (invalid
            ? "border-red-500"
            : "border-slate-700 placeholder:text-slate-600 focus:border-yellow-500")
        }
      />
    </li>
  );
}

export default function PriceEditor({ items, prices, onSetPrice, loaded }: Props) {
  // Only raw materials are priced; crafted items derive their cost from
  // their recipe (a user price on a crafted item would also be honoured by
  // the planner, but editing those is a later-phase refinement).
  const rawItems = items.filter((i) => i.source !== "crafted");
  const unpriced = rawItems.filter((i) => i.vendorPriceCopper == null);
  const vendor = rawItems.filter((i) => i.vendorPriceCopper != null);

  if (!loaded) return null;

  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold">Material prices</h2>
      <p className="text-sm text-slate-400">
        There is no price feed: enter what materials cost on your realm (auction house or
        farming value). Formats: <span className="text-slate-300">1g 20s 50c</span>,{" "}
        <span className="text-slate-300">45s</span>, or copper like{" "}
        <span className="text-slate-300">12050</span>. Saved in this browser.
      </p>
      <div className="rounded-lg border border-slate-800 bg-slate-900">
        <p className="border-b border-slate-800 p-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Dropped &amp; gathered — prices needed
        </p>
        <ul className="divide-y divide-slate-800">
          {unpriced.map((item) => (
            <PriceRow
              key={`${item.id}:${loaded}`}
              item={item}
              value={prices[item.id]}
              onCommit={(c) => onSetPrice(item.id, c)}
            />
          ))}
        </ul>
        <p className="border-y border-slate-800 p-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Vendor sold — defaults applied, override if needed
        </p>
        <ul className="divide-y divide-slate-800">
          {vendor.map((item) => (
            <PriceRow
              key={`${item.id}:${loaded}`}
              item={item}
              value={prices[item.id]}
              onCommit={(c) => onSetPrice(item.id, c)}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
