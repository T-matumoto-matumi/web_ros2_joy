// Main Logic for Web ROS2 Joy Controller

// ROS Configuration
let ros;
let joyTopic;
const joyMsgType = 'sensor_msgs/msg/Joy';
const joyTopicName = '/joy';

// State
let connected = false;
let joystickState = {
    x: 0.0, // -1.0 to 1.0
    y: 0.0, // -1.0 to 1.0
    active: false,
    originX: 0,
    originY: 0,
    currentX: 0,
    currentY: 0,
    radius: 100, // Max joystick radius
    id: null
};
let buttonsState = [0, 0, 0, 0]; // state for 4 buttons

// UI Elements
const connectBtn = document.getElementById('connect-btn');
const urlInput = document.getElementById('rosbridge-url');
const statusElem = document.getElementById('connection-status');
const canvas = document.getElementById('joystick-canvas');
const ctx = canvas.getContext('2d');
const debugAxes = document.getElementById('axes-val');
const buttonElems = document.querySelectorAll('.joy-btn');

// Initialize Canvas
function resizeCanvas() {
    const container = document.getElementById('joystick-container');
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    // Reset joystick center if resizing
    drawJoystick();
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// --- ROS Functions ---

function connectROS() {
    const url = urlInput.value;
    
    ros = new ROSLIB.Ros({
        url: url
    });

    ros.on('connection', () => {
        console.log('Connected to websocket server.');
        connected = true;
        updateStatus('Connected', 'connected');
        
        joyTopic = new ROSLIB.Topic({
            ros: ros,
            name: joyTopicName,
            messageType: joyMsgType
        });

        // Start publishing loop
        startPublishing();
    });

    ros.on('error', (error) => {
        console.log('Error connecting to websocket server: ', error);
        updateStatus('Error', 'disconnected');
        connected = false;
    });

    ros.on('close', () => {
        console.log('Connection to websocket server closed.');
        updateStatus('Disconnected', 'disconnected');
        connected = false;
    });
}

function updateStatus(text, className) {
    statusElem.textContent = text;
    statusElem.className = 'status ' + className;
}

function publishJoy() {
    if (!connected || !joyTopic) return;

    // Mapping:
    // axes[0]: Left(+) / Right(-) -> In ROS typical is Left(+) Right(-) but Joy is usually Left 1.0, Right -1.0? 
    // Standard joystick driver: Left: 1.0, Right: -1.0. Up: 1.0, Down: -1.0.
    // Let's stick to standard coordinate system often used.
    // Canvas X: Left 0 -> Right Width. 
    // We want: Left=1.0, Right=-1.0? Or Standard ROS:
    // joy.axes = [l/r, u/d, ...]
    // usually index 0 is Left/Right (Left is positive usually on real hardware? Wait, standard is Left=1.0, Right=-1.0 often).
    // Let's implement: Left (negative) / Right (positive) like standard Cartesian?
    // Actually ROS `joy` usually:
    // axis 0: Left(+)/Right(-) OR Left(-)/Right(+) -> usually Left is +1.0
    // axis 1: Up(+)/Down(-) -> usually Up is +1.0
    
    // Joystick logic below produces:
    // x: -1.0 (left) to 1.0 (right)
    // y: -1.0 (up) to 1.0 (down) -- because canvas Y grows downwards
    
    // We will map:
    // Axes[0]: -x (so Left is positive, Right is negative? No, let's do Left=Positive) -> x * -1
    // Axes[1]: -y (so Up is positive, Down is negative) -> y * -1
    
    const joyMsg = new ROSLIB.Message({
        header: {
            frame_id: 'joy_web',
            stamp: { sec: 0, nanosec: 0 } // roslibjs will handle time if omitted? checking doc. Better let it be or set current time if needed.
        },
        axes: [-joystickState.x, -joystickState.y, 0.0, 0.0], // simple 2 axes
        buttons: buttonsState
    });

    joyTopic.publish(joyMsg);
}

// Publish loop
setInterval(() => {
    if (connected) {
        publishJoy();
    }
}, 50); // 20Hz

function startPublishing() {
    // interval is already set
}

// --- Joystick Logic ---

function drawJoystick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Determine center
    let cx = canvas.width / 2;
    let cy = canvas.height / 2;
    
    // If active, center is origin
    if (joystickState.active) {
        cx = joystickState.originX;
        cy = joystickState.originY;
    }

    // Draw base
    ctx.beginPath();
    ctx.arc(cx, cy, joystickState.radius, 0, 2 * Math.PI);
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();

    // Draw knob
    let kx = cx;
    let ky = cy;
    
    if (joystickState.active) {
        // Calculate limit
        const dx = joystickState.currentX - joystickState.originX;
        const dy = joystickState.currentY - joystickState.originY;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        let drawDist = dist;
        if (dist > joystickState.radius) {
            drawDist = joystickState.radius;
        }
        
        const angle = Math.atan2(dy, dx);
        kx = cx + Math.cos(angle) * drawDist;
        ky = cy + Math.sin(angle) * drawDist;
        
        // Update normalized state
        joystickState.x = (Math.cos(angle) * drawDist) / joystickState.radius;
        joystickState.y = (Math.sin(angle) * drawDist) / joystickState.radius;
    } else {
        joystickState.x = 0;
        joystickState.y = 0;
    }

    ctx.beginPath();
    ctx.arc(kx, ky, 30, 0, 2 * Math.PI);
    ctx.fillStyle = '#007bff';
    ctx.fill();

    // Update debug text
    debugAxes.innerText = `${joystickState.x.toFixed(2)}, ${(-joystickState.y).toFixed(2)}`;
}

// Touch Event Handlers
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (joystickState.active) return;
    
    const touch = e.changedTouches[0];
    joystickState.id = touch.identifier;
    joystickState.active = true;
    
    const rect = canvas.getBoundingClientRect();
    joystickState.originX = touch.clientX - rect.left;
    joystickState.originY = touch.clientY - rect.top;
    joystickState.currentX = joystickState.originX;
    joystickState.currentY = joystickState.originY;
    
    drawJoystick();
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (!joystickState.active) return;
    
    for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joystickState.id) {
            const touch = e.changedTouches[i];
            const rect = canvas.getBoundingClientRect();
            joystickState.currentX = touch.clientX - rect.left;
            joystickState.currentY = touch.clientY - rect.top;
            drawJoystick();
            break;
        }
    }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joystickState.id) {
            joystickState.active = false;
            joystickState.id = null;
            drawJoystick();
            break;
        }
    }
}, { passive: false });

// Mouse support for testing on PC
canvas.addEventListener('mousedown', (e) => {
    e.preventDefault();
    if (joystickState.active) return;
    
    joystickState.active = true;
    joystickState.id = 'mouse';
    
    const rect = canvas.getBoundingClientRect();
    joystickState.originX = e.clientX - rect.left;
    joystickState.originY = e.clientY - rect.top;
    joystickState.currentX = joystickState.originX;
    joystickState.currentY = joystickState.originY;
    
    drawJoystick();
});

window.addEventListener('mousemove', (e) => {
    if (!joystickState.active || joystickState.id !== 'mouse') return;
    e.preventDefault();
    
    const rect = canvas.getBoundingClientRect();
    joystickState.currentX = e.clientX - rect.left;
    joystickState.currentY = e.clientY - rect.top;
    drawJoystick();
});

window.addEventListener('mouseup', (e) => {
    if (!joystickState.active || joystickState.id !== 'mouse') return;
    e.preventDefault();
    joystickState.active = false;
    joystickState.id = null;
    drawJoystick();
});

// Button Handlers
buttonElems.forEach(btn => {
    const idx = parseInt(btn.dataset.index);
    
    const activate = (e) => {
        e.preventDefault();
        buttonsState[idx] = 1;
        btn.classList.add('active');
        publishJoy(); // Immediate publish on press
    };
    
    const deactivate = (e) => {
        e.preventDefault();
        buttonsState[idx] = 0;
        btn.classList.remove('active');
        publishJoy(); // Immediate publish on release
    };

    btn.addEventListener('touchstart', activate, { passive: false });
    btn.addEventListener('touchend', deactivate, { passive: false });
    btn.addEventListener('mousedown', activate);
    btn.addEventListener('mouseup', deactivate);
    btn.addEventListener('mouseleave', deactivate);
});

// Init
drawJoystick();

// Connect button
connectBtn.addEventListener('click', connectROS);
