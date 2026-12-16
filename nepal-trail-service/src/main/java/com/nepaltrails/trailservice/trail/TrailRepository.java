package com.nepaltrails.trailservice.trail;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * All PostGIS access lives here as explicit SQL. PostgreSQL builds the GeoJSON itself
 * (ST_AsGeoJSON + jsonb_build_object), so the API returns ready-to-render GeoJSON
 * and the Java side never has to map geometry types.
 */
@Repository
public class TrailRepository {

    /** Optional filters for the list endpoint. lat/lon must be set together. */
    public record Filter(String region, Difficulty difficulty, String query,
                         Double lat, Double lon, Double radiusKm) {
        boolean hasLocation() {
            return lat != null && lon != null;
        }
    }

    public record RegionCount(String region, long trails) {
    }

    private static final String LIST_PROPERTIES = """
            jsonb_build_object(
                'name', t.name,
                'region', t.region,
                'difficulty', t.difficulty,
                'lengthKm', t.length_km,
                'elevationGainM', t.elevation_gain_m,
                'maxElevationM', t.max_elevation_m)""";

    private final JdbcClient jdbc;

    public TrailRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** GeoJSON FeatureCollection; routes are simplified (~50 m) to keep the payload small. */
    public String findAllAsFeatureCollection(Filter filter) {
        List<String> where = new ArrayList<>();
        Map<String, Object> params = new HashMap<>();
        String distanceExpr = "0";

        if (filter.region() != null) {
            where.add("lower(t.region) = lower(:region)");
            params.put("region", filter.region());
        }
        if (filter.difficulty() != null) {
            where.add("t.difficulty = :difficulty");
            params.put("difficulty", filter.difficulty().name());
        }
        if (filter.query() != null) {
            where.add("t.name ILIKE :query");
            params.put("query", "%" + filter.query() + "%");
        }
        if (filter.hasLocation()) {
            String point = "ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography";
            params.put("lon", filter.lon());
            params.put("lat", filter.lat());
            distanceExpr = "ST_Distance(t.route::geography, " + point + ")";
            if (filter.radiusKm() != null) {
                where.add("ST_DWithin(t.route::geography, " + point + ", :radiusM)");
                params.put("radiusM", filter.radiusKm() * 1000.0);
            }
        }

        String whereClause = where.isEmpty() ? "" : "WHERE " + String.join(" AND ", where);

        String sql = """
                SELECT jsonb_build_object(
                         'type', 'FeatureCollection',
                         'features', COALESCE(jsonb_agg(x.feature ORDER BY x.dist, x.name), '[]'::jsonb)
                       )::text
                FROM (
                    SELECT t.name AS name,
                           %s AS dist,
                           jsonb_build_object(
                               'type', 'Feature',
                               'id', t.id,
                               'geometry', ST_AsGeoJSON(ST_Simplify(t.route, 0.0005, true))::jsonb,
                               'properties', %s) AS feature
                    FROM trails t
                    %s
                ) x
                """.formatted(distanceExpr, LIST_PROPERTIES, whereClause);

        return jdbc.sql(sql).params(params).query(String.class).single();
    }

    /** One trail as a GeoJSON Feature with the full-resolution route. */
    public Optional<String> findOneAsFeature(long id) {
        String sql = """
                SELECT jsonb_build_object(
                         'type', 'Feature',
                         'id', t.id,
                         'geometry', ST_AsGeoJSON(t.route)::jsonb,
                         'properties', %s || jsonb_build_object(
                             'description', t.description,
                             'createdBy', t.created_by,
                             'createdAt', t.created_at)
                       )::text
                FROM trails t
                WHERE t.id = :id
                """.formatted(LIST_PROPERTIES);

        return jdbc.sql(sql).param("id", id).query(String.class).optional();
    }

    public long create(CreateTrailRequest request, String wkt, GeoUtils.RouteStats stats, String createdBy) {
        return jdbc.sql("""
                        INSERT INTO trails (name, region, difficulty, description, route,
                                            length_km, elevation_gain_m, max_elevation_m, created_by)
                        VALUES (:name, :region, :difficulty, :description,
                                ST_SetSRID(ST_GeomFromText(:wkt), 4326),
                                :lengthKm, :gain, :maxElevation, :createdBy)
                        RETURNING id
                        """)
                .param("name", request.name().trim())
                .param("region", request.region().trim())
                .param("difficulty", request.difficulty().name())
                .param("description", request.description())
                .param("wkt", wkt)
                .param("lengthKm", stats.lengthKm())
                .param("gain", stats.elevationGainM())
                .param("maxElevation", stats.maxElevationM())
                .param("createdBy", createdBy)
                .query(Long.class)
                .single();
    }

    /** @return true if a row was deleted */
    public boolean delete(long id) {
        return jdbc.sql("DELETE FROM trails WHERE id = :id").param("id", id).update() > 0;
    }

    public List<RegionCount> regions() {
        return jdbc.sql("""
                        SELECT region, COUNT(*) AS trails
                        FROM trails
                        GROUP BY region
                        ORDER BY region
                        """)
                .query(RegionCount.class)
                .list();
    }
}
