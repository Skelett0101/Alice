"""Repartidor central de eventos (PASO 3).

Distribuye lo que llega desde Debian (respuesta / orden / alerta)
hacia los controladores adecuados y procesa lo que llega desde la vista en React.
"""

import asyncio
from typing import Dict, Any, Callable
from controllers.seguridad import evaluar_y_autorizar, procesar_respuesta_usuario
from controllers.ui_bridge import enviar_a_react, actualizar_estado_controlador

# Registro de skills locales del cliente Windows
def ejecutar_skill_local(accion: str, parametros: Dict[str, Any]) -> Dict[str, Any]:
    """Ejecuta una skill local de Windows (web, sistema, office, dev)."""
    print(f"[ROUTER] Ejecutando skill local '{accion}' con parámetros: {parametros}")

    if accion == "abrir_web":
        url = parametros.get("url", "https://github.com")
        import webbrowser
        webbrowser.open(url)
        return {"resultado": f"Navegador abierto en {url}"}

    elif accion == "subir_volumen":
        return {"resultado": "Volumen incrementado"}

    elif accion == "bajar_volumen":
        return {"resultado": "Volumen reducido"}

    elif accion == "obtener_estado":
        return {"resultado": "Cliente Windows v9.0 activo y respondiendo"}

    return {"resultado": f"Acción '{accion}' simulada con éxito"}

class RouterControlador:
    def __init__(self, fn_enviar_a_debian: Callable):
        self.fn_enviar_a_debian = fn_enviar_a_debian
        actualizar_estado_controlador("router", "activo")

    async def despachar_desde_debian(self, paquete: Dict[str, Any]):
        """Procesa un paquete recibido desde el servidor Debian."""
        tipo = paquete.get("tipo", "desconocido")
        datos = paquete.get("datos", {})
        paquete_id = paquete.get("id")

        print(f"[ROUTER] Recibido desde Debian: Tipo='{tipo}'")

        if tipo == "respuesta":
            # Formatear y proyectar en React
            datos["tipo"] = "respuesta"
            await enviar_a_react(datos)

        elif tipo == "alerta":
            # Alerta enviada por el servidor
            datos["tipo"] = "alerta"
            datos["id"] = datos.get("id") or paquete_id
            await enviar_a_react(datos)

        elif tipo == "orden":
            # Una orden de Debian para ejecutar algo en Windows
            accion = datos.get("accion", "")
            parametros = datos.get("parametros", {})
            orden_id = datos.get("id") or paquete_id

            # Pasar por el control de seguridad US17
            autorizado = await evaluar_y_autorizar(
                alerta_id=orden_id,
                accion=accion,
                parametros=parametros,
                notificar_alerta_ui=enviar_a_react
            )

            if autorizado:
                try:
                    resultado_skill = ejecutar_skill_local(accion, parametros)
                    # Reportar resultado a Debian
                    await self.fn_enviar_a_debian("resultado", {
                        "orden_id": orden_id,
                        "accion": accion,
                        "ok": True,
                        "datos": resultado_skill
                    })
                except Exception as e:
                    print(f"[ROUTER] Error ejecutando skill '{accion}': {e}")
                    await self.fn_enviar_a_debian("resultado", {
                        "orden_id": orden_id,
                        "accion": accion,
                        "ok": False,
                        "error": str(e)
                    })
            else:
                # Informar a Debian que fue rechazada por el usuario o timeout
                await self.fn_enviar_a_debian("resultado", {
                    "orden_id": orden_id,
                    "accion": accion,
                    "ok": False,
                    "error": "Acción denegada por el usuario o expirada"
                })

        elif tipo == "pong":
            print("[ROUTER] Heartbeat PONG recibido de Debian.")

    async def procesar_desde_react(self, mensaje_ui: Dict[str, Any]):
        """Procesa un mensaje recibido desde la interfaz React (ui_bridge)."""
        tipo = mensaje_ui.get("tipo")

        if tipo == "mensaje_usuario":
            texto = mensaje_ui.get("texto", "")
            print(f"[ROUTER] Mensaje de usuario recibido desde React: '{texto}'")
            # Reenviar a Debian como mensaje_usuario
            await self.fn_enviar_a_debian("mensaje_usuario", {
                "texto": texto,
                "timestamp": mensaje_ui.get("timestamp")
            })

        elif tipo == "confirmacion":
            # Decisión del usuario para una alerta US17
            alerta_id = mensaje_ui.get("id")
            aceptar = mensaje_ui.get("aceptar", False)
            print(f"[ROUTER] Confirmación recibida para alerta '{alerta_id}': {aceptar}")
            procesar_respuesta_usuario(alerta_id, aceptar)
