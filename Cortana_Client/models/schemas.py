"""Modelos de datos y esquemas de mensajes (US14 / PASO 1).

Define los contratos JSON intercambiados entre:
  - Windows (Cliente) <-> Debian (Servidor)
  - Python (ui_bridge) <-> React (Vistas)
"""

from typing import Any, Dict, Optional
from pydantic import BaseModel, Field
import uuid
import time

class PaqueteBase(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tipo: str
    token: Optional[str] = None
    timestamp: float = Field(default_factory=time.time)
    datos: Dict[str, Any] = Field(default_factory=dict)

class MensajeUsuario(BaseModel):
    texto: str
    timestamp: Optional[float] = None

class RespuestaIA(BaseModel):
    texto: str
    emocion: str = "neutral"
    tiempo_respuesta: Optional[str] = None
    codigo: Optional[Dict[str, Any]] = None

class OrdenAccion(BaseModel):
    accion: str
    parametros: Dict[str, Any] = Field(default_factory=dict)

class ResultadoOrden(BaseModel):
    orden_id: str
    accion: str
    ok: bool
    datos: Optional[Dict[str, Any]] = None
    error: Optional[str] = None

class AlertaSeguridad(BaseModel):
    id: str
    nivel: str  # "amarillo" | "rojo"
    accion: str
    texto: str
    parametros: Dict[str, Any] = Field(default_factory=dict)

class ConfirmacionSeguridad(BaseModel):
    id: str
    aceptar: bool

class TelemetriaConexion(BaseModel):
    servidor_debian: str
    debian_conectado: bool
    ui_host: str
    ui_port: int
    version: str = "v9.0"
    controladores: Dict[str, str] = Field(default_factory=dict)
