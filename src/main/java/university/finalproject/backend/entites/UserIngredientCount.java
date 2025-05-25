package university.finalproject.backend.entites;

import org.hibernate.annotations.SecondaryRow;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@SecondaryRow
public class UserIngredientCount {

    @Id
    @GeneratedValue
    private Long id;

    private String ingredient;

    private int count;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private AppUser user;
}
