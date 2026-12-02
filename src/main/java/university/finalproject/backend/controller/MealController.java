package university.finalproject.backend.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import university.finalproject.backend.dto.MealDtos.DaySummary;
import university.finalproject.backend.dto.MealDtos.HistoryPoint;
import university.finalproject.backend.dto.MealDtos.MealLogDto;
import university.finalproject.backend.dto.MealDtos.MealLogRequest;
import university.finalproject.backend.service.MealLogService;
import university.finalproject.backend.service.RecommendationService;

@RestController
@RequestMapping("/api/meals")
public class MealController {
    private final MealLogService meals;
    private final RecommendationService recommendations;

    public MealController(MealLogService meals, RecommendationService recommendations) {
        this.meals = meals;
        this.recommendations = recommendations;
    }

    /** The day view: targets, what was eaten and the totals. */
    @GetMapping
    public DaySummary day(@AuthenticationPrincipal Long userId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        LocalDate d = date == null ? LocalDate.now() : date;
        List<MealLogDto> list = meals.day(userId, d);
        return new DaySummary(d, recommendations.needs(userId), MealLogService.totals(list), list);
    }

    @GetMapping("/history")
    public List<HistoryPoint> history(@AuthenticationPrincipal Long userId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "7") int days) {
        return meals.history(userId, to == null ? LocalDate.now() : to, Math.max(1, Math.min(days, 31)));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MealLogDto add(@AuthenticationPrincipal Long userId, @Valid @RequestBody MealLogRequest req) {
        return meals.add(userId, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
        meals.delete(userId, id);
    }
}
