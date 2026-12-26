package com.santafinance.dto;

import com.santafinance.model.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class Dtos {
    private Dtos() {}

    // ---------- auth ----------
    public record RegisterRequest(
            @NotBlank(message = "Full name is required") String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email") String email,
            @Pattern(regexp = "\\d{10}", message = "Phone must be 10 digits") String phone,
            @Size(min = 8, message = "Password must be at least 8 characters") String password) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required") String email,
            @NotBlank(message = "Password is required") String password) {}

    public record OtpRequest(
            @Pattern(regexp = "\\d{10}", message = "Enter a 10-digit mobile number") String phone) {}

    public record OtpVerify(
            @Pattern(regexp = "\\d{10}", message = "Enter a 10-digit mobile number") String phone,
            @Pattern(regexp = "\\d{6}", message = "Enter the 6-digit OTP") String otp) {}

    public record AuthResponse(String token, String fullName, String email, String role) {}

    // ---------- products ----------
    public record ProductRequest(
            @NotBlank(message = "Name is required") String name,
            @NotNull(message = "Type is required") LoanType type,
            @Size(max = 500, message = "Description is too long") String description,
            @NotNull @Positive(message = "Minimum amount must be positive") BigDecimal minAmount,
            @NotNull @Positive(message = "Maximum amount must be positive") BigDecimal maxAmount,
            @Min(value = 1, message = "Minimum tenure must be at least 1 month") int minTenureMonths,
            @Min(value = 1, message = "Maximum tenure must be at least 1 month") int maxTenureMonths,
            @NotNull @DecimalMin(value = "0.1", message = "Interest rate must be above 0") BigDecimal interestRate,
            boolean active,
            @Size(max = 1000, message = "Features are too long") String features,
            @Size(max = 1000, message = "Eligibility is too long") String eligibility,
            @Size(max = 1000, message = "Documents list is too long") String documentsRequired,
            @DecimalMin(value = "0", message = "Processing fee cannot be negative") BigDecimal processingFeePercent,
            @DecimalMin(value = "0", message = "Prepayment charge cannot be negative") BigDecimal prepaymentChargePercent) {}

    public record EmiResponse(BigDecimal emi, BigDecimal totalPayment, BigDecimal totalInterest) {}

    // ---------- applications ----------
    public record ApplyRequest(
            @NotNull(message = "Choose a loan product") Long productId,
            @NotNull @Positive(message = "Enter a loan amount") BigDecimal amount,
            @Min(value = 1, message = "Enter a tenure in months") int tenureMonths,
            @NotNull @Positive(message = "Enter your monthly income") BigDecimal monthlyIncome,
            @Size(max = 200, message = "Purpose is too long") String purpose) {}

    public record DecisionRequest(
            @NotNull(message = "Choose a status") LoanStatus status,
            @Size(max = 500, message = "Remarks are too long") String remarks) {}

    public record DocView(Long id, String name) {}

    public record ApplicationView(
            Long id, String refNo, String applicantName, String applicantEmail, String productName,
            BigDecimal amount, int tenureMonths, BigDecimal interestRate, BigDecimal emi,
            String purpose, BigDecimal monthlyIncome, LoanStatus status, String remarks,
            LocalDateTime createdAt, List<DocView> documents, Long accountId) {}

    // ---------- loan accounts ----------
    public record AccountView(
            Long id, String accountNo, String productName, String customerName, String customerEmail,
            BigDecimal principal, BigDecimal interestRate, int tenureMonths, BigDecimal emi,
            BigDecimal outstanding, AccountStatus status, LocalDate disbursedOn, LocalDate nextDueDate,
            LocalDate closedOn, int emisPaid, int remainingEmis, boolean autoDebit, long overdueDays,
            BigDecimal prepaymentChargePercent) {}

    public record PaymentView(
            Long id, PaymentType type, BigDecimal amount, BigDecimal principalPart, BigDecimal interestPart,
            BigDecimal charges, BigDecimal balanceAfter, String mode, String reference, String receiptNo,
            LocalDate dueDate, LocalDateTime paidAt) {}

    public record ScheduleRow(int no, LocalDate dueDate, BigDecimal emi, BigDecimal principal,
                              BigDecimal interest, BigDecimal balance, boolean paid) {}

    public record PayRequest(@NotBlank(message = "Choose a payment mode") String mode, BigDecimal amount) {}

    public record ForeclosureQuote(BigDecimal outstanding, BigDecimal accruedInterest,
                                   BigDecimal charges, BigDecimal total) {}

    // ---------- profile and KYC ----------
    public record ProfileUpdate(
            @NotBlank(message = "Full name is required") String fullName,
            @Pattern(regexp = "\\d{10}", message = "Phone must be 10 digits") String phone) {}

    public record KycRequest(
            @Pattern(regexp = "[A-Z]{5}[0-9]{4}[A-Z]", message = "Enter a valid PAN, for example ABCDE1234F") String pan,
            @NotNull(message = "Enter your date of birth") @Past(message = "Date of birth must be in the past") LocalDate dob,
            @NotBlank(message = "Enter your address") @Size(max = 300, message = "Address is too long") String address,
            @NotBlank(message = "Enter your city") String city,
            @Pattern(regexp = "\\d{6}", message = "Pincode must be 6 digits") String pincode) {}

    public record ChangePassword(
            @NotBlank(message = "Enter your current password") String current,
            @Size(min = 8, message = "New password must be at least 8 characters") String newPassword) {}

    public record ProfileView(
            Long id, String fullName, String email, String phone, String role, String address, String city,
            String pincode, LocalDate dob, String panMasked, KycStatus kycStatus, String kycRemarks,
            Integer creditScore) {}

    public record KycDecision(
            @NotNull(message = "Choose verify or reject") KycStatus status,
            @Size(max = 300, message = "Remarks are too long") String remarks) {}

    public record CustomerView(
            Long id, String fullName, String email, String phone, KycStatus kycStatus, String pan, LocalDate dob,
            String address, String city, String pincode, long loans, LocalDateTime createdAt) {}

    // ---------- support ----------
    public record TicketRequest(
            @NotBlank(message = "Choose a category") String category,
            @NotBlank(message = "Enter a subject") @Size(max = 120, message = "Subject is too long") String subject,
            @NotBlank(message = "Describe your issue") @Size(max = 1000, message = "Description is too long") String description) {}

    public record TicketUpdate(
            @NotNull(message = "Choose a status") TicketStatus status,
            @Size(max = 1000, message = "Response is too long") String response) {}

    public record TicketView(
            Long id, String ticketNo, String category, String subject, String description, TicketStatus status,
            String response, String customerName, String customerEmail, LocalDateTime createdAt, LocalDateTime updatedAt) {}

    // ---------- admin analytics ----------
    public record Stats(long total, long submitted, long underReview, long approved, long rejected,
                        long disbursed, BigDecimal sanctionedAmount) {}

    public record Count(String label, long value) {}

    public record MonthStat(String month, long applications, BigDecimal disbursed, BigDecimal collected) {}

    public record Analytics(List<Count> byProduct, List<Count> byStatus, List<MonthStat> monthly,
                            BigDecimal totalDisbursed, BigDecimal totalCollected, BigDecimal portfolioOutstanding,
                            long activeAccounts, long overdueAccounts, long openTickets, long pendingKyc) {}
}
