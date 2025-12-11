# Verification Walkthrough

## Prerequisites
- ROS 2 installed (Humble/Iron/Rolling etc.)
- `rosbridge_server` installed (`sudo apt install ros-<distro>-rosbridge-server`)
- Make sure your iPhone and this computer are on the same Wi-Fi network.

## Steps

### 1. Start ROS Bridge
Run the following command in a terminal:
```bash
ros2 launch rosbridge_server rosbridge_websocket_launch.xml
```

### 2. Host the Web App
In the directory `c:\キャチ\web_ros2_joy`, start a simple HTTP server:
```powershell
python -m http.server 8000
```

### 3. Find your Computer's IP
Find your local IP address (e.g., `192.168.1.X`). You can use `ipconfig` in PowerShell.

### 4. Connect from iPhone
1. Open Safari on your iPhone.
2. Go to `http://<YOUR_IP>:8000`.
3. You should see the joystick interface.
4. In the "ROSBridge URL" box, enter `ws://<YOUR_IP>:9090`.
5. Click **Connect**. The status should change to Green/Connected.

### 5. Verify Output
On your computer, open a new terminal and run:
```bash
ros2 topic echo /joy
```
Move the joystick on your phone. You should see the data updating in the terminal.
