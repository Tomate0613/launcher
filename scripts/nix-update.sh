#! /usr/bin/env bash

$(nix build .#mc-wrapper.mitmCache.updateScript --print-out-paths)
nix run nixpkgs#nix-update -- tomate-launcher-unwrapped --flake --version=skip
