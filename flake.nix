{
  description = "Tomate Launcher";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs/nixos-unstable";
  };

  outputs =
    {
      nixpkgs,
      self,
    }:

    let
      inherit (nixpkgs) lib;
      systems = lib.systems.flakeExposed;

      forAllSystems = lib.genAttrs systems;

      nixpkgsFor = forAllSystems (system: nixpkgs.legacyPackages.${system});

      runtimeLibs =
        pkgs: with pkgs; [
          (lib.getLib stdenv.cc.cc)
          ## native versions
          glfw3-minecraft
          openal

          ## openal
          # alsa-lib TODO
          libjack2
          libpulseaudio
          pipewire

          ## glfw
          libGL
          libx11
          libxcursor
          libxext
          libxrandr
          libxxf86vm
          libdecor

          flite # Text to speech (Otherwise minecraft will log an error every time it launches)

          udev # oshi

          vulkan-loader # VulkanMod's lwjgl

          ocl-icd # OpenCL for c2me

          gamemode
        ];
    in
    {
      devShells = forAllSystems (
        system:
        let
          pkgs = nixpkgsFor.${system};
        in
        {
          default = pkgs.mkShell {
            packages = with pkgs; [
              nodejs
              pnpm_12
              bubblewrap
              xdg-dbus-proxy

              pciutils
              xrandr
              mesa-demos
            ];

            buildInputs = with pkgs; [
              pkg-config
              gtk4
              json-glib

              (libseccomp.overrideAttrs (old: {
                dontDisableStatic = true;
                doCheck = false;
              }))
            ];

            env = {
              TOMATE_LAUNCHER_JDKS = lib.makeBinPath (
                with pkgs;
                [
                  jdk21
                  jdk25
                ]
              );

              __GL_THREADED_OPTIMIZATIONS = 0;
              LD_LIBRARY_PATH = "${pkgs.addDriverRunpath.driverLink}/lib:${lib.makeLibraryPath (runtimeLibs pkgs)}";
              LIBSECCOMP_LIB_PATH = lib.makeLibraryPath (
                with pkgs;
                [
                  (libseccomp.overrideAttrs (old: {
                    dontDisableStatic = true;
                    doCheck = false;
                  }))
                ]
              );
            };
          };
        }

      );

      packages = forAllSystems (
        system:
        let
          pkgs = import nixpkgs {
            inherit system;
          };
          lib = pkgs.lib;
          electron = pkgs.electron_45;
        in
        rec {
          default = tomate-launcher;

          tomate-launcher-unwrapped = pkgs.callPackage ./nix/launcher-unwrapped.nix {
            inherit electron;
          };

          tomate-launcher = pkgs.callPackage ./nix/launcher.nix {
            unwrapped = tomate-launcher-unwrapped;
            inherit mc-wrapper runtimeLibs electron;

            jdks = with pkgs; [
              jdk21
              jdk25
            ];
          };

          mc-wrapper =
            let
              cargoLock = lib.fromTOML (lib.readFile ./packages/launcher/mc-wrapper/Cargo.lock);

              cargoToml = lib.fromTOML (lib.readFile ./packages/launcher/mc-wrapper/Cargo.toml);

              sandboxPackage = lib.findFirst (
                package: package.name == "modrinth-sandbox"
              ) (throw "modrinth-sandbox not found in Cargo.lock") cargoLock.package;

              sandboxRevision = lib.last (lib.splitString "#" sandboxPackage.source);

              modrinthHash = "sha256-6SZo1TZKs5fn4G9G+EWB8KUF/OjZCKCgDtZ1vFlVQUg=";

              modrinthCode = pkgs.fetchFromGitHub {
                owner = "modrinth";
                repo = "code";
                rev = sandboxRevision;
                hash = modrinthHash;
              };

            in
            pkgs.rustPlatform.buildRustPackage (finalAttrs: {
              pname = cargoToml.package.name;
              version = cargoToml.package.version;

              nativeBuildInputs = with pkgs; [
                pkg-config
                gradle_9
              ];

              buildInputs = with pkgs; [
                dbus
                libseccomp
                zstd
                openssl
                aws-lc
                jdk25
              ];

              src = ./packages/launcher/mc-wrapper;

              mitmCache = pkgs.gradle.fetchDeps {
                inherit (finalAttrs) pname;
                data = ./nix/mc-wrapper-gradle-deps.json;
                pkg = mc-wrapper;
              };

              gradleUpdateScript = ''
                runHook preBuild
                runHook preGradleUpdate

                cp -r ${modrinthCode} modrinth-code
                chmod -R u+w modrinth-code

                cd modrinth-code/packages/modrinth-sandbox/agent
                gradle nixDownloadDeps

                runHook postGradleUpdate
              '';

              gradleFlags = [
                "-Dfile.encoding=utf-8"
                "--no-configuration-cache"
              ];

              dontUseGradleBuild = true;
              dontUseGradleCheck = true;

              __darwinAllowLocalNetworking = true;

              cargoLock = {
                lockFile = ./packages/launcher/mc-wrapper/Cargo.lock;

                outputHashes = {
                  "modrinth-sandbox-0.1.0" = modrinthHash;
                };
              };
            });
        }
      );

      overlays.default = final: prev: {
        tomate-launcher = self.packages.${final.stdenv.hostPlatform.system}.default;
      };
    };
}
