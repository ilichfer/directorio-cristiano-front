<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/b0797de1-c069-4a82-b332-a01118290e74

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
# directorio-cristiano-front

## Login con Google

El botón "Continuar con Google" del login usa la vía real solo si `VITE_GOOGLE_CLIENT_ID`
está definido (ver `.env.example`); si está vacío, muestra una vía de demostración rotulada
como tal. Instrucciones para crear el Client ID en Google Cloud Console y activar el login
real: ver `../directorio-cristiano-backend/README.md` y
`../specs/001-redesign-google-login/quickstart.md`.


## Perfiles y moderación

Pantallas agregadas en `../specs/002-dual-profiles-approval/`:

- **Selector de modos** (header): una cuenta de cliente ve "Quiero publicar mi negocio", que abre
  el acuerdo de honestidad (`EntrepreneurAgreementModal`). Al aceptarlo, el header muestra el
  selector "Explorar / Mi negocio" para cambiar de modo sin volver a iniciar sesión.
- **Mi negocio** (`EntrepreneurDashboard` + `BusinessEditor`): lista de los negocios propios con
  su estado (Borrador, En revisión, Publicado, Pausado, Suspendido). Desde el editor se guarda el
  borrador, se envía a revisión, se cancela una solicitud pendiente y se pausa o reanuda. Avisa
  cuando hay cambios en revisión, muestra el motivo de un rechazo y, si el negocio está
  suspendido, el motivo y el formulario en solo lectura.
- **Moderación** (solo cuentas moderadoras, opción "Moderación" del selector del header):
  - `ModerationInbox`: pestaña "Pendientes", de la más antigua a la más nueva, destacando las que
    llevan 3 días o más; pestaña "Suspendidos", con el motivo y el botón "Reactivar".
  - `ChangeRequestReview`: antes y después lado a lado, "Aprobar" o "Rechazar" con motivo
    obligatorio, e historial de moderación del negocio.
  - En el detalle de un negocio publicado, el moderador ve "Suspender negocio" (pide motivo).

Para designar una cuenta moderadora, ver `../directorio-cristiano-backend/README.md`.

## Solicitudes de servicio

Pantallas de `../specs/003-service-requests/`:

- **Entrar / registrarse** (`AuthModal`): solo correo y contraseña. El paso 2 del registro pide
  teléfono, zona y dirección (`ContactFields`, compartido con "Mis datos" y el formulario de pedido).
- **Menú de cuenta** (header): "Mis solicitudes", "Mis datos" (`ContactDataModal`) y "Cerrar sesión".
- **Pedir un servicio** (`ServiceRequestModal`): desde la ficha de una tienda; si falta teléfono o
  zona, se piden ahí mismo. Sin sesión, pide entrar y vuelve al formulario.
- **Mis solicitudes** (`MyServiceRequests`): estado de cada pedido con su recorrido
  (Enviada → Aceptada → Completada), motivo de rechazo y opción de cancelar si sigue nueva.
- **Pedidos de mi tienda** (`BusinessRequestsInbox`): desde "Mi negocio", con contador de nuevos;
  aceptar, rechazar con motivo y marcar como completado.
