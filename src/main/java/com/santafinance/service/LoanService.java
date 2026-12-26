package com.santafinance.service;

import com.santafinance.dto.Dtos.*;
import com.santafinance.model.*;
import com.santafinance.repo.*;
import com.santafinance.web.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class LoanService {
    private static final Set<LoanStatus> DECISIONS =
            Set.of(LoanStatus.UNDER_REVIEW, LoanStatus.APPROVED, LoanStatus.REJECTED);

    private final LoanApplicationRepository applications;
    private final LoanDocumentRepository documents;
    private final LoanProductRepository products;
    private final UserRepository users;
    private final LoanAccountRepository accountRepo;
    private final FileStorageService storage;

    @Transactional
    public ApplicationView apply(String email, ApplyRequest r) {
        User user = users.findByEmail(email).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sign in again"));
        LoanProduct p = products.findById(r.productId())
                .filter(LoanProduct::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "This loan product is not available"));
        if (r.amount().compareTo(p.getMinAmount()) < 0 || r.amount().compareTo(p.getMaxAmount()) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Amount must be between " + p.getMinAmount().toBigInteger() + " and " + p.getMaxAmount().toBigInteger());
        }
        if (r.tenureMonths() < p.getMinTenureMonths() || r.tenureMonths() > p.getMaxTenureMonths()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Tenure must be between " + p.getMinTenureMonths() + " and " + p.getMaxTenureMonths() + " months");
        }
        LoanApplication a = new LoanApplication();
        a.setUser(user);
        a.setProduct(p);
        a.setAmount(r.amount());
        a.setTenureMonths(r.tenureMonths());
        a.setInterestRate(p.getInterestRate());
        a.setEmi(EmiCalculator.calculate(r.amount(), p.getInterestRate(), r.tenureMonths()).emi());
        a.setMonthlyIncome(r.monthlyIncome());
        a.setPurpose(r.purpose());
        applications.save(a);
        a.setRefNo("SF" + LocalDateTime.now().getYear() + String.format("%06d", a.getId()));
        return view(a);
    }

    @Transactional(readOnly = true)
    public List<ApplicationView> mine(String email) {
        User user = users.findByEmail(email).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sign in again"));
        return applications.findByUserIdOrderByCreatedAtDesc(user.getId()).stream().map(this::view).toList();
    }

    @Transactional(readOnly = true)
    public ApplicationView get(Long id, String email, boolean admin) {
        return view(owned(id, email, admin));
    }

    @Transactional
    public ApplicationView addDocument(Long id, String email, MultipartFile file) {
        LoanApplication a = owned(id, email, false);
        LoanDocument d = new LoanDocument();
        d.setApplication(a);
        d.setOriginalName(file.getOriginalFilename());
        d.setStoredName(storage.store(file));
        documents.save(d);
        return view(a);
    }

    @Transactional(readOnly = true)
    public LoanDocument document(Long docId, String email, boolean admin) {
        LoanDocument d = documents.findById(docId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Document not found"));
        owned(d.getApplication().getId(), email, admin);
        return d;
    }

    public Resource file(LoanDocument d) { return storage.load(d.getStoredName()); }

    // ---------- admin ----------

    @Transactional(readOnly = true)
    public List<ApplicationView> all(LoanStatus status) {
        List<LoanApplication> list = status == null
                ? applications.findAllByOrderByCreatedAtDesc()
                : applications.findByStatusOrderByCreatedAtDesc(status);
        return list.stream().map(this::view).toList();
    }

    @Transactional
    public ApplicationView decide(Long id, DecisionRequest r) {
        if (!DECISIONS.contains(r.status())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Choose under review, approved or rejected");
        }
        if (r.status() == LoanStatus.REJECTED && (r.remarks() == null || r.remarks().isBlank())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Add a reason when rejecting an application");
        }
        LoanApplication a = applications.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Application not found"));
        if (a.getStatus() == LoanStatus.DISBURSED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A disbursed loan cannot be changed");
        }
        a.setStatus(r.status());
        a.setRemarks(r.remarks());
        a.setUpdatedAt(LocalDateTime.now());
        return view(a);
    }

    @Transactional(readOnly = true)
    public Stats stats() {
        List<LoanApplication> all = applications.findAll();
        BigDecimal approved = all.stream().filter(a -> a.getStatus() == LoanStatus.APPROVED || a.getStatus() == LoanStatus.DISBURSED)
                .map(LoanApplication::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new Stats(all.size(), count(all, LoanStatus.SUBMITTED), count(all, LoanStatus.UNDER_REVIEW),
                count(all, LoanStatus.APPROVED), count(all, LoanStatus.REJECTED), count(all, LoanStatus.DISBURSED), approved);
    }

    private long count(List<LoanApplication> l, LoanStatus s) {
        return l.stream().filter(a -> a.getStatus() == s).count();
    }

    private LoanApplication owned(Long id, String email, boolean admin) {
        LoanApplication a = applications.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Application not found"));
        if (!admin && !a.getUser().getEmail().equals(email)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot access this application");
        }
        return a;
    }

    private ApplicationView view(LoanApplication a) {
        List<DocView> docs = documents.findByApplicationId(a.getId()).stream()
                .map(d -> new DocView(d.getId(), d.getOriginalName())).toList();
        return new ApplicationView(a.getId(), a.getRefNo(), a.getUser().getFullName(), a.getUser().getEmail(),
                a.getProduct().getName(), a.getAmount(), a.getTenureMonths(), a.getInterestRate(), a.getEmi(),
                a.getPurpose(), a.getMonthlyIncome(), a.getStatus(), a.getRemarks(), a.getCreatedAt(), docs,
                accountRepo.findByApplicationId(a.getId()).map(LoanAccount::getId).orElse(null));
    }
}
