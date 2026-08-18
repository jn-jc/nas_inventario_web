# Inventario UI

Interfaz web de la aplicación de inventario. Está construida con React, Vite, TypeScript y Zustand.

## Requisitos

- Node.js 22 o superior
- npm
- API de Inventario disponible

## Instalación

Desde el directorio `frontend/`:

```bash
npm install
```

Opcionalmente, crea `frontend/.env` para indicar la URL de la API:

```env
VITE_API_URL="http://localhost:3000/api"
```

Si no se define, la aplicación usa `http://localhost:3000/api` automáticamente.

## Desarrollo

```bash
npm run dev
```

La interfaz se ejecuta normalmente en:

```text
http://localhost:5173
```

Desde la raíz del proyecto puedes iniciar ambos paquetes con:

```bash
npm run dev
```

## Build

```bash
npm run build
```

El comando ejecuta la comprobación de TypeScript y genera los archivos estáticos en `frontend/dist/`.

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia Vite en modo desarrollo |
| `npm run build` | Verifica TypeScript y genera el build de producción |

## Estado de la aplicación

El estado compartido se administra con Zustand en:

```text
src/store/app.store.ts
```

El store mantiene:

- Usuario autenticado para el estado visual.
- Tienda activa.
- Página actual.
- Estado de navegación móvil.

Zustand persiste únicamente datos de interfaz. El JWT no se almacena en el frontend: la sesión usa una cookie `HttpOnly` gestionada por la API.

## Estructura

```text
src/
├── app/             Shell y navegación principal
├── config/          Variables de entorno de Vite
├── hooks/           Hooks reutilizables
├── modules/         Funcionalidades por dominio
├── shared/          API client, componentes y tipos compartidos
├── store/           Estado global de Zustand
├── styles.css       Estilos globales
└── utils/           Utilidades de formato y permisos
```

## Comunicación con la API

Las peticiones se centralizan en:

```text
src/shared/api/client.ts
```

El cliente usa `credentials: "include"` para enviar la cookie de sesión. La API debe permitir el origen del frontend mediante `CORS_ORIGINS`.

## Docker

El Dockerfile genera los archivos estáticos y los sirve con Nginx:

```bash
docker build -t inventario-ui .
docker run --rm -p 5173:80 inventario-ui
```

`VITE_API_URL` es una variable de build de Vite. Para una URL de API distinta de la predeterminada, debe estar disponible durante el build de la imagen.

## Despliegue

Para desplegar el frontend como servicio independiente:

1. Configura el Root Directory como `/frontend`.
2. Define `VITE_API_URL` con la URL pública de la API, incluyendo el prefijo `/api`:

   ```env
   VITE_API_URL=https://nasinventarioapi-production.up.railway.app/api
   ```

3. Usa el `frontend/Dockerfile` para servir el build con Nginx.

El contenedor usa automáticamente el `PORT` asignado por Railway. En el backend, configura el dominio público del frontend en `CORS_ORIGINS`.

Si el frontend y la API están en dominios distintos, verifica la configuración de cookies, CORS y CSRF antes de desplegar a producción.
