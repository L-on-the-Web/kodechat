# kodechat
# Real-Time Web Chat Application

A feature-rich, responsive, and real-time chat platform built using HTML, CSS, JavaScript, and Firebase. This application goes beyond standard text messaging by offering multimedia sharing, live canvas drawing, Instagram post embedding, and interactive reactions.

## Features

- **Real-Time Text Messaging:** Chat instantly with peers using specific usernames via Firebase Realtime Database.
- **Multimedia Sharing:** Upload and share images directly in the chat, powered by Firebase Storage.
- **Voice Notes:** Record and send audio messages natively using the MediaRecorder API.
- **Interactive Drawing Canvas:** Sketch on a digital canvas with customizable colors and brush sizes, and send your masterpiece as an image directly to the chat.
- **Instagram Embeds:** Paste an Instagram post or reel URL to seamlessly embed and preview it within the chat feed.
- **Typing Indicators:** See when the other person is typing in real-time.
- **Reactions & Compliments:** React to messages with emojis or send animated, floating compliments across the screen.
- **Message Management:** Delete your messages from the chat log.

## Tech Stack

- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **Backend/BaaS:** Firebase Realtime Database, Firebase Storage
- **APIs:** Web Audio API / MediaRecorder API, Canvas API, Instagram Embed.js

## Project Structure

```text
├── index (1).html   # Main HTML layout including chat, drawing panel, and Instagram sections
├── style.css        # Stylesheet for responsive design, UI elements, and animations
├── script.js        # Core logic for Firebase integration, chat, media, and canvas handling
├── laugh.jpg        # Asset: Laughing emoji image
├── smile.jpg        # Asset: Smiling emoji image
└── heart.jpg        # Asset: Heart image
```


1. **Run the Application:**
   - Because of browser security constraints regarding microphone access (for voice notes) and module imports, you should run this project on a local web server.
   - If using VS Code, install the **Live Server** extension, right-click `index (1).html`, and select "Open with Live Server".
   - Alternatively, use Python's built-in server:
     ```bash
     python -m http.server 8000
     ```
     Then navigate to `http://localhost:8000/index (1).html` in your browser.

## Usage
1. Enter your username in the "Your username" field.
2. Enter the username of the person you want to chat with in the "Username to chat with" field.
3. Start typing messages, recording audio, uploading images, or toggling the draw/Instagram panels to share rich content!


1. Enter your username in the "Your username" field.
2. Enter the username of the person you want to chat with in the "Username to chat with" field.
3. Start typing messages, recording audio, uploading images, or toggling the draw/Instagram panels to share rich content!
