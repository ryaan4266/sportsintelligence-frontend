# Frontend container

The multi-stage image builds the Vite application and serves it with unprivileged
nginx on port 8080. Set `VITE_API_BASE_URL` at build time; the sibling backend
repository's Compose stack uses `/api` and provides the deployment procedure.

```bash
docker build --build-arg VITE_API_BASE_URL=/api -t athena-hidden-gems-frontend .
```

nginx serves the SPA, proxies `/api/*` to FastAPI, and exposes `/healthz` for
container liveness. The image contains no database or provider credentials.
