package com.santafinance.service;

import com.santafinance.dto.Dtos.*;
import com.santafinance.model.*;
import com.santafinance.repo.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnalyticsService {
    private final LoanApplicationRepository applications;
    private final LoanAccountRepository accounts;
    private final PaymentRepository payments;
    private final TicketRepository tickets;
    private final UserRepository users;

    @Transactional(readOnly = true)
    public Analytics build() {
        List<LoanApplication> apps = applications.findAll();
        List<LoanAccount> accs = accounts.findAll();
        List<Payment> pays = payments.findAll();

        Map<String, Long> byProduct = apps.stream()
                .collect(Collectors.groupingBy(a -> a.getProduct().getName(), TreeMap::new, Collectors.counting()));
        List<Count> productCounts = byProduct.entrySet().stream().map(e -> new Count(e.getKey(), e.getValue())).toList();

        List<Count> statusCounts = new ArrayList<>();
        for (LoanStatus s : LoanStatus.values()) {
            statusCounts.add(new Count(s.name(), apps.stream().filter(a -> a.getStatus() == s).count()));
        }

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM yy", Locale.ENGLISH);
        YearMonth now = YearMonth.now();
        List<MonthStat> monthly = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth m = now.minusMonths(i);
            long appCount = apps.stream().filter(a -> YearMonth.from(a.getCreatedAt()).equals(m)).count();
            BigDecimal disbursed = accs.stream().filter(a -> YearMonth.from(a.getDisbursedOn()).equals(m))
                    .map(LoanAccount::getPrincipal).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal collected = pays.stream().filter(p -> YearMonth.from(p.getPaidAt()).equals(m))
                    .map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            monthly.add(new MonthStat(m.format(fmt), appCount, disbursed, collected));
        }

        BigDecimal totalDisbursed = accs.stream().map(LoanAccount::getPrincipal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalCollected = pays.stream().map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<LoanAccount> active = accs.stream().filter(a -> a.getStatus() == AccountStatus.ACTIVE).toList();
        BigDecimal outstanding = active.stream().map(LoanAccount::getOutstanding).reduce(BigDecimal.ZERO, BigDecimal::add);
        long overdue = active.stream().filter(a -> a.getNextDueDate().isBefore(LocalDate.now())).count();
        long openTickets = tickets.findAll().stream().filter(t -> t.getStatus() != TicketStatus.RESOLVED).count();
        long pendingKyc = users.findByRoleOrderByCreatedAtDesc(Role.CUSTOMER).stream()
                .filter(u -> u.getKycStatus() == KycStatus.PENDING).count();

        return new Analytics(productCounts, statusCounts, monthly, totalDisbursed, totalCollected, outstanding,
                active.size(), overdue, openTickets, pendingKyc);
    }
}
