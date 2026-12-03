import { useEffect, useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";

export type FieldDef =
  | {
      name: string;
      label: string;
      type: "text" | "email" | "phone" | "date";
      required?: boolean;
      placeholder?: string;
    }
  | {
      name: string;
      label: string;
      type: "number";
      required?: boolean;
      step?: string;
      placeholder?: string;
    }
  | { name: string; label: string; type: "textarea"; required?: boolean; placeholder?: string }
  | {
      name: string;
      label: string;
      type: "select";
      required?: boolean;
      options: { label: string; value: string }[];
    };

export function CrudDialog({
  open,
  onOpenChange,
  title,
  fields,
  initial,
  onSubmit,
  submitting,
  extra,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  fields: FieldDef[];
  initial?: Record<string, unknown> | null;
  onSubmit: (values: Record<string, unknown>) => void | Promise<void>;
  submitting?: boolean;
  extra?: ReactNode;
}) {
  const [values, setValues] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (open) setValues(initial ?? {});
  }, [open, initial]);

  const set = (name: string, v: unknown) => setValues((prev) => ({ ...prev, [name]: v }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: Record<string, unknown> = { ...values };
    for (const f of fields) {
      if (f.type === "number")
        cleaned[f.name] =
          values[f.name] === "" || values[f.name] == null ? null : Number(values[f.name]);
      if (
        (f.type === "text" || f.type === "textarea" || f.type === "email" || f.type === "phone") &&
        cleaned[f.name] === ""
      )
        cleaned[f.name] = null;
    }
    onSubmit(cleaned);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            {fields.map((f) => {
              const v = (values[f.name] ?? "") as string | number;
              return (
                <div
                  key={f.name}
                  className={f.type === "textarea" ? "sm:col-span-2 space-y-1.5" : "space-y-1.5"}
                >
                  <Label htmlFor={f.name}>
                    {f.label}
                    {f.required && <span className="text-destructive"> *</span>}
                  </Label>
                  {f.type === "textarea" ? (
                    <Textarea
                      id={f.name}
                      value={v as string}
                      onChange={(e) => set(f.name, e.target.value)}
                      required={f.required}
                      placeholder={f.placeholder}
                    />
                  ) : f.type === "select" ? (
                    <Select value={(v as string) || ""} onValueChange={(val) => set(f.name, val)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        {f.options.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      id={f.name}
                      type={f.type === "phone" ? "tel" : f.type}
                      step={f.type === "number" ? (f.step ?? "0.01") : undefined}
                      value={v as string | number}
                      onChange={(e) => set(f.name, e.target.value)}
                      required={f.required}
                      placeholder={f.placeholder}
                    />
                  )}
                </div>
              );
            })}
          </div>
          {extra}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-gradient-primary text-primary-foreground"
            >
              {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
