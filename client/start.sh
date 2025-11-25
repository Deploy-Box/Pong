#!/bin/sh

# Substitute environment variables in index.html
sed -i "s|\${SOCKET_SERVER_URL}|${SOCKET_SERVER_URL:-}|g" index.html
sed -i "s|\${SERVER_PORT}|${SERVER_PORT:-8080}|g" index.html

# Start the web server
exec npm start
