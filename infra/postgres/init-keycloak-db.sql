-- Runs once, on first start of an empty data volume.
-- Keycloak gets its own database and user, separate from the application database.
-- Dev-only credentials: change them for anything beyond your laptop.
CREATE USER keycloak WITH PASSWORD 'keycloak';
CREATE DATABASE keycloak OWNER keycloak;
