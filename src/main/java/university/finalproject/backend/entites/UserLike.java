package university.finalproject.backend.entites;

import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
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

    @Column(length = 2048)
    private String imageUrl;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private AppUser user;
}
