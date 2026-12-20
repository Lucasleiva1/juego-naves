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

## Estructura

```
index.html          Pantalla y overlays del juego
styles.css          Estilos del marco arcade
js/
  assets.js         Carga de sprites y hoja de manifiesto
  audio.js          Música y efectos de sonido
  game.js           Lógica del juego: naves, oleadas, jefes, puntajes
assets/
  sprites/          Sprites del juego y manifest.json
  raw/              Hojas de sprites originales (material de origen)
```

El récord se guarda en el navegador con `localStorage`.
