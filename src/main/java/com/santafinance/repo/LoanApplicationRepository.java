package com.santafinance.repo;

import com.santafinance.model.LoanApplication;
import com.santafinance.model.LoanStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LoanApplicationRepository extends JpaRepository<LoanApplication, Long> {
    List<LoanApplication> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<LoanApplication> findByStatusOrderByCreatedAtDesc(LoanStatus status);
    List<LoanApplication> findAllByOrderByCreatedAtDesc();
}
