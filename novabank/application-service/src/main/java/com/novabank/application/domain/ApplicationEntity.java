package com.novabank.application.domain;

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
@Table(name = "applications", schema = "application")
public class ApplicationEntity {

    @Id
    private UUID id;

    @Column(name = "first_name", nullable = false, length = 80)
    private String firstName;

    @Column(name = "last_name", nullable = false, length = 80)
    private String lastName;

    @Column(name = "date_of_birth", nullable = false)
    private LocalDate dateOfBirth;

    @Column(nullable = false, length = 180)
    private String email;

    @Column(nullable = false, length = 30)
    private String phone;

    @Column(name = "address_line1", nullable = false, length = 180)
    private String addressLine1;

    @Column(name = "address_line2", length = 180)
    private String addressLine2;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(nullable = false, length = 100)
    private String state;

    @Column(name = "postal_code", nullable = false, length = 30)
    private String postalCode;

    @Column(nullable = false, length = 80)
    private String country;

    @Column(name = "employer_name", nullable = false, length = 150)
    private String employerName;

    @Enumerated(EnumType.STRING)
    @Column(name = "employment_type", nullable = false, length = 30)
    private EmploymentType employmentType;

    @Column(name = "annual_salary_usd", nullable = false, precision = 14, scale = 2)
    private BigDecimal annualSalaryUsd;

    @Column(name = "existing_credit_cards", nullable = false)
    private int existingCreditCards;

    @Enumerated(EnumType.STRING)
    @Column(name = "identity_doc_type", nullable = false, length = 30)
    private IdentityDocType identityDocType;

    @Column(name = "identity_doc_encrypted", nullable = false)
    private String identityDocEncrypted;

    @Column(name = "identity_doc_hash", nullable = false, length = 64)
    private String identityDocHash;

    @Column(name = "identity_doc_last4", nullable = false, length = 4)
    private String identityDocLast4;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ApplicationStatus status;

    @Column(name = "credit_score")
    private Integer creditScore;

    @Column(name = "score_rule_applied", length = 80)
    private String scoreRuleApplied;

    @Column(name = "card_tier", length = 30)
    private String cardTier;

    @Column(name = "credit_limit_usd", precision = 12, scale = 2)
    private BigDecimal creditLimitUsd;

    @Column(name = "card_last4", length = 4)
    private String cardLast4;

    @Column(name = "decision_reason", length = 255)
    private String decisionReason;

    @Column(name = "credentials_revealed", nullable = false)
    private boolean credentialsRevealed;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "preferred_card_tier", length = 30)
    private String preferredCardTier;

    @Column(name = "eligible_card_tier", length = 30)
    private String eligibleCardTier;

    @Column(name = "offered_card_tier", length = 30)
    private String offeredCardTier;

    @Column(name = "document_note", length = 500)
    private String documentNote;

    @Column(name = "reviewed_by")
    private UUID reviewedBy;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    protected ApplicationEntity() {
    }

    public ApplicationEntity(UUID id, String firstName, String lastName, LocalDate dateOfBirth,
                             String email, String phone, String addressLine1, String addressLine2,
                             String city, String state, String postalCode, String country,
                             String employerName, EmploymentType employmentType,
                             BigDecimal annualSalaryUsd, int existingCreditCards,
                             IdentityDocType identityDocType, String identityDocEncrypted,
                             String identityDocHash, String identityDocLast4,
                             Instant now) {
        this.id = id;
        this.firstName = firstName;
        this.lastName = lastName;
        this.dateOfBirth = dateOfBirth;
        this.email = email;
        this.phone = phone;
        this.addressLine1 = addressLine1;
        this.addressLine2 = addressLine2;
        this.city = city;
        this.state = state;
        this.postalCode = postalCode;
        this.country = country;
        this.employerName = employerName;
        this.employmentType = employmentType;
        this.annualSalaryUsd = annualSalaryUsd;
        this.existingCreditCards = existingCreditCards;
        this.identityDocType = identityDocType;
        this.identityDocEncrypted = identityDocEncrypted;
        this.identityDocHash = identityDocHash;
        this.identityDocLast4 = identityDocLast4;
        this.status = ApplicationStatus.CREDIT_CHECK_PENDING;
        this.credentialsRevealed = false;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public String getFirstName() { return firstName; }
    public String getLastName() { return lastName; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getEmployerName() { return employerName; }
    public EmploymentType getEmploymentType() { return employmentType; }
    public BigDecimal getAnnualSalaryUsd() { return annualSalaryUsd; }
    public int getExistingCreditCards() { return existingCreditCards; }
    public IdentityDocType getIdentityDocType() { return identityDocType; }
    public String getIdentityDocHash() { return identityDocHash; }
    public String getIdentityDocLast4() { return identityDocLast4; }
    public ApplicationStatus getStatus() { return status; }
    public Integer getCreditScore() { return creditScore; }
    public String getScoreRuleApplied() { return scoreRuleApplied; }
    public String getCardTier() { return cardTier; }
    public BigDecimal getCreditLimitUsd() { return creditLimitUsd; }
    public String getCardLast4() { return cardLast4; }
    public String getDecisionReason() { return decisionReason; }
    public boolean isCredentialsRevealed() { return credentialsRevealed; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void applyCreditScore(int score, String ruleApplied, Instant now) {
        this.creditScore = score;
        this.scoreRuleApplied = ruleApplied;
        if (this.status == ApplicationStatus.SUBMITTED || this.status == ApplicationStatus.CREDIT_CHECK_PENDING) {
            this.status = ApplicationStatus.SCORED;
        }
        this.updatedAt = now;
    }

    public void applyCardDecision(ApplicationStatus decisionStatus, String cardTier,
                                  BigDecimal creditLimitUsd, String cardLast4,
                                  String reason, Instant now) {
        this.status = decisionStatus;
        this.cardTier = cardTier;
        this.creditLimitUsd = creditLimitUsd;
        this.cardLast4 = cardLast4;
        this.decisionReason = reason;
        this.updatedAt = now;
    }

    public void markCredentialsRevealed(Instant now) {
        this.credentialsRevealed = true;
        this.updatedAt = now;
    }

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getPreferredCardTier() { return preferredCardTier; }
    public void setPreferredCardTier(String preferredCardTier) { this.preferredCardTier = preferredCardTier; }
    public String getEligibleCardTier() { return eligibleCardTier; }
    public String getOfferedCardTier() { return offeredCardTier; }
    public String getDocumentNote() { return documentNote; }
    public UUID getReviewedBy() { return reviewedBy; }
    public Instant getReviewedAt() { return reviewedAt; }

    public void applyOfferMetadata(String eligibleCardTier, String offeredCardTier) {
        this.eligibleCardTier = eligibleCardTier;
        this.offeredCardTier = offeredCardTier;
    }

    public void applyDocumentReview(ApplicationStatus newStatus, String note, UUID adminId, Instant now) {
        this.status = newStatus;
        this.documentNote = note;
        this.reviewedBy = adminId;
        this.reviewedAt = now;
        this.decisionReason = note;
        this.updatedAt = now;
    }
}
