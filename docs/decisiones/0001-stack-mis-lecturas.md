# ADR 0001 — Stack de Mis lecturas: Python con FastAPI, React con React Router y SQLite

- **Estado:** Aceptada
- **Fecha:** 2026-12-21
- **Tipo:** stack
- **Decidido por:** pedro
- **Reversibilidad:** reversible: cada pieza es pequeña y está detrás del contrato de la API de
  `diseno.md`, así que se cambia una sin tocar las otras

## Contexto

«Mis lecturas» es una mini-web local de un solo usuario (`producto.md`). Pedro fijó el reparto: el
front en TypeScript con la plantilla `typescript-node` y su framework recomendado si encaja; el back en
Python con la plantilla `python-uv`, como una API HTTP pequeña; y los datos en SQLite. Queda por elegir
el framework del back y confirmar el del front.

Las versiones del back se consultaron el **2026-12-21** en PyPI; las del front son las del ADR 0036 de
Menairos (plantilla `typescript-node`), consultadas el 2026-12-20. La plantilla `python-uv` usa
Python 3.14, y la `typescript-node`, Node 26.

## Decisión

- **Back:** FastAPI con Uvicorn sobre Python 3.14, con uv.
- **Versiones:** exactas, las más nuevas con al menos 7 días publicadas el 2026-12-21; la lista
  está en `diseno.md` §Stack.
- **Datos:** SQLite con el módulo `sqlite3` de Python, sin ORM ni dependencia nueva.
- **Front:** React 19 con React Router 8 en modo SPA (`ssr: false`), sobre la plantilla
  `typescript-node` (Vite, Vitest, Biome y Playwright), como recomienda la plantilla.
- **Plantillas:** `base`, `python-uv` y `typescript-node`.

## Alternativas consideradas

Back (las tres admiten Python 3.14, salvo lo que se dice):

- **FastAPI**, la elegida: 0.168.4, publicada el 2026-12-21, `Requires: Python >=3.11` y clasificador
  `Python :: 3.14` ([PyPI](https://pypi.org/project/fastapi/), consultado el 2026-12-21). Con
  **Uvicorn** 0.58.0, publicado el 2026-12-16, `>=3.11` y `Python :: 3.14`
  ([PyPI](https://pypi.org/project/uvicorn/), consultado el 2026-12-21). *Pro:* valida lo que recibe
  con tipos de Python y trae el cliente de pruebas que usa pytest. *Contra:* dos dependencias en vez de
  una, y publica versiones muy a menudo.
- **Litestar:** 2.25.0, publicada el 2026-10-18, `<4.0, >=3.8` y clasificador `Python :: 3.14`
  ([PyPI](https://pypi.org/project/litestar/), consultado el 2026-12-21). *Pro:* validación parecida a
  la de FastAPI. *Contra:* comunidad más pequeña y la v3 en beta, así que habría que migrar pronto.
- **Flask:** pendiente de comprobar. Su página de PyPI no se pudo leer el 2026-12-21
  ([PyPI](https://pypi.org/project/flask/)), y una fuente secundaria da la 3.1.3 de febrero de 2026, sin
  confirmar su compatibilidad con Python 3.14. *Pro:* muy conocido y estable. *Contra:* la validación
  de lo que llega se escribe a mano.

Front (del ADR 0036 de Menairos, consultado el 2026-12-20; los dos admiten TypeScript 7 y Vite 8):

- **React 19 con React Router 8 en modo SPA**, el elegido y el que recomienda la plantilla
  ([React](https://react.dev/learn/creating-a-react-app),
  [SPA](https://reactrouter.com/how-to/spa)). *Pro:* sale estático, sin servidor de Node, y encaja con
  un back en Python. *Contra:* son dependencias nuevas de npm que la sesión automática no instala, así que entran en
  el hito 0.
- **Sin framework** (Vite y TypeScript, como arranca la plantilla). *Pro:* ninguna dependencia nueva de
  npm. *Contra:* se aparta de la recomendación de la plantilla, y el estado
  de la página se escribe a mano.

## Consecuencias

- **Las dependencias se instalan en el hito 0,** en un PR de Pedro después de `/preparar-entorno`, con
  la lista fijada de `diseno.md` §Stack: la sesión automática no instala dependencias nuevas, ni de uv
  ni de npm, y `politica` retiene un PR que las añade. Así el hito 1 no añade ninguna y todas sus
  tareas son automáticas.
- **Dos stacks en cada sesión:** la N3 ejecuta pytest y los cinco scripts de npm.
- **Documentación para la sesión de Actions:** `sesion.dominios_documentacion` suma
  `fastapi.tiangolo.com`, `react.dev` y `reactrouter.com` a los de las plantillas.
