import type { ShoppingLine } from "@/lib/shopping";

/** Total materials table, auto-summed from the route — see src/lib/shopping.ts. */
export function ShoppingList({ lines }: { lines: ShoppingLine[] }) {
  if (lines.length === 0) {
    return (
      <p className="panel p-4 text-sm text-ink-muted">
        Nothing to buy — every step of this route is gathering, so there are no materials to
        collect in advance.
      </p>
    );
  }
  return (
    <div className="panel table-scroll">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-xs uppercase tracking-wider text-gold-400">
            <th className="px-3 py-2 w-16">Qty</th>
            <th className="px-3 py-2">Material</th>
            <th className="px-3 py-2">Where it comes from</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.name} className="border-t border-night-600">
              <td className="heading-display px-3 py-2 text-base font-semibold text-gold-300">
                {line.qty}
              </td>
              <td className="px-3 py-2">{line.name}</td>
              <td className="px-3 py-2 text-ink-muted">{line.note ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
