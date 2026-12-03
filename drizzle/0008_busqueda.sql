-- Migración propia: búsqueda que ignora tildes y mayúsculas y tolera errores de
-- tipeo (hoy, el buscador de materias de `/admin/profesores`). Drizzle no
-- maneja extensiones ni funciones en el esquema.
-- `pg_trgm`: similitud por trigramas (`word_similarity`): "geomtria" ≈ "Geometría".
CREATE EXTENSION IF NOT EXISTS pg_trgm SCHEMA public;--> statement-breakpoint
-- `unaccent`: quita las tildes ("Álgebra" → "Algebra").
CREATE EXTENSION IF NOT EXISTS unaccent SCHEMA public;--> statement-breakpoint
-- `unaccent()` es STABLE (el diccionario podría cambiar) y Postgres solo indexa
-- funciones IMMUTABLE: este envoltorio fija el diccionario para poder usarla en
-- un índice el día que haga falta. Todo va calificado con esquema para no
-- depender del `search_path`. Sin `SET search_path`: impediría que Postgres
-- "inlinee" la función y cada llamada sería más lenta.
CREATE OR REPLACE FUNCTION sin_tildes(text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
  AS $$ SELECT lower(public.unaccent('public.unaccent'::regdictionary, $1)) $$;
