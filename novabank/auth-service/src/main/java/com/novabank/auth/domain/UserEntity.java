package com.novabank.auth.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "users", schema = "auth")
public class UserEntity {

    @Id
    private UUID id;

    @Column(nullable = false, length = 180)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "first_name", nullable = false, length = 60)
    private String firstName;

    @Column(name = "last_name", nullable = false, length = 60)
    private String lastName;

    @Column(length = 20)
    private String phone;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(name = "address_line1", length = 180)
    private String addressLine1;

    @Column(name = "address_line2", length = 180)
    private String addressLine2;

    @Column(length = 100)
    private String city;

    @Column(length = 100)
    private String state;

    @Column(name = "postal_code", length = 30)
    private String postalCode;

    @Column(length = 80)
    private String country;

    @Column(name = "employer_name", length = 150)
    private String employerName;

    @Column(name = "employment_type", length = 30)
    private String employmentType;

    @Column(name = "annual_salary_usd", precision = 14, scale = 2)
    private BigDecimal annualSalaryUsd;

    @Column(name = "identity_doc_type", length = 30)
    private String identityDocType;

    @Column(name = "identity_doc_encrypted")
    private String identityDocEncrypted;

    @Column(name = "identity_doc_hash", length = 64)
    private String identityDocHash;

    @Column(name = "identity_doc_last4", length = 4)
    private String identityDocLast4;

    @Enumerated(EnumType.STRING)
    @Column(name = "kyc_status", nullable = false, length = 30)
    private KycStatus kycStatus = KycStatus.PENDING;

    @Column(name = "photo_data_url")
    private String photoDataUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role = Role.CUSTOMER;

    @Column(name = "email_verified", nullable = false)
    private boolean emailVerified;

    @Column(name = "failed_login_attempts", nullable = false)
    private int failedLoginAttempts;

    @Column(name = "locked_until")
    private Instant lockedUntil;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected UserEntity() {
    }

    public UserEntity(UUID id, String email, String passwordHash, String firstName, String lastName,
                      String phone, LocalDate dateOfBirth, Role role, Instant now) {
        this.id = id;
        this.email = email;
        this.passwordHash = passwordHash;
        this.firstName = firstName;
        this.lastName = lastName;
        this.phone = phone;
        this.dateOfBirth = dateOfBirth;
        this.role = role;
        this.kycStatus = KycStatus.PENDING;
        this.emailVerified = false;
        this.failedLoginAttempts = 0;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public String getFirstName() { return firstName; }
    public String getLastName() { return lastName; }
    public String getPhone() { return phone; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public String getAddressLine1() { return addressLine1; }
    public String getAddressLine2() { return addressLine2; }
    public String getCity() { return city; }
    public String getState() { return state; }
    public String getPostalCode() { return postalCode; }
    public String getCountry() { return country; }
    public String getEmployerName() { return employerName; }
    public String getEmploymentType() { return employmentType; }
    public BigDecimal getAnnualSalaryUsd() { return annualSalaryUsd; }
    public String getIdentityDocType() { return identityDocType; }
    public String getIdentityDocEncrypted() { return identityDocEncrypted; }
    public String getIdentityDocHash() { return identityDocHash; }
    public String getIdentityDocLast4() { return identityDocLast4; }
    public KycStatus getKycStatus() { return kycStatus; }
    public String getPhotoDataUrl() { return photoDataUrl; }
    public Role getRole() { return role; }
    public boolean isEmailVerified() { return emailVerified; }
    public int getFailedLoginAttempts() { return failedLoginAttempts; }
    public Instant getLockedUntil() { return lockedUntil; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public boolean isLocked(Instant now) {
        return lockedUntil != null && lockedUntil.isAfter(now);
    }

    public void markEmailVerified(Instant now) {
        this.emailVerified = true;
        this.updatedAt = now;
    }

    public void recordFailedLogin(int maxAttempts, long lockoutMinutes, Instant now) {
        this.failedLoginAttempts += 1;
        if (this.failedLoginAttempts >= maxAttempts) {
            this.lockedUntil = now.plusSeconds(lockoutMinutes * 60);
        }
        this.updatedAt = now;
    }

    public void resetFailedLogins(Instant now) {
        this.failedLoginAttempts = 0;
        this.lockedUntil = null;
        this.updatedAt = now;
    }

    public void updatePassword(String newPasswordHash, Instant now) {
        this.passwordHash = newPasswordHash;
        this.failedLoginAttempts = 0;
        this.lockedUntil = null;
        this.updatedAt = now;
    }

    public void updateProfile(String firstName, String lastName, String phone, LocalDate dateOfBirth,
                              String addressLine1, String addressLine2, String city, String state,
                              String postalCode, String country, String employerName,
                              String employmentType, BigDecimal annualSalaryUsd, Instant now) {
        boolean kycVerified = this.kycStatus == KycStatus.VERIFIED;
        if (!kycVerified) {
            if (firstName != null) this.firstName = firstName;
            if (lastName != null) this.lastName = lastName;
            if (dateOfBirth != null) this.dateOfBirth = dateOfBirth;
        }
        if (phone != null) this.phone = phone;
        if (addressLine1 != null) this.addressLine1 = addressLine1;
        if (addressLine2 != null) this.addressLine2 = addressLine2;
        if (city != null) this.city = city;
        if (state != null) this.state = state;
        if (postalCode != null) this.postalCode = postalCode;
        if (country != null) this.country = country;
        if (employerName != null) this.employerName = employerName;
        if (employmentType != null) this.employmentType = employmentType;
        if (annualSalaryUsd != null) this.annualSalaryUsd = annualSalaryUsd;
        this.updatedAt = now;
    }

    public void setIdentityDocument(String docType, String encrypted, String hash, String last4, Instant now) {
        if (this.kycStatus != KycStatus.VERIFIED) {
            this.identityDocType = docType;
            this.identityDocEncrypted = encrypted;
            this.identityDocHash = hash;
            this.identityDocLast4 = last4;
            this.updatedAt = now;
        }
    }

    public void setKycStatus(KycStatus kycStatus, Instant now) {
        this.kycStatus = kycStatus;
        this.updatedAt = now;
    }

    public void setPhotoDataUrl(String photoDataUrl, Instant now) {
        this.photoDataUrl = photoDataUrl;
        this.updatedAt = now;
    }
}
