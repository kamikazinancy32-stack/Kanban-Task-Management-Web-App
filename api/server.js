// Mock REST API for the Kanban app, hosted as its own web service (for example on Render).
// Local development can still use `npm run api` from the project root.
const path = require('node:path');
const jsonServer = require('json-server');

const server = jsonServer.create();

// Resolve db.json next to this file so the server works from any working directory.
// Writes go to this file, so on a host with an ephemeral disk the data resets on restart.
const router = jsonServer.router(path.join(__dirname, 'db.json'));

// defaults() adds logging, no-cache headers and CORS. Its CORS handling reflects the
// headers a browser asks for in a preflight request, so the app's custom
// X-Client-Application header is allowed when the frontend runs on another domain.
const middlewares = jsonServer.defaults();

server.use(middlewares);
server.use(router);

const port = Number(process.env.PORT) || 3000;
const host = '0.0.0.0';

server.listen(port, host, () => {
  console.log(`JSON Server is running on http://${host}:${port}`);
});
