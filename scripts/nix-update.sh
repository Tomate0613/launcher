#! /usr/bin/env bash

$(nix build .#mc-wrapper.mitmCache.updateScript --print-out-paths)
