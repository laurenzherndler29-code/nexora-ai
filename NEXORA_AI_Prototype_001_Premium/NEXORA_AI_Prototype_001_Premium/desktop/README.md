# Windows Desktop Shell

Start the FastAPI web server first from the project root using `start-web.bat`.
Then open a terminal in this folder and run:

```powershell
npm install
npm start
```

To package a Windows installer after testing:

```powershell
npm run dist
```

This is a desktop wrapper around the local web app, not yet a standalone installer with an embedded backend.
