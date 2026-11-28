# Registro de Actualizaciones: Arquitectura de Controladores y Modularización de Vista

**Proyecto:** Alice // Core Interface v9.0  
**Fecha:** 28 de Noviembre de 2026  
**Objetivo:** Conexión de la interfaz React (`App.jsx`) con los controladores en Python (`router.py`, `seguridad.py`, `ui_bridge.py`, `ws_client.py`) y refactorización del frontend monolítico (+400 líneas) en componentes modulares.

---

## 1. Resumen de la Reestructuración

1. **Integración con Controladores Python:** `App.jsx` ya no depende de datos estáticos ni de suposiciones de red. A través de `useAliceBridge.js` y `ui_bridge.py`, la interfaz recibe telemetría viva de los controladores (estado de Tailscale, conexión con Debian, salud del router y módulo de seguridad).
2. **Refactorización de `App.jsx`:** Se redujo de un archivo monolítico de **más de 400 líneas** a un orquestador limpio y conciso de **~70 líneas**, delegando la lógica visual y de interacción a componentes especializados en `src/components/`.
3. **Flujo de Seguridad US17 Activo:** Las órdenes sensibles enviadas desde Debian son interceptadas por `seguridad.py`, evaluadas contra la lista blanca (`permisos.py`), y proyectadas en React mediante `SecurityAlertModal.jsx` para aprobación manual.

---

## 2. Diagrama del Flujo de Comunicación

```
[ Vista en React: App.jsx ]
       │ ▲  (WebSocket local ws://127.0.0.1:8000 con telemetría viva)
       ▼ │
[ controllers/ui_bridge.py ]
       │ ▲
       ▼ │
[ controllers/router.py ] ◄──────► [ controllers/seguridad.py ]
       │ ▲                                 ▲
       │ │ (Envío / Resultado de órdenes)   │ (Consulta lista blanca)
       ▼ │                                 ▼
[ controllers/ws_client.py ]       [ models/permisos.py ]
       │ ▲
       ▼ │  (WebSocket VPN Tailscale ws://100.98.40.104:8765)
[ Servidor Debian: OpenClaw ]
```

---

## 3. Detalle Archivo por Archivo

### A. Capa de Modelos y Controladores (`Cortana_Client/`)

#### 1. `models/permisos.py`
* **Función:** Define los tres niveles de seguridad para las habilidades de la IA:
  * `VERDE` (Seguro): auto-aprobación (`abrir_web`, `buscar_web`, `subir_volumen`, etc.).
  * `AMARILLO` (Cuidado): requiere confirmación del usuario (`abrir_app`, `cerrar_app`, `mover_archivo`).
  * `ROJO` (Peligroso): confirmación con alerta crítica (`borrar_archivo`, `ejecutar_script`, etc.).
* **Función pública:** `obtener_nivel_permiso(accion: str) -> NivelPermiso`.

#### 2. `models/schemas.py`
* **Función:** Modelos Pydantic para validar todos los paquetes intercambiados:
  * `PaqueteBase`, `MensajeUsuario`, `RespuestaIA`, `OrdenAccion`, `ResultadoOrden`, `AlertaSeguridad`, `ConfirmacionSeguridad` y `TelemetriaConexion`.

#### 3. `controllers/seguridad.py`
* **Función:** Implementa el control de acceso de la User Story **US17**.
* **Lógica:** Mantiene un registro asíncrono de solicitudes (`asyncio.Future`). Si una orden es amarilla o roja, notifica a React y espera la decisión del usuario con un temporizador límite de 30 segundos.
* **Funciones:** `evaluar_y_autorizar(...)`, `procesar_respuesta_usuario(...)`, `obtener_estado_seguridad()`.

#### 4. `controllers/ui_bridge.py`
* **Función:** Servidor WebSocket en `127.0.0.1:8000` que conecta Python con React.
* **Novedades:**
  * Almacena y difunde la telemetría del sistema (`_telemetria_servidor`).
  * Al conectar cualquier cliente de React, le transmite de inmediato el estado del servidor Debian (`servidor_debian`, `debian_conectado`) y la salud de los controladores.
  * Transmite en tiempo real cambios de conexión, respuestas y alertas.

#### 5. `controllers/ws_client.py`
* **Función:** Cliente WebSocket saliente hacia el servidor Debian a través de la red Tailscale (`SERVER_WS_URL`).
* **Novedades:**
  * Autenticación con `TOKEN_CLIENTE`.
  * Reconexión automática con reintentos cada 3 segundos en caso de caída de red.
  * Bucle de envío concurrente con `asyncio.Queue` para evitar pérdida de mensajes.
  * Notifica automáticamente a `ui_bridge` si Debian pasa a estado `en_linea` o `reconectando`.

#### 6. `controllers/router.py`
* **Función:** Repartidor central de eventos.
* **Lógica:**
  * **Desde Debian:** Si llega una `respuesta`, la envía a React. Si llega una `orden`, la pasa por `seguridad.py`; si es autorizada, ejecuta la skill y reporta el `resultado` a Debian.
  * **Desde React:** Si llega un `mensaje_usuario`, lo empaqueta y lo envía a Debian. Si llega una `confirmacion`, desbloquea la orden en `seguridad.py`.

#### 7. `main.py`
* **Función:** Punto de entrada único del cliente Windows.
* **Lógica:** Carga variables de entorno, configura la telemetría, inicializa `ws_client`, levanta `ui_bridge` y arranca la concurrencia con `asyncio.gather`.

---

### B. Capa de la Vista en React (`Cortana_Client/views/react_chat/`)

#### 1. `src/hooks/useAliceBridge.js`
* **Novedades:**
  * Escucha el evento `estado_conexion` emitido por `ui_bridge.py`.
  * Expone el objeto reactivo `telemetria` con: `servidorDebian`, `debianConectado`, `controladores`, `uiHost` y `uiPort`.
  * Proporciona la bandera `conectadoLocal` para saber si el script de Python está en ejecución.

#### 2. `src/App.jsx` (Refactorizado)
* **Antes:** Archivo único de más de 400 líneas.
* **Ahora:** Orquestador limpio de **~70 líneas**, responsable únicamente del estado global y el montaje de los componentes modulares.

#### 3. Nuevos Componentes Modulares (`src/components/`):
* **`Header.jsx`:** Barra de navegación superior con marca `ALICE`, botón para vaciar el historial y badge dinámico que refleja la conexión real con Python y Debian (`DEBIAN EN LÍNEA`, `PUENTE LOCAL ACTIVO`, `SIN ENLACE CON PYTHON`).
* **`InitialLoadingOverlay.jsx`:** Pantalla completa de inicio cinematográfico. Las partículas comienzan dispersas en el espacio, se ensamblan en la esfera 3D, muestran `SISTEMA LISTO` y realizan una transición suave de salida.
* **`NeuralCoreSection.jsx`:** Esfera 3D con anillos de inclinación orbital, aura de energía reactiva, saludo a Cris y píldora de actividad (`SISTEMA LISTO`, `PROCESANDO NÚCLEO...`, `ESCRIBIENDO RESPUESTA...`).
* **`ChatStream.jsx`:** Historial de conversación con efecto máquina de escribir (`TypewriterText.jsx`), bloques de código con copia (`CodeBlock.jsx`) y temporizador de respuesta.
* **`PromptDock.jsx`:** Barra de comandos con prompt `>_`, accesos rápidos (`/status`, `/diagnose`) y botón de envío interactivo.
* **`SecurityAlertModal.jsx`:** Modal de diálogo de seguridad para aprobar o rechazar acciones críticas (US17).

---

## 4. Instrucciones para Ejecutar el Sistema

### Paso 1: Arrancar el Cliente en Windows (Controladores Python)
Abre una terminal PowerShell en la raíz del cliente:
```powershell
cd c:\Users\crisb\Desktop\Alice\Cortana_Client
python main.py
```
*Verás en consola cómo se levanta `ui_bridge` en `ws://127.0.0.1:8000` y cómo `ws_client` inicia el enlace hacia Debian.*

### Paso 2: Arrancar la Interfaz Gráfica (React)
Abre otra terminal:
```powershell
cd c:\Users\crisb\Desktop\Alice\Cortana_Client\views\react_chat
npm run dev
```
Abre la URL indicada (habitualmente `http://localhost:5173`).
*La interfaz jalará automáticamente la telemetría viva de `main.py`, mostrando el estado de los controladores y coordinando la conversación en tiempo real.*
