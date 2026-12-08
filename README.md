# AgroBlue · Control de atenciones e insumos

Sistema web de **AGRO BLUE PERÚ S.A.C.** para el Fundo Villa Alegre. Registra las atenciones de campo,
controla el consumo y el stock de insumos, genera reportes de operación y canaliza las incidencias de TI
mediante una mesa de ayuda con ciclo de vida ITIL.

Proyecto final del curso **Gestión del Servicio TI**, Universidad Tecnológica del Perú (UTP).

## Contenido

- [Funcionalidades](#funcionalidades)
- [Reglas de negocio](#reglas-de-negocio)
- [Permisos por rol](#permisos-por-rol)
- [Seguridad](#seguridad)
- [Arquitectura](#arquitectura)
- [Instalación](#instalación)
- [Usuarios de prueba](#usuarios-de-prueba)
- [Scripts](#scripts)
- [Estructura del proyecto](#estructura-del-proyecto)

## Funcionalidades

| Módulo | Descripción |
| --- | --- |
| Inicio de sesión | Acceso con usuario y contraseña. Si una persona olvida su contraseña, la solicitud llega a la Mesa de ayuda para que un administrador la restablezca. |
| Panel general | Indicadores del día y del mes, atenciones de la semana, distribución por tipo de labor y alertas. |
| Registro de atenciones | Labores de riego, control fitosanitario, fertilización, cosecha y mantenimiento, con fotos de evidencia. |
| Registro de insumos | Consumo de insumos vinculado a una atención, con descuento automático del stock. |
| Historial | Búsqueda y filtros, detalle y trazabilidad de cada atención, validación por la jefatura y exportación a CSV. |
| Reportes | Tendencia diaria, semanal y mensual, cumplimiento, consumo por sector y por tipo de labor. Exportación a CSV y PDF. |
| Stock de insumos | Existencias, registro de ingresos, kardex y solicitudes de reposición automáticas. |
| Mesa de ayuda | Tickets con prioridad, SLA, comentarios, notas internas para Soporte TI y adjuntos. |
| Usuarios y permisos | Alta, edición, activación y desactivación de cuentas, restablecimiento de contraseña, matriz de permisos y registro de accesos. |
| Mi perfil | Foto de perfil, cambio de contraseña y datos de la cuenta. |
| Versión móvil | Inicio, navegación inferior y registro guiado de atenciones e insumos con la cámara del teléfono. Se instala en el celular como una app y funciona sin conexión. |

La interfaz tiene tema claro y oscuro. Por defecto sigue la configuración del dispositivo, y cada persona
puede elegir otro desde el menú de su cuenta o Mi perfil. Las pantallas de acceso (inicio de sesión y
cambio de la contraseña temporal) se muestran siempre en tema claro.

## Reglas de negocio

- **Códigos correlativos:** atenciones `AT-0001`, consumos `IN-0001`, tickets `#T-0001` e insumos `INS-001`.
- **Consumo de insumos:** se registra en una sola transacción. Crea el consumo y su detalle, un movimiento de
  salida por cada línea y descuenta el stock.
- **Reposición automática:** cuando un insumo queda por debajo de su stock mínimo, se crea una solicitud de
  reposición y se notifica a Almacén y Administración.
- **Mesa de ayuda:**
  - El vencimiento del SLA se calcula al crear el ticket según su prioridad: Alta 4 h, Media 8 h y Baja 24 h.
  - Estados ITIL: Registrado → Clasificado → En diagnóstico → Resuelto → Cerrado.
  - Cada cambio de estado deja un comentario del sistema.
- **Modo sin conexión (celular):**
  - El inicio y el registro de atenciones se guardan en el equipo y se abren sin señal.
  - Una atención registrada sin señal, con sus fotos e insumos, queda en el equipo y se envía sola al
    recuperar la conexión. Cada registro lleva un identificador propio, así que reenviarlo nunca lo duplica.
  - Si el servidor rechaza un registro (por ejemplo, por stock insuficiente), queda "por revisar" para
    reintentarlo o descartarlo.
  - Al cerrar sesión se borran del equipo las pantallas guardadas; si quedan registros sin enviar, se avisa.
- **Auditoría:** se registran los inicios de sesión (correctos y fallidos) y toda creación, edición o
  validación.

## Permisos por rol

| Módulo | Administrador | Jefe de campo | Supervisor | Almacén | Soporte TI |
| --- | --- | --- | --- | --- | --- |
| Atenciones | Edita | Edita | Edita | Lectura | — |
| Insumos | Edita | Edita | Edita | Edita | — |
| Historial | Edita | Edita | Edita | Lectura | Lectura |
| Reportes | Edita | Edita | Lectura | Lectura | — |
| Stock | Edita | Lectura | — | Edita | — |
| Mesa de ayuda | Edita | Edita | Edita | Edita | Edita |
| Usuarios | Edita | — | — | — | Edita |

Los permisos se validan en el servidor, en cada página y en cada acción. No dependen de ocultar opciones en
la interfaz.

## Seguridad

- **Autenticación:** Supabase Auth, con sesión en cookies `httpOnly` que se renueva en cada petición.
- **Intentos de inicio de sesión:**
  - Tras 5 intentos fallidos, el usuario queda bloqueado durante 15 minutos.
  - También hay un límite por dirección IP.
  - El bloqueo avisa a Administración y Soporte TI.
  - Los mensajes son iguales exista o no la cuenta, para no revelar qué usuarios existen.
- **Contraseñas:**
  - Las cuentas creadas o restablecidas por un administrador deben cambiar su contraseña temporal en el
    primer ingreso.
  - Para cambiar la contraseña desde Mi perfil se pide la actual. Al cambiarla se revocan las sesiones
    abiertas en otros equipos.
- **Base de datos:**
  - Todas las tablas tienen *Row Level Security* activo y los roles públicos de Supabase no tienen permisos
    sobre ellas.
  - La aplicación accede solo desde el servidor.
- **Archivos:** las fotos se guardan en un bucket privado y solo se entregan a usuarios con sesión, mediante
  enlaces firmados o rutas protegidas.
- **Cabeceras HTTP:**
  - `Content-Security-Policy` con `frame-ancestors 'none'`.
  - `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` y
    `Strict-Transport-Security`.
- **Secretos:** la clave de servicio de Supabase solo se usa en el servidor. Las variables de entorno no se
  versionan.

## Arquitectura

| Capa | Tecnología |
| --- | --- |
| Aplicación | [Next.js 16](https://nextjs.org) (App Router, Server Components y Server Actions) con TypeScript |
| Interfaz | [Tailwind CSS 4](https://tailwindcss.com), [lucide-react](https://lucide.dev) y las tipografías Plus Jakarta Sans (aplicación) e IBM Plex Sans (pantallas de acceso) |
| Base de datos | PostgreSQL en [Supabase](https://supabase.com) |
| Acceso a datos | [Prisma ORM 7](https://www.prisma.io) con el adaptador `@prisma/adapter-pg` |
| Autenticación | Supabase Auth |
| Archivos | Supabase Storage (bucket privado `evidencias`) |
| Sin conexión | Service worker propio (`public/sw.js`), manifest de la app e IndexedDB para los registros pendientes |

## Instalación

### Requisitos

- Node.js 20.9 o superior.
- Un proyecto de Supabase.

### 1. Dependencias

```bash
npm install
```

Al terminar se genera automáticamente el cliente de Prisma.

### 2. Variables de entorno

```bash
cp .env.example .env
```

| Variable | Descripción |
| --- | --- |
| `DATABASE_URL` | Conexión con *pooler* (puerto 6543). La usa la aplicación. |
| `DIRECT_URL` | Conexión directa (puerto 5432). La usan las migraciones y el seed. |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto de Supabase. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave pública del proyecto. |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave secreta. Solo se usa en el servidor y nunca debe exponerse. |
| `SEED_PASSWORD` | Opcional. Contraseña de los usuarios de prueba. |

### 3. Base de datos

```bash
npm run db:migrate
npm run db:seed
```

El seed:

- carga los datos de ejemplo del Fundo Villa Alegre;
- crea los usuarios en Supabase Auth;
- crea el bucket `evidencias` y sube las fotos de ejemplo.

### 4. Ejecución

```bash
npm run dev
```

La aplicación queda disponible en <http://localhost:3000>.

### Configuración recomendada de Supabase

En *Authentication → Sign In / Providers*, desactiva **Allow new users to sign up**. Las cuentas solo
las crea un administrador desde la pantalla Usuarios y permisos.

## Usuarios de prueba

Todos usan la contraseña definida en `SEED_PASSWORD`. Si no se define, se usa la contraseña de ejemplo
de `prisma/seed.ts`.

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
| `npm run dev` | Servidor de desarrollo. |
| `npm run build` | Compilación de producción. |
| `npm run start` | Servidor de producción. |
| `npm run lint` | Revisión de código con ESLint. |
| `npm run db:migrate` | Aplica las migraciones pendientes. |
| `npm run db:seed` | Carga los datos de ejemplo (reemplaza los existentes). |

## Estructura del proyecto

```text
prisma/
  schema.prisma          Modelo de datos
  migrations/            Migraciones SQL
  seed.ts, seed/         Datos y fotos de ejemplo
public/                  Logotipo, íconos de la app, service worker y página sin conexión
src/
  app/
    login/               Inicio de sesión
    cambiar-contrasena/  Cambio obligatorio de la contraseña temporal
    (app)/               Área privada: una carpeta por módulo
  components/
    ui/                  Componentes base (Button, Badge, Field, KPI Card…)
    layout/              Barra lateral, barra superior y menú de la cuenta
    offline/             Registro del service worker y sincronización de pendientes
    <módulo>/            Componentes de cada pantalla
  lib/
    data/                Consultas de lectura por módulo
    servicios/           Reglas de negocio transaccionales (consumos y tickets)
    seguridad/           Límite de intentos y verificación de contraseñas
    offline/             Cola de registros en el equipo, sincronización y service worker
    supabase/            Clientes de Supabase (navegador, servidor y administración)
    auth.ts              Sesión y verificación de permisos
    permisos.ts          Matriz de permisos por rol
  proxy.ts               Renovación de la sesión y protección de rutas
```
