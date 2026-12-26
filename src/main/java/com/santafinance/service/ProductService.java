package com.santafinance.service;

import com.santafinance.dto.Dtos.ProductRequest;
import com.santafinance.model.LoanProduct;
import com.santafinance.repo.LoanProductRepository;
import com.santafinance.web.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {
    private final LoanProductRepository repo;

    public List<LoanProduct> active() { return repo.findByActiveTrue(); }
    public List<LoanProduct> all() { return repo.findAll(); }

    public LoanProduct get(Long id) {
        return repo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Loan product not found"));
    }

    public LoanProduct create(ProductRequest r) {
        return repo.save(apply(new LoanProduct(), r));
    }

    public LoanProduct update(Long id, ProductRequest r) {
        return repo.save(apply(get(id), r));
    }

    private LoanProduct apply(LoanProduct p, ProductRequest r) {
        if (r.minAmount().compareTo(r.maxAmount()) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Minimum amount cannot be above maximum amount");
        }
        if (r.minTenureMonths() > r.maxTenureMonths()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Minimum tenure cannot be above maximum tenure");
        }
        p.setName(r.name().trim());
        p.setType(r.type());
        p.setDescription(r.description());
        p.setMinAmount(r.minAmount());
        p.setMaxAmount(r.maxAmount());
        p.setMinTenureMonths(r.minTenureMonths());
        p.setMaxTenureMonths(r.maxTenureMonths());
        p.setInterestRate(r.interestRate());
        p.setActive(r.active());
        p.setFeatures(r.features());
        p.setEligibility(r.eligibility());
        p.setDocumentsRequired(r.documentsRequired());
        p.setProcessingFeePercent(r.processingFeePercent());
        p.setPrepaymentChargePercent(r.prepaymentChargePercent());
        return p;
    }
}
