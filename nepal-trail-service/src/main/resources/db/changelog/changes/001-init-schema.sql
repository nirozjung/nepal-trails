--liquibase formatted sql

--changeset nepaltrails:001-init-schema
--comment: PostGIS extension and the trails table with a spatial index
CREATE EXTENSION IF NOT EXISTS postgis;

-- A trail is one route. Geometry is a 3D line (lon, lat, elevation in metres) in WGS84.
CREATE TABLE trails (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name             VARCHAR(200)  NOT NULL,
    region           VARCHAR(100)  NOT NULL,
    difficulty       VARCHAR(20)   NOT NULL
                     CHECK (difficulty IN ('EASY', 'MODERATE', 'HARD', 'EXTREME')),
    description      TEXT,
    route            geometry(LineStringZ, 4326) NOT NULL,
    length_km        NUMERIC(8, 2) NOT NULL,
    elevation_gain_m INTEGER       NOT NULL DEFAULT 0,
    max_elevation_m  INTEGER,
    created_by       VARCHAR(100),
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- Spatial index: makes "trails near me" (ST_DWithin) fast.
CREATE INDEX idx_trails_route ON trails USING GIST (route);
CREATE INDEX idx_trails_region ON trails (lower(region));
--rollback DROP TABLE trails;
