# Plataforma de gestión de servicios públicos domiciliarios

Solución en **Node.js + Express** con **arquitectura de microservicios** para una empresa ficticia de acueducto, energía y gas. Administra clientes, servicios contratados, lecturas de consumo, facturación y PQRS. Además:

- inicia sesión **solo con Google (OAuth 2.0)**, implementado en el backend, con un **JWT** propio;
- guarda los datos en **PostgreSQL sobre Supabase**, cada servicio con su propio esquema;
- enriquece cada lectura con el **clima del periodo** usando la API REST gratuita **Open-Meteo**;
- usa **IA generativa (Groq)** para explicar la tendencia de consumo y redactar borradores de respuesta a PQRS;
- genera **tres reportes PDF** con `pdfkit`;
- tiene una **interfaz web en React (Vite)** que consume los tres microservicios.

> Datos 100 % ficticios. Tarifas inventadas con fines académicos.

---

## 1. Arquitectura

```mermaid
flowchart LR
    U[Navegador<br/>React + Vite<br/>rama frontend-react] -->|HTTP + JWT| A
    U -->|HTTP + JWT| S
    U -->|HTTP + JWT| R

    subgraph Microservicios
      A[srv-autenticacion :3001<br/>Google OAuth 2.0<br/>firma el JWT]
      S[srv-servicios :3000<br/>clientes, servicios, consumos,<br/>facturas, PQRS<br/>verifica el JWT]
      R[srv-reportes :3002<br/>3 PDF + textos de IA<br/>verifica el JWT]
    end

    A --> G[(Google<br/>accounts / userinfo)]
    A --> DBA[(Supabase<br/>esquema authentication)]
    S --> DBS[(Supabase<br/>esquema servicios_publicos)]
    S --> OM[Open-Meteo<br/>geocoding + archive]
    R -->|HTTP reenviando el token| S
    R --> GQ[Groq<br/>chat completions]
```

| Microservicio | Rama | Puerto local | Datos y servicios externos | Responsabilidad |
|---|---|---|---|---|
| Autenticación | `srv-autenticacion` | 3001 | Esquema `authentication`; Google | Flujo OAuth 2.0 con Google, cuentas, códigos de un solo uso y emisión del JWT |
| Servicios públicos | `srv-servicios` | 3000 | Esquema `servicios_publicos`; Open-Meteo | CRUD de clientes, servicios, consumos, facturas y PQRS; cálculo de la factura |
| Reportes e IA | `srv-reportes` | 3002 | Sin base de datos; Groq | Tres PDF y textos sugeridos por IA. Obtiene los datos de `srv-servicios` por HTTP |
| Interfaz | `frontend-react` | 5174 | Los tres microservicios | Pantallas de gestión, inicio de sesión y descarga de reportes |

**Reglas que se cumplen**

- Cada microservicio tiene su propio `package.json`, `.env.example`, `npm start` y rama.
- Ningún servicio lee las tablas de otro. `srv-reportes` no tiene conexión a la base: pide todo a `srv-servicios` reenviando el token del usuario.
- Los tres comparten `JWT_SECRET`: autenticación **firma**, los otros dos **verifican** con su propio middleware y responden `401` si el token falta, es falso o venció.
- Capas en cada servicio: `routes → middleware → controllers → services → models/repositories`. Los controladores no tienen SQL y los modelos no conocen `req` ni `res`.

### Ramas del repositorio

| Rama | Contenido | Se ejecuta |
|---|---|---|
| `main` | README, scripts SQL (`parametrization/`), colección de Postman (`postman/`), evidencias (`docs/`) | No |
| `srv-autenticacion` | Solo el microservicio de autenticación | Sí |
| `srv-servicios` | Solo el microservicio de servicios públicos | Sí |
| `srv-reportes` | Solo el microservicio de reportes e IA | Sí |
| `frontend-react` | Solo la aplicación React | Sí |

Las ramas son independientes (no se fusionan entre sí ni en `main`). En cada rama de servicio, `package.json` está en la raíz junto a `.env.example`, `.gitignore` y `src/`.

### Direcciones de cada componente

El proyecto se ejecuta en local:

| Componente | Dirección |
|---|---|
| srv-autenticacion | http://localhost:3001 |
| srv-servicios | http://localhost:3000 |
| srv-reportes | http://localhost:3002 |
| frontend-react | http://localhost:5174 |

`GET /` en cada microservicio responde un JSON que confirma que está activo.

---

## 2. Instalación y ejecución local

Requisitos: **Node.js 20.12 o superior**, Git, una cuenta de Supabase, un proyecto en Google Cloud y una llave gratuita de Groq.

### 2.1 Base de datos (Supabase)

1. Cree un proyecto en Supabase.
2. Abra **SQL Editor** y ejecute, en orden:
   - `parametrization/01_esquema_authentication.sql`
   - `parametrization/02_esquema_servicios_publicos.sql` (incluye datos de ejemplo)
3. Las tablas quedan en los esquemas `authentication` y `servicios_publicos`, **no en `public`**, para que la Data API de Supabase no las exponga. Los scripts además retiran los permisos de los roles `anon` y `authenticated`.
4. En **Connect → Session pooler** copie host, puerto (5432), base (`postgres`) y usuario (`postgres.<ref-del-proyecto>`). Se usa el pooler porque la conexión directa del plan gratuito es solo IPv6. La conexión va cifrada (`DB_SSL=true`).

### 2.2 Clonar las ramas

```bash
git clone <url-del-repositorio> proyecto && cd proyecto
git worktree add ../srv-autenticacion srv-autenticacion
git worktree add ../srv-servicios     srv-servicios
git worktree add ../srv-reportes      srv-reportes
git worktree add ../frontend-react    frontend-react
```

(`git worktree` deja cada rama en su propia carpeta. También puede clonar el repositorio cuatro veces con `git clone -b <rama>`.)

### 2.3 Configurar y arrancar cada componente

En **cada** carpeta:

```bash
npm install
cp .env.example .env     # en Windows: copy .env.example .env
# edite .env con sus valores
npm start                # el frontend usa: npm run dev
```

Orden recomendado: `srv-autenticacion` → `srv-servicios` → `srv-reportes` → `frontend-react`. Luego abra http://localhost:5174.

---

## 3. Variables de entorno

Nunca se suben al repositorio: `.gitignore` excluye `.env`. Cada rama trae un `.env.example` sin valores secretos.

### srv-autenticacion

| Variable | Ejemplo | Descripción |
|---|---|---|
| `PORT` | 3001 | Puerto del servicio |
| `CORS_ORIGENES` | http://localhost:5174 | Orígenes permitidos (separados por coma) |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | pooler de Supabase | Conexión a PostgreSQL |
| `DB_SSL` | true | Conexión cifrada |
| `DB_PREPARE` | true | `false` solo con el pooler en modo transaction (6543) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | — | Credenciales OAuth de Google Cloud |
| `GOOGLE_REDIRECT_URI` | http://localhost:3001/api/auth/google/callback | Debe coincidir con la registrada en Google |
| `APP_REDIRECT_URL` | http://localhost:5174/auth/callback | A dónde vuelve el navegador con `?codigo=` |
| `JWT_SECRET` | cadena larga aleatoria | **Igual en los tres servicios** |
| `JWT_EXPIRA` | 2h | Duración del JWT |
| `CODIGO_EXPIRA_MINUTOS` | 5 | Vida del código de un solo uso (máx. 5) |
| `STATE_EXPIRA_MINUTOS` | 10 | Vida del parámetro `state` |

### srv-servicios

| Variable | Ejemplo | Descripción |
|---|---|---|
| `PORT` | 3000 | Puerto |
| `CORS_ORIGENES` | http://localhost:5174 | Orígenes permitidos |
| `DB_*` | pooler de Supabase | Igual que arriba (mismo proyecto, otro esquema) |
| `JWT_SECRET` | — | El mismo de autenticación |
| `CLIMA_API_URL` | https://archive-api.open-meteo.com/v1 | Dirección base de la API de clima |
| `GEOCODING_API_URL` | https://geocoding-api.open-meteo.com/v1 | Convierte la ciudad en coordenadas |
| `CLIMA_PAIS` | CO | País para buscar la ciudad |
| `CLIMA_TIMEOUT_MS` | 6000 | Tiempo máximo por llamada |
| `CIRCUITO_UMBRAL_FALLOS` | 3 | Fallos seguidos para abrir el circuito |
| `CIRCUITO_ESPERA_MS` | 30000 | Tiempo con el circuito abierto |

### srv-reportes

| Variable | Ejemplo | Descripción |
|---|---|---|
| `PORT` | 3002 | Puerto |
| `CORS_ORIGENES` | http://localhost:5174 | Orígenes permitidos |
| `ZONA_HORARIA` | America/Bogota | Para la fecha y hora de los PDF |
| `JWT_SECRET` | — | El mismo de autenticación |
| `SERVICIOS_API_URL` | http://localhost:3000 | Dirección de srv-servicios |
| `SERVICIOS_TIMEOUT_MS` | 20000 | Tiempo máximo de espera a srv-servicios |
| `IA_API_KEY` | gsk_... | Llave de Groq (solo en `.env`) |
| `IA_API_URL` | https://api.groq.com/openai/v1 | Dirección base de Groq |
| `IA_MODELO` | llama-3.3-70b-versatile | Modelo (ver lista vigente en console.groq.com/docs/models) |
| `IA_TIMEOUT_MS` | 20000 | Tiempo máximo por llamada |
| `IA_REINTENTOS` | 1 | Reintentos ante 429, 5xx o tiempo agotado |
| `IA_MAX_PQRS` | 8 | Máximo de borradores por reporte (cuida la cuota) |

### frontend-react

| Variable | Ejemplo |
|---|---|
| `VITE_AUTH_URL` | http://localhost:3001 |
| `VITE_SERVICIOS_URL` | http://localhost:3000 |
| `VITE_REPORTES_URL` | http://localhost:3002 |

---

## 4. Configuración de servicios externos

### 4.1 Google (OAuth 2.0)

1. En [Google Cloud Console](https://console.cloud.google.com/) cree un proyecto.
2. **APIs y servicios → Pantalla de consentimiento de OAuth**: tipo *Externo*, agregue su correo (y el de la cuenta de prueba del instructor) como **usuarios de prueba**. Ámbitos: `openid`, `email`, `profile`.
3. **Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web**.
   - **URI de redireccionamiento autorizado:** `http://localhost:3001/api/auth/google/callback`
   - Google acepta `http://localhost` para pruebas.
4. Copie el ID y el secreto en `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` de `srv-autenticacion/.env`.

**Flujo implementado (Authorization Code, manejado por el backend):**

1. El navegador va a `GET /api/auth/google`. El servicio crea un `state` aleatorio, lo **guarda en la base** y redirige a Google con `scope=openid email profile`.
2. Google regresa a `/api/auth/google/callback?code=...&state=...`. El servicio **consume** el `state` (si no existe o venció → error, protección CSRF), cambia el `code` por un access token servidor a servidor (aquí se usa el `client_secret`) y lee el perfil.
3. Si la persona canceló (`error=access_denied`) o Google no entrega un correo verificado, se regresa con un error claro.
4. La cuenta se **crea o reutiliza por correo** (`INSERT ... ON CONFLICT (correo)`).
5. Se genera un **código de un solo uso** (vence en 5 minutos, guardado en la base) y se redirige a `APP_REDIRECT_URL?codigo=...`. **El JWT nunca viaja en la URL.**
6. El frontend hace `POST /api/auth/oauth/token` con el código y recibe el JWT (HS256, con `sub`, `correo`, `nombre` y vencimiento). El código queda marcado como usado en una sola sentencia atómica.

Para probar **sin el frontend**, ponga `APP_REDIRECT_URL=http://localhost:3001/api/auth/oauth/resultado`: al terminar el inicio de sesión verá el código en pantalla y lo puede canjear con Postman.

### 4.2 API REST externa: Open-Meteo (gratuita, sin llave)

- **Qué dato trae:** al registrar una lectura, el servicio busca la ciudad del cliente (`geocoding-api.open-meteo.com/v1/search`) y consulta el histórico diario (`archive-api.open-meteo.com/v1/archive`) de los **30 días previos a la fecha de lectura**: temperatura media (`temperature_2m_mean`) y lluvia (`precipitation_sum`).
- **Dónde se guarda:** columnas `temperatura_promedio`, `precipitacion_total` y `ciudad_clima` de la tabla `consumo`.
- **Dónde se usa en el negocio:** en la respuesta del registro (la interfaz lo muestra en la misma pantalla), en la tabla del **reporte de historial de consumos** y como insumo del **análisis de IA** (más calor → más energía; menos lluvia → más agua).
- **Si falla:** el consumo se guarda igual con el clima en `null`, se registra el error en el log y responde con un aviso. Tras varios fallos seguidos el **Circuit Breaker** deja de llamar a la API durante 30 s para no hacer lenta la operación principal.
- Los datos de Open-Meteo llegan con unos 5 días de retraso: si la lectura es muy reciente, la consulta termina en el último día disponible.

### 4.3 API de IA generativa: Groq

1. Cree una cuenta en [console.groq.com](https://console.groq.com/) y genere una llave en **API Keys**.
2. Póngala en `IA_API_KEY` de `srv-reportes/.env`. La llave solo existe en variables de entorno: no aparece en el código, en el repositorio ni en ninguna respuesta (`GET /` solo informa `iaConfigurada: true/false`).
3. Se usa el endpoint compatible con OpenAI `POST /chat/completions`.

**Qué se le envía (prompts en `srv-reportes/src/ia/prompts.js`):**

- *Historial de consumos:* el rol de analista de eficiencia, reglas (no inventar cifras, decir cuando falta el clima, texto plano) y los datos reales: nombre y ciudad del cliente y, por servicio, cada periodo con su consumo, temperatura media y lluvia. Pide dos bloques: **"Tendencia observada:"** y **"Recomendación de ahorro:"**.
- *PQRS abiertas:* el rol de redactor de atención al usuario y los datos reales de cada PQRS (tipo, fecha, nombre, asunto y descripción). Pide un **borrador** de 70 a 130 palabras, sin prometer fechas, montos ni resultados.
- No se envían documento, teléfono ni dirección del cliente (minimización de datos).

**Cómo se usa la respuesta:** el texto se limpia (sin markdown ni emojis) y se dibuja en el PDF dentro de un recuadro marcado **"SUGERIDO POR IA (Groq · modelo) — Borrador para revisión humana"**. En PQRS, el borrador **no cambia el estado**: sigue *abierta* hasta que un funcionario registre la respuesta con `PUT /api/pqrs/:id/responder`.

**Si falla o se agota la cuota:** se reintenta una vez (decorador), y si sigue fallando el PDF se genera igual con un texto fijo marcado **"TEXTO FIJO DEL SISTEMA (no fue generado por IA)"**. La descarga nunca se detiene.

---

## 5. Endpoints

Todas las rutas, salvo `GET /` y las del flujo de Google, exigen `Authorization: Bearer <jwt>`.
Errores: siempre JSON `{ "error": "mensaje", "campo": "nombreDelCampo" }` (el campo solo en errores 400 de validación).

### srv-autenticacion (3001)

| Método y ruta | Entrada | Respuesta |
|---|---|---|
| `GET /` | — | 200, servicio activo |
| `GET /api/auth/google` | — | 302 a Google |
| `GET /api/auth/google/callback` | `code`, `state` (o `error`) | 302 a `APP_REDIRECT_URL?codigo=...` o `?error=...&mensaje=...` |
| `POST /api/auth/oauth/token` | `{ "codigo" }` | 200 `{ token, tipo, expiraEn, cuenta }`; 400 si falta; 401 si es inválido, ya se usó o venció |
| `GET /api/auth/oauth/resultado` | `?codigo=` | 200 mostrando el código (prueba sin frontend) |
| `GET /api/auth/perfil` | Token | 200 con id, correo, nombre, foto y fechas (sin datos sensibles) |

### srv-servicios (3000)

| Recurso | Método y ruta | Notas |
|---|---|---|
| Clientes | `GET /api/clientes` | Solo activos |
| | `GET /api/clientes/:id` | Incluye `servicios` |
| | `POST /api/clientes` | `documento, nombre, direccion, ciudad, telefono?` → 201; 409 si el documento existe |
| | `PUT /api/clientes/:id` | Campos editables; `estado` y `cuentaId` se ignoran |
| | `DELETE /api/clientes/:id` | Borrado lógico (`estado = 0`) |
| Servicios | `GET /api/servicios` | Con nombre del cliente |
| | `GET /api/servicios/cliente/:clienteId` | |
| | `GET /api/servicios/:id` | (adicional) |
| | `POST /api/servicios` | `clienteId, tipo, numeroMedidor, fechaInicio?` → 409 si ya hay uno activo del mismo tipo |
| | `PUT /api/servicios/:id` | `tipo, numeroMedidor, estado, fechaInicio` |
| | `DELETE /api/servicios/:id` | 409 si tiene consumos o facturas |
| Consumos | `GET /api/consumos/servicio/:servicioId` | Con clima y `facturaId` |
| | `POST /api/consumos` | `servicioId, cantidad, fechaLectura` → 201 con `apiExterna` (dato de Open-Meteo) o `aviso`; 409 si ya hay lectura ese mes |
| | `PUT /api/consumos/:id` | 409 si ya fue facturado; si cambia la fecha, vuelve a consultar el clima |
| | `DELETE /api/consumos/:id` | 409 si tiene factura |
| Facturas | `GET /api/facturas/cliente/:clienteId` | |
| | `GET /api/facturas/:id` | Detalle con cliente, servicio y lectura (lo usa reportes) |
| | `POST /api/facturas` | Solo `consumoId`: el valor lo calcula el servidor; 409 si ya existe |
| | `PUT /api/facturas/:id/pagar` | 409 si ya estaba pagada |
| PQRS | `GET /api/pqrs` | `?estado=abierta\|respondida` |
| | `GET /api/pqrs/:id` | |
| | `POST /api/pqrs` | `clienteId, tipo, asunto, descripcion` → siempre nace `abierta` |
| | `PUT /api/pqrs/:id` | Solo si está abierta (adicional, para el CRUD de la interfaz) |
| | `PUT /api/pqrs/:id/responder` | `{ respuesta }` → pasa a `respondida`; 409 si ya lo estaba |
| | `DELETE /api/pqrs/:id` | Solo abiertas (adicional) |

### srv-reportes (3002)

| Ruta | Archivo | Contenido |
|---|---|---|
| `GET /api/reportes/factura/:facturaId` | `factura_FAC-000001_2026-11.pdf` | Cliente, servicio, periodo, consumo, tarifa, liquidación, total y estado de pago |
| `GET /api/reportes/consumos/:clienteId` | `historial_consumos_cliente_1_<fecha>.pdf` | Tabla por servicio y periodo, variación, clima y análisis de IA |
| `GET /api/reportes/pqrs` | `reporte_pqrs_<fecha>.pdf` | Resumen, listado (tipo, estado, fecha) y borrador de IA para cada PQRS abierta |

Los tres llevan título, fecha y hora de generación, correo de quien lo pidió, "Página X de Y" y el texto "Sin registros" cuando no hay datos. Encabezados: `Content-Type: application/pdf` y `Content-Disposition: attachment; filename="..."`. Sin token → 401. Si `srv-servicios` no responde → 503 (o 502 si responde con error) en JSON, nunca un PDF a medias: primero se obtienen todos los datos y después se dibuja el PDF completo en memoria.

**Paquete para el PDF:** [`pdfkit`](https://www.npmjs.com/package/pdfkit), instalado con `npm install pdfkit` y declarado en `dependencies` de `srv-reportes`. Las fuentes estándar del PDF (WinAnsi) dibujan tildes, ñ, ¿, ¡, ° y ³; cualquier carácter que no puedan dibujar (por ejemplo, un emoji que devuelva la IA) se filtra antes.

---

## 6. Patrones de diseño

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
|---|---|---|---|
| **Singleton** | srv-autenticacion y srv-servicios · `src/config/baseDatos.js` | Cada `postgres()` abre un pool; varios pools agotarían las conexiones del pooler de Supabase | Una sola instancia (`BaseDatos.obtenerInstancia()`), constructor protegido con un campo estático privado |
| **Repository** | srv-servicios · `src/repositories/BaseRepository.js` y un repositorio por entidad; srv-autenticacion · `src/repositories/` | SQL mezclado con reglas de negocio | Todo el SQL vive en repositorios con la misma interfaz (`buscarPorId`, `crear`, `actualizar`, `eliminar`); los services trabajan con objetos del dominio |
| **Strategy** | srv-servicios · `src/services/tarifas/` (`TarifaAcueducto`, `TarifaEnergia`, `TarifaGas`, contexto `CalculadoraTarifa`) | Cada servicio se cobra distinto (básico + excedente, subsistencia, tarifa plana) | Evita un `if/else` gigante; agregar un servicio = una clase nueva |
| **Adapter** | srv-servicios · `src/services/clima/OpenMeteoAdapter.js`; srv-reportes · `src/ia/GroqAdapter.js`; srv-autenticacion · `src/services/GoogleOAuthAdapter.js` | Cada API externa responde con su propio formato | Se convierte a objetos del dominio (`DatoClima`, `{ texto, modelo }`, `{ correo, nombre... }`); cambiar de proveedor solo toca el adaptador |
| **Circuit Breaker** | srv-servicios · `src/services/clima/CircuitBreaker.js` | Si Open-Meteo está caído, cada registro esperaría el tiempo límite | Tras N fallos el circuito se abre y responde al instante; luego prueba de nuevo (semiabierto) |
| **Decorator** | srv-reportes · `src/ia/decoradores.js` (`ConReintentos`, `ConRegistroTiempo`) | Reintentos ante cuota agotada y medición de tiempos sin ensuciar el adaptador | Se apilan sobre cualquier objeto con `generar()`: `new ConRegistroTiempo(new ConReintentos(new GroqAdapter()))` |
| **Factory Method** | srv-reportes · `src/reportes/ReporteFactory.js` | Quien pide un reporte no debe conocer la clase que lo dibuja | `ReporteFactory.crear('factura' \| 'consumos' \| 'pqrs')` |
| **Facade** | srv-reportes · `src/services/ReporteFacade.js` | Un reporte requiere HTTP a otro servicio, IA, fábrica y dibujo del PDF | El controlador solo llama `generarReporteFactura(id, sesion)`, `generarReporteConsumos(...)` o `generarReportePqrs(...)` |
| **Template Method** (adicional) | srv-reportes · `src/reportes/ReporteBase.js` | Los tres PDF comparten encabezado, paginación y estilos | `generar()` fija el orden encabezado → cuerpo → pies; cada reporte implementa `dibujarCuerpo()` |

Todos se usan en el flujo real (no son ejemplos aislados) y fueron escritos para este proyecto.

---

## 7. Validación, encapsulamiento y errores

- **Validación en el servidor** (400 con el campo que falla): textos obligatorios y con el tamaño de su columna; tipo de servicio dentro de *Acueducto, Energía, Gas* (acepta "energia" y lo normaliza); consumo positivo; fecha de lectura válida y no futura (hora de Colombia); identificadores enteros positivos; correo con formato válido (viene de Google).
- **Campos de control** que nunca se toman de la petición: valor de la factura, estado de la PQRS, estado del cliente y cuenta que registra.
- **Encapsulamiento:** las clases del dominio (`Cliente`, `ServicioContratado`, `Consumo`, `Factura`, `Pqrs`, `Cuenta`) usan campos privados `#` con getters y setters que validan. Los estados solo cambian con métodos de negocio (`desactivar()`, `marcarPagada()`, `responder()`).
- **Errores:** `try/catch` en controladores, llamadas a la base, a Open-Meteo, a Groq, entre microservicios y al generar el PDF. Cada servicio tiene un **manejador centralizado** (`src/middleware/manejadorErrores.js`) que traduce a 400, 401, 404, 409, 500, 502 y 503, incluidos los códigos de PostgreSQL (23505 → 409, 23503 → 400/409...). El cliente nunca recibe la traza ni el SQL; el detalle queda en el log.
- **Consultas SQL parametrizadas:** se usa la función etiquetada del paquete `postgres` (`` sql`... ${valor}` ``), que envía los valores como parámetros. Nunca se concatenan valores.

---

## 8. Decisiones de diseño

- **Cuenta y cliente son distintos (relación 1 a N):** una cuenta de Google (funcionario) puede registrar y gestionar varios clientes. `cliente.cuenta_id` guarda quién lo registró, sin llave foránea entre esquemas para no acoplar los servicios. No hay roles: toda cuenta con sesión válida accede a todo.
- **Una lectura por servicio y por mes** (`UNIQUE (servicio_id, periodo)`), y **una factura por lectura** (`consumo_id UNIQUE`).
- **Un consumo facturado no se edita ni se elimina**, para no dejar facturas inconsistentes.
- **Servicios con historial no se borran** (409); se pueden desactivar con `estado = 0`, lo que permite contratar de nuevo el mismo tipo.
- **PQRS respondidas no se editan ni eliminan**: quedan como historial.
- **Estado OAuth y códigos de un solo uso en la base de datos**, no en memoria, para que funcionen aunque el servicio se reinicie o tenga varias instancias.
- **Reportes sin archivos en disco:** el PDF se construye en memoria y se envía.
- **Facturas en pesos enteros**, redondeadas al peso.

---

## 9. Despliegue (opcional)

El código ya está listo para la nube: toma el puerto de `PORT`, las direcciones de variables de entorno y no guarda archivos ni estado en memoria.

- **Microservicios en Render:** un *Web Service* por rama, *Root Directory* vacío, `npm install` / `npm start`, variables en el panel. Pooler en modo *session*, puerto 5432. (Si prefiere el pooler en modo *transaction*, puerto 6543, ponga `DB_PREPARE=false`.)
- **Frontend en Vercel:** rama `frontend-react`, *Framework: Vite*, variables `VITE_*` con las direcciones públicas. El archivo `vercel.json` ya redirige todas las rutas a `index.html` para que funcione React Router.
- Recuerde actualizar `GOOGLE_REDIRECT_URI` (y registrarla en Google), `APP_REDIRECT_URL`, `CORS_ORIGENES` y `SERVICIOS_API_URL` con las direcciones HTTPS.

---

## 10. Pruebas con Postman

Importe `postman/servicios_publicos.postman_collection.json`. Variables: `auth_url`, `servicios_url`, `reportes_url`, `codigo` y `token`.

1. Inicie sesión con Google en el navegador con `APP_REDIRECT_URL` apuntando a `/api/auth/oauth/resultado` (o copie el `codigo` de la URL del frontend).
2. Pegue el código en la variable `codigo` y ejecute **Canjear código por JWT**: el script guarda el token automáticamente.
3. Ejecute las carpetas en orden. La carpeta **Casos de error** muestra 400, 401, 404 y 409.

Para descargar los PDF desde Postman use *Send and Download*.

---

## 11. Evidencias

En `docs/evidencias/` van las capturas (ver `docs/evidencias/LEEME.md`) y en `docs/` los tres PDF de ejemplo generados por el sistema:
`docs/reporte_factura_ejemplo.pdf`, `docs/reporte_consumos_ejemplo.pdf`, `docs/reporte_pqrs_ejemplo.pdf`.

- **[video_exposicion](https://drive.google.com/file/d/1X7tmXo8k7eoGd07yd3Icp-HmWKXf94Pg/view?usp=drivesdk)** — Video de exposición del proyecto.
