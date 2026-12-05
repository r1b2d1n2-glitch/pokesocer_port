# Edición de escritorio autónoma

Este directorio contiene la aplicación Electron que abre el juego local en un perfil persistente. El código de la ventana deshabilita la integración con Node y bloquea solicitudes a servicios externos en la sesión del juego.

Para preparar una compilación, coloca el contenido de una copia autorizada del ZIP en `desktop/bundle/`. El archivo debe quedar en `desktop/bundle/index.html`. La carpeta `bundle/` está excluida del repositorio. Al empaquetar, Electron Builder incluye esa carpeta como recurso de la aplicación, por lo que quien instale el producto final no tiene que aportar su propio ZIP.

Desde este directorio:

```sh
pnpm install --frozen-lockfile
pnpm exec electron-builder --linux AppImage --x64 --publish never -c.npmRebuild=false
```

Para el instalador Windows, ejecuta el empaquetador en Windows con `--win nsis portable --x64`. Para DMG, usa macOS con `--mac dmg --arm64` para Apple Silicon o `--mac dmg --x64` para Intel. Revisa los requisitos de firma antes de publicar los binarios.

Los formatos ya preparados localmente se describen en el README de la raíz. Los flujos heredados de `.github/workflows/build.yml` crean el lanzador de importación de Python, no la edición autónoma.

## Ajustes de pantalla y sonido

Pulsa **F10** para abrir los modos de pantalla, el zoom, los efectos y el silencio. **F11** alterna entre ventana y pantalla completa. El modo sin bordes se aplica al volver a abrir la aplicación para evitar interrumpir una partida en curso.

Las preferencias se guardan en `display-settings.json` dentro del perfil local de Electron. El modo de efectos reducidos desactiva animaciones decorativas y algunos filtros y sombras. La simulación, la calidad de las imágenes y la cadencia del motor original se mantienen.
