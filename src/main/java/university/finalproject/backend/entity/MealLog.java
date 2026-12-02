package university.finalproject.backend.entity;

import java.time.Instant;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A recipe the user ate on a given day. Drives the daily progress rings (saved, unlike the old React state). */
@Entity
@Table(name = "meal_log", indexes = @Index(columnList = "user_id, eaten_on"))
@Getter
@Setter
@NoArgsConstructor
public class MealLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "eaten_on", nullable = false)
    private LocalDate eatenOn;

    @Column(length = 20)
    private String slot;

    private Long recipeId;
    @Column(length = 300)
    private String recipeName;
    @Column(length = 2048)
    private String imageUrl;

    /** Servings eaten; the macros below are already multiplied by it. */
    private Double servings = 1.0;
    private Double calories;
    private Double protein;
    private Double fat;
    private Double carbs;

    private Instant createdAt = Instant.now();
}
