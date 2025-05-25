package university.finalproject.backend.entites;

import java.util.List;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@AllArgsConstructor
@NoArgsConstructor
@Setter
@Getter
@Data
@Builder
public class UserLike {

    @Id
    @GeneratedValue
    private Long id;

    private Long recipId;
    private String recipeName;
    private String recipeCategory;
    private List<String> ingredients;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private AppUser user;
}
