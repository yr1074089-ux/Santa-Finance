package com.santafinance.repo;

import com.santafinance.model.LoanDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LoanDocumentRepository extends JpaRepository<LoanDocument, Long> {
    List<LoanDocument> findByApplicationId(Long applicationId);
}
