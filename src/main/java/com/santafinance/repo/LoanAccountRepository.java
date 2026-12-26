package com.santafinance.repo;

import com.santafinance.model.LoanAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LoanAccountRepository extends JpaRepository<LoanAccount, Long> {
    List<LoanAccount> findByUserIdOrderByDisbursedOnDescIdDesc(Long userId);
    List<LoanAccount> findAllByOrderByIdDesc();
    List<LoanAccount> findByUserEmailOrderByIdDesc(String email);
    Optional<LoanAccount> findByApplicationId(Long applicationId);
    long countByUserId(Long userId);
}
