# PokéSoccer Offline

Edición comunitaria de escritorio de **PokéSoccer**, el mánager de fútbol Pokémon de Barril MC y JPTER78.

## Jugar sin conexión

Los paquetes autónomos llevan el juego y el entorno de ejecución incluidos. Abre la aplicación y elige **Jugar como invitado → Ranura → Carrera de mánager**. Las partidas se guardan en el perfil local de la aplicación.

| Plataforma | Paquetes preparados | Pruebas |
| --- | --- | --- |
| Linux x86-64 | AppImage y Flatpak | Carrera y Formación probadas en AppImage. Instalación y arranque comprobados en Flatpak. |
| Windows x64 | Instalador y ZIP portátil | Instalación y apertura verificadas bajo Wine. Pendiente Windows real. |
| macOS Intel y Apple Silicon | ZIP con aplicación | Arquitecturas y contenido comprobados. Pendientes firma, notarización y prueba en macOS. |

## Requisitos para ordenador

Las cifras de hardware son **orientativas** para PokéSoccer Offline 1.0.0. No se han medido como umbrales de rendimiento en distintos equipos.

| Componente | Mínimo orientativo | Recomendado |
| --- | --- | --- |
| Procesador | 64 bits, 2 núcleos | 64 bits, 4 núcleos |
| Memoria RAM del equipo | 4 GB | 8 GB |
| Gráficos | GPU integrada con aceleración gráfica y controladores actualizados | GPU integrada reciente o dedicada básica |
| Pantalla | 1280 × 720 | 1920 × 1080 |
| Espacio libre | 1 GB para la aplicación y las partidas | 2 GB para mantener margen de instalación y actualización |

- **Windows x64**. Windows 10 u 11. El instalador se comprobó bajo Wine y queda pendiente la prueba en Windows real.
- **Linux x86‑64**. Distribución reciente con entorno gráfico. AppImage puede necesitar FUSE o ejecutarse con `APPIMAGE_EXTRACT_AND_RUN=1`. Flatpak necesita su runtime y puede requerir espacio adicional.
- **macOS**. Ventura 13 o posterior por el requisito de Electron. Descarga el paquete que corresponda a tu procesador, Intel o Apple Silicon. Quedan pendientes las pruebas nativas, la firma y la notarización. [Compatibilidad de Electron](https://www.electronjs.org/docs/latest/breaking-changes/#removed-macos-12-support)

Los paquetes incluyen el entorno de ejecución. La carrera de mánager se juega sin conexión tras la instalación. En un equipo con pocos recursos, abre **F10** y activa **Reducir efectos gráficos**.

## Estado del proyecto

Consulta la [web del proyecto](https://r1b2d1n2-glitch.github.io/pokesocer_port/) y descarga los paquetes en [GitHub Releases v1.0.0](https://github.com/r1b2d1n2-glitch/pokesocer_port/releases/tag/v1.0.0).

## Créditos

Proyecto comunitario gratuito y no oficial. El juego original y sus capturas son de **Barril MC** y **JPTER78**. Pokémon y sus personajes pertenecen a sus respectivos titulares.

[Juego original](https://pokesoccer.com/) · [Barril MC](https://www.youtube.com/@barrilmc) · [JPTER78](https://www.youtube.com/@jpter78)
