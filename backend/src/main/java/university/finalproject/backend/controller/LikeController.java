package university.finalproject.backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import university.finalproject.backend.dto.LikeDtos.CategoryCount;
import university.finalproject.backend.dto.LikeDtos.LikeDto;
import university.finalproject.backend.dto.LikeDtos.LikeRequest;
import university.finalproject.backend.service.LikeService;

@RestController
@RequestMapping("/api/likes")
public class LikeController {
    private final LikeService likes;

    public LikeController(LikeService likes) {
        this.likes = likes;
    }

    @GetMapping
    public List<LikeDto> list(@AuthenticationPrincipal Long userId) {
        return likes.list(userId);
    }

    @GetMapping("/ids")
    public List<Long> ids(@AuthenticationPrincipal Long userId) {
        return likes.ids(userId);
    }

    @GetMapping("/stats")
    public List<CategoryCount> stats(@AuthenticationPrincipal Long userId) {
        return likes.topCategories(userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LikeDto like(@AuthenticationPrincipal Long userId, @Valid @RequestBody LikeRequest req) {
        return likes.like(userId, req.recipeId());
    }

    @DeleteMapping("/{recipeId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unlike(@AuthenticationPrincipal Long userId, @PathVariable Long recipeId) {
        likes.unlike(userId, recipeId);
    }
}
