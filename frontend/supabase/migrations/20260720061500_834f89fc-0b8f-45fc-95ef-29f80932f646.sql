CREATE POLICY branches_prototype_select ON public.branches FOR SELECT USING (true);
CREATE POLICY branches_prototype_insert ON public.branches FOR INSERT WITH CHECK (true);
CREATE POLICY branches_prototype_update ON public.branches FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY branches_prototype_delete ON public.branches FOR DELETE USING (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.branches TO anon;