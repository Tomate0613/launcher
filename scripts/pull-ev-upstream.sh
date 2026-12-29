#! /usr/bin/env bash

git fetch electron-vite-upstream

git subtree pull --prefix=packages/electron-vite \
  electron-vite-upstream master
