# Planazo

Web app para el móvil que propone planes cerca de ti que no son ir al bar: boleras, escape rooms, karts, rocódromos, museos, miradores, parques y más.

- Busca por GPS o escribiendo una zona.
- Filtra por tipo de plan, distancia, precio aproximado y si es a cubierto o al aire libre.
- Si llueve, enseña primero los planes a cubierto.
- Botón «Sorpréndeme» para elegir un plan al azar.
- Guarda favoritos y planes ya hechos en el propio móvil.

Los sitios salen de [OpenStreetMap](https://www.openstreetmap.org) (Overpass y Nominatim) y el tiempo de [Open-Meteo](https://open-meteo.com). No usa servidor propio ni claves.

## Probar en el ordenador

```
node dev-server.js
```

y abre http://localhost:5173.

## Instalar en el móvil

Abre la web publicada en GitHub Pages y usa «Añadir a pantalla de inicio» (Safari: botón Compartir; Chrome: menú ⋮).
