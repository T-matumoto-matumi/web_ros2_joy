#!/bin/bash

# Web ROS 2 Joy Controller - Local Test Launch Script

echo "Starting Web Server..."
echo "Please open your browser to: http://localhost:8000"
echo "Make sure rosbridge_server is running in another terminal:"
echo "  ros2 launch rosbridge_server rosbridge_websocket_launch.xml"
echo ""

# Start python http server
python3 -m http.server 8000
