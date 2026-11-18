# Frontend container

The production image is a multi-stage build: Node compiles the Vite application, then an unprivileged nginx process serves only the resulting static files on port 8080. nginx also provides the single-origin boundary used by the full Athena Compose stack:

- `/api/*` proxies to the FastAPI service and removes the `/api` prefix.
- `/ws/*` proxies to FastAPI with WebSocket upgrade headers.
- `/healthz` is a lightweight proxy/container liveness endpoint.
- all other non-file paths fall back to `index.html` for React Router navigation.

The canonical Compose file and full deployment procedure live in the sibling backend repository at `docs/DEPLOYMENT.md`. It builds this image with `VITE_API_BASE_URL=/api` and `VITE_WS_BASE_URL=/ws`; the values are compiled into the bundle at build time. A standalone public build must set `VITE_API_BASE_URL` to its browser-visible API base URL before running `npm run build`. Set `VITE_WS_BASE_URL` too when WebSockets are exposed somewhere other than the frontend origin's `/ws` path.

Build this image directly from the frontend repository with:

```bash
docker build \
  --build-arg VITE_API_BASE_URL=/api \
  --build-arg VITE_WS_BASE_URL=/ws \
  -t athena-frontend .
```

Running the image alone is useful only for static-file validation because its nginx configuration expects a Docker DNS service named `backend`. Use the full Compose project for API and WebSocket connectivity.

The image does not contain source environment files, development dependencies, tests, or credentials. TLS is intentionally left to the deployment's external reverse proxy or ingress.
