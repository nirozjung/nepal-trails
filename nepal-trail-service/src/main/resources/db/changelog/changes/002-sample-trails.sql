--liquibase formatted sql

--changeset nepaltrails:002-sample-trails context:sample
--comment: Sample trails for development. Skipped when the 'sample' context is not active.
-- SAMPLE DATA so the app has something to show on first run.
-- Runs only while the Liquibase context "sample" is active (the default; see application.yml).
--
-- The routes are coarse, hand-placed waypoints joined by straight lines (lon lat elevation_m).
-- They are illustrative only: DO NOT use them for navigation. Replace them with real GPX tracks
-- (e.g. from OpenStreetMap or community uploads). In production run with LIQUIBASE_CONTEXTS=prod so
-- this changeset is skipped, or delete it.

WITH s(name, region, difficulty, description, wkt, gain, max_el) AS (
    VALUES
    (
        'Sarangkot Sunrise Hike',
        'Pokhara',
        'EASY',
        'Half-day climb from Lakeside to the Sarangkot viewpoint, famous for sunrise views over the Annapurna and Machhapuchhre range.',
        'LINESTRING Z (83.9590 28.2090 800, 83.9560 28.2200 900, 83.9520 28.2330 1250, 83.9480 28.2440 1600)',
        800, 1600
    ),
    (
        'Ghorepani Poon Hill Trek',
        'Annapurna',
        'MODERATE',
        'Classic short trek through rhododendron forest and stone-stair villages to the Poon Hill sunrise viewpoint. Usually 4 to 5 days return.',
        'LINESTRING Z (83.7650 28.2700 1070, 83.7500 28.3050 1540, 83.7300 28.3400 2020, 83.7000 28.4000 2860, 83.6860 28.4000 3210)',
        2200, 3210
    ),
    (
        'Annapurna Base Camp Trek',
        'Annapurna',
        'HARD',
        'Walk up the Modi Khola valley from Chomrong into the Annapurna Sanctuary. High altitude: acclimatise and watch for altitude sickness.',
        'LINESTRING Z (83.8190 28.3770 2170, 83.8200 28.4170 2310, 83.8460 28.4500 3200, 83.8750 28.4960 3700, 83.8780 28.5300 4130)',
        2300, 4130
    ),
    (
        'Everest Base Camp Trek',
        'Khumbu (Everest)',
        'EXTREME',
        'The classic Khumbu route from Lukla via Namche Bazaar and Tengboche to Everest Base Camp. Very high altitude: plan acclimatisation days and carry insurance that covers it.',
        'LINESTRING Z (86.7310 27.6870 2860, 86.7120 27.7440 2610, 86.7140 27.8069 3440, 86.7640 27.8361 3860, 86.8310 27.8920 4410, 86.8100 27.9500 4940, 86.8280 27.9800 5164, 86.8528 28.0026 5364)',
        2900, 5364
    )
)
INSERT INTO trails (name, region, difficulty, description, route, length_km, elevation_gain_m, max_elevation_m, created_by)
SELECT s.name,
       s.region,
       s.difficulty,
       s.description,
       g.geom,
       ROUND((ST_Length(g.geom::geography) / 1000)::numeric, 2),
       s.gain,
       s.max_el,
       'sample-data'
FROM s
CROSS JOIN LATERAL (SELECT ST_GeomFromText(s.wkt, 4326) AS geom) g;
--rollback DELETE FROM trails WHERE created_by = 'sample-data';
