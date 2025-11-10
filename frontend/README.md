# MindLytics Frontend (React + Vite)

## Tracking de HubSpot
- Edita `index.html` para incluir el script de tracking justo antes de `</body>`:
```
<script type="text/javascript" id="hs-script-loader" async defer src="https://js.hs-scripts.com/%VITE_HUBSPOT_PORTAL_ID%.js"></script>
```
- Añade `VITE_HUBSPOT_PORTAL_ID=50680355` en `.env` (ya creado) para que Vite reemplace el valor.

## Ejecución local
```
npm install
npm run dev
```

## UI de HubSpot
- `HubspotCard` muestra conteos básicos (contactos, deals, tickets) desde `http://localhost:8000/hubspot/counts`.
- `CRMWindow` lista contactos y permite búsqueda por email usando `http://localhost:8000/hubspot/contacts?q=`.
- Ambos se renderizan en el Dashboard.

## Formularios embebidos (opcional)
- Si `ENABLE_FORMS = yes`, crea un formulario embebido usando el helper y coloca el `formId` real en `Leads.tsx` (ejemplo incluido y comentado).