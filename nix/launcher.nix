{
  pkgs,
  lib,
  unwrapped,
  mc-wrapper,
  runtimeLibs,
  jdks,
  electron,
}:

let
  pname = "tomate-launcher";

  desktopItem = pkgs.makeDesktopItem {
    name = pname;
    exec = "${pname} %U";
    desktopName = "Tomate Launcher";
    icon = "dev.doublekekse.launcher";
    categories = [ "Game" ];
    mimeTypes = [ "x-scheme-handler/tomate-launcher" ];
  };
in
pkgs.stdenvNoCC.mkDerivation {
  inherit pname;
  version = unwrapped.version;

  dontUnpack = true;
  dontBuild = true;

  nativeBuildInputs = [ pkgs.makeWrapper ];

  installPhase = ''
    mkdir -p $out/opt $out/bin
    ln -s ${unwrapped}/opt/TomateLauncher $out/opt/TomateLauncher

    mkdir -p $out/share/applications
    cp ${desktopItem}/share/applications/* $out/share/applications

    mkdir -p $out/share/icons/hicolor/512x512/apps
    cp ${../packages/launcher/assets/icon.png} \
      $out/share/icons/hicolor/512x512/apps/dev.doublekekse.launcher.png

    makeWrapper ${electron}/bin/electron $out/bin/${pname} \
      --prefix PATH : ${
        lib.makeBinPath (
          with pkgs;
          [
            bubblewrap
            xdg-dbus-proxy
          ]
        )
      } \
      --add-flags $out/opt/TomateLauncher/app.asar \
      --add-flags "\''${NIXOS_OZONE_WL:+\''${WAYLAND_DISPLAY:+--ozone-platform-hint=auto --enable-features=WaylandWindowDecorations --enable-wayland-ime=true}}" \
      --set __GL_THREADED_OPTIMIZATIONS 0 \
      --set MC_WRAPPER_PATH ${mc-wrapper}/bin/${mc-wrapper.pname} \
      --set LD_LIBRARY_PATH ${pkgs.addDriverRunpath.driverLink}/lib:${lib.makeLibraryPath (runtimeLibs pkgs)} \
      --set TOMATE_LAUNCHER_JDKS ${lib.makeBinPath jdks} \
      --set ELECTRON_FORCE_IS_PACKAGED 1
  '';
}
