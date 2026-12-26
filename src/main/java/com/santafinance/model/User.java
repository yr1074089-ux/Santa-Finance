package com.santafinance.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private String fullName;
    @Column(nullable = false, unique = true)
    private String email;
    private String phone;
    @Column(nullable = false)
    private String password;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private Role role = Role.CUSTOMER;
    private LocalDateTime createdAt = LocalDateTime.now();

    // profile and KYC (all optional so older rows still load)
    private LocalDate dob;
    @Column(length = 300)
    private String address;
    private String city;
    private String pincode;
    @Column(length = 10)
    private String pan;
    @Enumerated(EnumType.STRING)
    private KycStatus kycStatus = KycStatus.NOT_SUBMITTED;
    @Column(length = 300)
    private String kycRemarks;
    private Integer creditScore;
}
