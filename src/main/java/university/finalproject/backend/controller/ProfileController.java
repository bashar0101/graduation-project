package university.finalproject.backend.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;

import jakarta.validation.Valid;
import university.finalproject.backend.dto.ProfileDto;
import university.finalproject.backend.service.ProfileService;
import university.finalproject.backend.service.RecommendationService;

@RestController
@RequestMapping("/api")
public class ProfileController {
    private final ProfileService profiles;
    private final RecommendationService recommendations;

    public ProfileController(ProfileService profiles, RecommendationService recommendations) {
        this.profiles = profiles;
        this.recommendations = recommendations;
    }

    @GetMapping("/profile")
    public ProfileDto get(@AuthenticationPrincipal Long userId) {
        return profiles.get(userId);
    }

    @PutMapping("/profile")
    public ProfileDto save(@AuthenticationPrincipal Long userId, @Valid @RequestBody ProfileDto dto) {
        return profiles.save(userId, dto);
    }

    /** Daily calories and macros for the signed-in user, plus per-meal targets. */
    @GetMapping("/needs")
    public JsonNode needs(@AuthenticationPrincipal Long userId) {
        return recommendations.needs(userId);
    }
}
