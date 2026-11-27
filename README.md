# Planazo

Web app para el móvil que te propone planes que te molan, cerca de ti, y que no son ir al bar: karts, rutas de senderismo, picos, cascadas, vías ferratas, paintball, kayak y más.

- Marcas lo que te mola y solo te propone eso. También te sugiere planes parecidos.
- «Dame un plan» elige uno al azar. Tira más hacia los tipos de plan que guardas y haces.
- Busca por GPS o escribiendo una zona, hasta 10, 25 o 50 km.
- Las rutas tienen su longitud, un botón para ir al inicio y un enlace al mapa de la ruta.
- «No me mola» quita un sitio para que no vuelva a salir.
- Enseña el tiempo de ahora y el del finde. Si llueve, propone primero los planes a cubierto.
- Guarda favoritos y planes ya hechos en el propio móvil.

Los sitios salen de [OpenStreetMap](https://www.openstreetmap.org) (Overpass y Nominatim), las rutas de [Waymarked Trails](https://hiking.waymarkedtrails.org) y el tiempo de [Open-Meteo](https://open-meteo.com). No usa servidor propio ni claves.

## Probar en el ordenador

```
node dev-server.js
```

y abre http://localhost:5173.

## Instalar en el móvil

Abre https://raikmijr2.github.io/planazo/ y usa «Añadir a pantalla de inicio» (Safari: botón Compartir; Chrome: menú ⋮).
