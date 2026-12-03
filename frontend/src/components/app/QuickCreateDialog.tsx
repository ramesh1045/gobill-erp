import { useEffect, useMemo, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { QUICK_CREATE_ITEMS, openModuleCreate, type QuickCreateItem } from "@/lib/quick-create";
import { useCanAdd } from "@/hooks/use-can-add";

/**
 * Global "+ New" Quick Create palette. Every option opens the module's own
 * existing create form — no duplicate forms are defined here.
 */
export function QuickCreateDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const canAdd = useCanAdd();
  const [pending, setPending] = useState<QuickCreateItem | null>(null);

  const items = useMemo(
    () => QUICK_CREATE_ITEMS.filter((i) => canAdd(i.permissionModule)),
    [canAdd],
  );

  const groups = useMemo(() => {
    const map = new Map<string, QuickCreateItem[]>();
    for (const it of items) map.set(it.group, [...(map.get(it.group) ?? []), it]);
    return Array.from(map.entries());
  }, [items]);

  // Once the target module route is mounted, open its existing create form.
  useEffect(() => {
    if (!pending) return;
    if (pathname !== pending.to) return;
    let cancelled = false;
    (async () => {
      const ok = await openModuleCreate(pending);
      if (cancelled) return;
      if (!ok) toast.error(`Open the create form on ${pending.label.toLowerCase()} module`);
      setPending(null);
    })();
    return () => {
      cancelled = true;
    };
  }, [pending, pathname]);

  const run = (item: QuickCreateItem) => {
    onOpenChange(false);
    setPending(item);
    if (pathname !== item.to) navigate({ to: item.to });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 overflow-hidden rounded-2xl">
        <DialogHeader className="px-5 pt-5 pb-2">
          <DialogTitle>Quick Create</DialogTitle>
          <DialogDescription>Choose what you want to create.</DialogDescription>
        </DialogHeader>
        <Command className="rounded-none border-t">
          <CommandInput placeholder="Search modules…" autoFocus />
          <CommandList className="max-h-[380px]">
            <CommandEmpty>No matching module.</CommandEmpty>
            {groups.map(([group, list]) => (
              <CommandGroup key={group} heading={group}>
                {list.map((it) => (
                  <CommandItem
                    key={it.key}
                    value={`${it.label} ${it.keywords}`}
                    onSelect={() => run(it)}
                  >
                    {it.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
