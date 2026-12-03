package university.finalproject.backend.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;

import university.finalproject.backend.dto.MealDtos.HistoryPoint;
import university.finalproject.backend.dto.MealDtos.MealLogDto;
import university.finalproject.backend.dto.MealDtos.MealLogRequest;
import university.finalproject.backend.entity.MealLog;
import university.finalproject.backend.exception.ApiException;
import university.finalproject.backend.repository.MealLogRepository;

@Service
public class MealLogService {
    private final MealLogRepository meals;
    private final AuthService auth;
    private final RecipeService recipes;

    public MealLogService(MealLogRepository meals, AuthService auth, RecipeService recipes) {
        this.meals = meals;
        this.auth = auth;
        this.recipes = recipes;
    }

    @Transactional(readOnly = true)
    public List<MealLogDto> day(Long userId, LocalDate date) {
        return meals.findByUserIdAndEatenOnOrderByCreatedAtAsc(userId, date).stream().map(MealLogService::toDto)
                .toList();
    }

    public static Map<String, Double> totals(List<MealLogDto> list) {
        double cal = 0;
        double pro = 0;
        double fat = 0;
        double carb = 0;
        for (MealLogDto m : list) {
            cal += nz(m.calories());
            pro += nz(m.protein());
            fat += nz(m.fat());
            carb += nz(m.carbs());
        }
        Map<String, Double> t = new LinkedHashMap<>();
        t.put("calories", round(cal));
        t.put("protein", round(pro));
        t.put("fat", round(fat));
        t.put("carbs", round(carb));
        return t;
    }

    @Transactional
    public MealLogDto add(Long userId, MealLogRequest req) {
        JsonNode card = recipes.card(req.recipeId()).orElseThrow(() -> ApiException.notFound("Recipe"));
        double servings = req.servings() == null ? 1.0 : req.servings();
        MealLog m = new MealLog();
        m.setUser(auth.require(userId));
        m.setEatenOn(req.date() == null ? LocalDate.now() : req.date());
        m.setSlot(req.slot());
        m.setRecipeId(req.recipeId());
        m.setRecipeName(card.path("name").asText());
        m.setImageUrl(card.path("image").asText(""));
        m.setServings(servings);
        m.setCalories(nz(LikeService.num(card, "calories")) * servings);
        m.setProtein(nz(LikeService.num(card, "protein")) * servings);
        m.setFat(nz(LikeService.num(card, "fat")) * servings);
        m.setCarbs(nz(LikeService.num(card, "carbs")) * servings);
        return toDto(meals.save(m));
    }

    @Transactional
    public void delete(Long userId, Long id) {
        MealLog m = meals.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Meal"));
        meals.delete(m);
    }

    @Transactional(readOnly = true)
    public List<HistoryPoint> history(Long userId, LocalDate to, int days) {
        LocalDate from = to.minusDays(days - 1L);
        Map<LocalDate, List<MealLogDto>> byDay = new TreeMap<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            byDay.put(d, new ArrayList<>());
        }
        meals.findByUserIdAndEatenOnBetweenOrderByEatenOnAsc(userId, from, to)
                .forEach(m -> byDay.get(m.getEatenOn()).add(toDto(m)));
        return byDay.entrySet().stream().map(e -> new HistoryPoint(e.getKey(), totals(e.getValue()))).toList();
    }

    private static double nz(Double d) {
        return d == null ? 0.0 : d;
    }

    private static double round(double v) {
        return Math.round(v * 10) / 10.0;
    }

    static MealLogDto toDto(MealLog m) {
        return new MealLogDto(m.getId(), m.getEatenOn(), m.getSlot(), m.getRecipeId(), m.getRecipeName(),
                m.getImageUrl(), m.getServings(), m.getCalories(), m.getProtein(), m.getFat(), m.getCarbs());
    }
}
