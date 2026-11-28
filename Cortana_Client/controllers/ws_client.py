"""US14 - Conector WebSocket hacia el servidor Debian (PASO 2).

Maneja la conexión saliente a través de Tailscale, autenticación por Token,
reconexión automática y el latido (Heartbeat). Notifica el estado
de enlace a ui_bridge para que React conozca la salud de la red.
"""

import asyncio
import json
import uuid
from typing import Dict, Any, Callable, Optional
import websockets
from controllers.ui_bridge import actualizar_estado_debian

class WSClientDebian:
    def __init__(self, server_url: str, token: str, router_callback: Callable[[Dict[str, Any]], Any]):
        self.server_url = server_url
        self.token = token
        self.router_callback = router_callback
        self.cola_envio: asyncio.Queue = asyncio.Queue()
        self.conectado = False
        self._ws: Optional[websockets.WebSocketClientProtocol] = None

    async def enviar(self, tipo: str, datos: Dict[str, Any]) -> str:
        """Pone en cola un paquete para enviarlo hacia Debian."""
        paquete_id = str(uuid.uuid4())
        paquete = {
            "id": paquete_id,
            "tipo": tipo,
            "token": self.token,
            "datos": datos
        }
        await self.cola_envio.put(paquete)
        return paquete_id

    async def _bucle_envio(self, ws):
        """Consume la cola de salida y envía hacia Debian."""
        while True:
            paquete = await self.cola_envio.get()
            try:
                await ws.send(json.dumps(paquete))
                self.cola_envio.task_done()
            except Exception as e:
                print(f"[WS CLIENT] Error transmitiendo a Debian: {e}")
                # Reinsertar en la cola para no perder mensajes
                await self.cola_envio.put(paquete)
                break

    async def _bucle_recepcion(self, ws):
        """Escucha mensajes entrantes desde Debian y los entrega al router."""
        async for raw_msg in ws:
            try:
                paquete = json.loads(raw_msg)
                await self.router_callback(paquete)
            except json.JSONDecodeError:
                print(f"[WS CLIENT] Mensaje no interpretable de Debian: {raw_msg}")
            except Exception as e:
                print(f"[WS CLIENT] Error procesando paquete en router: {e}")

    async def iniciar_ciclo(self):
        """Bucle infinito de reconexión automática."""
        while True:
            try:
                print(f"[WS CLIENT] Conectando a Debian ({self.server_url})...")
                actualizar_estado_debian(False, "conectando")

                async with websockets.connect(
                    self.server_url,
                    ping_interval=20,
                    ping_timeout=20,
                    close_timeout=5
                ) as ws:
                    self._ws = ws
                    self.conectado = True
                    actualizar_estado_debian(True, "en_linea")
                    print(f"[WS CLIENT] Enlace activo con Debian por Tailscale.")

                    # Enviar ping inicial de autenticación
                    await ws.send(json.dumps({
                        "id": str(uuid.uuid4()),
                        "tipo": "ping",
                        "token": self.token,
                        "datos": {"mensaje": "Cliente Windows v9.0 listo"}
                    }))

                    # Correr bucles de envío y recepción en paralelo
                    await asyncio.gather(
                        self._bucle_envio(ws),
                        self._bucle_recepcion(ws)
                    )

            except Exception as e:
                self.conectado = False
                self._ws = None
                actualizar_estado_debian(False, "reconectando")
                print(f"[WS CLIENT] Enlace con Debian caído ({e}). Reintentando en 3s...")
                await asyncio.sleep(3)

_cliente_global: Optional[WSClientDebian] = None

def configurar_ws_client(server_url: str, token: str, router_callback: Callable) -> WSClientDebian:
    global _cliente_global
    _cliente_global = WSClientDebian(server_url, token, router_callback)
    return _cliente_global

async def enviar_a_debian(tipo: str, datos: Dict[str, Any]) -> str:
    if _cliente_global:
        return await _cliente_global.enviar(tipo, datos)
    raise RuntimeError("WS Client no inicializado")
