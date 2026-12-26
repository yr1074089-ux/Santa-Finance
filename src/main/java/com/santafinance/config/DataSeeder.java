package com.santafinance.config;

import com.santafinance.dto.Dtos.TicketRequest;
import com.santafinance.model.*;
import com.santafinance.repo.*;
import com.santafinance.service.AccountService;
import com.santafinance.service.EmiCalculator;
import com.santafinance.service.TicketService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {
    private final UserRepository users;
    private final LoanProductRepository products;
    private final LoanApplicationRepository applications;
    private final LoanAccountRepository accounts;
    private final BranchRepository branches;
    private final PasswordEncoder encoder;
    private final AccountService accountService;
    private final TicketService ticketService;

    @Value("${santa.admin.email}") private String adminEmail;
    @Value("${santa.admin.password}") private String adminPassword;
    @Value("${santa.seed-demo:true}") private boolean seedDemo;

    @Override
    public void run(String... args) {
        boolean fresh = users.count() == 0;
        if (fresh) {
            User admin = new User();
            admin.setFullName("Santa Finance Admin");
            admin.setEmail(adminEmail);
            admin.setPassword(encoder.encode(adminPassword));
            admin.setRole(Role.ADMIN);
            users.save(admin);
        }
        if (products.count() == 0) seedProducts();
        if (branches.count() == 0) seedBranches();
        if (fresh && seedDemo) seedDemoData();
    }

    // ---------- products ----------
    private void seedProducts() {
        add("Home Loan", LoanType.HOME, "Buy, build or renovate your home with a long, steady repayment.",
                500000, 20000000, 60, 360, "8.75", "0.50", "0.00",
                "Loan up to Rs 2 crore\nTenure up to 30 years\nBalance transfer with top-up\nPart-payments with no charge\nTrack disbursal and EMIs online",
                "Age 21 to 65 at the end of the loan\nSalaried or self-employed\nMinimum monthly income Rs 25,000\nCredit score of 700 or above preferred",
                "Identity and address proof\nLast 3 months salary slips or 2 years ITR\nLast 6 months bank statement\nProperty papers");
        add("Personal Loan", LoanType.PERSONAL, "Funds for weddings, travel, studies or medical needs. No collateral.",
                50000, 2000000, 12, 60, "12.50", "2.00", "2.00",
                "No collateral needed\nFlexible tenure of 1 to 5 years\nFully online application\nPart-payment and foreclosure allowed",
                "Age 23 to 58\nSalaried with at least 1 year of experience\nMinimum monthly income Rs 20,000\nCredit score of 680 or above preferred",
                "PAN and address proof\nLast 3 months salary slips\nLast 3 months bank statement");
        add("Business Loan", LoanType.BUSINESS, "Working capital and growth funding for small and medium businesses.",
                200000, 10000000, 12, 84, "13.25", "2.00", "3.00",
                "Loan up to Rs 1 crore\nTenure up to 7 years\nUse for stock, machinery or expansion\nRepay through auto-debit",
                "Business running for at least 3 years\nAge 25 to 65\nAnnual turnover of Rs 15 lakh or more\nProfit-making for the last 2 years",
                "PAN of the business and owner\nGST registration and returns\nLast 2 years ITR\nLast 12 months bank statement");
        add("Loan Against Property", LoanType.PROPERTY, "Borrow against your house, shop or office at a lower rate.",
                500000, 30000000, 36, 180, "10.40", "1.00", "2.00",
                "Loan up to Rs 3 crore\nTenure up to 15 years\nKeep using your property\nLower rate than unsecured loans",
                "Age 25 to 65\nSalaried, self-employed or business owner\nProperty must be owned and free of disputes",
                "Identity and address proof\nIncome proof\nProperty title documents\nLast 12 months bank statement");
        add("Used Car Loan", LoanType.VEHICLE, "Finance a pre-owned car with a short, simple repayment.",
                100000, 3000000, 12, 72, "11.20", "1.50", "2.00",
                "Finance up to 85% of the car value\nTenure up to 6 years\nQuick valuation\nPart-payment and foreclosure allowed",
                "Age 23 to 60\nSalaried or self-employed\nMinimum monthly income Rs 20,000\nCar not older than 8 years at the end of the loan",
                "Identity and address proof\nIncome proof\nBank statement\nCar registration papers and valuation report");
    }

    private void add(String name, LoanType type, String desc, long min, long max, int minT, int maxT, String rate,
                     String fee, String prepay, String features, String eligibility, String docs) {
        LoanProduct p = new LoanProduct();
        p.setName(name);
        p.setType(type);
        p.setDescription(desc);
        p.setMinAmount(BigDecimal.valueOf(min));
        p.setMaxAmount(BigDecimal.valueOf(max));
        p.setMinTenureMonths(minT);
        p.setMaxTenureMonths(maxT);
        p.setInterestRate(new BigDecimal(rate));
        p.setProcessingFeePercent(new BigDecimal(fee));
        p.setPrepaymentChargePercent(new BigDecimal(prepay));
        p.setFeatures(features);
        p.setEligibility(eligibility);
        p.setDocumentsRequired(docs);
        p.setActive(true);
        products.save(p);
    }

    // ---------- branches (sample addresses) ----------
    private void seedBranches() {
        branch("Hazratganj", "Lucknow", "Uttar Pradesh", "226001", "Sample Address, Hazratganj");
        branch("Gomti Nagar", "Lucknow", "Uttar Pradesh", "226010", "Sample Address, Vibhuti Khand, Gomti Nagar");
        branch("Connaught Place", "New Delhi", "Delhi", "110001", "Sample Address, Connaught Place");
        branch("Andheri East", "Mumbai", "Maharashtra", "400069", "Sample Address, Andheri East");
        branch("Koregaon Park", "Pune", "Maharashtra", "411001", "Sample Address, Koregaon Park");
        branch("MG Road", "Bengaluru", "Karnataka", "560001", "Sample Address, MG Road");
        branch("Banjara Hills", "Hyderabad", "Telangana", "500034", "Sample Address, Banjara Hills");
        branch("T Nagar", "Chennai", "Tamil Nadu", "600017", "Sample Address, T Nagar");
        branch("Park Street", "Kolkata", "West Bengal", "700016", "Sample Address, Park Street");
        branch("C-Scheme", "Jaipur", "Rajasthan", "302001", "Sample Address, C-Scheme");
        branch("CG Road", "Ahmedabad", "Gujarat", "380009", "Sample Address, CG Road");
        branch("Boring Road", "Patna", "Bihar", "800001", "Sample Address, Boring Road");
    }

    private void branch(String name, String city, String state, String pin, String address) {
        Branch b = new Branch();
        b.setName("Santa Finance " + name);
        b.setCity(city);
        b.setState(state);
        b.setPincode(pin);
        b.setAddress(address);
        b.setPhone("1800-000-0000");
        branches.save(b);
    }

    // ---------- demo customers ----------
    private void seedDemoData() {
        LoanProduct personal = byName("Personal Loan");
        LoanProduct car = byName("Used Car Loan");
        LoanProduct home = byName("Home Loan");

        User demo = customer("Demo Customer", "demo@santafinance.com", "9876543210", KycStatus.VERIFIED, "ABCDE1234F", 782);
        LoanApplication a1 = application(demo, personal, 500000, 36, "Home renovation", 85000, LoanStatus.DISBURSED);
        LoanAccount acc = new LoanAccount();
        acc.setApplication(a1);
        acc.setUser(demo);
        acc.setProduct(personal);
        acc.setPrincipal(a1.getAmount());
        acc.setInterestRate(a1.getInterestRate());
        acc.setTenureMonths(36);
        acc.setEmi(a1.getEmi());
        acc.setOutstanding(a1.getAmount());
        acc.setDisbursedOn(LocalDate.now().minusMonths(4));
        acc.setNextDueDate(acc.getDisbursedOn().plusMonths(1));
        accounts.save(acc);
        acc.setAccountNo("SFL" + String.format("%08d", acc.getId()));
        accounts.save(acc);
        for (int i = 0; i < 3; i++) accountService.payEmi(acc.getId(), demo.getEmail(), "UPI");

        application(demo, car, 600000, 48, "Buying a used hatchback", 85000, LoanStatus.SUBMITTED);
        ticketService.raise(demo.getEmail(), new TicketRequest("Statement", "Need my interest certificate",
                "Please share the interest certificate for the last financial year."));

        User priya = customer("Priya Verma", "priya@santafinance.com", "9123456780", KycStatus.PENDING, "PQRST5678U", 735);
        application(priya, home, 2500000, 240, "Buying a flat", 150000, LoanStatus.APPROVED);
    }

    private User customer(String name, String email, String phone, KycStatus kyc, String pan, int score) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setPhone(phone);
        u.setPassword(encoder.encode("Demo@1234"));
        u.setRole(Role.CUSTOMER);
        u.setKycStatus(kyc);
        u.setPan(pan);
        u.setDob(LocalDate.of(1990, 5, 14));
        u.setAddress("Sample Address, 12 Park Road");
        u.setCity("Lucknow");
        u.setPincode("226001");
        u.setCreditScore(score);
        return users.save(u);
    }

    private LoanApplication application(User u, LoanProduct p, long amount, int months, String purpose,
                                        long income, LoanStatus status) {
        LoanApplication a = new LoanApplication();
        a.setUser(u);
        a.setProduct(p);
        a.setAmount(BigDecimal.valueOf(amount));
        a.setTenureMonths(months);
        a.setInterestRate(p.getInterestRate());
        a.setEmi(EmiCalculator.calculate(a.getAmount(), p.getInterestRate(), months).emi());
        a.setMonthlyIncome(BigDecimal.valueOf(income));
        a.setPurpose(purpose);
        a.setStatus(status);
        a.setCreatedAt(LocalDateTime.now().minusDays(status == LoanStatus.SUBMITTED ? 1 : 10));
        applications.save(a);
        a.setRefNo("SF" + LocalDate.now().getYear() + String.format("%06d", a.getId()));
        return applications.save(a);
    }

    private LoanProduct byName(String name) {
        return products.findAll().stream().filter(p -> p.getName().equals(name)).findFirst().orElseThrow();
    }
}
