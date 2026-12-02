#!/bin/sh
exec /usr/bin/chromium --disable-gpu --disable-gpu-rasterization --disable-lcd-text "$@"
