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

