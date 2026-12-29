{
  pkgs,
  lib,
  electron,
}:
let
  manifest = lib.fromJSON (lib.readFile ../packages/launcher/package.json);
  pname = manifest.name;
  version = manifest.version;

  pnpm = pkgs.pnpm_12;
in
pkgs.stdenv.mkDerivation (finalAttrs: {
  inherit pname;
  inherit version;
  src = ../.;

  env = {
    ELECTRON_SKIP_BINARY_DOWNLOAD = "1";
  };

  nativeBuildInputs = with pkgs; [
    nodejs
    pnpm
    pnpmConfigHook
    makeWrapper
  ];

  pnpmDeps = pkgs.fetchPnpmDeps {
    inherit (finalAttrs) pname version src;
    inherit pnpm;
    fetcherVersion = 5;
    hash = "sha256-jZduca/xv/SlXRylWVsVVj/vJCEfFkNXPFwk+jwuGZo=";
  };

  preBuild =
    lib.optionalString pkgs.stdenv.hostPlatform.isDarwin ''
      cp -r ${electron.dist}/Electron.app .
      chmod -R u+w Electron.app
    ''
    + lib.optionalString pkgs.stdenv.hostPlatform.isLinux ''
      cp -r ${electron.dist} electron-dist
      chmod -R u+w electron-dist
    '';

  buildPhase = ''
    runHook preBuild

    pnpm build
    pnpm --filter tomate-launcher exec electron-builder \
      --dir \
      -c.electronDist=${if pkgs.stdenv.hostPlatform.isDarwin then "../.." else "../../electron-dist"} \
      -c.electronVersion=${electron.version}

    runHook postBuild
  '';

  # installPhase = ''
  #   mkdir -p $out/opt
  #   mv dist/*unpacked/resources $out/opt/TomateLauncher
  #
  #   mkdir -p $out/share/applications
  #   cp ${desktopItem}/share/applications/* $out/share/applications
  #
  #   mkdir -p $out/share/icons/hicolor/512x512/apps
  #   cp assets/icon.png $out/share/icons/hicolor/512x512/apps/dev.doublekekse.launcher.png
  # '';

  installPhase = ''
    mkdir -p $out/opt/TomateLauncher
    mv packages/launcher/dist/*unpacked/resources/* $out/opt/TomateLauncher/
  '';

  # postFixup = lib.optionalString pkgs.stdenv.hostPlatform.isLinux ''
  #   makeWrapper ${electron}/bin/electron $out/bin/tomate-launcher \
  #     --prefix PATH : ${
  #       lib.makeBinPath (
  #         with pkgs;
  #         [
  #           bubblewrap
  #           xdg-dbus-proxy
  #         ]
  #       )
  #     } \
  #     --add-flags $out/opt/TomateLauncher/app.asar \
  #     --add-flags "\''${NIXOS_OZONE_WL:+\''${WAYLAND_DISPLAY:+--ozone-platform-hint=auto --enable-features=WaylandWindowDecorations --enable-wayland-ime=true}}" \
  #     --set __GL_THREADED_OPTIMIZATIONS 0 \
  #     --set MC_WRAPPER_PATH ${mc-wrapper}/bin/${mc-wrapper.pname} \
  #     --set LD_LIBRARY_PATH ${pkgs.addDriverRunpath.driverLink}/lib:${lib.makeLibraryPath (runtimeLibs pkgs)} \
  #     --set TOMATE_LAUNCHER_JDKS ${lib.makeBinPath jdks} \
  #     --set ELECTRON_FORCE_IS_PACKAGED 1 \
  # '';

  passthru = {
    inherit (finalAttrs) pnpmDeps;
    updateScript = pkgs.nix-update-script { };
  };
})
