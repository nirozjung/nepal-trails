package com.nepaltrails.trailservice.trail;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class TrailController {

    private final TrailRepository trails;

    public TrailController(TrailRepository trails) {
        this.trails = trails;
    }

    /**
     * GeoJSON FeatureCollection of trails (public).
     * Optional filters: region, difficulty (EASY|MODERATE|HARD|EXTREME), q (name contains),
     * lat+lon (sort by distance to this point), radiusKm (needs lat+lon).
     */
    @GetMapping(value = "/trails", produces = MediaType.APPLICATION_JSON_VALUE)
    public String list(
            @RequestParam(name = "region", required = false) String region,
            @RequestParam(name = "difficulty", required = false) Difficulty difficulty,
            @RequestParam(name = "q", required = false) String q,
            @RequestParam(name = "lat", required = false) Double lat,
            @RequestParam(name = "lon", required = false) Double lon,
            @RequestParam(name = "radiusKm", required = false) Double radiusKm) {

        if ((lat == null) != (lon == null)) {
            throw new InvalidRequestException("lat and lon must be provided together");
        }
        if (lat != null && (lat < -90 || lat > 90 || lon < -180 || lon > 180)) {
            throw new InvalidRequestException("lat must be -90..90 and lon -180..180");
        }
        if (radiusKm != null) {
            if (lat == null) {
                throw new InvalidRequestException("radiusKm needs lat and lon");
            }
            if (radiusKm <= 0 || radiusKm > 1000) {
                throw new InvalidRequestException("radiusKm must be between 0 and 1000");
            }
        }

        return trails.findAllAsFeatureCollection(new TrailRepository.Filter(
                blankToNull(region), difficulty, blankToNull(q), lat, lon, radiusKm));
    }

    /** One trail with its full-resolution route as a GeoJSON Feature (public). */
    @GetMapping(value = "/trails/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    public String get(@PathVariable("id") long id) {
        return trails.findOneAsFeature(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trail not found"));
    }

    /** Add a trail (any signed-in user). Length, ascent and max elevation are computed server-side. */
    @PostMapping(value = "/trails",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> create(@Valid @RequestBody CreateTrailRequest request,
                                         @AuthenticationPrincipal Jwt jwt) {
        GeoUtils.RouteStats stats = GeoUtils.stats(request.coordinates());
        String wkt = GeoUtils.toWkt(request.coordinates());
        String createdBy = jwt.getClaimAsString("preferred_username");
        long id = trails.create(request, wkt, stats, createdBy != null ? createdBy : jwt.getSubject());
        String body = trails.findOneAsFeature(id).orElseThrow();
        return ResponseEntity.created(URI.create("/api/trails/" + id)).body(body);
    }

    /** Delete a trail (admin role only, enforced in SecurityConfig). */
    @DeleteMapping("/trails/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") long id) {
        if (!trails.delete(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Trail not found");
        }
    }

    /** Regions with trail counts, for filter chips in the app (public). */
    @GetMapping("/regions")
    public List<TrailRepository.RegionCount> regions() {
        return trails.regions();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
