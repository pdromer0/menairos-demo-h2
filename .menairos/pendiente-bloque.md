Bloque: técnico A
Estado: lista

## P1 · Fase 4 · opciones · Framework del back

- a) FastAPI con Uvicorn. (recomendada)
- b) Litestar.
- c) Flask (versión pendiente de comprobar).
- otra

Respuesta: a

## P2 · Fase 4 · opciones · Framework del front

- a) React 19 con React Router 8 en modo SPA, el de la plantilla. (recomendada)
- b) Sin framework: Vite y TypeScript, como arranca la plantilla (ADR propio con el motivo).
- otra

Respuesta: a

## P3 · Fase 5 · opciones · Aspecto

- a) Claro y sobrio: fondo blanco, un color de acento, tipografía del sistema, tono de tú y accesibilidad mínima. (recomendada)
- b) Igual, pero claro u oscuro según el sistema.
- otra

Respuesta: a

## P4 · Fase 5 · riesgo · Quién puede llamar a la API

- a) Cualquier proceso de la máquina, sin autenticación; el servicio solo escucha en 127.0.0.1. (recomendada)
- b) Con un token local que la web lee al arrancar.
- otra

Respuesta: a

## Cambio pedido por Pedro

Las dependencias (FastAPI, Uvicorn, React, React Router y las de pruebas) van en el hito 0, en un PR suyo después de /preparar-entorno; diseno.md lista cada una con la versión que se fija (la más nueva con 7 días). Las tareas del hito 1, todas automáticas.
