#!/bin/bash
set -e

# Start Python API service
echo "Starting Python API on port 8000..."
cd /home/z/my-project/mini-services/api-service
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 &
PYTHON_PID=$!

# Wait for Python API to be ready
for i in $(seq 1 15); do
    if curl -sf http://localhost:8000/health > /dev/null 2>&1; then
        echo "Python API is ready!"
        break
    fi
    sleep 1
done

# Start Next.js dev server
echo "Starting Next.js on port 3000..."
cd /home/z/my-project
next dev -p 3000 &
NEXT_PID=$!

# Wait for either process to exit
wait -n $PYTHON_PID $NEXT_PID 2>/dev/null || true
