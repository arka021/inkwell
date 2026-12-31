#!/usr/bin/env bash
# Builds and starts the live site. Run it again after every update.
. "$(dirname "$0")/common.sh"
compose up -d --build --wait
compose ps
