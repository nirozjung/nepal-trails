package com.nepaltrails.trailservice.trail;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Body of POST /api/trails.
 * "coordinates" uses GeoJSON order: [[longitude, latitude, elevationMetres], ...]
 */
public record CreateTrailRequest(
        @NotBlank @Size(max = 200) String name,
        @NotBlank @Size(max = 100) String region,
        @NotNull Difficulty difficulty,
        @Size(max = 5000) String description,
        @NotNull @Size(min = 2, max = 20000) List<@NotNull List<@NotNull Double>> coordinates) {
}
