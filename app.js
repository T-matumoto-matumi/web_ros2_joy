// Connection variables
let ros;
let joyTopic;
let intervalId;
const axes = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];
const buttons = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

// Init Nipple
const joystickManager = nipplejs.create({
    zone: document.getElementById('zone_joystick'),
    mode: 'static',
    position: { left: '50%', top: '50%' },
    color: 'white',
    size: 150
});

// ROS Connection
function connectToRos() {
    const url = document.getElementById('websocket-url').value;
    
    ros = new ROSLIB.Ros({
        url: url
    });

    ros.on('connection', function() {
        console.log('Connected to websocket server.');
        document.getElementById('connection-status').textContent = 'Connected';
        document.getElementById('connection-status').className = 'connected';
        
        // Init topic
        joyTopic = new ROSLIB.Topic({
            ros: ros,
            name: '/joy',
            messageType: 'sensor_msgs/msg/Joy'
        });

        startPublishing();
    });

    ros.on('error', function(error) {
        console.log('Error connecting to websocket server: ', error);
        document.getElementById('connection-status').textContent = 'Error';
        document.getElementById('connection-status').className = 'disconnected';
        stopPublishing();
    });

    ros.on('close', function() {
        console.log('Connection to websocket server closed.');
        document.getElementById('connection-status').textContent = 'Disconnected';
        document.getElementById('connection-status').className = 'disconnected';
        stopPublishing();
    });
}

// Joystick Events
joystickManager.on('move', function(evt, data) {
    if (data && data.vector) {
        // Map joystick vector to axes
        // x: -1 to 1 (left to right) -> axes[0] (usually yaw/turn) - Inverted standard joy usually
        // y: -1 to 1 (bottom to top) -> axes[1] (usually throttle/forward)
        
        // NippleJS returns y up as positive, which matches ROS joy usually
        // But let's check standard:
        // ROS joy usually expected forward +1.0, left +1.0
        
        // NippleJS:
        // angle: radian 0 is Right. PI/2 is Up.
        // vector: x, y normalized
        
        axes[0] = -data.vector.x; // Make Left positive
        axes[1] = data.vector.y;  // Make Up positive
    }
});

joystickManager.on('end', function(evt, data) {
    axes[0] = 0.0;
    axes[1] = 0.0;
});

// Publishing Loop (10Hz is standard for joy)
function startPublishing() {
    if (intervalId) clearInterval(intervalId);
    
    intervalId = setInterval(() => {
        if (!joyTopic) return;

        const joyMsg = new ROSLIB.Message({
            header: {
                frame_id: 'joy_web',
                stamp: { secs: 0, nsecs: 0 } // In a real app we might want more accurate time
            },
            axes: axes,
            buttons: buttons
        });

        joyTopic.publish(joyMsg);
    }, 50); // 20Hz
}

function stopPublishing() {
    if (intervalId) clearInterval(intervalId);
}

document.getElementById('connect-btn').addEventListener('click', connectToRos);
