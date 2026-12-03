-- Extend purchases with fields required by the Purchase Management module
ALTER TABLE public.purchases
  ADD COLUMN IF NOT EXISTS warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS transport_charges numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS other_charges numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'cash';

-- Stock adjustment triggers for purchase_items (mirror invoice_items but INCREASE stock)
CREATE OR REPLACE FUNCTION public.purchase_items_stock_adjust()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  p_status text;
  p_company uuid;
  p_warehouse uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.product_id IS NOT NULL THEN
      SELECT status, company_id, warehouse_id INTO p_status, p_company, p_warehouse FROM public.purchases WHERE id = NEW.purchase_id;
      IF p_status IS NULL OR p_status NOT IN ('draft','cancelled') THEN
        UPDATE public.products SET stock_quantity = stock_quantity + NEW.quantity WHERE id = NEW.product_id;
        INSERT INTO public.stock_movements(company_id, warehouse_id, product_id, movement_type, reference_type, reference_id, quantity, unit_cost)
          VALUES (p_company, p_warehouse, NEW.product_id, 'purchase', 'purchase', NEW.purchase_id, NEW.quantity, NEW.unit_price);
      END IF;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.product_id IS NOT NULL THEN
      SELECT status INTO p_status FROM public.purchases WHERE id = OLD.purchase_id;
      IF p_status IS NULL OR p_status NOT IN ('draft','cancelled') THEN
        UPDATE public.products SET stock_quantity = stock_quantity - OLD.quantity WHERE id = OLD.product_id;
      END IF;
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;

DROP TRIGGER IF EXISTS purchase_items_stock_adjust_trg ON public.purchase_items;
CREATE TRIGGER purchase_items_stock_adjust_trg
AFTER INSERT OR DELETE ON public.purchase_items
FOR EACH ROW EXECUTE FUNCTION public.purchase_items_stock_adjust();

CREATE OR REPLACE FUNCTION public.purchases_status_stock_adjust()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    IF NEW.status IN ('cancelled') AND OLD.status NOT IN ('cancelled','draft') THEN
      UPDATE public.products p
        SET stock_quantity = stock_quantity - i.quantity
        FROM public.purchase_items i
        WHERE i.purchase_id = NEW.id AND i.product_id = p.id;
    ELSIF OLD.status IN ('cancelled','draft') AND NEW.status NOT IN ('cancelled','draft') THEN
      UPDATE public.products p
        SET stock_quantity = stock_quantity + i.quantity
        FROM public.purchase_items i
        WHERE i.purchase_id = NEW.id AND i.product_id = p.id;
    END IF;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS purchases_status_stock_adjust_trg ON public.purchases;
CREATE TRIGGER purchases_status_stock_adjust_trg
AFTER UPDATE ON public.purchases
FOR EACH ROW EXECUTE FUNCTION public.purchases_status_stock_adjust();
