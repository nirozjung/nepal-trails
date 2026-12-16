# Nepal Trails

A free, AllTrails-style app for finding and planning trails in Nepal. This is the starter: four pieces that already talk to each other, ready to grow.

| Piece | Tech | Folder | Port |
|---|---|---|---|
| Mobile app | React Native, Expo SDK 58, expo-router, MapLibre | `mobile/` | 8081 (Metro) |
| API | Spring Boot 4.1, Java 21, Liquibase, JDBC | `nepal-trail-service/` | 8080 |
| Database | PostgreSQL 18 + PostGIS 3.6 | `docker-compose.yml` | 5432 |
| Login | Keycloak 26.8 (realm auto-imported) | `infra/keycloak/` | 8180 |

## What works today

- Browse, search and filter trails (list + map, coloured by difficulty), trail detail with elevation profile
- "Trails near me" queries via PostGIS (`lat`, `lon`, `radiusKm` on the API)
- Sign in with Keycloak (OIDC + PKCE), the API validates the token and maps Keycloak roles
- Signed-in users can add trails (`POST /api/trails`); admins can delete (`DELETE /api/trails/{id}`)
- 4 sample trails (Sarangkot, Poon Hill, Annapurna Base Camp, Everest Base Camp). Their routes are coarse placeholder waypoints, **not for navigation**.

## Run it

### 1. Database + Keycloak (+ API)

```bash
docker compose up -d postgres keycloak     # infrastructure only
cd nepal-trail-service && mvn spring-boot:run   # API from your terminal / IDE (Java 21, Maven 3.9+)
```

Or run everything, API included, in containers:

```bash
docker compose up -d --build
```

Check it:

```bash
curl localhost:8080/actuator/health
curl "localhost:8080/api/trails?difficulty=HARD"
curl "localhost:8080/api/trails?lat=28.21&lon=83.96&radiusKm=60"     # near Pokhara
```

Keycloak admin console: http://localhost:8180 (admin / admin). Realm `nepal-trails` is imported on first start.

### 2. Try the authenticated endpoints with curl

`nepal-trails-dev` is a dev-only client that allows password login so you can get a token without the app:

```bash
TOKEN=$(curl -s -d client_id=nepal-trails-dev -d grant_type=password \
  -d username=demo -d password=demo123 \
  http://localhost:8180/realms/nepal-trails/protocol/openid-connect/token | jq -r .access_token)

curl -H "Authorization: Bearer $TOKEN" localhost:8080/api/me

curl -X POST localhost:8080/api/trails \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Test loop","region":"Pokhara","difficulty":"EASY","description":"Demo",
       "coordinates":[[83.95,28.20,800],[83.96,28.21,850],[83.97,28.22,900]]}'
```

Coordinates are `[longitude, latitude, elevationMetres]`. Length, total ascent and max elevation are computed on the server.

Test users: `demo / demo123` (contributor), `admin / admin123` (admin, can DELETE).

### 3. Mobile app

MapLibre is a native module, so the app does **not** run in Expo Go. You need a development build:

```bash
cd mobile
npm install
npm run android        # builds a dev client and installs it (needs Android Studio / SDK + an emulator or USB device)
# iOS (macOS only): npm run ios
```

Notes:

- Phone/emulator and your computer must be on the same network. The app finds the API and Keycloak at your computer's address automatically (taken from the Expo dev server). Allow ports 8080 and 8180 through your firewall. To point elsewhere, set `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_KEYCLOAK_URL`.
- Login redirects back to the app through the `nepaltrails://` scheme (registered in `app.json` and the Keycloak client).
- The dev basemap uses OpenStreetMap's public tile server. That is fine for development only; see `src/lib/mapStyle.ts`.

### 4. Desktop browser (web)

The same code runs in a browser (verified: list, filters, trail detail with map and elevation profile, and a side-by-side list + map layout on wide screens):

```bash
cd mobile
npm install          # also copies the MapLibre web worker into public/
npm run web          # dev server on http://localhost:8081
npm run build:web    # static site in dist/, host it anywhere (Cloudflare Pages, S3, Netlify...)
```

- The web map is `src/components/TrailMap.web.tsx` (MapLibre GL JS); phones use `TrailMap.tsx` (native). Expo picks the right file per platform.
- On web the refresh token is kept in memory only, so a page reload asks you to sign in again (Keycloak's session makes that instant).
- Before deploying the web build, add your site URL to the Keycloak client's redirect URIs and web origins, and to `APP_CORS_ALLOWED_ORIGINS` on the API.

## How it fits together

```
Expo app ──(1) login, PKCE──▶ Keycloak ──▶ access token (JWT)
   │
   └─(2) GET/POST /api/... + Bearer token──▶ Spring Boot ──(3) SQL──▶ PostGIS
                                  └─ validates JWT with Keycloak's public keys
```

- The API returns trails as **GeoJSON built inside PostgreSQL** (`ST_AsGeoJSON`), so MapLibre can render them directly and Java never maps geometry types. All SQL is in `TrailRepository`.
- Schema is managed by Liquibase (`src/main/resources/db/changelog`). To change the schema add `changes/003-....sql` and include it in `db.changelog-master.yaml`. The sample trails live in their own changeset with context `sample`; set `LIQUIBASE_CONTEXTS=prod` in production to skip them.
- Reading is public. Everything else needs a token. Rules are in `SecurityConfig`.

## Before you go to production

- Change all dev passwords; remove the `nepal-trails-dev` client and the demo users from the realm file; run Keycloak with `start` (HTTPS) not `start-dev`.
- Set `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI` to your public Keycloak realm URL so the `iss` claim is validated.
- Use your own map tiles (PMTiles on object storage) instead of the public OSM tile server.
- Use a non-superuser database role (create the `postgis` extension once as admin).

## Suggested next steps

1. GPS recording in the app, then upload as a trail (the POST endpoint already accepts it)
2. Offline map + trail packs (MapLibre `OfflineManager`)
3. Reviews, photos, favourites; operator/guide listings (see the business plan discussion)
4. Integration tests with Testcontainers (PostGIS) and a CI pipeline (GitHub Actions)
