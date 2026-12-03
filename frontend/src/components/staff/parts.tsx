import type { ReactNode } from "react";

/** Simple table used across /dashboard/staff/* pages. */
export function StaffTable({
  head,
  children,
  empty,
}: {
  head: string[];
  children: ReactNode;
  empty?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            {head.map((h) => (
              <th key={h} className="text-left font-medium px-4 py-3 whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">{children}</tbody>
      </table>
      {empty && (
        <div className="p-8 text-center text-sm text-muted-foreground">No records found.</div>
      )}
    </div>
  );
}

export const td = "px-4 py-3 whitespace-nowrap";

export const staffMeta = (title: string, description: string) => ({
  meta: [
    { title: `${title} — GoBill Staff` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — GoBill Staff` },
    { property: "og:description", content: description },
    { name: "robots", content: "noindex,nofollow" },
  ],
});
