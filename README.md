# Galactic Invaders DX

Juego arcade de naves hecho con HTML, CSS y JavaScript puro (Canvas 2D), sin dependencias ni paso de compilación.

## Cómo jugarlo

Abrí `index.html` en el navegador, o levantá un servidor local en la carpeta:

```bash
python -m http.server 8000
```

y entrá a `http://localhost:8000`.

## Controles

| Acción | Teclado |
| --- | --- |
| Mover | Flechas ← → o `A` / `D` |
| Disparar | `Espacio` |
| Súper al cargar | `Espacio` / `Num 0` |
| Auto-disparo | `F` |
| Música | `N` |
| Silenciar | `M` |
| Pausa | `P` / `Esc` |

En celular o tablet hay botones táctiles y también se puede arrastrar el dedo sobre la pantalla para mover la nave.

## Sectores y jefes

Cada 3 oleadas aparece un jefe y el escenario cambia de sector (se repiten cada 9 oleadas):

| Oleada | Sector | Jefe |
| --- | --- | --- |
| 3, 12, ... | 1 · Invasión Clásica | Nave Nodriza |
| 6, 15, ... | 2 · Nebulosa Xeno | Leviatán Xeno |
| 9, 18, ... | 3 · Osario Estelar | Cráneo Titán y sus secuaces (calaveras, huesos y segadores) |

## Bestiario (revisión de jefes y secuaces)

`bestiario.html` es una página aparte del juego (se abre desde el botón **BESTIARIO · JEFES Y SECUACES** del menú principal) que documenta a todos los jefes, secuaces y proyectiles:

- **TODOS**: cada jefe aparece en su propio bloque junto con sus secuaces, separados por sector (jefe arriba, secuaces abajo).
- **JEFES / SECUACES / MUNICIÓN**: los jefes sueltos, los secuaces agrupados por el jefe de su sector, y los proyectiles de cada uno. Cada ficha tiene datos, ataques, vista ampliada con zoom, fondos (sector, espacio o cuadriculado para ver la transparencia) y una simulación de vuelo donde la criatura se mueve y dispara como en el juego.
- **PROPUESTAS**: acá aparecen los jefes y secuaces nuevos antes de entrar al juego, también agrupados por sector (jefe y secuaces). Cada propuesta se revisa en grande y en vuelo, y se decide con **APROBAR**, **RECHAZAR** o **SIN REVISAR**. Las decisiones se guardan en el navegador (`localStorage`) y se pueden bajar como `bestiario-decisiones.json`.
- Las propuestas se cargan en `js/bestiary-data.js` con `status: "candidate"` (las instrucciones están al principio del archivo). Cuando se aprueba una, se integra al juego y se cambia a `status: "game"`.

## Estructura

```
index.html          Pantalla y overlays del juego
styles.css          Estilos del marco arcade
bestiario.html      Página del bestiario (documentación y revisión de criaturas)
bestiario.css       Estilos del bestiario
js/
  assets.js         Carga de sprites y hoja de manifiesto
  audio.js          Música y efectos de sonido
  game.js           Lógica del juego: naves, oleadas, jefes, puntajes
  bestiary-data.js  Fichas de jefes, secuaces, munición y propuestas nuevas
  bestiary.js       Lógica del bestiario: tarjetas, ficha, simulación y aprobaciones
assets/
  sprites/          Sprites del juego y manifest.json
  raw/              Hojas de sprites originales (material de origen)
```

El récord se guarda en el navegador con `localStorage`.
