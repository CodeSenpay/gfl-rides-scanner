# Network Troubleshooting Guide

## Issue: "Network Error" when connecting to `http://192.168.1.2:3333`

### Why Postman Works But App Doesn't

**Postman** runs on your computer (192.168.1.X network)
**Your App** runs on:
- Physical device (might be on different network)
- Android Emulator (uses different network interface)

---

## Checklist

### 1. **Device/Emulator Network Connection**

#### For Physical Device:
- [ ] Device is connected to the **SAME Wi-Fi network** as your API server
- [ ] Device can ping/access `192.168.1.2` (try opening `http://192.168.1.2:3333` in device browser)
- [ ] Router allows device-to-device communication (some routers block this)

#### For Android Emulator:
- [ ] Use `10.0.2.2` instead of `192.168.1.2` (emulator's special alias for host machine)
- [ ] API URL should be: `http://10.0.2.2:3333`

### 2. **Firewall Settings**
- [ ] Windows Firewall allows port 3333
- [ ] API server is listening on `0.0.0.0:3333` (not `127.0.0.1:3333`)

### 3. **App Configuration**
- [ ] Rebuilt the app after changing `network_security_config.xml`
  ```bash
  npx expo run:android
  ```
- [ ] API Base URL in app settings is: `http://192.168.1.2:3333` (no trailing slash, no `/account/login`)

### 4. **Check Console Logs**
Run the app and check the logs for:
```
=== LOGIN ATTEMPT ===
API Base URL: http://192.168.1.2:3333
Full URL: http://192.168.1.2:3333/account/login
```

And error details:
```
=== LOGIN ERROR ===
Error code: ERR_NETWORK
```

---

## Solutions

### Solution 1: Use Computer's IP (For Physical Device)
1. Find your computer's IP on the network:
   ```bash
   ipconfig
   ```
   Look for "IPv4 Address" under your Wi-Fi adapter (e.g., `192.168.1.5`)

2. Make sure API server binds to `0.0.0.0:3333` not `localhost:3333`

3. Configure app with: `http://192.168.1.5:3333`

### Solution 2: Use Emulator Alias
If using Android Emulator:
- Configure app with: `http://10.0.2.2:3333`

### Solution 3: Use ngrok (Easiest for Testing)
1. Install ngrok: https://ngrok.com/download
2. Run: `ngrok http 3333`
3. Use the ngrok URL in your app (e.g., `https://abc123.ngrok.io`)
4. This creates a public tunnel to your local server

### Solution 4: Check API Server Binding
Make sure your API server is listening on all interfaces:

**Node.js/Express:**
```javascript
app.listen(3333, '0.0.0.0', () => {
  console.log('Server running on 0.0.0.0:3333');
});
```

**NOT:**
```javascript
app.listen(3333, 'localhost', ...); // This won't work!
```

---

## Testing Steps

1. **Test from device browser first:**
   - Open browser on your device
   - Navigate to `http://192.168.1.2:3333`
   - If this doesn't work, the app won't work either

2. **Check Windows Firewall:**
   ```bash
   # Allow port 3333 through firewall
   netsh advfirewall firewall add rule name="API Server" dir=in action=allow protocol=TCP localport=3333
   ```

3. **Verify API server is accessible:**
   - From another device on same network
   - Try `http://YOUR_COMPUTER_IP:3333` in browser

4. **Rebuild the app:**
   ```bash
   npx expo run:android
   ```

---

## Common Mistakes

❌ Using `localhost` or `127.0.0.1` in app (only works on emulator with `10.0.2.2`)
❌ API server bound to `localhost` instead of `0.0.0.0`
❌ Device on different Wi-Fi network
❌ Not rebuilding app after changing `network_security_config.xml`
❌ Including `/account/login` in the base URL (should be just `http://192.168.1.2:3333`)

✅ Device and computer on same network
✅ API server listening on `0.0.0.0:3333`
✅ Base URL is `http://192.168.1.2:3333` (or `http://10.0.2.2:3333` for emulator)
✅ App rebuilt after config changes
