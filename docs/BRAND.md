# Marca y diseño

> Última actualización: 2026-12-09 · implementación en [frontend/](../frontend)

## 1. Concepto

**Café Cantante** toma su nombre de los *cafés cantantes* del siglo XIX, donde el flamenco se profesionalizó. La marca
mezcla dos mundos a propósito:

- **Tradicional andaluza**: albero, azulejo sevillano, arco de herradura, didona de cartel de feria, morado de Semana Santa.
- **Juvenil e innovadora**: bloques de color planos, bordes gruesos y sombras duras tipo *sticker*, tarjetas ligeramente giradas, cinta de palos en movimiento, buscador con sugerencias y tipografía variable.

Sin eslóganes: la portada solo dice «Letras de flamenco» y ofrece el buscador. Voz sobria, **sin folclorismo**: se evitan a propósito los tópicos visuales (lunares, volantes, abanicos, guitarras con rosa…) y se prefiere la referencia arquitectónica y tipográfica.

## 2. Investigación (resumen honesto)

Se consultaron fuentes públicas sobre la cartelería de la Bienal de Flamenco de Sevilla, la Semana Santa y la Feria de Abril.
**No existe un manual de identidad público ni un nombre de fuente oficial** en ninguna de ellas; lo que sigue son
rasgos observados, no tipografías confirmadas.

| Referencia | Rasgo útil para la marca |
|---|---|
| Bienal de Flamenco 2002 (cartel de Juan Suárez) | La tipografía es la protagonista: negra, sencilla, rota por un solo gesto. → titulares enormes y contundentes |
| Bienal 2024 (Barceló) y 2026 (Morenatti, Aurora Vargas) | Cartel de autor, mezcla de arte y fotografía; tipografía que combina rasgos clásicos y contemporáneos → serif de contraste + sans moderna |
| Fiestas de Primavera 2026 (tipografía de Álex Rojas) | Recupera la cartelería de la primera mitad del siglo XX con pictogramas florales → didona/slab de cartel y ornamento |
| Cartel Fiestas de Primavera 2023 | Tipografía inspirada en carteles antiguos y el color **albero** → el albero como color de marca |
| Carteles de Feria históricos (1889, 1928, 1949-52) | Tintas planas, papel crema, letras de gran tamaño → fondo «cal»/papel y bloques de color |
| Semana Santa (cartelería cofrade) | Sobriedad y morado/negro como contrapunto serio → **nazareno** para letras y detalle |

Fuentes: [Catálogo de carteles de la Bienal (ICAS)](https://icas.sevilla.org/ficheros/catalogo-carteles-bienal-de-flamenco.pdf) ·
[El cartel de la Bienal 2026 (Vida Flamenca)](https://vidaflamenca.org/el-cartel-de-morenatti-para-la-bienal-de-flamenco-2026-en-sevilla/) ·
[Cartel Bienal 2024 (El Debate)](https://www.eldebate.com/cultura/20240117/presentado-cartel-bienal-flamenco-realizado-artista-miquel-barcelo_167646.html) ·
[Cartel Fiestas de Primavera 2026](https://planomato.com/es/sevilla/p/presentacion-cartel-fiestas-primavera-sevilla-2026) ·
[Cartel Fiestas de Primavera 2023](https://blogsaverroes.juntadeandalucia.es/centroadultospalmete/files/2023/07/CARTEL-FIESTAS-PRIMAVERA-2023.pdf) ·
[Carteles de Feria de Abril (Google Arts & Culture)](https://artsandculture.google.com/asset/poster-for-the-spring-festival-in-seville-1928/igG2VScPiN0QVw) ·
[Cartelistas de las fiestas de Sevilla (El Español)](https://elespanol.com/sevilla/20250215/cartelistas-fiestas-sevilla-sobreproduccion-intrusismo-aficionados/923657897_0.html).

## 3. Tipografía

Tres familias libres (SIL OFL), **autoalojadas** con `@fontsource` (sin CDN: más privacidad, funcionan offline y en una futura app):

| Rol | Familia | Por qué |
|---|---|---|
| Display (titulares, logotipo, cifras) | **Abril Fatface** | Didona de cartel con altísimo contraste: evoca los carteles de feria y la Bienal; el nombre ya es un guiño a la Feria de *Abril* |
| Interfaz y texto | **Bricolage Grotesque** (variable) | Grotesca contemporánea con carácter, juvenil y muy legible en móvil |
| Letras de las canciones | **Fraunces** (variable, cursiva) | Serif «de libro» cálido, buena para leer versos en pantallas pequeñas |

Escala: titulares 3,4–8 rem en cartel; cuerpo ≥ 16 px; las letras se leen a 20 px por defecto con control A−/A+ (18–30 px).

## 4. Color

| Token | Hex | Inspiración | Uso |
|---|---|---|---|
| `clavel` | `#D5213A` | Clavel, lunares, Feria | Color de marca, acciones principales |
| `albero` | `#EDB84A` | Albero del Real de la Feria | Acento, resaltados, avatar de artistas |
| `cal` | `#FBF4E6` | Pared encalada, papel de cartel | Fondo base |
| `tinta` | `#17120F` | Rotulación negra de la Bienal | Texto, bordes, sombras |
| `azulejo` | `#1E48B8` | Azulejería sevillana | Secciones frías, cifras, foco de teclado |
| `nazareno` | `#3A1D4D` | Morado cofrade | Detalle de lectura (cabecera de la letra) |
| `oliva` | `#2F7D4F` | Verde de la bandera andaluza | Confirmaciones |

Contraste: texto `tinta` sobre `cal` ≈ 17:1; `cal` sobre `clavel` ≈ 4,6:1 (AA para texto grande/negrita, usado en botones y titulares).

## 5. Logotipo

[frontend/src/components/Logo.tsx](../frontend/src/components/Logo.tsx) · [favicon.svg](../frontend/public/favicon.svg)

- **Símbolo**: arco de herradura (clavel) que enmarca un escenario oscuro con un foco (albero) y una línea ondulada (la voz). Funciona a 16 px.
- **Logotipo**: «CAFÉ» en versales con tracking amplio sobre «Cantante» en Abril Fatface.
- Versión invertida (sobre `tinta`) para el pie. Espacio de respeto: la altura del foco.

## 6. Recursos gráficos

- **Arcos de herradura** (`ArchPattern`): cabecera de la portada. Arcos concéntricos en línea fina sobre fondo `tinta` que desembocan en el símbolo de la marca (escenario oscuro con foco). Sustituyó a los lunares de la primera versión (2026-12-09, por tópicos).
- **Lacería** (`.bg-laceria`): azulejo geométrico muy sutil en las cifras y la cabecera de Artistas.
- **Cinta de palos** (`Ticker`): marquesina decorativa; se detiene con `prefers-reduced-motion`.
- **Sticker**: borde de 2 px `tinta` + sombra dura (`shadow-sticker`); los botones se «hunden» al pulsarlos.
- Cada palo tiene un color estable derivado de su slug (`lib/tone.ts`).

## 7. Móvil primero

- Barra de pestañas inferior (Inicio · Letras · Artistas · Palos) con objetivos táctiles ≥ 44 px y `safe-area-inset-bottom`; en escritorio pasa a navegación superior.
- `viewport-fit=cover`, `theme-color`, `manifest.webmanifest` (instalable como «app» en la pantalla de inicio) e icono SVG.
- Carruseles con *scroll snap* para artistas y chips de palo; «Cargar más» en lugar de paginación numérica.
- En desarrollo el navegador llama a `/api` en su propio origen y Vite reenvía al backend, de modo que **el móvil en la misma red** abre `http://<IP-del-equipo>:5173` sin configurar nada.
- Accesibilidad: enlace «Saltar al contenido», foco visible, un único enlace por tarjeta, `aria-current`, `aria-live` en resultados, `prefers-reduced-motion`.

## Icono, cabecera y favicon

Activos en `frontend/public/brand/`: `icono.svg` (símbolo del logo; la silueta es transparente y deja ver el fondo, **clavel**), `cabecera.svg` (disponible, sin uso en la web desde la segunda versión de la portada) y `favicon.svg` (en `public/`, con fondo clavel).
La portada compone un único motivo, `HeroArch`: un arco polilobulado del Alcázar de Sevilla (marco albero y un arco fino exterior) como ventana a una lacería de estrellas de ocho puntas del Patio de las Doncellas (nazareno, azulejo y albero sobre cal, con estrellitas clavel). Silueta y dibujo son fieles al original; los colores, de la paleta de marca. Los lunares del pañuelo del icono son parte de la ilustración y se aceptan; no se usan como motivo de fondo.

## Formas de palo

Cada **familia de palos** tiene una forma geométrica (viewBox 64×64, trazo tinta de 3 px, esquinas redondeadas) y un color fijo, de modo que el palo se reconoce de un vistazo:
soleá → herradura · bulerías → estrella de 8 · siguiriyas → rombo · fandangos → flor · tientos → cuadrado · tangos → hexágono · alegrías → sol · malagueñas → gota ·
cartageneras → escudo · tarantos → triángulo · martinetes → octógono · saetas → cruz · peteneras → luna · granaínas → trébol · farrucas → pentágono ·
sevillanas → estrella de 6 · rumbas → pastilla · otros → círculo.
Las variantes (p. ej. «bulería por soleá») se resuelven por palabra del slug en `lib/palo-shapes.ts`. El **avatar de artista** usa la forma del palo que más canta (suma de variantes; «otros» solo si no hay nada más).
