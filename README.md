# Proyecto Fibonacci

Documentación de React Router: <https://reactrouter.com/>

## Primeros pasos

### Instalación

Instalá las dependencias:

```bash
npm install
```

### Desarrollo

Levantá el servidor de desarrollo, con recarga en caliente (HMR):

```bash
npm run dev
```

La aplicación queda disponible en `http://localhost:5173`.

### Vista previa de los mails

Abrí las plantillas de mail en el navegador, sin mandar nada:

```bash
npm run email:dev
```

Queda disponible en `http://localhost:3001`, con un panel lateral para elegir cada plantilla. Se recarga sola al guardar. Para apagarla, `Ctrl + C`.

Muestra los archivos de `workers/emails/plantillas/`, uno por mail. Cada plantilla trae sus datos de ejemplo en `PreviewProps`, que solo usa la vista previa:

```tsx
export default function CodigoVerificacion({ nombre, codigo }: Props) {
  // ...
}

CodigoVerificacion.PreviewProps = { nombre: "Ana", codigo: "123456" } satisfies Props;
```

La barra de herramientas también tiene:

- un chequeo de compatibilidad con los clientes de correo (Gmail, Outlook, etc.);
- un chequeo de spam y un envío de prueba. Estos dos mandan el mail a la API de react.email: usalos solo con datos de ejemplo.

Con `npm run dev`, la app no manda mails de verdad: cada mail queda guardado en `.wrangler/tmp/email/`, en texto y HTML.

## Scripts de base de datos

Neon tiene dos ramas: `dev` (desarrollo y pruebas) y `production` (la que usa la app publicada). Cada script elige la rama según la variable de `.env` que lee:

- `DATABASE_URL`: la rama `dev`. La usan los scripts **sin** `:prod`.
- `PROD_DATABASE_URL`: la cadena **directa** de la rama `production` (sin `-pooler`). La usan los scripts `:prod`.

Los scripts `:prod` muestran el host de la base (nunca el usuario ni la contraseña) y preguntan `¿Confirmar? (s/N)`. Solo sigue con `s`; Enter o cualquier otra cosa cancela sin tocar nada. Sin una terminal interactiva (por ejemplo, en CI) se cancelan solos.

### `npm run db:migrate:prod`

Aplica en **producción** las migraciones de `drizzle/` que todavía no tiene. Es el equivalente de `npm run db:migrate` (que migra `dev`) para la rama `production`.

Correrlo solo cuando hay que desplegar un cambio de esquema, siempre en este orden:

1. `npm run db:generate` (crea la migración a partir de `workers/db/`).
2. `npm run db:migrate` (la aplica en `dev`) y probar.
3. Commitear `drizzle/` completo, `drizzle/meta` incluida.
4. `npm run db:migrate:prod`.
5. Recién después, desplegar el código.

Entre el paso 4 y el 5 la app publicada todavía corre el código viejo contra el esquema nuevo, así que los cambios tienen que ser compatibles hacia atrás: primero agregar y, en otro cambio posterior, borrar. Nunca usar `drizzle-kit push`.

El script no comprueba que `PROD_DATABASE_URL` sea de verdad la rama `production`: revisá el host que muestra antes de confirmar.

### `npm run db:seed`

Carga en `dev` la oferta académica de prueba (`scripts/seed.ts`):

- Las materias de la lista del script.
- Profesores de prueba, con emails `@profesores.fibonacci.invalid`. Ese dominio no existe, así que nadie puede iniciar sesión con esas cuentas: solo aparecen como oferta.
- Qué materias da cada profesor (habilitadas, activas y con un precio provisorio).
- Sus horarios semanales (reglas de disponibilidad), en la zona horaria de Buenos Aires.

No crea alumnos ni turnos: esos se crean desde la app. Se puede correr las veces que haga falta: busca las materias y los profesores por nombre y email en vez de duplicarlos, y vuelve a crear las reglas de esos profesores.

Sirve para tener turnos para reservar sin cargar todo a mano desde el panel. Si `DATABASE_URL` es igual a `PROD_DATABASE_URL`, el script se niega a correr, para no cargar datos en producción por error.

### `npm run db:seed:prod`

Lo mismo que `db:seed`, pero en **producción** y con confirmación. Útil mientras no haya profesores reales, para que la app publicada muestre turnos. Antes de lanzar con usuarios reales, sacar los datos de prueba con `db:seed:limpiar:prod`.

### `npm run db:seed:limpiar`

Lo contrario de `db:seed`, en `dev`. Borra:

- Los turnos de los profesores de prueba (también son de prueba).
- Los profesores de prueba y, con ellos, qué materias daban y sus horarios.
- Las materias de la lista del seed que hayan quedado sin profesores ni turnos.

No toca alumnos ni las materias que se cargaron desde el panel de administración.

### `npm run db:seed:limpiar:prod`

Lo mismo que `db:seed:limpiar`, pero en **producción** y con confirmación. Es el paso para dejar producción sin datos de prueba antes del lanzamiento.

## Estilos

El estilo se resuelve con Panda CSS (ver `CLAUDE.md`).
