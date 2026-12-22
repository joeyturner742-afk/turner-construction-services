-- Keep the gallery category constraint aligned with the owner photo editor.
-- Existing category values are retained; this only permits the additional choices.
alter table public.turner_project_photos
  drop constraint if exists turner_project_photos_category_check;

alter table public.turner_project_photos
  add constraint turner_project_photos_category_check
  check (category = any (array[
    'Decks',
    'Porches',
    'Decks & Porches',
    'Piers & Docks',
    'Boathouses',
    'Screen Rooms',
    'Patio Covers',
    'Screen Rooms & Patio Covers',
    'Repairs & Remodeling',
    'Other Projects'
  ]::text[]));
