#!/bin/bash
# Kill any existing processes
pkill -f "uvicorn" 2>/dev/null || true
pkill -f "next-server" 2>/dev/null || true
sleep 2

# Start Python API
cd /home/z/my-project/mini-services/api-service
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --workers 1 &
echo "Python API PID: $!"

# Wait for Python API to be ready
for i in {1..10}; do
    if curl -sf http://localhost:8000/health > /dev/null 2>&1; then
        echo "Python API is ready!"
        break
    fi
    sleep 1
done

# Start Next.js
cd /home/z/my-project
exec bun run dev
