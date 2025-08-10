# RasPiDiscordBot

## 通常起動
```
npm run main
```

### デバッグモードで起動
即時統計作成、即時送信、10秒でループ
```
npm run main -- --debug
```

## systemdで管理

### 初期設定

systemdサービスファイル
`/etc/systemd/system/ForumStatistics.service`
を作成し
```
[Unit]
Description=Discord Bot for ForumStatistics
After=network.target

[Service]
ExecStart=/usr/bin/npm run ForumStatistics
WorkingDirectory=/home/USERNAME/Project/ForumStatistics
User=USERNAME
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```
とし、
```
sudo systemctl daemon-reload
```
で設定をリロード。
```
sudo systemctl enable ForumStatistics.service
```
でサービスをOSと同時に自動で起動させるようにする。
```
sudo systemctl start ForumStatistics.service
```
でサービスを手動起動。

### 運用

プログラムを変更した時などは、
```
sudo systemctl restart ForumStatistics.service
```
でサービスを再起動。
```
sudo systemctl stop ForumStatistics.service
```
でサービスを停止。
```
sudo systemctl status ForumStatistics.service
```
でサービスの状態を見れる。直近？のログも見れる。
```
sudo journalctl -u ForumStatistics.service -f
```
でログの確認。
