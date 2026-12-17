"""Arranca todo el cliente en Windows (US14).

Orden de arranque orquestado:
  1. Cargar .env
  2. Configurar telemetría en ui_bridge
  3. Inicializar Router (despachador) y Seguridad
  4. Levantar servidor WebSocket local para React (ui_bridge)
  5. Iniciar cliente WebSocket hacia Debian (ws_client)
"""

import asyncio
import os
import sys
from dotenv import load_dotenv

# Asegurar que el directorio de Cortana_Client esté en el PYTHONPATH
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from controllers.ui_bridge import iniciar_servidor_ui, configurar_telemetria
from controllers.ws_client import configurar_ws_client
from controllers.router import RouterControlador

load_dotenv()

SERVER_WS_URL = os.getenv("SERVER_WS_URL", "ws://100.98.40.104:8765")
TOKEN = os.getenv("TOKEN_CLIENTE", "Alice12Eslaonda")
UI_HOST = os.getenv("UI_HOST", "127.0.0.1")
UI_PORT = int(os.getenv("UI_PORT", 8000))
USER_NAME = os.getenv("USER_NAME", "Cris")

async def main():
    print("=" * 60)
    print("  INICIALIZANDO CLIENTE ALICE v9.0 (WINDOWS CONTROLLERS)")
    print("=" * 60)
    print(f"[*] Servidor Debian Target: {SERVER_WS_URL}")
    print(f"[*] Puente UI Local       : ws://{UI_HOST}:{UI_PORT}")

    # 1. Configurar datos de conexión iniciales en ui_bridge
    configurar_telemetria(
        servidor_debian=SERVER_WS_URL,
        ui_host=UI_HOST,
        ui_port=UI_PORT,
        user_name=USER_NAME
    )

    # 2. Configurar cliente WebSocket a Debian
    router_instancia = None

    async def intermediario_desde_debian(paquete):
        if router_instancia:
            await router_instancia.despachar_desde_debian(paquete)

    cliente_debian = configurar_ws_client(
        server_url=SERVER_WS_URL,
        token=TOKEN,
        router_callback=intermediario_desde_debian
    )

    # 3. Inicializar Router con la capacidad de enviar a Debian
    router_instancia = RouterControlador(
        fn_enviar_a_debian=cliente_debian.enviar
    )

    # 4. Iniciar servidor local ui_bridge para la vista en React
    servidor_ui = await iniciar_servidor_ui(
        host=UI_HOST,
        port=UI_PORT,
        router_callback=router_instancia.procesar_desde_react
    )

    print("[*] Todos los controladores están activos y sincronizados.")
    print("[*] Esperando a la interfaz de usuario en React y al servidor Debian...\n")

    # 5. Ejecutar ambos servicios asíncronos en paralelo
    await asyncio.gather(
        servidor_ui.wait_closed(),
        cliente_debian.iniciar_ciclo()
    )

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[!] Cliente Alice detenido por el usuario.")
