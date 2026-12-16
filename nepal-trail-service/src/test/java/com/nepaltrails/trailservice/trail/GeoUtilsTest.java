package com.nepaltrails.trailservice.trail;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

import java.util.List;
import org.junit.jupiter.api.Test;

class GeoUtilsTest {

    @Test
    void haversine_oneDegreeOfLatitudeIsAbout111Km() {
        assertThat(GeoUtils.haversineMeters(0, 0, 0, 1)).isCloseTo(111_195, within(50.0));
    }

    @Test
    void haversine_kathmanduToPokharaIsAbout142Km() {
        double meters = GeoUtils.haversineMeters(85.3240, 27.7172, 83.9856, 28.2096);
        assertThat(meters / 1000).isCloseTo(142.4, within(0.5));
    }

    @Test
    void stats_sumsLengthAscentAndMax() {
        List<List<Double>> route = List.of(
                List.of(0.0, 0.0, 100.0),
                List.of(0.0, 0.5, 300.0),   // +200 up
                List.of(0.0, 1.0, 250.0),   // 50 down, not counted
                List.of(0.0, 1.5, 400.0));  // +150 up

        GeoUtils.RouteStats stats = GeoUtils.stats(route);

        assertThat(stats.lengthKm()).isCloseTo(166.79, within(0.1));
        assertThat(stats.elevationGainM()).isEqualTo(350);
        assertThat(stats.maxElevationM()).isEqualTo(400);
    }

    @Test
    void toWkt_usesPlainDecimalsInLonLatEleOrder() {
        String wkt = GeoUtils.toWkt(List.of(
                List.of(86.8528, 28.0026, 5364.0),
                List.of(0.00001, 1.5, 0.0)));

        assertThat(wkt).isEqualTo("LINESTRING Z (86.8528 28.0026 5364, 0.00001 1.5 0)");
    }

    @Test
    void validate_rejectsBadInput() {
        assertThatThrownBy(() -> GeoUtils.validate(List.of(List.of(1.0, 2.0, 3.0))))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("at least 2");
        assertThatThrownBy(() -> GeoUtils.validate(List.of(List.of(1.0, 2.0), List.of(3.0, 4.0))))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("elevationMetres");
        assertThatThrownBy(() -> GeoUtils.validate(List.of(List.of(1.0, 95.0, 3.0), List.of(3.0, 4.0, 5.0))))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("latitude");
        assertThatThrownBy(() -> GeoUtils.validate(List.of(List.of(181.0, 2.0, 3.0), List.of(3.0, 4.0, 5.0))))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("longitude");
        assertThatThrownBy(() -> GeoUtils.validate(List.of(List.of(1.0, 2.0, 99999.0), List.of(3.0, 4.0, 5.0))))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("elevation");
    }
}
