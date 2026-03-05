#!/bin/bash
# TKCreator - Development Environment Initialization Script
# 开发环境初始化脚本

set -e

echo "🚀 TKCreator Development Environment Initializer"
echo "================================================"
echo ""

# Check current directory
CURRENT_DIR=$(pwd)
echo "📍 Current directory: $CURRENT_DIR"

# Check if we're in the right directory
if [[ "$CURRENT_DIR" != *"tiktok"* ]]; then
    echo "⚠️  Warning: Not in tiktok directory. Please run from /Users/binggan/Documents/tiktok"
    exit 1
fi

PROJECT_ROOT="/Users/binggan/Documents/tiktok"
cd "$PROJECT_ROOT"

# ============================================
# Frontend Setup
# ============================================
echo ""
echo "📦 Setting up Frontend (TKCreator-web)..."
echo "-------------------------------------------"

if [ -d "$PROJECT_ROOT/TKCreator-web" ]; then
    cd "$PROJECT_ROOT/TKCreator-web"

    # Check if node_modules exists
    if [ ! -d "node_modules" ]; then
        echo "📥 Installing frontend dependencies..."
        npm install
    else
        echo "✅ Frontend dependencies already installed"
    fi

    # Check if dev server is already running
    if ! lsof -i :3000 > /dev/null 2>&1; then
        echo "🚀 Starting Next.js dev server on port 3000..."
        nohup npm run dev > /tmp/tkcreator-web.log 2>&1 &
        echo $! > /tmp/tkcreator-web.pid

        # Wait for server to be ready
        echo "⏳ Waiting for server to start..."
        for i in {1..30}; do
            if curl -s http://localhost:3000 > /dev/null 2>&1; then
                echo "✅ Frontend server ready at http://localhost:3000"
                break
            fi
            sleep 1
        done
    else
        echo "✅ Frontend server already running on port 3000"
    fi
else
    echo "❌ Frontend directory not found"
fi

# ============================================
# Backend Setup
# ============================================
echo ""
echo "📦 Setting up Backend (TKCreator-api)..."
echo "----------------------------------------"

if [ -d "$PROJECT_ROOT/TKCreator-api" ]; then
    cd "$PROJECT_ROOT/TKCreator-api"

    # Check Python virtual environment
    if [ ! -d "venv" ] && [ ! -d ".venv" ]; then
        echo "📥 Creating Python virtual environment..."
        python3 -m venv venv
    fi

    # Activate virtual environment
    if [ -f "venv/bin/activate" ]; then
        source venv/bin/activate
    elif [ -f ".venv/bin/activate" ]; then
        source .venv/bin/activate
    fi

    # Install dependencies
    if [ -f "requirements.txt" ]; then
        echo "📥 Installing backend dependencies..."
        pip install -q -r requirements.txt
    fi

    # Check if API server is already running
    if ! lsof -i :8000 > /dev/null 2>&1; then
        echo "🚀 Starting FastAPI dev server on port 8000..."
        nohup uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 > /tmp/tkcreator-api.log 2>&1 &
        echo $! > /tmp/tkcreator-api.pid

        # Wait for server to be ready
        echo "⏳ Waiting for API server to start..."
        for i in {1..30}; do
            if curl -s http://localhost:8000/health > /dev/null 2>&1; then
                echo "✅ Backend server ready at http://localhost:8000"
                echo "📚 API Docs available at http://localhost:8000/docs"
                break
            fi
            sleep 1
        done
    else
        echo "✅ Backend server already running on port 8000"
    fi
else
    echo "❌ Backend directory not found"
fi

# ============================================
# Summary
# ============================================
echo ""
echo "================================================"
echo "✅ Environment Setup Complete!"
echo "================================================"
echo ""
echo "🌐 Services:"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo ""
echo "📁 Logs:"
echo "   Frontend: tail -f /tmp/tkcreator-web.log"
echo "   Backend:  tail -f /tmp/tkcreator-api.log"
echo ""
echo "🛑 Stop servers:"
echo "   Frontend: kill \$(cat /tmp/tkcreator-web.pid)"
echo "   Backend:  kill \$(cat /tmp/tkcreator-api.pid)"
echo ""
echo "================================================"

# Return to project root
cd "$PROJECT_ROOT"
