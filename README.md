# Secretaria de eventos — cartero de WhatsApp

Servidor que conecta el número alternativo de WhatsApp de Tomi (Baileys, vinculado como dispositivo) y hace de cartero:

- Guarda en una bandeja los mensajes que Tomi le escribe y le contesta un acuse de recibo.
- Manda por WhatsApp a Tomi lo que le pida la secretaria (Claude, con tareas programadas en claude.ai).
- Si están `FIRE_URL` y `FIRE_TOKEN`, despierta a la secretaria apenas llega algo (disparador por API de la tarea), en vez de esperar a la revisión programada.

El prompt de la tarea de la secretaria está en `prompts/secretaria-whatsapp.md`. El vigía de Beeper que corre en la Mac de Tomi está en `mac/`.

No usa ninguna API de IA paga. Corre en Railway con un volumen en `/data`.

## Variables de entorno

| Variable | Qué es |
|---|---|
| `OWNER_NUMBER` | Número principal de Tomi, solo dígitos con código de país (ej. `59899123456`). Solo se aceptan mensajes de ese número. |
| `ADMIN_SECRET` | Clave requerida en todas las rutas (`?key=`) |
| `DATA_DIR` | `/data` |
| `TZ` | `America/Montevideo` |
| `ACK_TEXT` | Opcional: texto del acuse de recibo |
| `FIRE_URL` | Fire URL del disparador por API de la tarea "Secretaria de eventos: revisar WhatsApp" |
| `FIRE_TOKEN` | Token de ese disparador (`sk-ant-oat01-...`) |
| `FIRE_DEBOUNCE_MS` | Opcional: espera desde el último mensaje antes de despertarla (por defecto 20000) |
| `FIRE_MAX_POR_HORA` | Opcional: máximo de disparos por hora (por defecto 20; la tarea acepta 30) |

## Rutas (GET o POST, todas con `?key=ADMIN_SECRET`)

- `/qr` QR para vincular el número alternativo
- `/inbox` mensajes nuevos de Tomi (los marca como leídos; `&peek=1` para no marcarlos)
- `/history` últimos 30 mensajes de la conversación
- `/send?text=...` manda un WhatsApp a Tomi
- `/setloc?lat=..&lon=..&name=..` guarda la ubicación (la usa el Atajo del iPhone)
- `POST /evento` con JSON `{texto, motivo}` agrega una novedad a la clave `in` y despierta a la secretaria (lo usa el vigía de la Mac)

## Ubicación desde el iPhone (Atajos)

Atajos → Automatización → Nueva → *Hora del día* (por ejemplo cada hora, o al llegar/salir de lugares) → Ejecutar inmediatamente. Acciones:

1. *Obtener ubicación actual*
2. *Obtener contenido de URL*: `https://secretaria-production-3212.up.railway.app/setloc?key=ADMIN_SECRET&lat=[Latitud]&lon=[Longitud]&name=[Ciudad]` (Latitud, Longitud y Ciudad son variables de la ubicación del paso 1)

## Vigía de la Mac (`mac/`)

Mira Beeper Desktop (WhatsApp principal, Instagram, LinkedIn, Facebook). Cuando alguien escribe por primera vez a Tomi, se lo pasa al bot (`/evento`) para que la secretaria arme el borrador. Cuando Tomi aprueba un borrador, la secretaria lo deja en la clave `mac:out` y el vigía lo manda por Beeper. No usa IA.

Instalación: en Beeper Desktop, Settings → Developers → activar la Desktop API y crear un token. Después `bash mac/instalar.sh`, completar `~/.tomisalerti/secretaria/config.json` y correrlo otra vez. Log en `~/Library/Logs/tomisalerti-secretaria-vigia.log`.
