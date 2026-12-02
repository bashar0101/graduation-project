package university.finalproject.backend.service;

import java.time.Instant;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import university.finalproject.backend.dto.ProfileDto;
import university.finalproject.backend.entity.UserProfile;
import university.finalproject.backend.exception.ApiException;
import university.finalproject.backend.repository.UserProfileRepository;

@Service
public class ProfileService {
    private final UserProfileRepository profiles;
    private final AuthService auth;

    public ProfileService(UserProfileRepository profiles, AuthService auth) {
        this.profiles = profiles;
        this.auth = auth;
    }

    @Transactional(readOnly = true)
    public ProfileDto get(Long userId) {
        return toDto(require(userId));
    }

    public UserProfile require(Long userId) {
        return profiles.findByUserId(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Please complete your profile first"));
    }

    /** Create or update: there is exactly one profile per user (the old code could create several). */
    @Transactional
    public ProfileDto save(Long userId, ProfileDto dto) {
        UserProfile p = profiles.findByUserId(userId).orElseGet(() -> {
            UserProfile np = new UserProfile();
            np.setUser(auth.require(userId));
            return np;
        });
        p.setAge(dto.age());
        p.setGender(dto.gender());
        p.setWeight(dto.weight());
        p.setHeight(dto.height());
        p.setActivityLevel(dto.activityLevel());
        p.setGoal(dto.goal());
        p.setDiets(join(dto.diets()));
        p.setDislikedIngredients(join(dto.dislikedIngredients()));
        p.setLikedIngredients(join(dto.likedIngredients()));
        p.setMaxMinutes(dto.maxMinutes());
        p.setUpdatedAt(Instant.now());
        return toDto(profiles.save(p));
    }

    /** The body data in the shape the Python service expects. */
    public static Map<String, Object> mlProfile(UserProfile p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("age", p.getAge());
        m.put("gender", p.getGender());
        m.put("weight", p.getWeight());
        m.put("height", p.getHeight());
        m.put("activity_level", p.getActivityLevel());
        m.put("goal", p.getGoal());
        return m;
    }

    public static ProfileDto toDto(UserProfile p) {
        return new ProfileDto(p.getAge(), p.getGender(), p.getWeight(), p.getHeight(), p.getActivityLevel(),
                p.getGoal(), split(p.getDiets()), split(p.getDislikedIngredients()), split(p.getLikedIngredients()),
                p.getMaxMinutes());
    }

    public static List<String> split(String s) {
        if (s == null || s.isBlank()) {
            return List.of();
        }
        return Arrays.stream(s.split(",")).map(String::trim).filter(x -> !x.isEmpty()).toList();
    }

    private static String join(List<String> list) {
        if (list == null) {
            return "";
        }
        return String.join(",", list.stream()
                .map(x -> x.replace(",", " ").trim().toLowerCase(Locale.ROOT))
                .filter(x -> !x.isEmpty()).distinct().toList());
    }
}
