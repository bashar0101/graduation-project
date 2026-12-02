package university.finalproject.backend.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import university.finalproject.backend.entity.MealLog;

public interface MealLogRepository extends JpaRepository<MealLog, Long> {
    List<MealLog> findByUserIdAndEatenOnOrderByCreatedAtAsc(Long userId, LocalDate eatenOn);

    List<MealLog> findByUserIdAndEatenOnBetweenOrderByEatenOnAsc(Long userId, LocalDate from, LocalDate to);

    Optional<MealLog> findByIdAndUserId(Long id, Long userId);
}
