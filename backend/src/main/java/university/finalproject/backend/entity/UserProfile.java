package university.finalproject.backend.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Body data and food preferences used to compute targets and recommendations. One per user. */
@Entity
@Table(name = "user_profile")
@Getter
@Setter
@NoArgsConstructor
public class UserProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private AppUser user;

    private Integer age;
    /** male or female */
    private String gender;
    /** kg */
    private Double weight;
    /** cm */
    private Double height;
    /** sedentary, light, moderate, active, very_active */
    private String activityLevel;
    /** lose_weight, maintain_weight, gain_muscle */
    private String goal;

    /** Comma separated lists; small and always read together with the profile. */
    @Column(length = 200)
    private String diets;
    @Column(length = 1000)
    private String dislikedIngredients;
    @Column(length = 1000)
    private String likedIngredients;

    private Integer maxMinutes;

    private Instant updatedAt = Instant.now();
}
