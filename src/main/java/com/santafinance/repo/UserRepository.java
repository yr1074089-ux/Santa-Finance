package com.santafinance.repo;

import com.santafinance.model.User;
import com.santafinance.model.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    boolean existsByPhone(String phone);
    Optional<User> findFirstByPhone(String phone);
    List<User> findByRoleOrderByCreatedAtDesc(Role role);
}
