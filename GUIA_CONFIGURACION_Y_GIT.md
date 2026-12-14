# Guía de Trabajo Compartido, `.gitignore` y Configuración de IPs

Este documento explica qué archivos **no se suben a Git** al trabajar en equipo y **en qué archivo y cómo cambiar las IPs, puertos y tokens** sin afectar a los demás colaboradores.

---

## 1. ¿Qué archivos NO se suben a Git? (`.gitignore`)

Se agregó un archivo [`.gitignore`](.gitignore) en la raíz del proyecto para evitar subir configuraciones privadas, credenciales y archivos generados automáticamente:

| Qué se ignora | Por qué no se sube |
| :--- | :--- |
| **`.env`, `.env.local`, `.env.*.local`** | Contienen las **IPs personales de Tailscale**, tokens secretos (`TOKEN_CLIENTE`) y claves de API (`DEEPSEEK_API_KEY`). Cada persona debe tener su propio `.env`. |
| **`__pycache__/`, `*.pyc`, `.venv/`, `venv/`** | Archivos compilados y entornos virtuales de Python propios de cada máquina. |
| **`node_modules/`, `dist/`** | Dependencias pesadas de React/Vite y compilados de producción (se regeneran con `npm install` y `npm run build`). |
| **`*.log`, `Cortana_Server/logs/*.log`** | Registros de ejecución y errores locales del servidor. |
| **`.vscode/`, `.idea/`, `.DS_Store`, `Thumbs.db`** | Configuraciones de editor y archivos ocultos del sistema operativo. |

> **Nota importante sobre `Cortana_Client/.env`:**
> En el historial actual de Git, `Cortana_Client/.env` ya estaba rastreado antes de crear el `.gitignore`. Para que Git deje de subirlo sin borrarlo de tu computadora, ejecuta una sola vez:
> ```powershell
> git rm --cached Cortana_Client/.env
> ```
> Después haz `git commit -m "Dejar de rastrear .env y agregar .gitignore"`. A partir de ese momento, tus cambios de IP en `.env` quedarán solo en tu PC.

Lo que **SÍ se sube** como plantilla para el equipo son los archivos **`.env.example`** (`Cortana_Client/.env.example` y `Cortana_Server/.env.example`), porque no tienen datos reales.

---

## 2. ¿Dónde y cómo cambiar las IPs?

Como es un proyecto compartido, **nunca cambies las IPs directamente en el código** (`main.py`, `ws_client.py`, etc.). Todo se configura en el archivo **`.env`**, que es el archivo que **NO se sube a Git**.

### A. En el Cliente Windows (`Cortana_Client/.env`)

1. Si no existe el archivo `.env` en `Cortana_Client/`, copia la plantilla:
   ```powershell
   copy Cortana_Client\.env.example Cortana_Client\.env
   ```
2. Abre `Cortana_Client/.env` y modifica únicamente tus datos locales:
   ```env
   # Cambia 100.x.x.x por la IP de Tailscale de TU servidor Debian
   SERVER_WS_URL=ws://100.98.40.104:8765

   # Debe coincidir exactamente con el TOKEN_CLIENTE de tu servidor Debian
   TOKEN_CLIENTE=tu_token_secreto

   # WebSocket local hacia la interfaz React (normalmente no se cambia)
   UI_HOST=127.0.0.1
   UI_PORT=8000
   ```
   * **`SERVER_WS_URL`**: Aquí va la IP de Tailscale de la máquina Debian a la que te conectas (por ejemplo `ws://100.98.40.104:8765`).
   * **`UI_HOST` / `UI_PORT`**: Es la dirección local (`127.0.0.1:8000`) donde `ui_bridge.py` escucha a la interfaz React (`useAliceBridge.js`).

### B. En el Servidor Debian (`Cortana_Server/.env`)

1. En la máquina Debian, copia la plantilla:
   ```bash
   cp Cortana_Server/.env.example Cortana_Server/.env
   ```
2. Edita `Cortana_Server/.env`:
   ```env
   # Switch de IA: "cloud" (DeepSeek) o "local"
   MODO_IA=cloud
   DEEPSEEK_API_KEY=tu_api_key_aqui

   # Red (Tailscale)
   WS_HOST=0.0.0.0
   WS_PORT=8765
   TAILSCALE_IP=100.x.x.x

   # Token compartido con tu cliente Windows
   TOKEN_CLIENTE=tu_token_secreto

   # API interna local en Debian
   LOCAL_API_PORT=8766
   ```
   * **`WS_HOST=0.0.0.0`**: Permite escuchar conexiones entrantes por la interfaz de Tailscale en el puerto `WS_PORT` (`8765`).
   * **`TAILSCALE_IP`**: Tu IP asignada por Tailscale en Debian (la misma que pondrás en `SERVER_WS_URL` del cliente).

---

## 3. Flujo rápido para un compañero nuevo

1. Clonar el repositorio.
2. Copiar `Cortana_Client/.env.example` a `Cortana_Client/.env` y `Cortana_Server/.env.example` a `Cortana_Server/.env`.
3. Colocar su propia IP de Tailscale, token y API key en esos `.env`.
4. Instalar dependencias de Python y de React (`npm install` dentro de `Cortana_Client/views/react_chat`).
5. Hacer `git pull` / `git push` con tranquilidad: sus IPs y claves nunca se subirán ni pisarán las de los demás.
