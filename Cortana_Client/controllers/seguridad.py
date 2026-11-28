"""US17 - Control de seguridad local y confirmaciones (PASO 6).

Gestiona la evaluación de acciones sensibles recibidas de Debian.
Si una acción es amarilla o roja, notifica a la interfaz gráfica y
espera la autorización explícita del usuario.
"""

import asyncio
from typing import Dict, Any, Callable, Coroutine
from models.permisos import NivelPermiso, obtener_nivel_permiso

# Diccionario de confirmaciones pendientes {alerta_id: asyncio.Future}
_confirmaciones_pendientes: Dict[str, asyncio.Future] = {}

async def evaluar_y_autorizar(
    alerta_id: str,
    accion: str,
    parametros: Dict[str, Any],
    notificar_alerta_ui: Callable[[Dict[str, Any]], Coroutine]
) -> bool:
    """Evalúa el nivel de seguridad de una orden.
    Si es verde, autoriza de inmediato.
    Si es amarilla o roja, notifica a React y espera la decisión del usuario.
    """
    nivel = obtener_nivel_permiso(accion)

    # 1. Acciones Verdes se ejecutan sin fricción
    if nivel == NivelPermiso.VERDE:
        print(f"[SEGURIDAD] Acción '{accion}' clasificada como VERDE. Auto-aprobada.")
        return True

    # 2. Acciones Amarillas o Rojas requieren confirmación
    print(f"[SEGURIDAD] Acción '{accion}' clasificada como {nivel.value.upper()}. Solicitando autorización a la UI...")

    loop = asyncio.get_running_loop()
    future = loop.create_future()
    _confirmaciones_pendientes[alerta_id] = future

    descripcion = parametros.get("descripcion") or f"La IA solicita ejecutar la acción '{accion}' ({parametros})."
    if nivel == NivelPermiso.ROJO:
        descripcion = f"ADVERTENCIA DE SEGURIDAD: Acción crítica detectada. {descripcion}"

    payload_alerta = {
        "tipo": "alerta",
        "id": alerta_id,
        "nivel": nivel.value,
        "accion": accion,
        "texto": descripcion,
        "parametros": parametros
    }

    # Transmitir a la vista en React
    await notificar_alerta_ui(payload_alerta)

    try:
        # Esperar respuesta del usuario hasta 30 segundos
        autorizado = await asyncio.wait_for(future, timeout=30.0)
        print(f"[SEGURIDAD] Decisión del usuario para orden '{alerta_id}': {'AUTORIZADA' if autorizado else 'DENEGADA'}")
        return autorizado
    except asyncio.TimeoutError:
        print(f"[SEGURIDAD] Tiempo de espera agotado para orden '{alerta_id}'. Cancelada por defecto.")
        return False
    finally:
        _confirmaciones_pendientes.pop(alerta_id, None)

def procesar_respuesta_usuario(alerta_id: str, aceptar: bool) -> bool:
    """Recibe la decisión desde la interfaz gráfica (React) y desbloquea el Future."""
    future = _confirmaciones_pendientes.get(alerta_id)
    if future and not future.done():
        future.set_result(aceptar)
        return True
    return False

def obtener_estado_seguridad() -> Dict[str, Any]:
    """Retorna telemetría del controlador de seguridad."""
    return {
        "estado": "activo",
        "alertas_pendientes": len(_confirmaciones_pendientes),
        "protocolo": "US17-Whitelist"
    }
