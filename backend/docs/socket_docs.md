# Socket.io Implementation Guide

This document describes the events and payloads for the real-time meeting controls, including moderation and breakout rooms.

## Connection
Connect to the server using the `socket.io-client` library. Ensure you pass the `userId` and `name` once connected.

```javascript
const socket = io('http://localhost:3000');

// Join a meeting room
socket.emit('join-meeting', { 
  meetingId: 'UUID-OF-MEETING', 
  userId: 123, 
  name: 'John Doe' 
});
```

---

## Host Controls (Emissions)

### 1. Mute All Participants
The host can mute everyone in the meeting.

**Event**: `mute-all`  
**Payload**:
```json
{
  "meetingId": "UUID",
  "actorId": 123
}
```

### 2. Toggle Individual Audio
Restrict or allow audio for a specific user.

**Event**: `toggle-audio`  
**Payload**:
```json
{
  "meetingId": "UUID",
  "actorId": 123,
  "targetId": 456,
  "muted": true
}
```

### 3. Toggle Individual Video
Restrict or allow video for a specific user.

**Event**: `toggle-video`  
**Payload**:
```json
{
  "meetingId": "UUID",
  "actorId": 123,
  "targetId": 456,
  "muted": true
}
```

---

## Participant Listeners

### 1. Audio Status Changed
Listen for this event to update the UI and restrict the local microphone.

**Event**: `audio-status-changed`  
**Payload**:
```json
{
  "targetId": 456, // If null, it applies to EVERYONE
  "muted": true,
  "actorId": 123
}
```

### 2. Video Status Changed
Listen for this event to restrict the local camera.

**Event**: `video-status-changed`  
**Payload**:
```json
{
  "targetId": 456,
  "muted": true,
  "actorId": 123
}
```

### 3. Breakout Rooms Started
Listen for this event to know when you've been moved to a room.

**Event**: `breakout-rooms-started`  
**Payload**:
```json
{
  "assignments": [
    { "userId": 456, "roomId": "ROOM-UUID", "roomTitle": "Breakout Room 1" }
  ]
}
```

---

## Data Persistence & Logging
Note that every moderation action (muted, breakout join, etc.) is automatically logged in the system's `audit_logs` table. You can retrieve these later via the Audit Log API if needed.
