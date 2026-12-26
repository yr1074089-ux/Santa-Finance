package com.santafinance.service;

import com.santafinance.dto.Dtos.*;
import com.santafinance.model.*;
import com.santafinance.repo.*;
import com.santafinance.web.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AccountService {
    private static final Set<String> MODES = Set.of("UPI", "NETBANKING", "DEBIT_CARD");
    private static final BigDecimal MIN_PART_PAYMENT = new BigDecimal("1000");

    private final LoanAccountRepository accounts;
    private final PaymentRepository payments;
    private final LoanApplicationRepository applications;

    // ---------- disbursal (admin) ----------

    @Transactional
    public AccountView disburse(Long applicationId) {
        LoanApplication a = applications.findById(applicationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Application not found"));
        if (a.getStatus() != LoanStatus.APPROVED) {
            throw bad("Only approved applications can be disbursed");
        }
        if (a.getUser().getKycStatus() != KycStatus.VERIFIED) {
            throw bad("Verify the customer's KYC before disbursal");
        }
        if (accounts.findByApplicationId(a.getId()).isPresent()) {
            throw bad("This application is already disbursed");
        }
        LoanAccount l = new LoanAccount();
        l.setApplication(a);
        l.setUser(a.getUser());
        l.setProduct(a.getProduct());
        l.setPrincipal(a.getAmount());
        l.setInterestRate(a.getInterestRate());
        l.setTenureMonths(a.getTenureMonths());
        l.setEmi(a.getEmi());
        l.setOutstanding(a.getAmount());
        l.setDisbursedOn(LocalDate.now());
        l.setNextDueDate(LocalDate.now().plusMonths(1));
        accounts.save(l);
        l.setAccountNo("SFL" + String.format("%08d", l.getId()));
        a.setStatus(LoanStatus.DISBURSED);
        a.setUpdatedAt(LocalDateTime.now());
        return view(l);
    }

    // ---------- reads ----------

    @Transactional(readOnly = true)
    public List<AccountView> mine(String email) {
        return accounts.findByUserEmailOrderByIdDesc(email).stream().map(this::view).toList();
    }

    @Transactional(readOnly = true)
    public List<AccountView> all() {
        return accounts.findAllByOrderByIdDesc().stream().map(this::view).toList();
    }

    @Transactional(readOnly = true)
    public AccountView get(Long id, String email, boolean admin) {
        return view(owned(id, email, admin));
    }

    @Transactional(readOnly = true)
    public List<PaymentView> history(Long id, String email, boolean admin) {
        owned(id, email, admin);
        return payments.findByLoanAccountIdOrderByIdDesc(id).stream().map(this::paymentView).toList();
    }

    @Transactional(readOnly = true)
    public List<ScheduleRow> schedule(Long id, String email, boolean admin) {
        LoanAccount l = owned(id, email, admin);
        List<ScheduleRow> rows = new ArrayList<>();
        int no = 1;
        for (Payment p : payments.findByLoanAccountIdOrderByIdAsc(id)) {
            if (p.getType() == PaymentType.EMI) {
                rows.add(new ScheduleRow(no++, p.getDueDate(), p.getAmount(), p.getPrincipalPart(),
                        p.getInterestPart(), p.getBalanceAfter(), true));
            }
        }
        for (ScheduleRow r : projection(l)) {
            rows.add(new ScheduleRow(no++, r.dueDate(), r.emi(), r.principal(), r.interest(), r.balance(), false));
        }
        return rows;
    }

    // ---------- customer actions ----------

    @Transactional
    public AccountView payEmi(Long id, String email, String mode) {
        LoanAccount l = owned(id, email, false);
        checkMode(mode);
        checkActive(l);
        BigDecimal out = l.getOutstanding();
        BigDecimal interest = interest(out, monthlyRate(l));
        BigDecimal principalPart;
        BigDecimal paid;
        if (out.add(interest).compareTo(l.getEmi()) <= 0) {
            principalPart = out;
            paid = out.add(interest);
        } else {
            principalPart = l.getEmi().subtract(interest);
            paid = l.getEmi();
        }
        LocalDate due = l.getNextDueDate();
        l.setOutstanding(out.subtract(principalPart));
        l.setEmisPaid(l.getEmisPaid() + 1);
        l.setNextDueDate(due.plusMonths(1));
        if (l.getOutstanding().signum() <= 0) close(l);
        record(l, PaymentType.EMI, paid, principalPart, interest, BigDecimal.ZERO, mode, due);
        return view(l);
    }

    @Transactional
    public AccountView prepay(Long id, String email, PayRequest r) {
        LoanAccount l = owned(id, email, false);
        checkMode(r.mode());
        checkActive(l);
        BigDecimal amt = r.amount();
        if (amt == null || amt.compareTo(MIN_PART_PAYMENT) < 0) {
            throw bad("Minimum part-payment is Rs 1,000");
        }
        if (amt.compareTo(l.getOutstanding()) >= 0) {
            throw bad("This is more than your outstanding balance. Use foreclose instead");
        }
        BigDecimal charge = percent(l.getProduct().getPrepaymentChargePercent(), amt);
        l.setOutstanding(l.getOutstanding().subtract(amt));
        record(l, PaymentType.PART_PREPAYMENT, amt.add(charge), amt, BigDecimal.ZERO, charge, r.mode(), null);
        return view(l);
    }

    @Transactional(readOnly = true)
    public ForeclosureQuote quote(Long id, String email, boolean admin) {
        LoanAccount l = owned(id, email, admin);
        checkActive(l);
        return buildQuote(l);
    }

    @Transactional
    public AccountView foreclose(Long id, String email, String mode) {
        LoanAccount l = owned(id, email, false);
        checkMode(mode);
        checkActive(l);
        ForeclosureQuote q = buildQuote(l);
        l.setOutstanding(BigDecimal.ZERO);
        close(l);
        record(l, PaymentType.FORECLOSURE, q.total(), q.outstanding(), q.accruedInterest(), q.charges(), mode, null);
        return view(l);
    }

    @Transactional
    public AccountView toggleAutoDebit(Long id, String email) {
        LoanAccount l = owned(id, email, false);
        checkActive(l);
        l.setAutoDebit(!l.isAutoDebit());
        return view(l);
    }

    // ---------- helpers ----------

    private ForeclosureQuote buildQuote(LoanAccount l) {
        BigDecimal out = l.getOutstanding();
        BigDecimal accrued = interest(out, monthlyRate(l));
        BigDecimal charges = percent(l.getProduct().getPrepaymentChargePercent(), out);
        return new ForeclosureQuote(out, accrued, charges, out.add(accrued).add(charges));
    }

    /** Upcoming instalments for the current outstanding balance, EMI unchanged (tenure shortens after part-payment). */
    private List<ScheduleRow> projection(LoanAccount l) {
        List<ScheduleRow> rows = new ArrayList<>();
        if (l.getStatus() != AccountStatus.ACTIVE) return rows;
        BigDecimal r = monthlyRate(l);
        BigDecimal bal = l.getOutstanding();
        LocalDate due = l.getNextDueDate();
        while (bal.signum() > 0 && rows.size() < 600) {
            BigDecimal interest = interest(bal, r);
            BigDecimal principal;
            BigDecimal pay;
            if (bal.add(interest).compareTo(l.getEmi()) <= 0) {
                principal = bal;
                pay = bal.add(interest);
            } else {
                principal = l.getEmi().subtract(interest);
                pay = l.getEmi();
            }
            if (principal.signum() <= 0) break;
            bal = bal.subtract(principal);
            rows.add(new ScheduleRow(0, due, pay, principal, interest, bal, false));
            due = due.plusMonths(1);
        }
        return rows;
    }

    private void record(LoanAccount l, PaymentType type, BigDecimal amount, BigDecimal principal,
                        BigDecimal interest, BigDecimal charges, String mode, LocalDate due) {
        Payment p = new Payment();
        p.setLoanAccount(l);
        p.setType(type);
        p.setAmount(amount);
        p.setPrincipalPart(principal);
        p.setInterestPart(interest);
        p.setCharges(charges);
        p.setBalanceAfter(l.getOutstanding());
        p.setMode(mode);
        p.setDueDate(due);
        p.setReference("TXN" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase());
        payments.save(p);
        p.setReceiptNo("RC" + LocalDate.now().getYear() + String.format("%07d", p.getId()));
    }

    private void close(LoanAccount l) {
        l.setStatus(AccountStatus.CLOSED);
        l.setClosedOn(LocalDate.now());
        l.setAutoDebit(false);
        l.setOutstanding(BigDecimal.ZERO);
        LoanApplication a = l.getApplication();
        a.setUpdatedAt(LocalDateTime.now());
    }

    private static BigDecimal monthlyRate(LoanAccount l) {
        return l.getInterestRate().divide(BigDecimal.valueOf(1200), 10, RoundingMode.HALF_UP);
    }

    private static BigDecimal interest(BigDecimal balance, BigDecimal monthlyRate) {
        return balance.multiply(monthlyRate).setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal percent(BigDecimal pct, BigDecimal base) {
        if (pct == null) return BigDecimal.ZERO.setScale(2);
        return base.multiply(pct).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    private void checkMode(String mode) {
        if (mode == null || !MODES.contains(mode)) throw bad("Choose UPI, net banking or debit card");
    }

    private void checkActive(LoanAccount l) {
        if (l.getStatus() != AccountStatus.ACTIVE) throw bad("This loan account is closed");
    }

    private static ApiException bad(String m) {
        return new ApiException(HttpStatus.BAD_REQUEST, m);
    }

    private LoanAccount owned(Long id, String email, boolean admin) {
        LoanAccount l = accounts.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Loan account not found"));
        if (!admin && !l.getUser().getEmail().equals(email)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot access this loan account");
        }
        return l;
    }

    private PaymentView paymentView(Payment p) {
        return new PaymentView(p.getId(), p.getType(), p.getAmount(), p.getPrincipalPart(), p.getInterestPart(),
                p.getCharges(), p.getBalanceAfter(), p.getMode(), p.getReference(), p.getReceiptNo(),
                p.getDueDate(), p.getPaidAt());
    }

    AccountView view(LoanAccount l) {
        long overdue = 0;
        if (l.getStatus() == AccountStatus.ACTIVE && l.getNextDueDate().isBefore(LocalDate.now())) {
            overdue = ChronoUnit.DAYS.between(l.getNextDueDate(), LocalDate.now());
        }
        BigDecimal pre = l.getProduct().getPrepaymentChargePercent();
        return new AccountView(l.getId(), l.getAccountNo(), l.getProduct().getName(), l.getUser().getFullName(),
                l.getUser().getEmail(), l.getPrincipal(), l.getInterestRate(), l.getTenureMonths(), l.getEmi(),
                l.getOutstanding(), l.getStatus(), l.getDisbursedOn(), l.getNextDueDate(), l.getClosedOn(),
                l.getEmisPaid(), projection(l).size(), l.isAutoDebit(), overdue, pre == null ? BigDecimal.ZERO : pre);
    }
}
