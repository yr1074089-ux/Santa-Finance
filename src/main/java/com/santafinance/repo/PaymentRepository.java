package com.santafinance.repo;

import com.santafinance.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByLoanAccountIdOrderByIdAsc(Long accountId);
    List<Payment> findByLoanAccountIdOrderByIdDesc(Long accountId);
}
