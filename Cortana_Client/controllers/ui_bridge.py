"""WebSocket local (127.0.0.1:8000) entre el cliente y la vista (PASO 8).

Puente de comunicación bidireccional entre los controladores en Python
y la interfaz de usuario en React. Suministra telemetría de conexión
en tiempo real y retransmite mensajes de usuario y alertas.
"""

import asyncio
import json
from typing import Dict, Any, Callable, Optional, Set
import websockets

clientes_react: Set[websockets.WebSocketServerProtocol] = set()

# Estado global de telemetría de controladores
_telemetria_servidor: Dict[str, Any] = {
    "servidor_debian": "Desconocido",
    "debian_conectado": False,
    "ui_host": "127.0.0.1",
    "ui_port": 8000,
    "user_name": "Cris",
    "version": "v9.0",
    "controladores": {
        "router": "iniciando",
        "seguridad": "iniciando",
        "ws_client": "iniciando",
        "ui_bridge": "escuchando"
    }
}

_callback_router: Optional[Callable[[Dict[str, Any]], Any]] = None

def configurar_telemetria(servidor_debian: str, ui_host: str, ui_port: int, user_name: str = "Cris"):
    """Establece la configuración inicial de conexión."""
    _telemetria_servidor["servidor_debian"] = servidor_debian
    _telemetria_servidor["ui_host"] = ui_host
    _telemetria_servidor["ui_port"] = ui_port
    _telemetria_servidor["user_name"] = user_name

def actualizar_estado_debian(conectado: bool, estado_red: str = "conectado"):
    """Actualiza el estado de enlace con Debian y lo notifica a React de inmediato."""
    _telemetria_servidor["debian_conectado"] = conectado
    _telemetria_servidor["controladores"]["ws_client"] = estado_red
    asyncio.create_task(difundir_telemetria())

def actualizar_estado_controlador(nombre: str, estado: str):
    """Actualiza el estado de salud de un controlador."""
    _telemetria_servidor["controladores"][nombre] = estado
    asyncio.create_task(difundir_telemetria())

def obtener_telemetria_actual() -> Dict[str, Any]:
    """Retorna un clon de la telemetría actual."""
    return dict(_telemetria_servidor)

async def difundir_telemetria():
    """Envía el estado de conexión actual a todas las instancias activas de React."""
    paquete = {
        "tipo": "estado_conexion",
        "datos": _telemetria_servidor
    }
    await enviar_a_react(paquete)

async def enviar_a_react(payload: Dict[str, Any]):
    """Transmite un mensaje JSON a todas las ventanas de React conectadas."""
    if clientes_react:
        mensaje = json.dumps(payload)
        desconectados = set()
        for ws in clientes_react:
            try:
                await ws.send(mensaje)
            except websockets.exceptions.ConnectionClosed:
                desconectados.add(ws)
        clientes_react.difference_update(desconectados)

async def manejar_react(websocket, router_callback: Callable[[Dict[str, Any]], Any]):
    """Maneja la sesión de un cliente React entrante."""
    global _callback_router
    _callback_router = router_callback
    clientes_react.add(websocket)
    print(f"[UI BRIDGE] Cliente React conectado desde {websocket.remote_address}")

    # Enviar telemetría inicial al conectar para que React conozca el servidor
    try:
        paquete_inicial = {
            "tipo": "estado_conexion",
            "datos": _telemetria_servidor
        }
        await websocket.send(json.dumps(paquete_inicial))
    except Exception as e:
        print(f"[UI BRIDGE] Error enviando handshake inicial: {e}")

    try:
        async for raw_msg in websocket:
            try:
                data = json.loads(raw_msg)
                tipo = data.get("tipo")

                if tipo == "solicitar_estado":
                    await websocket.send(json.dumps({
                        "tipo": "estado_conexion",
                        "datos": _telemetria_servidor
                    }))
                else:
                    # Entregar mensaje o confirmación al router
                    if _callback_router:
                        await _callback_router(data)
            except json.JSONDecodeError:
                print(f"[UI BRIDGE] Formato inválido recibido de React: {raw_msg}")
    except websockets.exceptions.ConnectionClosed:
        print("[UI BRIDGE] Cliente React desconectado")
    finally:
        clientes_react.discard(websocket)

async def iniciar_servidor_ui(host: str, port: int, router_callback: Callable):
    """Inicia el servidor WebSocket local."""
    _telemetria_servidor["controladores"]["ui_bridge"] = "activo"
    servidor = await websockets.serve(
        lambda ws: manejar_react(ws, router_callback),
        host,
        port
    )
    print(f"[UI BRIDGE] Escuchando en ws://{host}:{port}")
    return servidor
