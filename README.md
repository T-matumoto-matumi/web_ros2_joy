# Web ROS 2 Joy Controller

iPhoneやPCのブラウザをROS 2のコントローラ（[sensor_msgs/msg/Joy](https://github.com/ros2/common_interfaces/blob/rolling/sensor_msgs/msg/Joy.msg)）として使用するためのWebアプリケーションです。
WebSocket経由でROS 2と通信し、タッチ操作またはマウス操作でジョイスティック入力をPublishします。

## 特徴
- **レスポンシブデザイン**: iPhone/スマートフォンでの操作に最適化。
- **マルチタッチ対応**: Web Touch APIを使用したスムーズな操作感。
- **PCデバッグ対応**: マウスドラッグでの操作も可能。
- **簡易導入**: `rosbridge_suite` とブラウザがあれば動作。

## 前提条件
- Ubuntu 22.04 (WSL2等含む)
- ROS 2 Humble
- `rosbridge_suite`

## インストール

1. **リポジトリの準備** (ファイルが配置されているディレクトリ)
   ```bash
   cd /home/mimimi/web_ros2_joy
   ```

2. **依存パッケージのインストール**
   ```bash
   sudo apt update
   sudo apt install ros-humble-rosbridge-suite
   ```

## 使い方

システムの起動には2つのターミナルが必要です。

### 1. ROS Bridge Serverの起動 (ターミナル1)
ROS 2の世界とWebブラウザをつなぐサーバーを起動します。

```bash
ros2 launch rosbridge_server rosbridge_websocket_launch.xml
```

### 2. Webサーバーの起動 (ターミナル2)
Webアプリを配信します。付属のスクリプトを使用すると簡単です。

```bash
cd /home/mimimi/web_ros2_joy
./start_local.sh
```

### 3. ブラウザから接続

#### PCで動作確認する場合
1. ブラウザで `http://localhost:8000` にアクセス。
2. 「Connect」ボタンをクリック（デフォルト設定 `ws://localhost:9090` で接続されます）。
3. 画面上のジョイスティックをマウスで操作。

#### iPhone/スマホから接続する場合
1. PCのIPアドレスを確認します: `hostname -I`
2. スマホも同じWi-Fiに接続します。
3. スマホのブラウザで `http://<PC_IP>:8000` にアクセス (例: `http://192.168.1.10:8000`)。
4. 画面上の入力欄を `ws://<PC_IP>:9090` に変更して「Connect」をタップ。

## トピック確認
正しく値が出ているか確認するには、別のターミナルで以下を実行します。

```bash
ros2 topic echo /joy
```

## ファイル構成
- `index.html`: Webアプリの構造。
- `style.css`: モバイル用スタイリング。
- `main.js`: ロジック (Joy Stick描画, ROSLibJS通信)。
- `start_local.sh`: 簡易Webサーバー起動スクリプト。
