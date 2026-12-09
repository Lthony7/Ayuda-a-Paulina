# Contador de visitas de Ayuda a Paulina

Backend para GitHub Pages usando Cloudflare Workers + D1.

## Configuración pendiente

1. Crear una cuenta Cloudflare (la cuenta es para administrar el backend; los visitantes no se registran).
2. Crear una base D1 llamada `ayuda-paulina-counter`.
3. Ejecutar `schema.sql` en esa base.
4. Copiar el ID real de la base en `wrangler.toml`.
5. Desplegar este Worker.
6. Crear el secreto `IP_HASH_SECRET` con un valor aleatorio largo:
   `npx wrangler secret put IP_HASH_SECRET`
7. Configurar la URL del Worker en la integración de la página.

## Endpoints

- `POST /visit`: registra una visita y cuenta una IP como visitante único solo la primera vez.
- `GET /stats`: devuelve los totales para mostrar en la página.

La IP original se utiliza solo en memoria para calcular un HMAC-SHA-256 y no se guarda en D1. El hash resultante sí se conserva para reconocer la misma IP en visitas posteriores. Esto permite contar IP únicas, no personas únicas; hogares, redes móviles y NAT pueden compartir IP, y una persona puede cambiarla.

El contador no incluye solicitudes identificadas como bots comunes. Los datos comienzan en cero al crear esta base nueva; no se importan automáticamente cifras del proveedor anterior.
