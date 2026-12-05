# PokéSoccer Offline para Android

La aplicación usa el WebView del sistema para servir contenido incluido en el APK desde un origen local HTTPS. El manifiesto no solicita permiso de internet. Las partidas se guardan dentro del perfil del WebView. La versión 1.0 añade un diseño específico para pantallas horizontales de poca altura, con controles de partido compactos y diálogos desplazables.

Para compilar se requiere Java 21, Android SDK Platform 35, Android Build Tools 35.0.0, Python 3 y una copia autorizada del juego descomprimida en una carpeta que contenga `index.html`. La clave y la contraseña de firma deben estar fuera del repositorio. Usa la misma clave para actualizar instalaciones existentes.

```sh
export JAVA_HOME=/ruta/jdk-21
export ANDROID_SDK_ROOT=/ruta/android-sdk
export ANDROID_KEYSTORE=/ruta/clave.p12
export ANDROID_KEYSTORE_PASS_FILE=/ruta/archivo-de-contrasena
./android/build.sh /ruta/juego-extraido /ruta/PokeSoccer.apk
```

El mínimo declarado es Android 8.0. La primera verificación del ajuste de orientación en un dispositivo queda pendiente.
