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

## Bestiario (jefes, secuaces, tus naves y munición)

`bestiario.html` es una página aparte del juego (se abre desde el botón **BESTIARIO · JEFES, SECUACES Y NAVES** del menú principal) que documenta a todos los jefes, secuaces, tus naves y proyectiles:

- **TODOS**: tus naves aparecen una sola vez arriba de todo (sirven para cualquier nivel) y después cada sector tiene su bloque con el jefe arriba y sus secuaces al medio.
- **JEFES / SECUACES / NAVES / MUNICIÓN**: los jefes sueltos, los secuaces agrupados por el jefe de su sector, las tres naves del jugador con sus poderes, súper y niveles, y los proyectiles de todos. Cada ficha tiene datos, ataques o poderes, vista ampliada con zoom, fondos (sector, espacio o cuadriculado para ver la transparencia) y una simulación de vuelo: las criaturas se mueven y disparan como en el juego, y tus naves disparan de verdad con los niveles de arma 1 a 4 y el botón **SÚPER**.
- **PROPUESTAS**: acá aparecen los jefes, secuaces y naves nuevos antes de entrar al juego, también agrupados por sector. Cada propuesta se revisa en grande y en vuelo, y se decide con **APROBAR**, **RECHAZAR** o **SIN REVISAR**. Las decisiones se guardan en el navegador (`localStorage`) y se pueden bajar como `bestiario-decisiones.json`.
- Las propuestas se cargan en `js/bestiary-data.js` con `status: "candidate"` (las instrucciones están al principio del archivo). Cuando se aprueba una, se integra al juego y se cambia a `status: "game"`.

### Tus naves y tu nivel

Las naves y los niveles son independientes: elegís la nave que quieras y el nivel que quieras, y podés pasarte los tres niveles con la misma nave.

| Nave | Niveles | Velocidad | Cadencia | Escudo inicial | Súper |
| --- | --- | --- | --- | --- | --- |
| X-1 Valkyrie | 1, 2 y 3 | 415 | 0,16 s | No | Lanza Orbital |
| G-2 Viper | 1, 2 y 3 | 355 | 0,19 s | Sí | Tormenta EMP (cañón pesado, daño ×1,5) |
| N-3 Nova | 1, 2 y 3 | 390 | 0,145 s | Sí | Lluvia Fotónica |

Elegir el Nivel 2 o el Nivel 3 no cambia la nave: arranca la partida en la oleada 4 o 7 con el arma en nivel 2 o 3, respectivamente, pero con la nave que elegiste.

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
  bestiary-data.js  Fichas de jefes, secuaces, tus naves, munición y propuestas nuevas
  bestiary.js       Lógica del bestiario: tarjetas, ficha, simulación y aprobaciones
assets/
  sprites/          Sprites del juego y manifest.json
  raw/              Hojas de sprites originales (material de origen)
```

El récord se guarda en el navegador con `localStorage`.
