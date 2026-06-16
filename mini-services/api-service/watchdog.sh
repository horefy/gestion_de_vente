#!/bin/bash
while true; do
    cd /home/z/my-project/mini-services/api-service
    python3 -m uvicorn main:app --host 0.0.0.0 --port 8000
    echo "Python API crashed, restarting in 2 seconds..."
    sleep 2
done
