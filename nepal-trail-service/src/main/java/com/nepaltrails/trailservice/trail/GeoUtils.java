package com.nepaltrails.trailservice.trail;

import java.math.BigDecimal;
import java.util.List;

/**
 * Small, dependency-free geometry helpers. Kept pure so they are easy to unit test.
 * Coordinates are always [longitude, latitude, elevationMetres] (GeoJSON order).
 */
public final class GeoUtils {

    private static final double EARTH_RADIUS_M = 6_371_008.8;
    private static final double MIN_ELEVATION_M = -500;
    private static final double MAX_ELEVATION_M = 9_000;

    private GeoUtils() {
    }

    public record RouteStats(double lengthKm, int elevationGainM, int maxElevationM) {
    }

    /** Great-circle distance between two points, in metres. */
    public static double haversineMeters(double lon1, double lat1, double lon2, double lat2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1.0, Math.sqrt(a)));
    }

    /** Throws InvalidRequestException with a client-friendly message if the route is not usable. */
    public static void validate(List<List<Double>> coordinates) {
        if (coordinates == null || coordinates.size() < 2) {
            throw new InvalidRequestException("A route needs at least 2 points");
        }
        for (int i = 0; i < coordinates.size(); i++) {
            List<Double> c = coordinates.get(i);
            if (c == null || c.size() != 3 || c.get(0) == null || c.get(1) == null || c.get(2) == null) {
                throw new InvalidRequestException(
                        "Point " + i + " must be [longitude, latitude, elevationMetres]");
            }
            double lon = c.get(0);
            double lat = c.get(1);
            double ele = c.get(2);
            if (!Double.isFinite(lon) || lon < -180 || lon > 180) {
                throw new InvalidRequestException("Point " + i + ": longitude must be between -180 and 180");
            }
            if (!Double.isFinite(lat) || lat < -90 || lat > 90) {
                throw new InvalidRequestException("Point " + i + ": latitude must be between -90 and 90");
            }
            if (!Double.isFinite(ele) || ele < MIN_ELEVATION_M || ele > MAX_ELEVATION_M) {
                throw new InvalidRequestException("Point " + i + ": elevation must be between "
                        + (int) MIN_ELEVATION_M + " and " + (int) MAX_ELEVATION_M + " metres");
            }
        }
    }

    /**
     * Length (horizontal great-circle distance), total ascent and highest point of a route.
     * Ascent is the sum of all uphill steps between consecutive points, so very noisy GPS data
     * will overstate it. Smooth or simplify recordings before sending them.
     */
    public static RouteStats stats(List<List<Double>> coordinates) {
        validate(coordinates);
        double meters = 0;
        double gain = 0;
        double max = coordinates.get(0).get(2);
        for (int i = 1; i < coordinates.size(); i++) {
            List<Double> a = coordinates.get(i - 1);
            List<Double> b = coordinates.get(i);
            meters += haversineMeters(a.get(0), a.get(1), b.get(0), b.get(1));
            double delta = b.get(2) - a.get(2);
            if (delta > 0) {
                gain += delta;
            }
            max = Math.max(max, b.get(2));
        }
        double lengthKm = Math.round(meters / 10.0) / 100.0; // 2 decimals
        return new RouteStats(lengthKm, (int) Math.round(gain), (int) Math.round(max));
    }

    /** Builds a WKT "LINESTRING Z (...)" string. Uses plain decimals so PostGIS always parses it. */
    public static String toWkt(List<List<Double>> coordinates) {
        validate(coordinates);
        StringBuilder sb = new StringBuilder("LINESTRING Z (");
        for (int i = 0; i < coordinates.size(); i++) {
            if (i > 0) {
                sb.append(", ");
            }
            List<Double> c = coordinates.get(i);
            sb.append(plain(c.get(0))).append(' ')
                    .append(plain(c.get(1))).append(' ')
                    .append(plain(c.get(2)));
        }
        return sb.append(')').toString();
    }

    private static String plain(double value) {
        return BigDecimal.valueOf(value).stripTrailingZeros().toPlainString();
    }
}
