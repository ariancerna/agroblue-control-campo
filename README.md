# AgroBlue · Control de atenciones e insumos

Sistema web de **AGRO BLUE PERÚ S.A.C.** (Fundo Villa Alegre) para registrar las atenciones de campo,
controlar el consumo y el stock de insumos, generar reportes y atender incidencias de TI mediante una
mesa de ayuda con ciclo ITIL.

Proyecto final del curso **Gestión del Servicio TI** (UTP).

## Funcionalidades

| Módulo | Descripción |
| --- | --- |
| Inicio de sesión | Acceso con usuario y contraseña (Supabase Auth). Registra en auditoría los ingresos y los intentos fallidos. Si olvidas la contraseña, la solicitud llega a la Mesa de ayuda para que un administrador la restablezca. |
| Panel general | Indicadores del día y del mes, atenciones de la semana, distribución por tipo y alertas. |
| Registro de atenciones | Labores de riego, fitosanitario, fertilización, cosecha y mantenimiento, con fotos de evidencia. |
| Registro de insumos | Consumo vinculado a una atención. Descuenta el stock en una sola transacción. |
| Historial | Búsqueda y filtros, detalle de cada atención, validación y exportación a CSV. |
| Reportes | Tendencia, cumplimiento, consumo por sector y por tipo de labor. Exporta a CSV y PDF. |
| Stock de insumos | Existencias, ingresos, solicitudes de reposición automáticas y kardex. |
| Mesa de ayuda | Tickets con prioridad y SLA (Alta 4 h · Media 8 h · Baja 24 h). Estados ITIL: Registrado → Clasificado → En diagnóstico → Resuelto → Cerrado. |
| Usuarios y permisos | Alta, edición, restablecimiento de contraseña, activación y desactivación de cuentas. Incluye la matriz de permisos por rol y el registro de accesos. |
| Mi perfil | Foto de perfil, cambio de contraseña (pide la actual) y datos de la cuenta. El usuario solo lo cambia un administrador. |
| Versión móvil | En pantallas pequeñas: inicio, barra de navegación inferior y registro guiado de atención e insumos con la cámara del teléfono. |

Tema claro u oscuro: por defecto sigue la configuración del dispositivo, y se puede elegir otro desde el menú de la cuenta o desde Mi perfil.

### Permisos por rol

Los permisos se validan en el servidor, no solo ocultando opciones de la interfaz.

| Módulo | Administrador | Jefe de campo | Supervisor | Almacén | Soporte TI |
| --- | --- | --- | --- | --- | --- |
| Atenciones | Edita | Edita | Edita | Lectura | — |
| Insumos | Edita | Edita | Edita | Edita | — |
| Historial | Edita | Edita | Edita | Lectura | Lectura |
| Reportes | Edita | Edita | Lectura | Lectura | — |
| Stock | Edita | Lectura | — | Edita | — |
| Mesa de ayuda | Edita | Edita | Edita | Edita | Edita |
| Usuarios | Edita | — | — | — | Edita |

## Tecnologías

- [Next.js](https://nextjs.org) (App Router) con TypeScript
- [Tailwind CSS](https://tailwindcss.com) y [lucide-react](https://lucide.dev)
- [Supabase](https://supabase.com): PostgreSQL, Auth y Storage (bucket privado `evidencias`: fotos de evidencia y de perfil)
- [Prisma ORM](https://www.prisma.io) v7 con el adaptador `@prisma/adapter-pg`
- Despliegue en [Vercel](https://vercel.com)

## Puesta en marcha

### Requisitos

- Node.js 20.9 o superior
- Un proyecto de Supabase

### Pasos

1. Instala las dependencias. Al terminar se genera automáticamente el cliente de Prisma.

   ```bash
   npm install
   ```

2. Copia la plantilla de variables de entorno y completa los valores de tu proyecto de Supabase.

   ```bash
   cp .env.example .env
   ```

   | Variable | Uso |
   | --- | --- |
   | `DATABASE_URL` | Conexión con pooler (puerto 6543). La usa la aplicación. |
   | `DIRECT_URL` | Conexión directa (puerto 5432). La usan las migraciones y el seed. |
   | `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto de Supabase. |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave pública del proyecto. |
   | `SUPABASE_SERVICE_ROLE_KEY` | Clave secreta. Solo se usa en el servidor: nunca la expongas ni la subas al repositorio. |
   | `SEED_PASSWORD` | Opcional. Contraseña de los usuarios de prueba. |

3. Crea las tablas y carga los datos de ejemplo. El seed crea los usuarios en Supabase Auth, crea el
   bucket `evidencias` y sube las fotos de ejemplo.

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

4. Inicia el servidor de desarrollo y abre <http://localhost:3000>.

   ```bash
   npm run dev
   ```

### Usuarios de prueba

Todos usan la contraseña definida en `SEED_PASSWORD`. Si no la defines, se usa la contraseña por
defecto que figura en `prisma/seed.ts`.

| Usuario | Nombre | Rol |
| --- | --- | --- |
| `mtorres` | María Torres | Administrador |
| `jramos` | Jorge Ramos | Jefe de campo |
| `cmendoza` | Carlos Mendoza | Supervisor · Sector A |
| `lrojas` | Lucía Rojas | Supervisor · Sector B |
| `psalas` | Pedro Salas | Supervisor · Sector C |
| `aquispe` | Ana Quispe | Almacén |
| `kquispe` | Kevin Quispe | Soporte TI |

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm run start` | Servidor de producción |
| `npm run lint` | Revisión con ESLint |
| `npm run db:migrate` | Aplica las migraciones pendientes |
| `npm run db:seed` | Carga los datos de ejemplo (reinicia los datos existentes) |

## Estructura

```text
prisma/
  schema.prisma        Modelo de datos
  migrations/          Migraciones SQL
  seed.ts, seed/       Datos de ejemplo del Fundo Villa Alegre
src/
  app/
    login/             Inicio de sesión
    (app)/             Área privada: una carpeta por módulo
  components/
    ui/                Componentes base (Button, Badge, Field, KPI Card…)
    layout/            Barra lateral, barra superior y menú de cuenta
    <módulo>/          Componentes de cada pantalla
  lib/
    data/              Consultas de lectura por módulo (solo servidor)
    servicios/         Reglas de negocio transaccionales (consumos, tickets)
    supabase/          Clientes de Supabase (navegador, servidor y administrador)
    auth.ts            Sesión y verificación de permisos
    permisos.ts        Matriz de permisos por rol
  proxy.ts             Renovación de la sesión y protección de rutas
```

## Despliegue en Vercel

1. Importa el repositorio en Vercel.
2. Configura las variables de entorno de la tabla anterior en *Settings → Environment Variables*.
3. Despliega. El cliente de Prisma se genera durante la instalación (`postinstall`).

Las migraciones y el seed se ejecutan desde tu equipo con `npm run db:migrate` y `npm run db:seed`,
apuntando a la base de datos de producción.
