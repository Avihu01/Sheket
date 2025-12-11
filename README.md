
# Sheket 
   By Avihu Avraham

# A Messaging Web-App
   A simple full-stack messaging web app built with React (client), Express (server), and SQLite.

How to Run the Project:

1. Install client dependencies (from the project root):
   - npm install
   - npm update (optional)

2. Start the server:
   - cd server
   - npm install
   - npm update (optional)
   - npm start

3. Start the React client (open a second terminal in the project root):
   - npm install
   - npm update (optional)
   - npm start
   - The React app should open automatically in your default browser at http://localhost:3000

(Optional) Troubleshooting Checklist, if anything breaks, verify the following:

   - npm install react-scripts@latest
   - SQLite is installed on your system.
   - package.json has no corrupt versions (e.g., "0.0.0").
   - web-socket (ws) is installed.
 
If it still fails to load (unlikely, but still possible):

   - Restart both client and server.
   - Ensure ports 3000 and 4000 are free.
   - Delete node_modules + package-lock.json, then reinstall:
      rm -rf node_modules package-lock.json
      npm install

Features:
- Real time one-on-one messaging! (by using WebSocket)
- Added registered users to "Contact list"
- Add / edit / delete messages
- Timestamps and "edited" indicator
- Supports Avatar pics/gifs for contacts's profile pics
- Login & Registration pages are left intentionally easy to bypass for demo purposes
- Responsive design (by using Tailwind CSS)
- Dark mode support
- SQLite database for data persistence
- Basic error handling and input validation
- simple and clean UI using React components and CSS
- JWT-based authentication for secure user sessions
- Preview images and links in messages before sending

Future improvements:
- better folder structure and code organization
- Improve UI/UX design
- Implement user presence indicators (online/offline status)
- Add typing indicators (user is typing...)
- Implement message read receipts(seen indicators, like the ones on WhatsApp app)