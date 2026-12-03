package university.finalproject.backend.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A liked recipe. A small snapshot (name, image, macros) is stored so the favourites page renders
 * even when the recommendation service is offline.
 */
@Entity
@Table(name = "user_like", uniqueConstraints = @UniqueConstraint(columnNames = { "user_id", "recipe_id" }))
@Getter
@Setter
@NoArgsConstructor
public class UserLike {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "recipe_id", nullable = false)
    private Long recipeId;

    @Column(length = 300)
    private String recipeName;
    @Column(length = 120)
    private String category;
    @Column(length = 2048)
    private String imageUrl;
    private Double calories;
    private Double protein;
    private Double fat;
    private Double carbs;

    private Instant createdAt = Instant.now();
}
