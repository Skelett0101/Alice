"""US17 - Niveles de seguridad y lista blanca de acciones (PASO 6).

Define qué acciones se ejecutan automáticamente y cuáles requieren
autorización explícita del usuario a través de la interfaz.
"""

from enum import Enum
from typing import Dict

class NivelPermiso(str, Enum):
    VERDE = "verde"        # Seguro: Se ejecuta directo sin confirmación
    AMARILLO = "amarillo"  # Cuidado: Pide confirmación al usuario
    ROJO = "rojo"          # Peligroso: Pide confirmación explícita con alerta roja

# Lista blanca estricta de acciones permitidas
TABLA_PERMISOS: Dict[str, NivelPermiso] = {
    # Nivel VERDE (Seguro)
    "abrir_web": NivelPermiso.VERDE,
    "buscar_web": NivelPermiso.VERDE,
    "subir_volumen": NivelPermiso.VERDE,
    "bajar_volumen": NivelPermiso.VERDE,
    "obtener_estado": NivelPermiso.VERDE,
    "leer_pantalla": NivelPermiso.VERDE,

    # Nivel AMARILLO (Cuidado - Requiere confirmación)
    "abrir_app": NivelPermiso.AMARILLO,
    "cerrar_app": NivelPermiso.AMARILLO,
    "mover_archivo": NivelPermiso.AMARILLO,
    "crear_archivo": NivelPermiso.AMARILLO,
    "llenar_formulario": NivelPermiso.AMARILLO,

    # Nivel ROJO (Peligroso - Requiere autorización estricta)
    "borrar_archivo": NivelPermiso.ROJO,
    "ejecutar_script": NivelPermiso.ROJO,
    "modificar_sistema": NivelPermiso.ROJO,
    "apagar_equipo": NivelPermiso.ROJO,
    "reiniciar_equipo": NivelPermiso.ROJO,
}

def obtener_nivel_permiso(accion: str) -> NivelPermiso:
    """Devuelve el nivel de seguridad de una acción.
    Si la acción no está en la lista blanca, por seguridad se clasifica como ROJO.
    """
    return TABLA_PERMISOS.get(accion, NivelPermiso.ROJO)
