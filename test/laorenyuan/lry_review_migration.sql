-- LaoRenYuan review fields. Additive only: new nullable columns.
-- Do not delete rows, drop tables, or rewrite existing data.
-- Applied to the test project (irnienajeojeuorimafh) as migration lry_review_and_corrections.
-- If these columns are missing, the page still works and keeps 待复核 in the browser.

alter table public.lry_tasks add column if not exists review text;
alter table public.lry_tasks add column if not exists review_by text;
alter table public.lry_tasks add column if not exists review_at text;

alter table public.lry_medication_logs add column if not exists review text;
alter table public.lry_medication_logs add column if not exists review_by text;
alter table public.lry_medication_logs add column if not exists review_at text;
alter table public.lry_medication_logs add column if not exists corrections jsonb;
alter table public.lry_medication_logs add column if not exists original_status text;
alter table public.lry_medication_logs add column if not exists original_at text;
alter table public.lry_medication_logs add column if not exists original_by text;

alter table public.lry_warnings add column if not exists review text;
alter table public.lry_warnings add column if not exists review_by text;
alter table public.lry_warnings add column if not exists review_at text;

-- Night mode (who set it, which shift) is stored in the existing lry_settings table
-- as key 'night_mode' (jsonb value). No new table.

-- Sample doses (fake, labelled 示例) were filled on existing sample rows m0–m8
-- with UPDATE only. No rows were deleted.
