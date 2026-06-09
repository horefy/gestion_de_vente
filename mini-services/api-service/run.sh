#!/bin/bash
cd /home/z/my-project/mini-services/api-service
while true; do
    echo "Starting Django (uvicorn) on port 3030..."
    python3 -m uvicorn marketplace.asgi:application --host 0.0.0.0 --port 3030 --workers 1
    echo "Django crashed, restarting in 2s..."
    sleep 2
done
