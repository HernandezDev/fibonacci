ALTER TABLE "profesor_materia" ADD COLUMN "precio_por_bloque" integer;--> statement-breakpoint
ALTER TABLE "turno" ADD COLUMN "importe" integer;--> statement-breakpoint
ALTER TABLE "profesor_materia" ADD CONSTRAINT "profesor_materia_precio_positivo" CHECK ("profesor_materia"."precio_por_bloque" is null or "profesor_materia"."precio_por_bloque" > 0);--> statement-breakpoint
ALTER TABLE "turno" ADD CONSTRAINT "turno_importe_positivo" CHECK ("turno"."importe" is null or "turno"."importe" > 0);